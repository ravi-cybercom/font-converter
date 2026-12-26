/* Gujarati and Hindi fonts that share the key layout of a font that has its own table.
 * Each entry: id, name, the font whose table it uses, and how that is known:
 *   'glyphs'    the font file was drawn code by code and matches
 *   'subset'    only part of the font file was available; that part matches
 *   'chart'     its published character map was compared for the codes ! to _
 *   'published' a published list names it as sharing the layout; not checked on the file
 * A fifth item lists what is different: { code: value } (null removes a code), and
 * prefer, exclude and similar entries for writing that font.
 * See docs/HOW-IT-WORKS.md.
 */
(function (root) {
  // Kruti Dev 020 and DevLys 020 have their numbers one code further on.
  var K020 = {
    l2u: { '‚': 'हृ', 'ƒ': 'ॉ', '„': '१', '…': '२', '†': '३', '‡': '४', 'ˆ': '५', '‰': '६', 'Š': '७', '‹': '८', 'Œ': '९', 'å': '९', 'Ä': 'ध', 'Û': 'स्त्र', '¹': '*', 'à': 'ह्व' },
    prefer: { 'हृ': 'â', 'ॉ': 'ƒ', '९': 'Œ', 'ध': '/k', 'स्त्र': 'ó' }, matraSeq: { 'ॉ': 'ƒ' }, vowels: { 'ऑ': 'vƒ' }, exclude: ['ƒ'], numberKeys: 'hindi'
  };
  var SHUSHA02 = { l2u: { '(': 'हृ', ')': 'थ्', 'H': 'त्र्' }, prefer: { 'थ्': 'q' } };
  var FAMILIES = [
    ['lmg-laxmi', 'LMG Laxmi', 'lmg-arun', 'published'],
    ['lmg-manoj', 'LMG Manoj', 'lmg-arun', 'published'],
    ['lmg-paras', 'LMG Paras', 'lmg-arun', 'published'],
    ['lmg-rupen', 'LMG Rupen', 'lmg-arun', 'published'],
    ['terafont-akash', 'Terafont Akash', 'terafont-varun', 'glyphs'],
    ['terafont-trilochan', 'Terafont Trilochan', 'terafont-varun', 'glyphs'],
    ['terafont-chandan', 'Terafont Chandan', 'terafont-kinnari', 'glyphs'],
    ['gopika-two-arpita', 'Gopika Two (Arpita)', 'bharti-gopika', 'glyphs'],
    ['title-two', 'Title Two', 'gopika-two', 'subset'],
    ['sms-alok-two', 'SMS Alok Two', 'gopika-two', 'subset'],
    ['hari', 'Hari', 'harikrishna', 'glyphs'],
    ['ghanshyam', 'Ghanshyam', 'harikrishna', 'published'],
    ['nilkanth', 'Nilkanth', 'harikrishna', 'published'],
    ['nil', 'Nil', 'harikrishna', 'published'],
    ['yogi', 'Yogi', 'harikrishna', 'published'],
    ['amrut', 'Amrut', 'harikrishna', 'published'],
    ['ankit', 'Ankit', 'harikrishna', 'published'],
    ['fancy', 'Fancy', 'harikrishna', 'published'],
    ['muni', 'Muni', 'harikrishna', 'published'],
    ['pragji', 'Pragji', 'harikrishna', 'published'],
    ['sugam', 'Sugam', 'harikrishna', 'published', {
      // Four joined letters differ, as the note on anirdesh.com's converter says.
      l2u: { 'õ': 'ક્ર', 'à': 'સ્ર', 'Ú': 'દૃ', 'å': 'ફ્ર' }, exclude: ['õ', 'à', 'Ú', 'å'], sign: 'õ' }],
    ['viragb', 'ViragB', 'harikrishna', 'published'],

    // Hindi. The Kruti Dev fonts differ from each other in the codes above ~,
    // mostly in the numbers; each difference was read from that font's own file.
    ['hi-kruti-dev-020', 'Kruti Dev 020', 'hi-kruti-dev-010', 'glyphs', K020],
    ['hi-kruti-dev-040', 'Kruti Dev 040', 'hi-kruti-dev-010', 'glyphs', {
      l2u: { '‚': '०', 'Œ': null, 'å': null, '«': 'िं', '\u00ad': 'ें', '®': 'ैं', 'µ': '–', 'Û': null, 'ò': 'स्र', '˜': 'द्ग', 'ö': 'द्ग', 'à': 'ह्व' },
      prefer: { '०': '‚', 'ॉ': 'kW', 'द्भ': 'n~Hk' }, matraSeq: { 'ॉ': 'kW' }, vowels: { 'ऑ': 'vkW' }, exclude: ['«', '\u00ad', '®'] }],
    ['hi-kruti-dev-050', 'Kruti Dev 050', 'hi-kruti-dev-010', 'glyphs', {
      l2u: { 'ƒ': 'घ', '„': 'ह्म', '…': 'र्िं', '†': null, '‡': 'ह्व', 'ˆ': null, '‰': 'क्त', 'Š': '*', '‹': 'श्र्', 'Œ': 'ञ्', 'å': 'ञ्', 'à': 'ह्व', 'Ó': '्य्', 'î': '्य्' },
      prefer: { '्य': 'îk', 'क्त': 'ä', 'ह्म': 'ã' }, numberKeys: 'hindi', exclude: ['ƒ', '…', '„', '‰'] }],
    ['hi-kruti-dev-060', 'Kruti Dev 060', 'hi-kruti-dev-010', 'glyphs', { l2u: { 'à': 'ह्व', 'Ó': '्य्', 'î': '्य्' }, prefer: { '्य': 'îk' } }],
    ['hi-kruti-dev-080', 'Kruti Dev 080', 'hi-kruti-dev-010', 'glyphs', { l2u: { 'à': 'ह्व', '”': 'श्', 'ò': 'स्र', 'å': '0' }, numberKeys: 'hindi', latinHigh: true }],
    ['hi-kruti-dev-140', 'Kruti Dev 140', 'hi-kruti-dev-010', 'glyphs', {
      numberKeys: 'hindi', latinHigh: true,
      l2u: { '‚': '0', '‘': 'श्', '“': 'ष्', '”': 'ष्', 'Œ': null, '¨': null, '©': null, 'Ï': null, '$': null, '«': 'िं', '\u00ad': 'ें', '®': 'ैं', '¹': '*', 'Â': 'दृ', 'å': 'दृ', 'ò': 'स्र', 'à': 'ह्व' },
      prefer: { 'त्त': 'Rr', 'ॉ': 'kW' }, matraSeq: { 'ॉ': 'kW' }, vowels: { 'ऑ': 'vkW' }, exclude: ['«', '\u00ad', '®'] }],
    ['hi-devlys-010', 'DevLys 010', 'hi-kruti-dev-010', 'glyphs'],
    ['hi-devlys-020', 'DevLys 020', 'hi-kruti-dev-010', 'glyphs', K020],
    ['hi-devlys-030', 'DevLys 030', 'hi-kruti-dev-010', 'glyphs', { numberKeys: 'hindi', l2u: { 'š': '@REPH+ैं', '›': 'फ्र', 'à': 'ह्व', 'õ': null } }],
    ['hi-agra', 'Agra', 'hi-kruti-dev-010', 'chart', { onlyAscii: true, l2u: { '=': 'त्र्' }, prefer: { 'त्र': '=k', 'ॉ': 'kW' }, matraSeq: { 'ॉ': 'kW' }, vowels: { 'ऑ': 'vkW' }, digits: 'ascii', raRound: 'z' }],
    ['hi-shree-dev-0708', 'Shree Dev 0708', 'hi-shree-dev-0714', 'published'],
    ['hi-shree-dev-0709', 'Shree Dev 0709', 'hi-shree-dev-0714', 'glyphs'],
    ['hi-shree-dev-0710', 'Shree Dev 0710', 'hi-shree-dev-0714', 'glyphs'],
    ['hi-shree-dev7-0708', 'Shree Dev7 0708', 'hi-shree-dev-0714', 'glyphs'],
    ['hi-shree-dev7-0709', 'Shree Dev7 0709', 'hi-shree-dev-0714', 'glyphs'],
    ['hi-shree-dev7-0712', 'Shree Dev7 0712', 'hi-shree-dev-0714', 'glyphs'],
    ['hi-dv-tt-yogesh', 'DV TT Yogesh', 'hi-dv-tt-surekh', 'chart'],
    ['hi-dvb-tt-yogesh-en', 'DVB TT Yogesh EN', 'hi-dv-tt-surekh', 'chart', { digits: 'ascii', l2u: { '0': '0', '1': '1', '2': '2', '3': '3', '4': '4', '5': '5', '6': '6', '7': '7', '8': '8', '9': '9' } }],
    ['hi-dv-tt-ganesh', 'DV TT Ganesh', 'hi-dv-tt-surekh', 'published'],
    ['hi-dv-shree-0709', 'DV Shree 0709', 'hi-dv-tt-surekh', 'glyphs'],
    ['hi-shusha-02', 'Shusha 02', 'hi-shusha', 'chart', SHUSHA02],
    ['hi-shusha-05', 'Shusha 05', 'hi-shusha', 'chart'],
    ['hi-shivaji-01', 'Shivaji 01', 'hi-shusha', 'chart', { l2u: { '.': '.' }, prefer: { '।': null } }],
    ['hi-shivaji-02', 'Shivaji 02', 'hi-shusha', 'chart', { l2u: { '(': 'हृ', ')': 'थ्', 'H': 'त्र्', '.': '.' }, prefer: { 'थ्': 'q', '।': null } }],
    ['hi-shivaji-05', 'Shivaji 05', 'hi-shusha', 'chart', { l2u: { '.': '.' }, prefer: { '।': null } }]
  ];
  // A copy of base with one entry set, or removed when the value is null.
  function merged(base, changes) {
    var out = {};
    Object.keys(base || {}).forEach(function (k) { out[k] = base[k]; });
    Object.keys(changes || {}).forEach(function (k) { if (changes[k] === null) delete out[k]; else out[k] = changes[k]; });
    return out;
  }
  function add(fonts) {
    var made = {};
    FAMILIES.forEach(function (f) {
      var base = fonts[f[2]], diff = f[4], copy = merged(base);
      copy.id = f[0]; copy.name = f[1]; copy.source = f[3];
      copy.layout = diff ? f[0] : f[2];
      if (diff) {
        copy.l2u = merged(base.l2u);
        if (diff.onlyAscii) Object.keys(copy.l2u).forEach(function (c) { if (c.charCodeAt(0) > 126) delete copy.l2u[c]; });
        copy.l2u = merged(copy.l2u, diff.l2u);
        // Some of these fonts draw Hindi numbers on the plain number keys, and some of
        // those have the English ones above ~ instead.
        if (diff.numberKeys) for (var n = 0; n < 10; n++) copy.l2u[String(n)] = String.fromCharCode(0x966 + n);
        if (diff.latinHigh) 'ƒ„…†‡ˆ‰Š‹'.split('').forEach(function (c, k) { copy.l2u[c] = String(k + 1); });
        if (diff.numberKeys) copy.digits = 'ascii';
        ['prefer', 'matraSeq', 'vowels', 'u2lExtra'].forEach(function (k) { copy[k] = merged(base[k], diff[k]); });
        copy.exclude = (base.exclude || []).concat(diff.exclude || []);
        ['digits', 'raRound', 'sign'].forEach(function (k) { if (diff[k]) copy[k] = diff[k]; });
        // Leave out preferred spellings that use a code this font does not have, or
        // that now stands for something else.
        Object.keys(copy.prefer).forEach(function (piece) {
          if (diff.prefer && diff.prefer[piece]) return;
          var code = copy.prefer[piece];
          for (var i = 0; i < code.length; i++) {
            if (copy.l2u[code[i]] !== base.l2u[code[i]]) { delete copy.prefer[piece]; return; }
          }
        });
      }
      made[f[0]] = copy;
    });
    return made;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = add({
      'lmg-arun': require('./lmg-arun.js'), 'terafont-varun': require('./terafont-varun.js'),
      'terafont-kinnari': require('./terafont-kinnari.js'), 'bharti-gopika': require('./bharti-gopika.js'),
      'gopika-two': require('./gopika-two.js'), 'harikrishna': require('./harikrishna.js'),
      'hi-kruti-dev-010': require('./hi-kruti-dev-010.js'), 'hi-shree-dev-0714': require('./hi-shree-dev-0714.js'),
      'hi-dv-tt-surekh': require('./hi-dv-tt-surekh.js'), 'hi-shusha': require('./hi-shusha.js')
    });
  } else {
    var made = add(root.GujFonts);
    Object.keys(made).forEach(function (id) { root.GujFonts[id] = made[id]; });
  }
})(this);
