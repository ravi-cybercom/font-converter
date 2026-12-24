# Font Converter

A small browser page that converts text between older non Unicode fonts and
Unicode, in both directions, for Gujarati and Hindi.

It knows 33 Gujarati fonts and 33 Hindi fonts. The most used ones (four Gujarati,
three Hindi) come first in the list, the others follow under Other Fonts.

Pick the language tab and the font, paste text into the left box (old font) or
the right box (Unicode), and press the arrow for the direction you want. It
runs entirely in the browser, with no server.

The **PDF file** tab reads the text out of a PDF typed in one of the old fonts,
page by page with the same line breaks, so it can be copied or sent straight to
the converter. The PDF is read in the browser with pdf.js (Apache 2.0, in
`vendor/pdfjs/`) and is never uploaded. A scanned PDF has no text to read.

## How it was built

The conversion engine, the page and the PDF reader were written for this
project. No code was taken from any other converter. The upper codes of the Shusha
table come from the MIT licensed krutiextract project (`docs/licenses/`). The other character
tables were worked out from the font files, from published lists of fonts that share a
layout, and from watching what a public
online converter returns, and the output was compared with it so that text
converts the same way. `docs/HOW-IT-WORKS.md` has the details and the evidence.

## Use it

Open `index.html` in a browser, or serve the folder with any static host
(GitHub Pages works as is). A font can be pre-selected with a link such as
`index.html#<font-id>`, and `index.html#hindi` opens the Hindi tab.

## Use the engine in code

```js
const conv = require('./js/converter.js');
const font = require('./js/fonts/<font-id>.js');
const legacy = conv.toLegacy(unicodeText, font);
const back = conv.toUnicode(legacy, font);
```

## Project layout

| Path | What it is |
|---|---|
| `index.html`, `css/`, `js/app.js` | The converter page |
| `js/converter.js` | Conversion engine (both directions) |
| `js/fonts/*.js` | Character tables and choices for each font |
| `js/pdf-tab.js` | The PDF file tab |
| `js/dropdown.js` | The font picker drawn over each font list |
| `vendor/pdfjs/` | pdf.js, used to read PDFs in the browser |
| `fonts/` | Font files used to display the two boxes (they belong to their makers) |
| `tests/` | Automated checks |
| `docs/` | Notes on how the conversion rules work |
| `tools/` | Helper scripts |

## Tests

```
node tests/run-tests.js
node tests/run-pdf-tests.mjs
```

## Adding a font

Create `js/fonts/<id>.js` with the same fields as the existing fonts (add
`"script": "devanagari"` and `"lang": "hi"` for a Hindi font), add a `<script>`
tag for it in `index.html` and its id to the language's list in `js/app.js`.

A font that shares the layout of one already here needs only a line in
`js/fonts/families.js` and its id in `js/app.js`.
