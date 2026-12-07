import chalk from 'chalk';
import ora from 'ora';
import open from 'open';
import { apiRequest, pollUntilDone } from '../lib/api.js';
import { isGitRepo, getRepoName, resolveRef, getChangedFiles, getFileContent, getDiffStats } from '../lib/git.js';
import { loadProjectConfig, getWebUrl } from '../lib/config.js';
import { printSummaryTable, printFindings } from '../lib/output.js';

/**
 * Silent no-op spinner used when running in --json mode so that stdout
 * contains only the final JSON payload (safe for jq / CI pipelines).
 */
function makeSilentSpinner() {
    const noop = function () { return this; };
    return {
        text: '',
        start(text) { if (text) this.text = text; return this; },
        succeed: noop,
        fail: noop,
        info: noop,
        warn: noop,
        stop: noop,
    };
}

const SEVERITY_RANK = { low: 1, medium: 2, high: 3, critical: 4 };

/**
 * Apply --severity and --no-agreements to the findings shown to a person.
 * The --json summary is never filtered, so CI thresholds see every finding.
 */
function filterFindings(findings, options) {
    const min = options.severity ? SEVERITY_RANK[String(options.severity).toLowerCase()] : 0;
    return findings.filter(f =>
        (options.agreements !== false || f.type !== 'agreement') &&
        (!min || (SEVERITY_RANK[f.severity] || 0) >= min)
    );
}

