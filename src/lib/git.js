import { execSync } from 'child_process';

/**
 * Run a git command and return stdout
 */
function git(cmd, cwd) {
    try {
        return execSync(`git ${cmd}`, { cwd, encoding: 'utf8', maxBuffer: 50 * 1024 * 1024 });
    } catch (e) {
        throw new Error(`git ${cmd} failed: ${e.stderr || e.message}`);
    }
}

/**
 * Check if we're inside a git repository
 */
export function isGitRepo(cwd = process.cwd()) {
    try {
        git('rev-parse --git-dir', cwd);
        return true;
    } catch {
        return false;
    }
}

/**
 * Get the repository name from the remote URL or directory name
 */
export function getRepoName(cwd = process.cwd()) {
    try {
        const remote = git('config --get remote.origin.url', cwd).trim();
        // Extract repo name from URL: git@github.com:owner/repo.git or https://github.com/owner/repo.git
        const match = remote.match(/[/:]([^/]+)\/([^/.]+?)(?:\.git)?$/);
        if (match) return match[2];
    } catch {
        // no remote
    }
    // Fall back to directory name
    const parts = cwd.split('/');
    return parts[parts.length - 1];
}

/**
 * Resolve a ref to a full SHA
 */
export function resolveRef(ref, cwd = process.cwd()) {
    return git(`rev-parse ${ref}`, cwd).trim();
}

/**
 * Get the list of changed files between two refs
 */
export function getChangedFiles(refA, refB, cwd = process.cwd()) {
    const output = git(`diff --name-status ${refA}...${refB}`, cwd);
    const files = [];

    for (const line of output.trim().split('\n').filter(Boolean)) {
        const parts = line.split('\t');
        if (parts.length < 2) continue;

        const statusCode = parts[0];
        let path = parts[1];
        let oldPath = null;
        let status;

        if (statusCode.startsWith('R')) {
            oldPath = parts[1];
            path = parts[2] || parts[1];
            status = 'renamed';
        } else {
            status = { A: 'added', M: 'modified', D: 'deleted' }[statusCode] || 'modified';
        }

        files.push({ path, status, oldPath });
    }

    return files;
}

/**
 * Get file content at a specific ref
 */
export function getFileContent(ref, path, cwd = process.cwd()) {
    try {
        return git(`show ${ref}:${path}`, cwd);
    } catch {
        return null;
    }
}

/**
 * Get diff stats for files
 */
export function getDiffStats(refA, refB, cwd = process.cwd()) {
    const output = git(`diff --numstat ${refA}...${refB}`, cwd);
    const stats = {};

    for (const line of output.trim().split('\n').filter(Boolean)) {
        const [add, del, path] = line.split('\t');
        stats[path] = {
            additions: add === '-' ? 0 : parseInt(add) || 0,
            deletions: del === '-' ? 0 : parseInt(del) || 0,
        };
    }

    return stats;
}
