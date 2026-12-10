import { execSync, spawn } from 'child_process';
import fs from 'fs';
import { chromium } from 'playwright';

const PREVIEW_PORT = 4173;
const BASE_URL = `http://127.0.0.1:${PREVIEW_PORT}`;

function getBrowserExecutable() {
  const candidates = [
    process.env.PLAYWRIGHT_EXECUTABLE_PATH,
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    '/usr/bin/chromium',
    '/usr/bin/google-chrome'
  ].filter(Boolean);

  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  return undefined;
}

async function waitForServer(url, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // Wait and retry
    }
    await new Promise(r => setTimeout(r, 250));
  }
  throw new Error(`Timed out waiting for preview server at ${url}`);
}

async function main() {
  const isWin = process.platform === 'win32';
  const server = spawn(
    isWin ? 'npx.cmd' : 'npx',
    ['vite', 'preview', '--host', '127.0.0.1', '--port', String(PREVIEW_PORT), '--strictPort'],
    { stdio: 'pipe', shell: isWin }
  );

  let browser;
  try {
    await waitForServer(BASE_URL);
    const executablePath = getBrowserExecutable();
    browser = await chromium.launch({
      headless: true,
      ...(executablePath ? { executablePath } : {})
    });

    // 1. Phone viewport: mount, onboarding dismissal, scroll, back nav, and zero overflow
    const phoneCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await phoneCtx.newPage();
    const errors = [];
    page.on('pageerror', err => errors.push(err.message));

    await page.addInitScript(() => {
      localStorage.setItem('levelup_onboarding_completed', 'true');
    });

    await page.goto(`${BASE_URL}/#/today`, { waitUntil: 'networkidle' });
    await page.waitForSelector('h1', { timeout: 10000 });

    const scrollMetrics = await page.evaluate(() => {
      window.scrollTo(0, 320);
      const docEl = document.scrollingElement;
      return {
        tagName: docEl ? docEl.tagName : null,
        scrollY: window.scrollY,
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
        fontFamily: getComputedStyle(document.body).fontFamily
      };
    });

    if (scrollMetrics.tagName !== 'HTML') {
      throw new Error(`Expected HTML scrollingElement, got ${scrollMetrics.tagName}`);
    }
    if (scrollMetrics.scrollY <= 0) {
      throw new Error(`Vertical scroll failed on #/today (scrollY=${scrollMetrics.scrollY})`);
    }
    if (scrollMetrics.scrollWidth > scrollMetrics.innerWidth + 1) {
      throw new Error(`Horizontal overflow detected: ${scrollMetrics.scrollWidth} > ${scrollMetrics.innerWidth}`);
    }

    // Test +250 ml water quick-add persists to localStorage
    await page.getByRole('button', { name: '+250 ml', exact: true }).click();
    await page.waitForTimeout(200);
    const hydrationMl = await page.evaluate(() => {
      const raw = localStorage.getItem('levelup_hydration_state');
      return raw ? JSON.parse(raw).currentMl : 0;
    });
    if (hydrationMl < 250) {
      throw new Error(`Expected hydration currentMl >= 250 after quick-add, got ${hydrationMl}`);
    }

    // Test hub -> subpage -> browser Back navigation
    await page.goto(`${BASE_URL}/#/schedule`, { waitUntil: 'networkidle' });
    await page.goto(`${BASE_URL}/#/schedule/alarms`, { waitUntil: 'networkidle' });
    await page.waitForSelector('text=Alarms', { timeout: 5000 });
    await page.goBack();
    await page.waitForTimeout(200);
    if (!page.url().endsWith('#/schedule')) {
      throw new Error(`Expected browser Back to return to #/schedule, got ${page.url()}`);
    }

    await phoneCtx.close();

    // 2. Desktop viewport: Command Palette (Ctrl+K)
    const desktopCtx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const dPage = await desktopCtx.newPage();
    dPage.on('pageerror', err => errors.push(err.message));
    await dPage.addInitScript(() => {
      localStorage.setItem('levelup_onboarding_completed', 'true');
    });
    await dPage.goto(`${BASE_URL}/#/today`, { waitUntil: 'networkidle' });
    await dPage.waitForSelector('h1', { timeout: 10000 });

    await dPage.keyboard.press('Control+k');
    await dPage.waitForSelector('input[aria-label="Search commands and pages"]', { timeout: 5000 });
    await dPage.fill('input[aria-label="Search commands and pages"]', 'Bedside Mode');
    await dPage.keyboard.press('Enter');
    await dPage.waitForTimeout(250);
    if (!dPage.url().endsWith('#/schedule/bedside')) {
      throw new Error(`Expected Command Palette to jump to #/schedule/bedside, got ${dPage.url()}`);
    }

    await desktopCtx.close();

    if (errors.length > 0) {
      throw new Error(`Uncaught runtime page errors:\n${errors.join('\n')}`);
    }

    console.log('Playwright E2E passed:', {
      scrollY: scrollMetrics.scrollY,
      hydrationMlAfterQuickAdd: hydrationMl,
      fontFamily: scrollMetrics.fontFamily
    });
  } finally {
    if (browser) await browser.close();
    if (process.platform === 'win32' && server.pid) {
      try {
        execSync(`taskkill /pid ${server.pid} /T /F`, { stdio: 'ignore' });
      } catch {
        server.kill();
      }
    } else {
      server.kill('SIGTERM');
    }
  }
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
