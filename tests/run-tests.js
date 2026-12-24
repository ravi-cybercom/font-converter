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
// Fonts read from their drawn glyphs, and the fonts that share their layouts.
['lmg-arun', 'terafont-varun', 'terafont-kinnari', 'harikrishna', 'gopika', 'kap-127', 'eklg-13b',
 'hi-kruti-dev-010', 'hi-chanakya', 'hi-walkman-chanakya', 'hi-dv-tt-surekh', 'hi-shusha'].forEach(function (id) {
  fonts[id] = require('../js/fonts/' + id + '.js');
});
var families = require('../js/fonts/families.js');
Object.keys(families).forEach(function (id) { fonts[id] = families[id]; });
var fx = require(path.join(__dirname, 'fixtures.json'));
var fxHi = require(path.join(__dirname, 'fixtures-hi.json'));
['u2l', 'l2u', 'pairs', 'verify'].forEach(function (k) {
  Object.keys(fxHi[k]).forEach(function (id) { fx[k][id] = fxHi[k][id]; });
});
// Three reference outputs are not followed, because the drawn font shows they are wrong:
// Sulekh and Shree draw ‘ for the " key, so \"ખરું\" would print as ‘ખરું‘, and the
// Sangam Two code Ù is drawn as द्घ, not द्ध.
var BETTER = {
  'sulekh': [['\"¼rï\"', '“¼rï”']], 'shree-guj-768': [['\"M{„\"', '\"\"M{„\'\'']], 'hi-bharati-sangam-two': [['मद्ध', 'मद्घ']]
};
function better(id, got, want) {
  (BETTER[id] || []).forEach(function (b) { if (got !== want && want.indexOf(b[0]) !== -1) want = want.replace(b[0], b[1]); });
  return want;
}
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
    var got = conv.toUnicode(pair[0], font);
    check(id + ' code ' + pair[0], got, better(id, got, pair[1]));
  });
  (fx.verify && fx.verify[id] || []).forEach(function (t) {
    if (t.dir === 'u2l') { var leg = conv.toLegacy(t.input, font); check(id + ' verify U->L ' + t.input, leg, better(id, leg, t.output)); }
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
    if (id === 'eklg-13b' && /ઇ(?!ં)/.test(w)) return; // the font file has no ઇ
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
  var MAIN = ['sulekh', 'bharti-gopika', 'gopika-two', 'shree-guj-768', 'hi-sulekh', 'hi-bharati-sangam-two', 'hi-shree-dev-0714'];
  MAIN.forEach(function (id) {
    var f = fonts[id], lang = f.lang === 'hi' ? 'hi' : 'gu';
    var pool = MAIN.filter(function (k) { return (fonts[k].lang === 'hi' ? 'hi' : 'gu') === lang; }).map(function (k) { return fonts[k]; });
    for (var i = 0; i + 15 <= words[lang].length; i += 15) {
      var legacyText = conv.toLegacy(words[lang].slice(i, i + 15).join(' '), f);
      var best = conv.detectFont(legacyText, pool);
      check('detect ' + id + ' words ' + i, best && best.font.id, id);
    }
  });

  // Among all fonts of a language: the choice may be 'not sure' (null), never a wrong
  // text, and the font already picked must stay when it is the right one.
  ['gu', 'hi'].forEach(function (lang) {
  var gu = Object.keys(fonts).filter(function (k) { return (fonts[k].lang === 'hi') === (lang === 'hi'); });
  var firstMain = lang === 'hi' ? 'hi-sulekh' : 'sulekh', secondMain = lang === 'hi' ? 'hi-shree-dev-0714' : 'bharti-gopika';
  var main = gu.filter(function (k) { return MAIN.indexOf(k) !== -1; }).map(function (k) { return fonts[k]; });
  var more = gu.filter(function (k) { return MAIN.indexOf(k) === -1; }).map(function (k) { return fonts[k]; });
  var found = 0, tries = 0;
  gu.forEach(function (id) {
    var f = fonts[id];
    for (var i = 0; i + 15 <= words[lang].length; i += 15) {
      var t = conv.toLegacy(words[lang].slice(i, i + 15).join(' '), f), want = conv.toUnicode(t, f);
      var other = fonts[id === firstMain ? secondMain : firstMain];
      var c = conv.chooseFont(t, main, more, other);
      tries++;
      if (c) { found++; check('choose ' + id + ' words ' + i, conv.toUnicode(t, c), want); }
      check('keep ' + id + ' words ' + i, conv.chooseFont(t, main, more, f), null);
    }
  });
  check('choose finds most samples ' + lang, found / tries > 0.6, true);
  console.log('font found for ' + found + ' of ' + tries + ' samples (' + lang + '), the rest left as picked');
  });
})();

