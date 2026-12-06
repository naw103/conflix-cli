import chalk from 'chalk';

const TYPE_COLORS = {
    conflict: chalk.red,
    tension: chalk.yellow,
    agreement: chalk.green,
    unique: chalk.blue,
};

/**
 * Print a summary table of repo comparison results
 */
export function printSummaryTable(groups, summary) {
    const colWidths = { name: 25, files: 7, conflicts: 11, tensions: 10, agreements: 12, unique: 8 };

    // Header
    console.log('');
    console.log(chalk.bold.white(
        pad('Group', colWidths.name) +
        pad('Files', colWidths.files, true) +
        chalk.red(pad('Conflicts', colWidths.conflicts, true)) +
        chalk.yellow(pad('Tensions', colWidths.tensions, true)) +
        chalk.green(pad('Agree', colWidths.agreements, true)) +
        chalk.blue(pad('Unique', colWidths.unique, true))
    ));
    console.log(chalk.dim('─'.repeat(colWidths.name + colWidths.files + colWidths.conflicts + colWidths.tensions + colWidths.agreements + colWidths.unique)));

    // Rows
    for (const group of groups) {
        const f = group.findings || {};
        console.log(
            chalk.white(pad(truncate(group.name, colWidths.name - 2), colWidths.name)) +
            chalk.dim(pad(String(group.file_paths?.length || 0), colWidths.files, true)) +
            (f.conflicts ? chalk.red.bold(pad(String(f.conflicts), colWidths.conflicts, true)) : chalk.dim(pad('0', colWidths.conflicts, true))) +
            (f.tensions ? chalk.yellow.bold(pad(String(f.tensions), colWidths.tensions, true)) : chalk.dim(pad('0', colWidths.tensions, true))) +
            (f.agreements ? chalk.green(pad(String(f.agreements), colWidths.agreements, true)) : chalk.dim(pad('0', colWidths.agreements, true))) +
            (f.unique ? chalk.blue(pad(String(f.unique), colWidths.unique, true)) : chalk.dim(pad('0', colWidths.unique, true)))
        );
    }

    // Separator + totals
    console.log(chalk.dim('─'.repeat(colWidths.name + colWidths.files + colWidths.conflicts + colWidths.tensions + colWidths.agreements + colWidths.unique)));

    if (summary) {
        console.log(
            chalk.bold.white(pad('TOTAL', colWidths.name)) +
            chalk.dim(pad(String(summary.total_files || 0), colWidths.files, true)) +
            chalk.red.bold(pad(String(summary.conflicts || 0), colWidths.conflicts, true)) +
            chalk.yellow.bold(pad(String(summary.tensions || 0), colWidths.tensions, true)) +
            chalk.green.bold(pad(String(summary.agreements || 0), colWidths.agreements, true)) +
            chalk.blue.bold(pad(String(summary.unique || 0), colWidths.unique, true))
        );
    }

    console.log('');
}

/**
 * Print finding details
 */
export function printFindings(findings) {
    if (!findings || findings.length === 0) {
        console.log(chalk.dim('  No findings.'));
        return;
    }

    for (const finding of findings) {
        const colorFn = TYPE_COLORS[finding.type] || chalk.white;
        const badge = colorFn(`[${finding.type.toUpperCase()}]`);
        const resolved = finding.is_resolved ? chalk.green(' ✓') : '';

        console.log(`  ${badge} ${chalk.white(finding.topic)}${resolved}`);
        if (finding.group_name) {
            console.log(chalk.dim(`    └─ ${finding.group_name}`));
        }
    }
    console.log('');
}

/**
 * Print a status line
 */
export function printStatus(repoComp) {
    const statusColors = {
        pending: chalk.dim,
        extracting: chalk.yellow,
        analyzing: chalk.cyan,
        completed: chalk.green,
        failed: chalk.red,
    };

    const colorFn = statusColors[repoComp.status] || chalk.white;
    console.log(`${chalk.bold(repoComp.title)} ${colorFn(`[${repoComp.status}]`)}`);
    console.log(chalk.dim(`  ${repoComp.ref_a} → ${repoComp.ref_b}`));
}

// ─── Helpers ─────────────────────────────────────────────────

function pad(str, width, right = false) {
    const s = String(str);
    if (right) {
        return s.padStart(width);
    }
    return s.padEnd(width);
}

function truncate(str, maxLen) {
    if (str.length <= maxLen) return str;
    return str.slice(0, maxLen - 1) + '…';
}
