// Layout tests for tamdrinhq.github.io, on desktop, tablet and phone sizes.
// Run: npm install, npx playwright install chromium, then npm test.
const { defineConfig, devices } = require('@playwright/test');

const PORT = 4173;
// Phones and tablets are emulated in Chromium, so one browser covers every size
const touch = (name, d) => ({ name, use: { ...devices[d], browserName: 'chromium', defaultBrowserType: 'chromium' } });

module.exports = defineConfig({
  testDir: 'tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    // Set CHROME_PATH to use an installed Chrome instead of Playwright's
    launchOptions: process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}
  },
  projects: [
    { name: 'desktop-1440', use: { browserName: 'chromium', viewport: { width: 1440, height: 900 } } },
    { name: 'laptop-1280', use: { browserName: 'chromium', viewport: { width: 1280, height: 720 } } },
    { name: 'desktop-narrow-1000', use: { browserName: 'chromium', viewport: { width: 1000, height: 800 } } },
    touch('tablet-ipad', 'iPad (gen 7)'),
    touch('phone-pixel', 'Pixel 7'),
    touch('phone-iphone', 'iPhone 13'),
    touch('phone-small', 'iPhone SE')
  ],
  webServer: {
    command: `node tests/serve.js ${PORT}`,
    url: `http://localhost:${PORT}/`,
    reuseExistingServer: !process.env.CI
  }
});
