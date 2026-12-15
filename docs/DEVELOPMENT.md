# How it's made

The front door for Tamdrin's public projects, served by GitHub Pages at <https://tamdrinhq.github.io/>. The logo and footer link to [tamdrin.com.au](https://tamdrin.com.au).

Plain HTML, CSS and JavaScript. No framework and no build step. The only packages are for the tests.

## The page

- **The code field.** A calm grid of code characters drifts like weather. Near the pointer the characters wake up, light in Canberra time-of-day colours and rewrite themselves, with the mint cursor riding along. Our three principles hide in the grid (simplicity, attention to detail, focus) and appear when the pointer finds them. A click or tap sends a pulse. It runs at about 30 frames a second, pauses when the tab is hidden, and draws one still frame for visitors who ask for reduced motion.
- **The index.** Each project is a large name on a hairline, with a label, a year and one line. With a mouse, hovering a name floats its screenshot beside the list. On touch screens and windows 1080 pixels wide or less, the screenshot sits under each name instead. Screenshots are dimmed to the page's tones and come into full colour when you look at them, so every project's own colours sit calmly on the page.

## Adding a project

1. Take a 1200 × 750 screenshot of the site (the top of the page at 1440 × 900 works well) and save it as `assets/<project>.jpg`.
2. In `index.html`, copy the `<li class="entry">` block and change the link, `data-preview`, the name, the label and year (for example `Civic, 2026`), the line, and the `src` of the image. Newest first.
3. Add a row for it to the table in `README.md`.
4. Run the tests.

## Files

```text
index.html            The page
404.html              "Nothing here." GitHub Pages serves it for unknown addresses
styles.css            Every style, in numbered sections
script.js             The index preview, and the code field
assets/               Icons, screenshots and the link preview (og.jpg)
docs/                 This guide
tests/site.spec.js    The layout tests
tests/serve.js        A small server that behaves like GitHub Pages, for the tests
playwright.config.js  The screen sizes the tests run at
.github/workflows/    Runs the tests on every push and pull request
```

## Tests

The tests open the page in Chrome at seven sizes: 1440, 1280 and 1000 pixel desktops, an iPad, a Pixel 7, an iPhone 13 and a small iPhone SE. They check that:

- it loads with no errors or missing files, and never scrolls sideways
- the title, index and footer sit in order without overlapping, and names stay inside the list
- every project has a name, label, line, link and a screenshot that exists
- with a mouse, the preview floats beside the list (never over it) and stays on screen; on touch screens each screenshot sits in the list and lights up in view
- the code field fills the screen, shows all three principles at every size and after a resize, and stays still with reduced motion
- links are big enough to tap, the keyboard order makes sense, and axe finds no serious accessibility problems
- the 404 page works from any address
- both pages keep a strict content security policy with no inline code, every local file they mention exists, and no custom domain is set

Run them:

```powershell
npm install
npx playwright install chromium
npm test
```

GitHub runs them on every push and pull request (see the Actions tab). If a test fails there, the report is attached to the run.

## Publishing

The repository must be **public** and named exactly `tamdrinhq.github.io`. In **Settings → Pages**, set **Source** to **Deploy from a branch**, branch `main`, folder `/ (root)`. Each push to `main` goes live within a minute or two.

> [!IMPORTANT]
> Don't add a custom domain here. It would move every project site (such as `/back-our-schools-cbr/`) to that domain too.

## Security

`index.html` and `404.html` set a strict Content Security Policy in a `<meta>` tag, because GitHub Pages can't send headers. Keep scripts in `script.js` and styles in `styles.css`: inline `<script>` code and `style="…"` attributes are blocked on the live site, and the tests fail if any appear.
