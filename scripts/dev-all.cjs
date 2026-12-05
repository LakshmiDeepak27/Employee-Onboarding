const { spawn } = require('child_process');
const path = require('path');
const net = require('net');

const isWin = process.platform === 'win32';
const npmCmd = isWin ? 'npm.cmd' : 'npm';
const rootDir = path.resolve(__dirname, '..');

console.log('\x1b[36m%s\x1b[0m', '=======================================================');
console.log('\x1b[36m%s\x1b[0m', '   CLYORA: Launching API (:4000) & WEB (:5173)...      ');
console.log('\x1b[36m%s\x1b[0m', '=======================================================\n');

// Check PostgreSQL availability
const socket = new net.Socket();
socket.setTimeout(1200);
socket.connect(5432, '127.0.0.1', () => {
  console.log('\x1b[32m[DB]\x1b[0m PostgreSQL is connected on port 5432.\n');
  socket.destroy();
});
socket.on('error', () => {
  console.log('\x1b[33m[DB NOTICE]\x1b[0m PostgreSQL on port 5432 is not currently reachable.');
  console.log('\x1b[33m[DB NOTICE]\x1b[0m If needed, start your database with: \x1b[1mdocker compose up -d db\x1b[0m\n');
});
socket.on('timeout', () => {
  socket.destroy();
});

function runService(name, args, color) {
  const child = spawn(npmCmd, args, {
    cwd: rootDir,
    shell: true,
    env: { ...process.env, FORCE_COLOR: '1' }
  });

  const prefix = `${color}[${name}]\x1b[0m `;

  child.stdout.on('data', (data) => {
    const lines = data.toString().split(/\r?\n/);
    for (const line of lines) {
      if (line.trim()) {
        process.stdout.write(prefix + line + '\n');
      }
    }
  });

  child.stderr.on('data', (data) => {
    const lines = data.toString().split(/\r?\n/);
    for (const line of lines) {
      if (line.trim()) {
        process.stderr.write(prefix + line + '\n');
      }
    }
  });

  child.on('exit', (code) => {
    if (code !== null && code !== 0) {
      console.log(`${prefix}process exited with code ${code}`);
    }
  });

  return child;
}

const apiProcess = runService('API', ['run', 'dev:api'], '\x1b[35m');
const webProcess = runService('WEB', ['run', 'dev:web'], '\x1b[34m');

let cleaningUp = false;
function cleanup() {
  if (cleaningUp) return;
  cleaningUp = true;
  console.log('\n\x1b[33mStopping CLYORA API and Web servers...\x1b[0m');
  
  if (isWin) {
    if (apiProcess.pid) {
      try { spawn('taskkill', ['/pid', apiProcess.pid, '/f', '/t'], { stdio: 'ignore' }); } catch (e) {}
    }
    if (webProcess.pid) {
      try { spawn('taskkill', ['/pid', webProcess.pid, '/f', '/t'], { stdio: 'ignore' }); } catch (e) {}
    }
  } else {
    try { apiProcess.kill('SIGINT'); } catch (e) {}
    try { webProcess.kill('SIGINT'); } catch (e) {}
  }
  
  setTimeout(() => process.exit(0), 500);
}

process.on('SIGINT', cleanup);
process.on('SIGTERM', cleanup);
process.on('exit', cleanup);
