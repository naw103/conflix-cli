import chalk from 'chalk';
import { apiRequest } from '../lib/api.js';
import { printStatus, printSummaryTable } from '../lib/output.js';

export function registerStatus(program) {
    program
        .command('status [id]')
        .description('Check status of a repo comparison')
        .action(async (id) => {
            if (!id) {
                // List recent comparisons
                try {
                    const data = await apiRequest('GET', '/repo-comparisons');
                    const items = data.data || data;

                    if (!items || items.length === 0) {
                        console.log(chalk.dim('No repo comparisons found.'));
                        return;
                    }

                    console.log('');
                    console.log(chalk.bold('Recent Repo Comparisons:'));
                    console.log('');

                    for (const rc of items.slice(0, 10)) {
                        printStatus(rc);
                        console.log('');
                    }
                } catch (e) {
                    console.error(chalk.red(`Error: ${e.message}`));
                    process.exit(1);
                }
                return;
            }

            try {
                const data = await apiRequest('GET', `/repo-comparisons/${id}`);
                const rc = data.repo_comparison;

                console.log('');
                printStatus(rc);
                console.log('');

                if (rc.status === 'completed' && rc.summary) {
                    const groupsData = await apiRequest('GET', `/repo-comparisons/${id}/groups`);
                    printSummaryTable(groupsData.groups, rc.summary);
                }
            } catch (e) {
                console.error(chalk.red(`Error: ${e.message}`));
                process.exit(1);
            }
        });
}
