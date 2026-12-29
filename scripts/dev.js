const { spawn } = require('child_process');

const isWin = process.platform === 'win32';
const npmCmd = isWin ? 'npm.cmd' : 'npm';

function run(name, args) {
  const proc = spawn(npmCmd, args, {
    stdio: 'inherit',
    shell: isWin,
  });

  proc.on('exit', (code) => {
    if (code && code !== 0) {
      console.error(`[${name}] exited with code ${code}`);
    }
  });

  return proc;
}

console.log('Starting Koorakottai API server and React client...\n');
const server = run('server', ['run', 'dev', '--prefix', 'server']);
const client = run('client', ['run', 'dev', '--prefix', 'client']);

function shutdown() {
  server.kill('SIGINT');
  client.kill('SIGINT');
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