// Text typed by hand from the drawn glyph charts, not made with toLegacy.
[
  ['lmg-arun', 'U]HZFT', 'ગુજરાત'], ['lmg-arun', 'WD"', 'ધર્મ'], ['lmg-arun', 'lSDT', 'કિમત'], ['lmg-arun', 'zL', 'શ્રી'],
  ['terafont-varun', ';MU\\NGFD]', 'સોગંદનામુ'], ['terafont-varun', 'NXF"J[,', 'દર્શાવેલ'], ['terafont-varun', 'lD<ST', 'મિલ્કત'],
  ['terafont-kinnari', '8=[G', 'ટ્રેન'], ['terafont-kinnari', 'SFI"', 'કાર્ય'],
  ['harikrishna', 'gjrit', 'ગજરાત'], ['harikrishna', 'g&jrit', 'ગુજરાત'], ['harikrishna', '(vWin', 'વિદ્રાન'], ['harikrishna', 'Fm<', 'ધર્મ'], ['harikrishna', '(k\\k[T', 'ક્રિકેટ'],
  ['kap-127', 'U]HZFT', 'ગુજરાત'], ['kap-127', 'WD"', 'ધર્મ'], ['kap-127', '7FG', 'જ્ઞાન'],
  ['gopika', 'dwsht;', 'ગુજરાત'], ['gopika', '"bo', 'ધર્મ'], ['gopika', 'ûtbt', 'ક્ષમા'],
  ['eklg-13b', 'dtwsht;t', 'ગુજરાત'], ['eklg-13b', 'Htbtt', 'ક્ષમા']
].forEach(function (t) { check(t[0] + ' chart ' + t[2], conv.toUnicode(t[1], fonts[t[0]]), t[2]); });

// Seen on the reference converter's demo (one Unicode text to three fonts).
(function () {
  var text = "કર્મ ધર્મી કાર્યો વિદ્યાર્થી જ્ઞાન ક્ષમા ત્રણ શ્રી કૃષ્ણ પ્રેમ ટ્રેન દ્રવ્ય ઉદ્ધાર રૂપિયા ઐતિહાસિક ઔષધ ઊંટ ઉંમર કિંમત જીવન ઘણું ફૂલ રાષ્ટ્ર પુષ્પ શ્વાસ સ્ત્રી ઉત્તમ પક્કું અન્ન ભક્તિ ૧૨૩૪૫૬૭૮૯૦";
  var seen = {
    'yogi': "km< Fm„ kiyi[< (vwiY„ Xin xmi #iN ~) kZON p\\[m T^[n WÄy uÜir $(pyi a](thi(sk ai]PF U>T u>mr (k>mt Jvn GN&> f*l riÖ^ p&Op Vis A#i) u_im pÊ&> aºn BI±t 1234567890",
    'pragji': "km< Fm„ kiyi[< (vwiY„ Xin xmi #iN ~) kZON p\\[m T^[n WÄy uÜir $(pyi a](thi(sk ai]PF U>T u>mr (k>mt Jvn GN&> f*l riÖ^ p&Op Vis A#i) u_im pÊ&> aÒ BI±t 1234567890",
    'lmg-rupen': "SD\" WDL\" SFIM\" lJnFYL\" 7FG ÙDF +6 zL S'Q6 5|[D 8=[G §jI pâFZ ~l5IF V{lTCFl;S VF{ØW ê8 ëDZ ÃSDT HLJG 3ª\\ O}, ZFÚ= 5]Q5 `JF; àL p¿D 5Þ]\\ VþF EÂÉ !Z#$5&*()_"
  };
  Object.keys(seen).forEach(function (id) { check(id + ' demo output', conv.toUnicode(seen[id], fonts[id]), text); });
})();

