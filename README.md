# Gujarati Font Converter

Converts non Unicode Gujarati fonts like **Sulekh**, **Bharti Gopika (Bhasha Bharti)**
and **Shree Guj 768 (Shree Lipi)** into Gujarati Unicode text, and Unicode back
into those fonts.

Select the font, paste the non Unicode text into the left box or Unicode text
into the right box, and press the arrow for the direction you want.

* Runs entirely in the browser: no server, no character limit, no attempt limit.
* Output matches pramukhfontconverter.com for all three fonts on the texts it was
  checked with (see `docs/HOW-IT-WORKS.md`).

## Use it

Open `index.html` in a browser, or serve the folder with any static host
(GitHub Pages works as is). A font can be pre-selected with a link such as
`index.html#shree-guj-768`.

Fonts are not included. If the legacy font is installed, the left box uses it;
otherwise you can load your own font file on the page to preview the text.

## Use the engine in code

```js
const conv = require('./js/converter.js');
const shree = require('./js/fonts/shree-guj-768.js');
conv.toLegacy('ગુજરાત', shree);  // 'NySfps'
conv.toUnicode('NySfps', shree); // 'ગુજરાત'
```

## Project layout

| Path | What it is |
|---|---|
| `index.html`, `css/`, `js/app.js` | The converter page |
| `js/converter.js` | Conversion engine (both directions) |
| `js/fonts/*.js` | Character tables and choices for each font |
| `tests/` | Checks against the reference converter's observed output |
| `docs/HOW-IT-WORKS.md` | How the logic was found, and the rules |
| `docs/research/` | Raw probe inputs and outputs from the reference |
| `tools/align.py` | Helper used to line up probe output |

## Tests

```
node tests/run-tests.js
```

## Adding a font

Create `js/fonts/<id>.js` with the same fields as the existing fonts, add a
`<script>` tag for it in `index.html` and its id to `order` in `js/app.js`.
