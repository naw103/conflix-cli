import chalk from 'chalk';
import openBrowser from 'open';
import { getApiUrl } from '../lib/config.js';

export function registerOpen(program) {
    program
        .command('open <id>')
        .description('Open a repo comparison in the browser')
        .action(async (id) => {
            const apiUrl = getApiUrl();
            const webUrl = apiUrl.replace('/api', '');
            const url = `${webUrl}/repos/${id}`;

            console.log(chalk.dim(`Opening ${url}...`));
            try {
                await openBrowser(url);
            } catch {
                console.log(chalk.yellow(`Could not open browser. Visit: ${url}`));
            }
        });
}
