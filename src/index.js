#!/usr/bin/env node

// Suppress TLS warning for local dev with self-signed certs
process.removeAllListeners('warning');

import { Command } from 'commander';
import { registerLogin } from './commands/login.js';
import { registerLogout } from './commands/logout.js';
import { registerCompare } from './commands/compare.js';
import { registerStatus } from './commands/status.js';
import { registerOpen } from './commands/open.js';

const program = new Command();

program
    .name('conflix')
    .description('Conflix CLI — Semantic comparison engine for repositories')
    .version('0.1.0');

// Register commands
registerLogin(program);
registerLogout(program);
registerCompare(program);
registerStatus(program);
registerOpen(program);

program.parse();
