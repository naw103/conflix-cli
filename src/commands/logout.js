import chalk from 'chalk';
import { getConfig, saveConfig } from '../lib/config.js';

export function registerLogout(program) {
    program
        .command('logout')
        .description('Remove stored credentials')
        .action(() => {
            const config = getConfig();
            delete config.api_token;
            saveConfig(config);
            console.log(chalk.green('✓ Credentials removed.'));
        });
}
