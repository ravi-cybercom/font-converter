// Reads the sample PDFs in tests/pdf with the PDF tab's code and checks the text,
// the line breaks and the font that was found. Run: node tests/run-pdf-tests.mjs
import fs from 'fs';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
globalThis.document = { baseURI: pathToFileURL(root + '/').href };
const P = require(root + '/js/pdf-tab.js');
const conv = require(root + '/js/converter.js');
const font = id => require(root + '/js/fonts/' + id + '.js');

const cases = [
  { file: 'sulekh-test.pdf', font: 'sulekh', pages: 2, expect: 'પરમ સુખના મૂળ જેવા અપાર મુનિઓના મંડળો\nતેમની આગળ બેઠા હતા.\n\nઅને શ્રીનરનારાયણ ભગવાનના મુખકમળથી\nસારભૂત કથાઓ સાંભળતા હતા. ૧૨૩', page: 0 },
  { file: 'sulekh-with-english.pdf', font: 'sulekh', pages: 1, expect: 'પરમ સુખના મૂળ જેવા અપાર મુનિઓના મંડળો\nતેમની આગળ બેઠા હતા.\n\nઅને શ્રીનરનારાયણ ભગવાનના મુખકમળથી\nસારભૂત કથાઓ સાંભળતા હતા. ૧૨૩\nEnglish line 2024' },
  { file: 'verse-numbers-drawn-last.pdf', font: 'hi-sulekh', pages: 1, expect: 'प्रथम हि मूल से कहन लागे, श्रीहरि चरनकमल अनुरागे ।।\nउत्तरदिश रहे गिरिहि अनूपा, हिमाचल हि नाम महारूपा ।।०५।।\nगुफा सुंदर तामहिं शोभे, सदन सम देखत हि मन लोभे ।।\nतामहिं मनि दीपकहि समाना, प्रकाश जुत अनोपम नाना ।।०६।।' },
  { file: 'gopika-two.pdf', font: 'gopika-two', pages: 1, expect: 'પરમ સુખના મૂળ જેવા\nકૃષ્ણ ભગવાન ગોપીઓ સાથે' }
];

let pass = 0, fail = 0;
for (const c of cases) {
  const res = await P.readPdf(new Uint8Array(fs.readFileSync(root + '/tests/pdf/' + c.file)));
  const id = P.guessFont(res.fonts);
  let out = P.convertMarked(res.marked, font(id || c.font), conv);
  if (c.page === 0) out = out.split('\n\n').slice(0, 2).join('\n\n');
  const ok = id === c.font && res.pages === c.pages && out === c.expect;
  if (ok) pass++; else { fail++; console.log('FAIL', c.file, id, res.pages, JSON.stringify(out)); }
}
// The verse marks get one space before them on every line, whatever the PDF's spacing.
const dandaCases = [
  ['गन लेके साथ।।', null, 'गन लेके साथ ।।'],
  ['दिव्य रूप।।४३।।', null, 'दिव्य रूप ।।४३।।'],
  ['करुनानिकेत ।।', null, 'करुनानिकेत ।।'],
  ['एक। दो', null, 'एक। दो'],
  ['ÐâÓÈóó\nÐâÓÈóó43óó', 'hi-sulekh', 'ÐâÓÈ óó\nÐâÓÈ óó43óó'],
  ['\uE000रूप\uE001\uE000।।\uE001', null, '\uE000रूप \uE001\uE000।।\uE001']
];
for (const [inp, id, want] of dandaCases) {
  const got = P.spaceDandas(inp, id);
  if (got === want) pass++; else { fail++; console.log('FAIL danda', JSON.stringify(inp), JSON.stringify(got)); }
}
console.log(pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