// Hindi typed by hand from the drawn glyph charts, not made with toLegacy.
[
  ['hi-kruti-dev-010', 'Hkkjr', 'भारत'], ['hi-kruti-dev-010', 'fgUnh', 'हिन्दी'], ['hi-kruti-dev-010', '/keZ', 'धर्म'], ['hi-kruti-dev-010', 'Nk=', 'छात्र'],
  ['hi-kruti-dev-010', 'ƒ„…', '१२३'], ['hi-kruti-dev-020', '„…†', '१२३'], ['hi-kruti-dev-020', 'Mƒ', 'डॉ'], ['hi-kruti-dev-040', '‚ƒ', '०१'],
  ['hi-kruti-dev-050', '123', '१२३'], ['hi-kruti-dev-080', '123ƒ„…', '१२३123'], ['hi-kruti-dev-140', '123', '१२३'], ['hi-devlys-010', 'fgUnh', 'हिन्दी'],
  ['hi-agra', 'Nk=k', 'छात्र'], ['hi-chanakya', '·¤', 'क'], ['hi-chanakya', '·ð¤', 'के'], ['hi-dv-tt-surekh', 'Eò', 'क'], ['hi-dv-tt-surekh', 'EÖò', 'कु'],
  ['hi-dv-tt-yogesh', '123', '१२३'], ['hi-dvb-tt-yogesh-en', '123', '123']
].forEach(function (t) { check(t[0] + ' chart ' + t[2], conv.toUnicode(t[1], fonts[t[0]]).replace(/\u200C/g, ''), t[2]); });

// The fonts with Hindi numbers keep them, and nothing is left in the engine's own block.
Object.keys(fonts).filter(function (id) { return fonts[id].lang === 'hi'; }).forEach(function (id) {
  var d = '१२३४५६७८९०', l = conv.toLegacy(d, fonts[id]), hindi = conv.toUnicode('123', fonts[id]) === '१२३' || /[^0-9]/.test(l);
  check(id + ' numbers', conv.toUnicode(l, fonts[id]), hindi ? d : '1234567890');
  check(id + ' danda', conv.toUnicode(conv.toLegacy('।', fonts[id]), fonts[id]), '।');
  check(id + ' no Gujarati left over', /[\u0A80-\u0AFF]/.test(conv.toLegacy('। ॥ ऽ ॐ ऌ ऍ ॽ', fonts[id])), false);
});

// Checked against anirdesh.com's converter and the drawn glyphs of the Hari font.
(function () {
  var h = fonts.harikrishna;
  [['sÙ&@', 'સદ્ગુરુ'], ['uÛiTn', 'ઉદ્ઘાટન'], ['sË)', 'સચ્ચી'], ['(d`g', 'દ્ગિ'], ['(nd`v†o', 'નિર્દ્વંદ્વ'], ['km…', 'કર્મીં'], ['vj„', 'વર્જી'],
   ["''aim\"\"", '“આમ”'], ['k|m f|[m C^', 'ક્રમ ફ્રેમ છ્ર'], ['BI±t', 'ભક્તિ']].forEach(function (t) {
    check('harikrishna reads ' + t[0], conv.toUnicode(t[0], h).replace(/\u200C/g, ''), t[1]);
  });
  [['સદ્ગુરુ', 'sd`g&@'], ['સદ્ગતિ', 'sÙ(t'], ['ભક્તિ', 'BI±t'], ['ન્ત્રિ', 'Iº#i'], ['ત્રિ', '(#i'], ['વૃત્તિ', 'vZ(_i'], ['કર્મીં', 'km…'], ['ક્રમ', 'k|m'],
   ['જગત્ ', 'jgt` '], ['"આમ" \'તેમ\'', "''aim\"\" 't[m\""], ['(આમ)', '{aim}']].forEach(function (t) {
    check('harikrishna writes ' + t[0], conv.toLegacy(t[0], h), t[1]);
  });
  // Sugam differs from Harikrishna in four joined letters and never writes the shared codes.
  [['õm', 'ક્રમ'], ['sh>à', 'સહંસ્ર'], ['Ú(Ö', 'દૃષ્ટિ'], ['å[m', 'ફ્રેમ']].forEach(function (t) { check('sugam reads ' + t[0], conv.toUnicode(t[0], fonts.sugam), t[1]); });
  check('sugam avoids changed codes', /[õàÚå]/.test(conv.toLegacy('સ્ત્રી ઉદ્બોધ ખ્ત ક્રમ', fonts.sugam)), false);
  check('sugam round trip', conv.toUnicode(conv.toLegacy('સ્ત્રી શાસ્ત્ર ક્રમ દૃષ્ટિ', fonts.sugam), fonts.sugam), 'સ્ત્રી શાસ્ત્ર ક્રમ દૃષ્ટિ');
})();

