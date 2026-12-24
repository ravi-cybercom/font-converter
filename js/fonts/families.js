/* Gujarati fonts that share the key layout of a font that has its own table.
 * Each entry: id, name, the font whose table it uses, and how that is known:
 *   'glyphs'    the font file was drawn code by code and matches
 *   'subset'    only part of the font file was available; that part matches
 *   'published' a published list names it as sharing the layout; not checked on the file
 * See docs/HOW-IT-WORKS.md.
 */
(function (root) {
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
    ['sugam', 'Sugam', 'harikrishna', 'published'],
    ['viragb', 'ViragB', 'harikrishna', 'published']
  ];
  function add(fonts) {
    var made = {};
    FAMILIES.forEach(function (f) {
      var copy = {}, base = fonts[f[2]];
      Object.keys(base).forEach(function (k) { copy[k] = base[k]; });
      copy.id = f[0]; copy.name = f[1]; copy.layout = f[2]; copy.source = f[3];
      made[f[0]] = copy;
    });
    return made;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = add({
      'lmg-arun': require('./lmg-arun.js'), 'terafont-varun': require('./terafont-varun.js'),
      'terafont-kinnari': require('./terafont-kinnari.js'), 'bharti-gopika': require('./bharti-gopika.js'),
      'gopika-two': require('./gopika-two.js'), 'harikrishna': require('./harikrishna.js')
    });
  } else {
    var made = add(root.GujFonts);
    Object.keys(made).forEach(function (id) { root.GujFonts[id] = made[id]; });
  }
})(this);
