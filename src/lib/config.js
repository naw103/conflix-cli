import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'fs';
import { join } from 'path';
import { homedir } from 'os';
import YAML from 'yaml';

const CONFIG_DIR = join(homedir(), '.conflix');
const CONFIG_FILE = join(CONFIG_DIR, 'config.json');

/**
 * Get stored CLI config (~/.conflix/config.json)
 */
export function getConfig() {
    try {
        if (existsSync(CONFIG_FILE)) {
            return JSON.parse(readFileSync(CONFIG_FILE, 'utf8'));
        }
    } catch {
        // ignore
    }
    return {};
}

/**
 * Save CLI config
 */
export function saveConfig(config) {
    mkdirSync(CONFIG_DIR, { recursive: true });
    writeFileSync(CONFIG_FILE, JSON.stringify(config, null, 2));
}

/**
 * Get the API URL: `conflix login --api-url`, then CONFLIX_API_URL, then conflix.ai.
 */
export function getApiUrl() {
    const config = getConfig();
    return config.api_url || process.env.CONFLIX_API_URL || 'https://conflix.ai/api';
}

/**
 * Get the web app URL (the API URL without its trailing /api).
 */
export function getWebUrl() {
    return getApiUrl().replace(/\/+$/, '').replace(/\/api$/, '');
}

/**
 * Get the API token: `conflix login --token`, then CONFLIX_API_TOKEN (for CI).
 */
export function getApiToken() {
    const config = getConfig();
    return config.api_token || process.env.CONFLIX_API_TOKEN || null;
}

/**
 * Load .conflix.yml from the current directory or a specified path
 */
export function loadProjectConfig(configPath) {
    const paths = configPath
        ? [configPath]
        : ['.conflix.yml', '.conflix.yaml', 'conflix.yml', 'conflix.yaml'];

    for (const p of paths) {
        try {
            if (existsSync(p)) {
                const content = readFileSync(p, 'utf8');
                return YAML.parse(content) || {};
            }
        } catch {
            // ignore
        }
    }
    return {};
}
