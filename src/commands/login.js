import chalk from 'chalk';
import open from 'open';
import { getConfig, saveConfig, getApiUrl, getWebUrl } from '../lib/config.js';

export function registerLogin(program) {
    program
        .command('login')
        .description('Authenticate with Conflix')
        .option('--token <token>', 'API token (skip browser flow)')
        .option('--api-url <url>', 'Conflix API URL')
        .action(async (options) => {
            const config = getConfig();

            // Set API URL if provided
            if (options.apiUrl) {
                config.api_url = options.apiUrl;
            }

            if (options.token) {
                // Direct token input
                config.api_token = options.token;
                saveConfig(config);
                console.log(chalk.green('✓ Token saved.'));
                console.log(chalk.dim(`  API: ${getApiUrl()}`));
                return;
            }

            // Browser flow
            if (options.apiUrl) {
                saveConfig(config);
            }
            const settingsUrl = `${getWebUrl()}/settings/integrations`;

            console.log('');
            console.log(chalk.bold('Conflix CLI Login'));
            console.log('');
            console.log(`1. Opening ${chalk.cyan(settingsUrl)} in your browser...`);
            console.log(`2. Create an API token and copy it.`);
            console.log(`3. Run: ${chalk.cyan('conflix login --token <your-token>')}`);
            console.log('');

            try {
                await open(settingsUrl);
                console.log(chalk.dim('Browser opened. Paste your token with --token flag.'));
            } catch {
                console.log(chalk.yellow(`Could not open browser. Visit ${settingsUrl} manually.`));
            }
        });
}
