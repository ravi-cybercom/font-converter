// Reads the sample PDFs in tests/pdf with the PDF tab's code and checks the text,
// the line breaks (a paragraph's wrapped lines join into one) and the font that was found. Run: node tests/run-pdf-tests.mjs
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
// As on the page: the PDF tab checks line ends on converted text.
const allFonts = {};
for (const id of ['sulekh', 'hi-sulekh', 'bharti-gopika', 'gopika-two', 'shree-guj-768', 'hi-bharati-sangam-two', 'hi-shree-dev-0714']) allFonts[id] = font(id);
P.setConverter(conv, allFonts);


const cases = [
  { file: 'sulekh-test.pdf', font: 'sulekh', pages: 2, expect: 'પરમ સુખના મૂળ જેવા અપાર મુનિઓના મંડળો તેમની આગળ બેઠા હતા.\n\nઅને શ્રીનરનારાયણ ભગવાનના મુખકમળથી સારભૂત કથાઓ સાંભળતા હતા. ૧૨૩', page: 0 },
  { file: 'sulekh-with-english.pdf', font: 'sulekh', pages: 1, expect: 'પરમ સુખના મૂળ જેવા અપાર મુનિઓના મંડળો તેમની આગળ બેઠા હતા.\n\nઅને શ્રીનરનારાયણ ભગવાનના મુખકમળથી સારભૂત કથાઓ સાંભળતા હતા. ૧૨૩\nEnglish line 2024' },
  { file: 'verse-numbers-drawn-last.pdf', font: 'hi-sulekh', pages: 1, expect: 'प्रथम हि मूल से कहन लागे, श्रीहरि चरनकमल अनुरागे ।।\nउत्तरदिश रहे गिरिहि अनूपा, हिमाचल हि नाम महारूपा ।।०५।।\nगुफा सुंदर तामहिं शोभे, सदन सम देखत हि मन लोभे ।।\nतामहिं मनि दीपकहि समाना, प्रकाश जुत अनोपम नाना ।।०६।।' },
  { file: 'paragraphs.pdf', font: 'sulekh', pages: 1, expect: 'સવારે ગામના લોકો મંદિરે ભેગા થયા અને સૌએ સાથે મળીને પ્રાર્થના કરી. પછી બાળકોએ સુંદર ગીતો ગાયાં અને વડીલોએ તેમને મીઠાઈ વહેંચી. આખો દિવસ આનંદમાં પસાર થયો.\nબપોરે વરસાદ શરૂ થયો, તેથી બધા ઘરમાં બેસીને વાતો કરવા લાગ્યા. કોઈએ જૂની વાર્તાઓ કહી, તો કોઈએ નવા સમાચાર સંભળાવ્યા.\nસાંજે આકાશ સાફ થયું અને સૌ ફરી બહાર નીકળ્યા.' },
  { file: 'couplets.pdf', font: 'sulekh', pages: 1, expect: 'ચોપાઈ :\nસવારે ગામ જાગે સૌ ભેળા, મંદિર ભણી ચાલે સૌ મેળા;\nબાળક ગાયે મીઠાં ગીતો, વડીલ આપે સુંદર રીતો...૧\nબપોરે વરસાદ વરસે ભારી, ઘરમાં બેઠા સૌ નરનારી;\nવાતો કરતાં દિવસ વીત્યો, સાંજે સૌએ આનંદ જીત્યો...૨' },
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
// Couplet lines keep their breaks even when the PDF has codes that draw nothing
// after the ; or the verse number (Gopika Two's _ here).
{
  const toU = s => conv.toUnicode(s, allFonts['gopika-two']);
  const got = P.joinWrapped('…t÷t;_\uE002[tu…tE...11_\uE002y', 'gopika-two', toU);
  if (got === '…t÷t;_\n[tu…tE...11_\ny') pass++; else { fail++; console.log('FAIL stray code', JSON.stringify(got)); }
}
for (const [inp, id, want] of dandaCases) {
  const got = P.spaceDandas(inp, id);
  if (got === want) pass++; else { fail++; console.log('FAIL danda', JSON.stringify(inp), JSON.stringify(got)); }
}
// Font names in a PDF point to the right converter font.
for (const [name, want] of [
  ['LMG-Arun,Bold', 'lmg-arun'], ['LMG-Rupen', 'lmg-rupen'], ['TERAFONT-VARUN', 'terafont-varun'], ['TERAFONT-AAKASH', 'terafont-akash'],
  ['Harikrishna', 'harikrishna'], ['HARI', 'hari'], ['Nilkanth-Bold', 'nilkanth'], ['Nil', 'nil'], ['KAP127', 'kap-127'], ['EKLG-13B', 'eklg-13b'],
  ['Gopika', 'gopika'], ['Gopika-Bold', 'gopika'], ['GopikaTwo', 'gopika-two'], ['B Bharati GopikaTwo', 'gopika-two'], ['TitleTwo', 'title-two'], ['AlokTwo', 'sms-alok-two'],
  ['GopikaThreeBold', 'bharti-gopika'], ['BhartiGopika', 'bharti-gopika'], ['Guj_Regular_Bold_SULEKH', 'sulekh'], ['Hin_Devnagri_Bold_SULEKH', 'hi-sulekh'],
  ['Shree-Guj-0768', 'shree-guj-768'], ['KrutiDev010', 'hi-kruti-dev-010'], ['Kruti Dev 020 Bold', 'hi-kruti-dev-020'], ['KrutiDev016', 'hi-kruti-dev-010'], ['DevLys010', 'hi-devlys-010'],
  ['Walkman-Chanakya-905', 'hi-walkman-chanakya'], ['Chanakya', 'hi-chanakya'], ['HTChanakya', null], ['DV-TTSurekh-Normal', 'hi-dv-tt-surekh'], ['DVBW-TTYogeshEN-Bold', 'hi-dvb-tt-yogesh-en'],
  ['SHREE-DEV-0709', 'hi-shree-dev-0709'], ['Shree-Dev7-0712', 'hi-shree-dev7-0712'], ['SHREE-DEV-0714', 'hi-shree-dev-0714'], ['Shusha02', 'hi-shusha-02'], ['Shusha', 'hi-shusha'], ['Shivaji01', 'hi-shivaji-01'], ['Agra', 'hi-agra'],
  ['Arial', null], ['Nilgiri', null], ['Fancyful', null]
]) {
  const got = P.fontFor(name);
  if (got === want) pass++; else { fail++; console.log('FAIL font name ' + name + ': want ' + want + ', got ' + got); }
}
console.log(pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