export function registerCompare(program) {
    program
        .command('compare <refA> <refB>')
        .description('Compare two git refs (branches, commits, tags)')
        .option('--web', 'Open results in browser after analysis')
        .option('--format <format>', 'Output format: table or json', 'table')
        .option('--json', 'Emit only a machine-readable JSON summary on stdout (implies --format json, silences progress output). Ideal for CI.')
        .option('--config <path>', 'Path to .conflix.yml config')
        .option('--severity <level>', 'Minimum severity to display: low, medium, high or critical')
        .option('--no-agreements', 'Hide agreement findings')
        .action(async (refA, refB, options) => {
            const isJson = !!options.json;

            if (options.severity && !SEVERITY_RANK[String(options.severity).toLowerCase()]) {
                console.error(`Error: --severity must be one of: ${Object.keys(SEVERITY_RANK).join(', ')}`);
                process.exit(1);
            }

            // In JSON mode, replace ora with a no-op spinner and silence
            // chatty stdout so the final line is a clean JSON object.
            const spinner = isJson ? makeSilentSpinner() : ora('Resolving refs...').start();
            const say = (...args) => { if (!isJson) console.log(...args); };

            // Verify we're in a git repo
            if (!isGitRepo()) {
                const msg = 'Not a git repository. Run this from within a git repo.';
                if (isJson) {
                    console.error(JSON.stringify({ error: msg }));
                } else {
                    console.error(chalk.red(`Error: ${msg}`));
                }
                process.exit(1);
            }

            const repoName = getRepoName();
            const projectConfig = loadProjectConfig(options.config);

            say('');
            say(chalk.bold(`Conflix: ${repoName}`));
            say(chalk.dim(`Comparing ${refA} → ${refB}`));
            say('');

            // 1. Resolve refs
            if (isJson) spinner.start('Resolving refs...');
            let refASha, refBSha;
            try {
                refASha = resolveRef(refA);
                refBSha = resolveRef(refB);
                spinner.succeed(`Refs resolved: ${chalk.dim(refASha.slice(0, 7))}..${chalk.dim(refBSha.slice(0, 7))}`);
            } catch (e) {
                spinner.fail(`Failed to resolve refs: ${e.message}`);
                if (isJson) console.error(JSON.stringify({ error: `Failed to resolve refs: ${e.message}` }));
                process.exit(1);
            }

            // 2. Get changed files
            spinner.start('Extracting diff...');
            let changedFiles;
            try {
                changedFiles = getChangedFiles(refA, refB);
                if (changedFiles.length === 0) {
                    spinner.succeed('No changed files found between refs.');
                    if (isJson) {
                        console.log(JSON.stringify({
                            id: null,
                            url: null,
                            status: 'completed',
                            summary: {
                                total_findings: 0,
                                critical: 0,
                                conflicts: 0,
                                tensions: 0,
                                agreements: 0,
                                unique: 0,
                                by_severity: { critical: 0, high: 0, medium: 0, low: 0 },
                            },
                            message: 'No changed files found between refs.',
                        }));
                    }
                    process.exit(0);
                }
                spinner.succeed(`Found ${changedFiles.length} changed files.`);
            } catch (e) {
                spinner.fail(`Failed to extract diff: ${e.message}`);
                if (isJson) console.error(JSON.stringify({ error: `Failed to extract diff: ${e.message}` }));
                process.exit(1);
            }

            // 3. Get file contents and stats
            spinner.start('Reading file contents...');
            const diffStats = getDiffStats(refA, refB);

            const filesPayload = [];
            for (const file of changedFiles) {
                const contentA = file.status === 'added' ? null : getFileContent(refA, file.oldPath || file.path);
                const contentB = file.status === 'deleted' ? null : getFileContent(refB, file.path);
                const stats = diffStats[file.path] || {};

                filesPayload.push({
                    path: file.path,
                    status: file.status,
                    content_a: contentA,
                    content_b: contentB,
                    additions: stats.additions || 0,
                    deletions: stats.deletions || 0,
                });
            }
            spinner.succeed(`Read ${filesPayload.length} files.`);

            // 4. Submit to API
            spinner.start('Submitting to Conflix API...');
            let repoComparison;
            try {
                const data = await apiRequest('POST', '/repo-comparisons/local', {
                    repo_name: repoName,
                    ref_a: refA,
                    ref_b: refB,
                    ref_a_sha: refASha,
                    ref_b_sha: refBSha,
                    files: filesPayload,
                    config: projectConfig,
                });
                repoComparison = data.repo_comparison;
                spinner.succeed(`Comparison created (ID: ${repoComparison.id}).`);
            } catch (e) {
                spinner.fail(`API error: ${e.message}`);
                if (isJson) console.error(JSON.stringify({ error: `API error: ${e.message}` }));
                process.exit(1);
            }

            // 5. Poll for completion
            if (repoComparison.status !== 'completed') {
                spinner.start('Analyzing...');
                try {
                    const data = await pollUntilDone(repoComparison.id, (rc) => {
                        spinner.text = `Analyzing... [${rc.status}]`;
                    });
                    repoComparison = data.repo_comparison;
                    spinner.succeed('Analysis complete.');
                } catch (e) {
                    spinner.fail(`Analysis failed: ${e.message}`);
                    if (isJson) console.error(JSON.stringify({ error: `Analysis failed: ${e.message}` }));
                    process.exit(1);
                }
            }

            // 6. Fetch results
            spinner.start('Fetching results...');
            let groups, findings;
            try {
                const groupsData = await apiRequest('GET', `/repo-comparisons/${repoComparison.id}/groups`);
                groups = groupsData.groups;

                const findingsData = await apiRequest('GET', `/repo-comparisons/${repoComparison.id}/findings`);
                findings = findingsData.findings;
                spinner.succeed('Results fetched.');
            } catch (e) {
                spinner.fail(`Failed to fetch results: ${e.message}`);
                if (isJson) console.error(JSON.stringify({ error: `Failed to fetch results: ${e.message}` }));
                process.exit(1);
            }

            // Build a normalized summary that the GitHub Action and other
            // machine consumers can rely on. The server-side summary may
            // omit `critical` (it's severity-derived, not type-derived),
            // so we always compute it from the findings list.
            const comparisonUrl = `${getWebUrl()}/repos/${repoComparison.id}`;

            const criticalCount = findings.filter(f => f.severity === 'critical').length;
            const rawSummary = repoComparison.summary || {};
            const normalizedSummary = {
                total_findings: rawSummary.total_findings ?? findings.length,
                critical: criticalCount,
                conflicts: rawSummary.conflicts ?? findings.filter(f => f.type === 'conflict').length,
                tensions: rawSummary.tensions ?? findings.filter(f => f.type === 'tension').length,
                agreements: rawSummary.agreements ?? findings.filter(f => f.type === 'agreement').length,
                unique: rawSummary.unique ?? findings.filter(f => f.type === 'unique').length,
                // Severity counts exclude agreements, so a check never fails on them.
                by_severity: Object.fromEntries(Object.keys(SEVERITY_RANK).reverse().map(level => [
                    level,
                    findings.filter(f => f.type !== 'agreement' && f.severity === level).length,
                ])),
            };

            // 7. Display results
            const shown = filterFindings(findings, options);
            if (isJson) {
                // Machine-readable output: single JSON object on stdout.
                console.log(JSON.stringify({
                    id: repoComparison.id,
                    url: comparisonUrl,
                    status: repoComparison.status,
                    ref_a: refA,
                    ref_b: refB,
                    repo_name: repoName,
                    summary: normalizedSummary,
                }));
            } else if (options.format === 'json') {
                console.log(JSON.stringify({
                    id: repoComparison.id,
                    url: comparisonUrl,
                    summary: { ...rawSummary, critical: criticalCount },
                    groups,
                    findings: shown,
                }, null, 2));
            } else {
                console.log('');
                console.log(chalk.bold(`  ${repoName}: ${refA}..${refB}`));
                console.log(chalk.dim(`  ${changedFiles.length} files, ${groups.length} groups`));

                printSummaryTable(groups, repoComparison.summary);

                // Show conflicts and tensions
                const important = shown.filter(f =>
                    f.type === 'conflict' || f.type === 'tension'
                );
                if (important.length > 0) {
                    console.log(chalk.bold.red(`  ⚠ ${important.filter(f => f.type === 'conflict').length} conflicts, ${important.filter(f => f.type === 'tension').length} tensions require attention:`));
                    console.log('');
                    printFindings(important);
                }

                // Web URL
                console.log(chalk.dim(`  View in browser: ${comparisonUrl}`));
                console.log('');
            }

            // 8. Open in browser if --web (never in JSON mode - CI has no browser)
            if (options.web && !isJson) {
                try {
                    await open(comparisonUrl);
                    console.log(chalk.dim(`  Opened ${comparisonUrl}`));
                } catch {
                    console.log(chalk.yellow(`  Could not open browser. Visit ${comparisonUrl}`));
                }
            }
        });
}
