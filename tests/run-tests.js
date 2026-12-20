// Run with: node tests/run-tests.js
// Checks the converter against outputs observed on the reference converter.
var path = require('path');
var conv = require('../js/converter.js');
var fonts = {
  'sulekh': require('../js/fonts/sulekh.js'),
  'bharti-gopika': require('../js/fonts/bharti-gopika.js'),
  'shree-guj-768': require('../js/fonts/shree-guj-768.js')
};
var fx = require(path.join(__dirname, 'fixtures.json'));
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
    // The reference keeps ':' as a colon when converting back, so ઃ does not round-trip.
    var back = font.u2lExtra && font.u2lExtra['ઃ'] ? pair[0].replace(/ઃ/g, ':') : pair[0];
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
var corpus = require('fs').readFileSync(path.join(__dirname, 'corpus.txt'), 'utf8').split(/[\s,.]+/).filter(Boolean);
Object.keys(fonts).forEach(function (id) {
  var font = fonts[id];
  corpus.forEach(function (w) {
    var back = conv.toUnicode(conv.toLegacy(w, font), font).replace(/\u200C/g, '');
    var want = font.u2lExtra && font.u2lExtra['ઃ'] ? w.replace(/ઃ/g, ':') : w;
    check(id + ' round trip ' + w, back, want);
  });
});

console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
