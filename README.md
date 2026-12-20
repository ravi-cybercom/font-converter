# Gujarati and Hindi Font Converter

Converts non Unicode fonts into Unicode text, and Unicode back into those fonts:

* **Gujarati** tab: Sulekh, Bharti Gopika and Gopika Two (Bhasha Bharti), Shree Guj 768 (Shree Lipi)
* **Hindi** tab: Sulekh, B Bharati Sangam Two (Bhasha Bharti), Shree Dev 0714 version 1 (Shree Lipi)

Pick the language tab and the font, paste the non Unicode text into the left box
or Unicode text into the right box, and press the arrow for the direction you want.

* Runs entirely in the browser: no server, no character limit, no attempt limit.
* Output matches pramukhfontconverter.com for all six fonts on the texts it was
  checked with (see `docs/HOW-IT-WORKS.md` for the one deliberate difference).

## Use it

Open `index.html` in a browser, or serve the folder with any static host
(GitHub Pages works as is). A font can be pre-selected with a link such as
`index.html#shree-guj-768` or `index.html#hi-shree-dev-0714`, and
`index.html#hindi` opens the Hindi tab.

The left box shows Sulekh, Bharti Gopika, Gopika Two and Hindi Sulekh text in those fonts,
loaded from `fonts/` (the font files belong to their makers, Sulekh Softwares and
Oasis Systems). For the other fonts, the left box uses the font if it is
installed, or you can load your own font file on the page to preview the text.

## Use the engine in code

```js
const conv = require('./js/converter.js');
const shree = require('./js/fonts/shree-guj-768.js');
conv.toLegacy('ગુજરાત', shree);  // 'NySfps'
conv.toUnicode('NySfps', shree); // 'ગુજરાત'

const shreeDev = require('./js/fonts/hi-shree-dev-0714.js');
conv.toLegacy('भारत', shreeDev);  // '^maV'
```

## Project layout

| Path | What it is |
|---|---|
| `index.html`, `css/`, `js/app.js` | The converter page |
| `js/converter.js` | Conversion engine (both directions) |
| `js/fonts/*.js` | Character tables and choices for each font |
| `tests/` | Checks against the reference converter's observed output |
| `fonts/` | Sulekh, Bharti Gopika, Gopika Two and Hindi Sulekh font files for the left box, and a Gujarati and Hindi Unicode font (Bhujmandir Hari) for the right box |
| `docs/HOW-IT-WORKS.md` | How the logic was found, and the rules |
| `docs/research/` | Raw probe inputs and outputs from the reference (`hindi/` for the Hindi fonts) |
| `tools/align.py` | Helper used to line up probe output |
| `tools/write-font.py` | Writes a `js/fonts/*.js` file from a JSON font description |

## Tests

```
node tests/run-tests.js
```

## Adding a font

Create `js/fonts/<id>.js` with the same fields as the existing fonts (add
`"script": "devanagari"` and `"lang": "hi"` for a Hindi font), add a `<script>`
tag for it in `index.html` and its id to the language's list in `js/app.js`.
