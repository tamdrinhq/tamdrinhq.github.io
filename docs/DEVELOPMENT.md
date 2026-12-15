# How it's made

<sub>Plain HTML, CSS and JavaScript. No framework, no build step. Packages are for tests only.</sub>

---

## The page

|  |  |
| :-- | :-- |
| **Code field** | Code characters drift like weather and wake near the pointer, lit in Canberra time-of-day colours. Our three principles hide in the grid. A click sends a pulse. |
| **Index** | Each project is a large name on a hairline. Hover to float its screenshot beside the list. Touch screens and narrow windows show it under the name. |
| **Screenshots** | Dimmed to the page's tones, in full colour when you look. |
| **Calm** | About 30 fps, paused when hidden, one still frame for reduced motion. |

## Add a project

1. Save a 1200 × 750 screenshot as `assets/<project>.jpg`.
2. Copy an `<li class="entry">` in `index.html` and update it. Newest first.
3. Add a row to the table in `README.md`.
4. Run the tests.

## Test

```powershell
npm install
npx playwright install chromium
npm test
```

Seven screen sizes, from a 1440 px desktop to an iPhone SE. GitHub runs them on every push.

<details>
<summary>What the tests check</summary>
<br>

- No errors, missing files or sideways scrolling
- Title, index and footer in order, never overlapping
- Every project complete, with a screenshot that exists
- Preview beside the list on desktop, in the list on touch
- All three principles at every size; still under reduced motion
- Tap sizes, keyboard order and accessibility (axe)
- The 404 page, a strict security policy, no custom domain

</details>

## Publish

**Settings → Pages →** Deploy from a branch, `main`, `/ (root)`. Pushes to `main` go live in a minute or two.

> [!IMPORTANT]
> No custom domain. It would move every project site, including `/back-our-schools-cbr/`.

> [!NOTE]
> Scripts live in `script.js` and styles in `styles.css`. The security policy blocks inline code, and the tests fail if any appears.

## Files

```text
index.html  404.html  styles.css  script.js
assets/     icons, screenshots, og.jpg
tests/      layout tests and a GitHub Pages–style server
docs/       this guide
```
