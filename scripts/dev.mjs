import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const npmCommand = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const services = [
  ['backend', 'API'],
  ['frontend', 'web app'],
];

let stopping = false;
const children = services.map(([directory, label]) => {
  const child = spawn(npmCommand, ['--prefix', path.join(root, directory), 'run', 'dev'], {
    stdio: 'inherit',
  });
  child.on('error', (error) => {
    console.error(`Could not start the ${label}:`, error.message);
  });
  child.on('exit', (code, signal) => {
    if (stopping) return;
    stopping = true;
    for (const other of children) if (other !== child) other.kill('SIGTERM');
    process.exitCode = signal ? 1 : (code ?? 1);
  });
  return child;
});

function stop(signal) {
  if (stopping) return;
  stopping = true;
  for (const child of children) child.kill(signal);
}

process.on('SIGINT', () => stop('SIGINT'));
process.on('SIGTERM', () => stop('SIGTERM'));
