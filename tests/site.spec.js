// Layout and behaviour tests for tamdrinhq.github.io.
// Every test runs at every size in playwright.config.js: desktop, tablet and phones.
const { test, expect } = require('@playwright/test');
const AxeBuilder = require('@axe-core/playwright').default;
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const PRINCIPLES = 3; // simplicity, attention to detail, focus

// Screens with a mouse and room beside the list get the floating preview
const hasFloatingPreview = (page, testInfo) =>
  !testInfo.project.use.hasTouch && page.viewportSize().width > 1080;

// Collect anything that goes wrong while the page loads
async function open(page, url = '/') {
  const problems = [];
  // Cloudflare Web Analytics: answer its beacon locally, so tests never touch the real one
  await page.route('https://static.cloudflareinsights.com/**', (r) => r.fulfill({ contentType: 'text/javascript', body: '' }));
  await page.route('https://cloudflareinsights.com/**', (r) => r.fulfill({ status: 204 }));
  page.on('pageerror', (e) => problems.push(`script error: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') problems.push(`console: ${m.text()}`); });
  page.on('requestfailed', (r) => problems.push(`failed: ${r.url()}`));
  page.on('response', (r) => { if (r.status() >= 400 && !r.url().endsWith('/no-such-page')) problems.push(`${r.status()}: ${r.url()}`); });
  const response = await page.goto(url);
  await page.waitForLoadState('load');
  // Measure the settled layout, after the entrance animation
  await page.evaluate(() => Promise.all(document.getAnimations()
    .filter((a) => a.effect.getTiming().iterations !== Infinity) // not the blinking cursor
    .map((a) => a.finished.catch(() => {}))));
  return { response, problems };
}

const box = (locator) => locator.boundingBox();

test.describe('home page', () => {
  test('loads with no errors, missing files or blocked resources', async ({ page }) => {
    const { response, problems } = await open(page);
    expect(response.status()).toBe(200);
    await page.waitForTimeout(500);
    expect(problems).toEqual([]);
  });

  test('never scrolls sideways', async ({ page }) => {
    await open(page);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });

  test('says what it is, and credits only Tamdrin', async ({ page }) => {
    await open(page);
    await expect(page).toHaveTitle('Tamdrin · Open work');
    await expect(page.locator('h1')).toHaveText('Open work.');
    await expect(page.locator('.lead')).toHaveText('Public projects by Tamdrin.');
    const year = String(new Date().getFullYear());
    await expect(page.locator('.footer')).toContainText(`© ${year} Tamdrin`);
    await expect(page.locator('.footer')).not.toContainText('Canberra');
  });

  test('the logo is visible and links to tamdrin.com.au', async ({ page }) => {
    await open(page);
    const logo = page.locator('.logo');
    await expect(logo).toBeVisible();
    await expect(logo).toHaveAttribute('href', 'https://tamdrin.com.au');
    const b = await box(logo);
    expect(b.x).toBeGreaterThanOrEqual(0);
    expect(b.x + b.width).toBeLessThanOrEqual(page.viewportSize().width);
  });

  test('the footer links to tamdrin.com.au and GitHub', async ({ page }) => {
    await open(page);
    await expect(page.locator('.footer a[href="https://tamdrin.com.au"]')).toBeVisible();
    await expect(page.locator('.footer a[href="https://github.com/tamdrinhq"]')).toBeVisible();
  });
});

test.describe('the index', () => {
  test('every project has a name, a label, a line, a link and a screenshot that exists', async ({ page }) => {
    await open(page);
    const entries = page.locator('.entry');
    const count = await entries.count();
    expect(count).toBeGreaterThan(0);
    for (let i = 0; i < count; i++) {
      const e = entries.nth(i);
      await expect(e.locator('.entry__name')).not.toBeEmpty();
      await expect(e.locator('.entry__meta')).toHaveText(/^[A-Z][\w ]+, \d{4}$/);
      await expect(e.locator('.entry__text')).not.toBeEmpty();
      const link = e.locator('.entry__link');
      await expect(link).toHaveAttribute('href', /^https:\/\//);
      const preview = await link.getAttribute('data-preview');
      expect(fs.existsSync(path.join(ROOT, preview)), `${preview} exists`).toBe(true);
      expect(await e.locator('.entry__thumb img').getAttribute('src')).toBe(preview);
    }
  });

  test('the title, the index and the footer sit in order without overlapping', async ({ page }) => {
    await open(page);
    const hero = await box(page.locator('.hero'));
    const list = await box(page.locator('.index'));
    const footer = await box(page.locator('.footer'));
    expect(hero.y + hero.height).toBeLessThanOrEqual(list.y);
    expect(list.y + list.height).toBeLessThanOrEqual(footer.y);
    const width = page.viewportSize().width;
    for (const b of [hero, list, footer]) {
      expect(b.x).toBeGreaterThanOrEqual(0);
      expect(b.x + b.width).toBeLessThanOrEqual(width + 0.5);
    }
  });

  test('project names never run outside the list', async ({ page }) => {
    await open(page);
    const list = await box(page.locator('.index'));
    for (const name of await page.locator('.entry__name').all()) {
      const b = await box(name);
      expect(b.x + b.width).toBeLessThanOrEqual(list.x + list.width + 0.5);
    }
  });

  test('links are big enough to tap', async ({ page }) => {
    await open(page);
    for (const link of await page.locator('.entry__link').all()) {
      expect((await box(link)).height).toBeGreaterThanOrEqual(44);
    }
    for (const link of await page.locator('.logo, .footer a').all()) {
      expect((await box(link)).height).toBeGreaterThanOrEqual(24);
    }
  });

  test('with a mouse: hovering a project floats its screenshot beside the list, in colour', async ({ page }, testInfo) => {
    test.skip(!hasFloatingPreview(page, testInfo), 'touch screens and narrow windows show screenshots in the list instead');
    await open(page);
    await expect(page.locator('.entry__thumb').first()).toBeHidden();
    const preview = page.locator('#preview');
    await expect(preview).not.toBeVisible();

    const link = page.locator('.entry__link').first();
    await link.hover();
    await expect(preview).toBeVisible();
    await expect(preview).toHaveClass(/is-lit/);
    await expect(page.locator('#previewImg')).toHaveAttribute('src', await link.getAttribute('data-preview'));
    await expect.poll(() => page.locator('#previewImg').evaluate((img) => img.complete && img.naturalWidth)).toBeGreaterThan(0);
    await page.waitForTimeout(600); // let it glide into place

    const list = await box(page.locator('.index'));
    const p = await box(preview);
    const vp = page.viewportSize();
    expect(p.x).toBeGreaterThanOrEqual(list.x + list.width); // beside the list, never over it
    expect(p.x + p.width).toBeLessThanOrEqual(vp.width);
    expect(p.y).toBeGreaterThanOrEqual(0);
    expect(p.y + p.height).toBeLessThanOrEqual(vp.height);

    await page.mouse.move(5, 5);
    await expect(preview).not.toBeVisible();
  });

  test('on touch screens and narrow windows: each screenshot sits under its project and lights up in view', async ({ page }, testInfo) => {
    test.skip(hasFloatingPreview(page, testInfo), 'desktop shows a floating preview instead');
    await open(page);
    await expect(page.locator('#preview')).toBeHidden();
    const list = await box(page.locator('.index'));
    for (const thumb of await page.locator('.entry__thumb').all()) {
      await thumb.scrollIntoViewIfNeeded();
      await expect(thumb).toBeVisible();
      await expect.poll(() => thumb.locator('img').evaluate((img) => img.complete && img.naturalWidth)).toBeGreaterThan(0);
      // Scroll it to the middle of the screen: it comes into colour
      await thumb.evaluate((el) => el.scrollIntoView({ block: 'center' }));
      await expect(thumb).toHaveClass(/is-lit/);
      const b = await box(thumb);
      expect(b.x).toBeGreaterThanOrEqual(list.x - 0.5);
      expect(b.x + b.width).toBeLessThanOrEqual(list.x + list.width + 0.5);
    }
  });
});

test.describe('the code field', () => {
  test('fills the screen behind the content and is hidden from screen readers', async ({ page }) => {
    await open(page);
    const field = page.locator('#field');
    await expect(field).toHaveAttribute('aria-hidden', 'true');
    const b = await box(field);
    const vp = page.viewportSize();
    expect(Math.round(b.width)).toBe(vp.width);
    expect(Math.round(b.height)).toBe(vp.height);
    expect(await field.evaluate((el) => getComputedStyle(el).zIndex)).toBe('-2');
  });

  test('shows all three principles, and draws something', async ({ page }) => {
    await open(page);
    await expect(page.locator('#field')).toHaveAttribute('data-principles', String(PRINCIPLES));
    await page.waitForTimeout(300);
    const distinct = await page.locator('#field').evaluate((c) => {
      const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, seen = new Set();
      for (let i = 0; i < d.length; i += 4 * 97) seen.add(d[i] + ',' + d[i + 1] + ',' + d[i + 2]);
      return seen.size;
    });
    expect(distinct).toBeGreaterThan(5);
  });

  test('keeps all three principles after the window is resized', async ({ page }) => {
    await open(page);
    const vp = page.viewportSize();
    await page.setViewportSize({ width: Math.max(320, Math.round(vp.width * 0.7)), height: vp.height });
    await page.waitForTimeout(400);
    await expect(page.locator('#field')).toHaveAttribute('data-principles', String(PRINCIPLES));
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });

  test('with reduced motion: draws one still frame and nothing moves', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await open(page);
    await expect(page.locator('#field')).toHaveAttribute('data-principles', String(PRINCIPLES));
    const snap = () => page.locator('#field').evaluate((c) => c.toDataURL().length + ':' + c.toDataURL().slice(-200));
    const first = await snap();
    await page.waitForTimeout(700);
    expect(await snap()).toBe(first);
    expect(await page.locator('.hero').evaluate((el) => getComputedStyle(el).animationName)).toBe('none');
  });
});

test.describe('accessibility', () => {
  test('has no serious or critical problems (axe)', async ({ page }) => {
    await open(page);
    await page.waitForTimeout(900); // let the entrance animation finish
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
    const serious = results.violations
      .filter((v) => ['serious', 'critical'].includes(v.impact))
      .map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);
    expect(serious).toEqual([]);
  });

  test('can be used with the keyboard', async ({ page }, testInfo) => {
    test.skip(testInfo.project.use.hasTouch, 'keyboard check runs on desktop sizes');
    await open(page);
    await page.keyboard.press('Tab');
    await expect(page.locator('.skip')).toBeFocused();
    await expect(page.locator('.skip')).toBeInViewport();
    await page.keyboard.press('Tab');
    await expect(page.locator('.logo')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.locator('.entry__link').first()).toBeFocused();
  });
});

test.describe('404 page', () => {
  test('unknown addresses get a styled "Nothing here." with a way home', async ({ page }) => {
    const { response, problems } = await open(page, '/some/deep/no-such-page');
    expect(response.status()).toBe(404);
    await expect(page.locator('h1')).toHaveText('Nothing here.');
    await expect(page.locator('.lead a[href="/"]')).toBeVisible();
    // Its styles and script load from absolute paths, even from deep addresses
    expect(await page.locator('h1').evaluate((el) => getComputedStyle(el).fontFamily)).toMatch(/mono/i);
    await page.waitForTimeout(300);
    // The browser logs the page's own 404; every other file must load
    expect(problems.filter((p) => !/status of 404/.test(p))).toEqual([]);
  });
});

test.describe('files and security (checked once)', () => {
  test.beforeEach(() => test.skip(test.info().project.name !== 'desktop-1440', 'file checks only need one run'));

  for (const file of ['index.html', '404.html']) {
    test(`${file}: strict content security policy, no inline code or styles`, () => {
      const html = fs.readFileSync(path.join(ROOT, file), 'utf8');
      expect(html).toMatch(/http-equiv="Content-Security-Policy" content="default-src 'self'/);
      expect(html).not.toMatch(/<script(?![^>]*\bsrc=)[^>]*>/); // every script is a file
      expect(html).not.toMatch(/\sstyle="/);
      expect(html).not.toMatch(/\son[a-z]+="/); // no inline event handlers
    });

    test(`${file}: every local file it refers to exists`, () => {
      const html = fs.readFileSync(path.join(ROOT, file), 'utf8');
      const refs = [...html.matchAll(/(?:src|href|data-preview)="([^"#]+)"/g)].map((m) => m[1])
        .filter((r) => !/^(https?:|mailto:)/.test(r) && r !== '/');
      expect(refs.length).toBeGreaterThan(0);
      for (const r of refs) expect(fs.existsSync(path.join(ROOT, r.replace(/^\//, ''))), r).toBe(true);
    });
  }

  test('Cloudflare Web Analytics is on both pages, and the security policy allows it', () => {
    for (const file of ['index.html', '404.html']) {
      const html = fs.readFileSync(path.join(ROOT, file), 'utf8');
      expect(html, file).toContain("src='https://static.cloudflareinsights.com/beacon.min.js'");
      expect(html, file).toContain('"token": "2aa5c3ee9d55433caf493deb6d70a606"');
      expect(html, file).toMatch(/script-src 'self' https:\/\/static\.cloudflareinsights\.com;/);
      expect(html, file).toMatch(/connect-src 'self' https:\/\/cloudflareinsights\.com;/);
    }
  });

  test('link previews: title, description, canonical and an image that exists', () => {
    const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
    expect(html).toMatch(/<link rel="canonical" href="https:\/\/tamdrinhq\.github\.io\/">/);
    expect(html).toMatch(/<meta name="description" content="[^"]{20,}">/);
    const og = html.match(/property="og:image" content="https:\/\/tamdrinhq\.github\.io\/([^"]+)"/);
    expect(og).not.toBeNull();
    expect(fs.existsSync(path.join(ROOT, og[1]))).toBe(true);
  });

  test('no custom domain is set (it would move the project sites)', () => {
    expect(fs.existsSync(path.join(ROOT, 'CNAME'))).toBe(false);
  });
});
