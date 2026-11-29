const net = require('net');
const fs = require('fs');
const path = require('path');
const { execSync, spawn } = require('child_process');

function isPortOpen(port = 5432, host = '127.0.0.1', timeout = 1000) {
  return new Promise((resolve) => {
    const socket = new net.Socket();
    let status = false;

    socket.setTimeout(timeout);
    socket.once('connect', () => {
      status = true;
      socket.destroy();
      resolve(true);
    });

    socket.once('timeout', () => {
      socket.destroy();
      resolve(false);
    });

    socket.once('error', () => {
      resolve(false);
    });

    socket.connect(port, host);
  });
}

function isPidAlive(pid) {
  try {
    process.kill(pid, 0);
    return true;
  } catch (e) {
    return false;
  }
}

async function ensurePostgresRunning() {
  const isOpen = await isPortOpen(5432);
  if (isOpen) {
    console.log('✓ PostgreSQL is running on port 5432.');
    return;
  }

  console.log('⚠️  PostgreSQL is not responding on port 5432. Attempting auto-start...');

  const defaultDataDir = 'C:\\Program Files\\PostgreSQL\\17\\data';
  const defaultBinDir = 'C:\\Program Files\\PostgreSQL\\17\\bin';
  const pidFile = path.join(defaultDataDir, 'postmaster.pid');

  // 1. Clean up stale postmaster.pid if present and process is dead
  if (fs.existsSync(pidFile)) {
    try {
      const pidContent = fs.readFileSync(pidFile, 'utf8');
      const pid = parseInt(pidContent.split('\n')[0].trim(), 10);
      if (!isNaN(pid) && !isPidAlive(pid)) {
        console.log(`🧹 Removing stale postmaster.pid (PID: ${pid})...`);
        fs.unlinkSync(pidFile);
      }
    } catch (err) {
      console.warn('Could not inspect postmaster.pid:', err.message);
    }
  }

  // 2. Attempt to start PostgreSQL service or executable
  const pgCtl = path.join(defaultBinDir, 'pg_ctl.exe');
  const postgresExe = path.join(defaultBinDir, 'postgres.exe');

  if (fs.existsSync(pgCtl) && fs.existsSync(defaultDataDir)) {
    try {
      console.log('🚀 Starting PostgreSQL via pg_ctl...');
      execSync(`"${pgCtl}" start -D "${defaultDataDir}" -w -t 15`, { stdio: 'inherit' });
    } catch (err) {
      // Fallback: spawn postgres.exe detached if pg_ctl timed out or failed
      if (fs.existsSync(postgresExe)) {
        console.log('🚀 Launching postgres.exe in background...');
        const child = spawn(postgresExe, ['-D', defaultDataDir], {
          detached: true,
          stdio: 'ignore'
        });
        child.unref();
      }
    }
  } else {
    // If installed as a Windows service
    try {
      console.log('🚀 Attempting to start postgresql Windows service...');
      execSync('net start postgresql-x64-17', { stdio: 'inherit' });
    } catch (e) {
      // Ignore if not permitted
    }
  }

  // 3. Poll until ready or timeout (up to 10 seconds)
  for (let i = 0; i < 20; i++) {
    await new Promise((r) => setTimeout(r, 500));
    if (await isPortOpen(5432)) {
      console.log('✓ PostgreSQL started and ready on port 5432!');
      return;
    }
  }

  console.warn('⚠️  PostgreSQL could not be verified on port 5432 within timeout.');
}

if (require.main === module) {
  ensurePostgresRunning();
}

module.exports = { ensurePostgresRunning, isPortOpen };
