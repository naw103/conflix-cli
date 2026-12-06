import { getApiUrl, getApiToken } from './config.js';

// Allow self-signed certs for local development
if (process.env.NODE_TLS_REJECT_UNAUTHORIZED === undefined) {
    process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';
}

/**
 * Make an authenticated API request
 */
export async function apiRequest(method, path, body = null) {
    const url = `${getApiUrl()}${path}`;
    const token = getApiToken();

    if (!token) {
        throw new Error('Not authenticated. Run `conflix login` first.');
    }

    const headers = {
        'Authorization': `Bearer ${token}`,
        'Accept': 'application/json',
        'Content-Type': 'application/json',
    };

    const options = { method, headers };

    if (body && method !== 'GET') {
        options.body = JSON.stringify(body);
    }

    const response = await fetch(url, options);

    if (!response.ok) {
        let message = `API error: ${response.status}`;
        try {
            const data = await response.json();
            message = data.message || message;
        } catch {
            // ignore
        }
        throw new Error(message);
    }

    return response.json();
}

/**
 * Poll until a repo comparison is completed or failed
 */
export async function pollUntilDone(repoComparisonId, onProgress) {
    const maxAttempts = 120; // 10 minutes at 5s intervals
    let attempts = 0;

    while (attempts < maxAttempts) {
        const data = await apiRequest('GET', `/repo-comparisons/${repoComparisonId}`);
        const status = data.repo_comparison?.status;

        if (onProgress) {
            onProgress(data.repo_comparison);
        }

        if (status === 'completed') {
            return data;
        }
        if (status === 'failed') {
            throw new Error('Analysis failed.');
        }

        attempts++;
        await new Promise(resolve => setTimeout(resolve, 5000));
    }

    throw new Error('Analysis timed out after 10 minutes.');
}
