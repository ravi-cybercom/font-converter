# Font Converter

A small browser page that converts text between older non Unicode fonts and
Unicode, in both directions, for Gujarati and Hindi.

Pick the language tab and the font, paste text into the left box (old font) or
the right box (Unicode), and press the arrow for the direction you want. It
runs entirely in the browser, with no server.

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
| `fonts/` | Font files used to display the two boxes (they belong to their makers) |
| `tests/` | Automated checks |
| `docs/` | Notes on how the conversion rules work |
| `tools/` | Helper scripts |

## Tests

```
node tests/run-tests.js
```

## Adding a font

Create `js/fonts/<id>.js` with the same fields as the existing fonts (add
`"script": "devanagari"` and `"lang": "hi"` for a Hindi font), add a `<script>`
tag for it in `index.html` and its id to the language's list in `js/app.js`.
