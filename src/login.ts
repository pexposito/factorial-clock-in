import { spawn } from 'node:child_process';
import * as fs from 'node:fs';
import * as path from 'node:path';
import puppeteer from 'puppeteer';
import { loadAppConfig } from './config.js';

// Opens the automation's browser profile in a regular window that Puppeteer does not
// control, so the user can log in by hand. `npm start` then reuses the saved session.

function profileInUse(profileDir: string): boolean {
  try {
    // Chrome's SingletonLock is a symlink to "<hostname>-<pid>"
    const pid = Number(fs.readlinkSync(path.join(profileDir, 'SingletonLock')).split('-').pop());
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

async function main() {
  const { url } = loadAppConfig([]);
  if (!url) {
    console.error('❌ URL is required (config.properties or URL environment variable).');
    process.exit(1);
  }

  const profileDir = path.join(process.cwd(), '.chrome-profile');
  if (profileInUse(profileDir)) {
    console.error('❌ The automation browser is still open. Quit it completely (Cmd+Q) and try again.');
    process.exit(1);
  }

  console.log('🔐 Log in from the browser window, ticking "remember me" if it is offered.');
  console.log('   When you are in, quit the browser completely (Cmd+Q) and run: npm start');

  const browser = spawn(await puppeteer.executablePath(), [
    `--user-data-dir=${profileDir}`,
    // Same cookie encryption as Puppeteer's defaults; otherwise it cannot read the session
    '--password-store=basic',
    '--use-mock-keychain',
    '--no-first-run',
    '--no-default-browser-check',
    url,
  ], { stdio: 'ignore' });

  browser.on('error', error => {
    console.error('❌ Could not open the browser:', error.message);
    process.exit(1);
  });
  browser.on('exit', () => console.log('✅ Browser closed. Now run: npm start'));
}

main();