// Every letter and common joined letter, with and without reph, vowel signs and
// anusvara, must survive the round trip in every font.
(function () {
  var letters = 'કખગઘચછજઝટઠડઢણતથદધનપફબભમયરલળવશષસહ'.split('').concat(('ક્ષ જ્ઞ ત્ર શ્ર ક્ક ક્ત ક્ય ક્ષ્મ ગ્ન ચ્ચ ચ્છ જ્જ ટ્ટ ટ્ય ઠ્ઠ ડ્ડ ત્ત ત્ત્વ દ્દ દ્ધ ' +
    'દ્ય દ્વ દ્મ દ્ર દ્ગ દ્ઘ દ્ભ દ્બ ન્ન ન્ત્ર ન્દ્ર પ્ત લ્લ શ્ચ શ્ન શ્વ ષ્ટ ષ્ઠ સ્ત્ર હ્ય હ્મ હ્ન હ્વ છ્ય ક્ર છ્ર જ્ર ટ્ર પ્ર ફ્ર હ્ર ષ્ટ્ર').split(' '));
  Object.keys(fonts).forEach(function (id) {
    var bad = [];
    letters.forEach(function (c) { ['', 'ર્'].forEach(function (r) { ['', 'ા', 'િ', 'ી', 'ુ', 'ૂ', 'ૃ', 'ે', 'ૈ', 'ો', 'ૌ', 'ૅ', 'ૉ', '્'].forEach(function (v) { ['', 'ં'].forEach(function (m) {
      if (v === '્' && m) return;
      var t = r + c + v + m;
      if (fonts[id].lang === 'hi') t = t.replace(/[\u0A80-\u0AFF]/g, function (x) { return String.fromCharCode(x.charCodeAt(0) - 0x180); });
      if (conv.toUnicode(conv.toLegacy(t, fonts[id]), fonts[id]).replace(/\u200C/g, '') !== t) bad.push(t);
    }); }); }); });
    check(id + ' all syllables', bad.slice(0, 10).join(' '), '');
  });
})();

// Quotes and brackets a font has no key for never turn into letters.
Object.keys(fonts).forEach(function (id) {
  if (/^hi-(agra|shusha|shivaji)/.test(id)) return; // their upper codes are not all known
  ['"', '“', '”', '[', ']', '{', '}', '–'].forEach(function (c) {
    check(id + ' sign ' + c, /[\u0900-\u0963\u0A80-\u0AFF]/.test(conv.toUnicode(conv.toLegacy(c, fonts[id]), fonts[id])), false);
  });
});

// Terafont, LMG and Kap type ૨ / ર and ૫ / પ with one key: numbers and words both come out right.
['lmg-arun', 'terafont-varun', 'terafont-kinnari', 'kap-127'].forEach(function (id) {
  ['૧૨૩૪૫૬૭૮૯૦', '૨૦૨૫', '૨૫', '૧૨/૦૫/૨૦૨૫', '૨૨.૫૦', 'પર', 'ઘર પર ૧૫ માણસ', 'પરમ', 'રામ ૨૨', 'પ્ર'].forEach(function (s) {
    check(id + ' shared digit key ' + s, conv.toUnicode(conv.toLegacy(s, fonts[id]), fonts[id]), s);
  });
});

console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
