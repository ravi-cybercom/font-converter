// Run with: node tests/run-tests.js
// Checks the converter against outputs observed on the reference converter.
var path = require('path');
var conv = require('../js/converter.js');
var fonts = {
  'sulekh': require('../js/fonts/sulekh.js'),
  'bharti-gopika': require('../js/fonts/bharti-gopika.js'),
  'gopika-two': require('../js/fonts/gopika-two.js'),
  'shree-guj-768': require('../js/fonts/shree-guj-768.js'),
  'hi-sulekh': require('../js/fonts/hi-sulekh.js'),
  'hi-bharati-sangam-two': require('../js/fonts/hi-bharati-sangam-two.js'),
  'hi-shree-dev-0714': require('../js/fonts/hi-shree-dev-0714.js')
};
var fx = require(path.join(__dirname, 'fixtures.json'));
var fxHi = require(path.join(__dirname, 'fixtures-hi.json'));
['u2l', 'l2u', 'pairs', 'verify'].forEach(function (k) {
  Object.keys(fxHi[k]).forEach(function (id) { fx[k][id] = fxHi[k][id]; });
});
// The reference keeps ':' as a colon when converting back, so a visarga typed as ':' does not round-trip.
function colonBack(font, text) {
  if (font.u2lExtra && (font.u2lExtra['ઃ'] || font.u2lExtra['ः'])) return text.replace(/[ઃः]/g, ':');
  return text;
}
var pass = 0, fail = 0, verbose = process.argv.indexOf('-v') !== -1;

function check(label, got, want) {
  if (got === want) { pass++; return; }
  fail++;
  console.log('FAIL ' + label + '\n   want: ' + JSON.stringify(want) + '\n   got:  ' + JSON.stringify(got));
}

Object.keys(fonts).forEach(function (id) {
  var font = fonts[id];
  (fx.u2l[id] || []).forEach(function (pair) {
    check(id + ' U->L ' + pair[0], conv.toLegacy(pair[0], font), pair[1]);
    var back = colonBack(font, pair[0]);
    // and an explicit halant comes back with a zero-width non-joiner, as on the reference.
    check(id + ' L->U ' + pair[1], conv.toUnicode(pair[1], font).replace(/\u200C/g, ''), back);
  });
  (fx.l2u[id] || []).forEach(function (pair) {
    check(id + ' L->U ' + pair[0], conv.toUnicode(pair[0], font), pair[1]);
  });
  (fx.pairs[id] || []).forEach(function (pair) {
    check(id + ' code ' + pair[0], conv.toUnicode(pair[0], font), pair[1]);
  });
  (fx.verify && fx.verify[id] || []).forEach(function (t) {
    if (t.dir === 'u2l') check(id + ' verify U->L ' + t.input, conv.toLegacy(t.input, font), t.output);
    else check(id + ' verify L->U ' + t.input, conv.toUnicode(t.input, font), t.output);
  });
});

// Round trip: Unicode -> legacy -> Unicode gives the same text back.
function readCorpus(name) {
  return require('fs').readFileSync(path.join(__dirname, name), 'utf8').normalize('NFC').split(/[\s,.]+/).filter(Boolean);
}
var corpora = { gu: readCorpus('corpus.txt'), hi: readCorpus('corpus-hi.txt') };
Object.keys(fonts).forEach(function (id) {
  var font = fonts[id];
  corpora[font.lang === 'hi' ? 'hi' : 'gu'].forEach(function (w) {
    var back = conv.toUnicode(conv.toLegacy(w, font), font).replace(/\u200C/g, '');
    var want = colonBack(font, w);
    check(id + ' round trip ' + w, back, want);
  });
});

// Anusvara typed before the vowel sign (as in text copied from PDFs): શ + ં + ુ must give શું.
[['sulekh', '\u00d7\u00ef\u00e7', 'શું'], ['sulekh', '\u00c0\u00ef\u00e7', 'છું'], ['sulekh', '\u00c9\u00d2\u00ef\u00e7', 'થયું'],
 ['sulekh', '\u00be\u00c7\u00ef\u00e7\u00bb', 'ઘણુંક']].forEach(function (t) {
  check(t[0] + ' anusvara before vowel sign ' + t[2], conv.toUnicode(t[1], fonts[t[0]]), t[2]);
});

// Hindi Sulekh draws a space into its danda glyph, so the Unicode side gets a real
// space before । and ।। after a word, and To Font takes it out again.
[
  ['ãÕËâÒó', 'विधाय ।'],
  ['ÌÑâãÑóó', 'नमामि ।।'],
  ['RÍóó43óó', 'रूप ।।४३।।'],
  ['ÐâÓÈ óó', 'भारत ।।']
].forEach(function (t) {
  check('hi-sulekh danda space ' + t[1], conv.toUnicode(t[0], fonts['hi-sulekh']), t[1]);
});
check('hi-sulekh danda space back', conv.toLegacy('विधाय ।\nनमामि ।।', fonts['hi-sulekh']), 'ãÕËâÒó\nÌÑâãÑóó');
check('sulekh danda unchanged', conv.toUnicode('ÌÌó', fonts['sulekh']), 'નન।');

// Finding the font from the text: text made in each font from the sample
// corpus, 15 words at a time, is matched to that font among its language's fonts.
(function () {
  var fs = require('fs');
  var words = {
    gu: fs.readFileSync(__dirname + '/corpus.txt', 'utf8').split(/\s+/).filter(Boolean),
    hi: fs.readFileSync(__dirname + '/corpus-hi.txt', 'utf8').split(/\s+/).filter(Boolean)
  };
  Object.keys(fonts).forEach(function (id) {
    var f = fonts[id], lang = f.lang === 'hi' ? 'hi' : 'gu';
    var pool = Object.keys(fonts).filter(function (k) { return (fonts[k].lang === 'hi' ? 'hi' : 'gu') === lang; }).map(function (k) { return fonts[k]; });
    for (var i = 0; i + 15 <= words[lang].length; i += 15) {
      var legacyText = conv.toLegacy(words[lang].slice(i, i + 15).join(' '), f);
      var best = conv.detectFont(legacyText, pool);
      check('detect ' + id + ' words ' + i, best && best.font.id, id);
    }
  });
})();

console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
