/*
 * Gujarati and Hindi legacy font <-> Unicode converter engine.
 *
 * Works with any font description in js/fonts/*.js. Each font gives:
 *   l2u      legacy code point -> Unicode text. '@REPH' is the post-base reph
 *            glyph (written after its consonant cluster in legacy text);
 *            '@REPH+X' is a reph glyph fused with X (for example ી or ં).
 *            Values 'િ', 'િં', 'ર્િ', 'ર્િં' are pre-base glyphs: legacy text
 *            writes them BEFORE the consonant cluster they belong to.
 *   prefer   Unicode piece -> code to use when several codes give the same piece.
 *   raRound  code for the ્ર (ra) sign used under ટ ઠ ડ ઢ.
 *   stem     code of the ા stem that turns a half form into a full letter.
 *   halant   code of the visible halant sign.
 *   matraSeq how ો ૌ ૉ are typed when the font builds them from parts.
 *   vowels   how the independent vowels આ એ ઐ ઓ ઔ ઑ ઍ are typed.
 *   exclude  codes never produced when converting Unicode -> legacy.
 *   u2lExtra Unicode piece -> code used only for Unicode -> legacy
 *            (for example ઃ typed as the colon key).
 *   digitLetters  letter -> digit, for fonts that use one key for both (Terafont,
 *            LMG and Kap type ૨ and ર, and ૫ and પ, with the same key).
 *
 * Hindi fonts set "script": "devanagari": their text is shifted into the
 * Gujarati block (same layout, 0x180 apart), converted, and shifted back.
 * Extra options they use:
 *   tail / tails  a glyph typed after a letter (the hook of क, the foot of ट);
 *                 signs listed in `inner` are typed before it, `solo` signs only
 *                 when they come straight after it, and `drop` removes it. With
 *                 `first`, the hook changes the letter before it (Walkman iQ = फ),
 *                 so signs between them are read after the hook.
 *   preNukta      code of a nukta glyph typed before its letter.
 *   nuktaRound    nukta code used under ट ठ ड ढ.
 *   signAfter     letter -> { sign: code } for a sign drawn differently after it.
 *   l2uSeq        code sequence -> Unicode, read before single codes.
 *   merges        [from, to] replacements applied at the end of legacy -> Unicode.
 *   tidy          [pattern, codes] replacements on the finished legacy text, for a
 *                 better fitting glyph of the same sign (a wider િ, another ્ર).
 *
 * The logic was written from scratch after studying how the reference
 * converter behaves; see docs/HOW-IT-WORKS.md.
 */
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory();
  else root.GujConverter = factory();
})(this, function () {
  'use strict';

  var CONS = '[\u0A95-\u0AB9]\u0ABC?';
  var CLUSTER = '(?:' + CONS + '\u0ACD)*' + CONS;
  // The same with letters joined by a visible halant (a halant kept by ZWNJ).
  var CLUSTER_Z = '(?:' + CONS + '\u0ACD\u200C?)*' + CONS;
  var MATRA = '[\u0ABE-\u0ACC\u0AE2\u0AE3]';
  var MOD = '[\u0A81-\u0A83]';

  // Private-use placeholders used while reordering legacy text.
  var P_REPH = '\uE000';
  var P_I = '\uE001';      // િ
  var P_IA = '\uE002';     // િં
  var P_RI = '\uE003';     // ર્ + િ
  var P_RIA = '\uE004';    // ર્ + િ + ં

  var PRE_VALUES = { 'િ': P_I, 'િં': P_IA, 'ર્િ': P_RI, 'ર્િં': P_RIA };
  var ROUND_BOTTOM = { 'ટ': 1, 'ઠ': 1, 'ડ': 1, 'ઢ': 1 };

  var cache = {};

  // Devanagari fonts run through the same rules: Devanagari text is shifted into
  // the Gujarati block (same layout, 0x180 apart) and shifted back afterwards.
  function shiftUp(s) {
    // क़..य़ have no Gujarati twin: write them as letter + nukta first
    s = s.replace(/[\u0958-\u095F]/g, function (c) { return c.normalize ? c.normalize('NFD') : c; });
    return s.replace(/[\u0900-\u097F]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) + 0x180); });
  }
  function shiftDown(s) { return s.replace(/[\u0A80-\u0AFF]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0x180); }); }
  function shiftFont(font) {
    var f = {}, k;
    Object.keys(font).forEach(function (key) { f[key] = font[key]; });
    f.l2u = {};
    for (k in font.l2u) f.l2u[k] = shiftUp(font.l2u[k]);
    if (font.signAfter) {
      f.signAfter = {};
      for (k in font.signAfter) {
        f.signAfter[shiftUp(k)] = {};
        for (var sk in font.signAfter[k]) f.signAfter[shiftUp(k)][shiftUp(sk)] = font.signAfter[k][sk];
      }
    }
    ['prefer', 'vowels', 'matraSeq', 'u2lExtra'].forEach(function (name) {
      if (!font[name]) return;
      f[name] = {};
      for (var key in font[name]) f[name][shiftUp(key)] = font[name][key];
    });
    if (font.l2uSeq) { f.l2uSeq = {}; for (k in font.l2uSeq) f.l2uSeq[k] = shiftUp(font.l2uSeq[k]); }
    if (font.merges) f.merges = font.merges.map(function (m) { return [shiftUp(m[0]), shiftUp(m[1])]; });
    return f;
  }

  function prepare(font) {
    if (cache[font.id]) return cache[font.id];
    if (font.script === 'devanagari') font = shiftFont(font);
    var l2u = font.l2u;
    var exclude = {};
    (font.exclude || []).forEach(function (c) { exclude[c] = 1; });

    // Legacy -> internal string
    var decode = {};
    Object.keys(l2u).forEach(function (code) {
      var v = l2u[code];
      if (PRE_VALUES[v]) decode[code] = PRE_VALUES[v];
      else if (v.indexOf('@REPH') === 0) decode[code] = P_REPH + v.slice(6);
      else decode[code] = v;
    });

    // Unicode -> legacy tables
    var rev = {};       // plain pieces
    var pre = {};       // pre-base i forms
    var rephCombo = {}; // reph fused with a following piece
    var reph = null;
    Object.keys(l2u).forEach(function (code) {
      if (exclude[code]) return;
      var v = l2u[code];
      if (v === '') return;
      if (PRE_VALUES[v]) { if (!pre[v]) pre[v] = code; return; }
      if (v === '@REPH') { if (!reph) reph = code; return; }
      if (v.indexOf('@REPH+') === 0) { var x = v.slice(6); if (!rephCombo[x]) rephCombo[x] = code; return; }
      if (!rev[v]) rev[v] = code;
    });
    var prefer = font.prefer || {};
    Object.keys(prefer).forEach(function (v) {
      var code = prefer[v];
      if (PRE_VALUES[v]) pre[v] = code;
      else if (v === '@REPH') reph = code;
      else rev[v] = code;
    });
    if (prefer['@REPH']) reph = prefer['@REPH'];
    var extra = font.u2lExtra || {};
    Object.keys(extra).forEach(function (v) { rev[v] = extra[v]; });

    var keys = Object.keys(rev).sort(function (a, b) { return b.length - a.length; });
    var maxLen = keys.length ? keys[0].length : 1;
    var p = { font: font, dev: font.script === 'devanagari', decode: decode, rev: rev, pre: pre, reph: reph, rephCombo: rephCombo, maxLen: maxLen };
    cache[font.id] = p;
    return p;
  }

  /* ---------------- Legacy -> Unicode ---------------- */

  // Some old fonts draw a space into the left side of the danda glyph, so a
  // word and its । look apart even though the text has no space there. For
  // those fonts (marked spaceBeforeDanda) the Unicode text gets a real space
  // before each । or ।। that follows a letter, and To Font takes it out again.
  var DANDA_AFTER_LETTER = /([^\s0-9\u0966-\u096F\u0AE6-\u0AEF\u0964\u0965\u0AE4\u0AE5])([\u0964\u0965\u0AE4\u0AE5]+)/g;
  var SPACE_BEFORE_DANDA = /([^\s0-9\u0966-\u096F\u0AE6-\u0AEF\u0964\u0965])[ \u00A0]([\u0964\u0965]+)/g;

  function toUnicode(text, font) {
    var res = toUnicodeRaw(text, font);
    // Fonts with no “ ” glyphs type them as two single quotes.
    var rev = prepare(font).rev;
    if (rev['\u201C'] === undefined && rev['\u2018'] !== undefined) res = res.replace(/\u2018\u2018/g, '\u201C');
    if (rev['\u201D'] === undefined && rev['\u2019'] !== undefined) res = res.replace(/\u2019\u2019/g, '\u201D');
    return font && font.spaceBeforeDanda ? res.replace(DANDA_AFTER_LETTER, '$1 $2') : res;
  }

  // One key can stand for a letter and a digit that look alike. It is a digit when
  // it sits in a number (૨૦૨૫, ૧૫) and a letter anywhere else. A number made only
  // of such keys (૨૫) is read as a number too, except પર, which is a common word.
  // A single key on its own stays a letter.
  function sharedDigits(out, map) {
    var letters = Object.keys(map).join('');
    var part = '[' + letters + '\u0AE6-\u0AEF]';
    var run = new RegExp('(^|[^\u0A81-\u0AFF\u200C\u200D])(' + part + '+(?:[.,/:-]' + part + '+)*)(?![\u0A81-\u0AFF\u200C\u200D])', 'g');
    var swap = new RegExp('[' + letters + ']', 'g');
    return out.replace(run, function (m, before, num) {
      var bare = num.replace(/[^\u0A81-\u0AFF]/g, '');
      var hasDigit = /[\u0AE6-\u0AEF]/.test(num);
      if (!hasDigit && (num !== bare || bare.length < 2 || bare === '\u0AAA\u0AB0')) return m;
      return before + num.replace(swap, function (c) { return map[c]; });
    });
  }

  function toUnicodeRaw(text, font) {
    var p = prepare(font);
    font = p.font;
    if (font.tail && font.tail.first) {
      var hook = new RegExp('((?:' + font.tail.inner.map(esc).join('|') + ')+)' + esc(font.tail.code), 'g');
      text = text.replace(hook, font.tail.code + '$1');
    }
    var out = '';
    var seq = font.l2uSeq || {};
    var seqKeys = Object.keys(seq).sort(function (a, b) { return b.length - a.length; });
    for (var i = 0; i < text.length; i++) {
      var hit = null;
      for (var s = 0; s < seqKeys.length; s++) {
        if (text.substr(i, seqKeys[s].length) === seqKeys[s]) { hit = seqKeys[s]; break; }
      }
      if (hit) { out += seq[hit]; i += hit.length - 1; continue; }
      var ch = text[i];
      if (font.preNukta && ch === font.preNukta) { out += '\uE005'; continue; }
      out += Object.prototype.hasOwnProperty.call(p.decode, ch) ? p.decode[ch] : ch;
    }

    if (font.preNukta) {
      // a nukta typed before its letter belongs after it
      out = out.replace(new RegExp('\uE005([\u0A95-\u0AB9])', 'g'), '$1\u0ABC').replace(/\uE005/g, '\u0ABC');
    }
    // A half form followed by a sign that starts with a halant (્ય, ્ર) needs one halant only.
    out = out.replace(/\u0ACD\u200C?\u0ACD/g, '\u0ACD');
    // A half form followed by the ા stem is the full letter.
    out = out.replace(/\u0ACD\u200C?\u0ABE/g, '');
    // A half form followed by a glyph that is the stem plus a sign (ો = stem + ે,
    // ૌ = stem + ૈ, ૉ = stem + ૅ) is the full letter with that sign: બ્ + ો = બે.
    out = out.replace(/\u0ACD\u200C?\u0ACB/g, '\u0AC7')
             .replace(/\u0ACD\u200C?\u0ACC/g, '\u0AC8')
             .replace(/\u0ACD\u200C?\u0AC9/g, '\u0AC5');
    // Vowel signs typed in parts.
    out = out.replace(/\u0ABE\u0AC7/g, '\u0ACB')   // ા + ે = ો
             .replace(/\u0ABE\u0AC8/g, '\u0ACC')   // ા + ૈ = ૌ
             .replace(/\u0ABE\u0AC5/g, '\u0AC9');  // ા + ૅ = ૉ

    // Pre-base i sign moves after its consonant cluster.
    // The cluster may hold a visible halant (િ + દ્ + ગ is દ્ગિ, not દિ્ગ).
    var preRe = new RegExp('([' + P_I + P_IA + P_RI + P_RIA + '])(' + CLUSTER_Z + ')', 'g');
    out = out.replace(preRe, function (m, mark, cluster) {
      cluster = cluster.replace(/\u200C/g, '');
      if (mark === P_I) return cluster + 'િ';
      if (mark === P_IA) return cluster + 'િં';
      if (mark === P_RI) return 'ર્' + cluster + 'િ';
      return 'ર્' + cluster + 'િં';
    });
    // Any pre-base sign with no cluster after it stays as a plain sign.
    out = out.replace(new RegExp(P_I, 'g'), 'િ').replace(new RegExp(P_IA, 'g'), 'િં')
             .replace(new RegExp(P_RI, 'g'), 'ર્િ').replace(new RegExp(P_RIA, 'g'), 'ર્િં');

    // Reph glyph comes after the cluster and its vowel signs: ર્ goes before the cluster.
    // All rephs are moved in one pass (a pass per reph made long text slow).
    var rephRe = new RegExp('(' + CLUSTER_Z + ')((?:\u0ACD\u200C?)?(?:' + MATRA + '|' + MOD + ')*)' + P_REPH, 'g');
    var guard = 0;
    while (out.indexOf(P_REPH) !== -1 && guard++ < 100) {
      var next = out.replace(rephRe, function (m, cluster, signs) { return 'ર્' + cluster.replace(/\u200C/g, '') + signs; });
      if (next === out) { out = out.replace(new RegExp(P_REPH, 'g'), 'ર્'); } else out = next;
    }

    // Independent vowels typed as અ + sign.
    out = out.replace(/\u0A85\u0ABE/g, '\u0A86')  // આ
             .replace(/\u0A86\u0AC7/g, '\u0A93')  // ઓ
             .replace(/\u0A86\u0AC8/g, '\u0A94')  // ઔ
             .replace(/\u0A86\u0AC5/g, '\u0A91')  // ઑ
             .replace(/\u0A85\u0AC7/g, '\u0A8F')  // એ
             .replace(/\u0A85\u0AC8/g, '\u0A90')  // ઐ
             .replace(/\u0A85\u0ACB/g, '\u0A93')  // ઓ
             .replace(/\u0A85\u0ACC/g, '\u0A94')  // ઔ
             .replace(/\u0A85\u0AC9/g, '\u0A91')  // ઑ
             .replace(/\u0A85\u0AC5/g, '\u0A8D'); // ઍ
    // Text typed or copied from a PDF can hold the anusvara (or candrabindu) code
    // before the vowel sign's code, as in શ + ં + ુ for શું. Unicode keeps the vowel
    // sign first, so move the anusvara after it (otherwise it shows a dotted circle).
    // The same happens with the ra sign: ગ + ં + ્ર must become ગ્રં (as in ગ્રંથ).
    out = out.replace(/([\u0A81\u0A82]+)(\u0ACD\u0AB0)/g, '$2$1');
    out = out.replace(/([\u0A81\u0A82]+)([\u0ABC\u0ABE-\u0AC5\u0AC7-\u0AC9\u0ACB\u0ACC\u0AE2\u0AE3]+)/g, '$2$1');
    (font.merges || []).forEach(function (m) { out = out.split(m[0]).join(m[1]); });
    // The visarga glyph doubles as a colon: after a letter it is ઃ, on its own it is ':'.
    out = out.replace(/(^|[^\u0A81-\u0AFF\u200C\u200D])\u0A83/g, '$1:');
    if (font.digitLetters) out = sharedDigits(out, font.digitLetters);
    return p.dev ? shiftDown(out) : out;
  }

  /* ---------------- Unicode -> Legacy ---------------- */

  var SYL_RE = new RegExp(
    '(ર્(?=' + CONS + '))?(' + CLUSTER + ')(\u0ACD(?!' + CONS + '))?((?:' + MATRA + ')*)((?:' + MOD + ')*)' +
    '|([\u0A85-\u0A94\u0AE0\u0AE1])((?:' + MOD + ')*)' +
    '|([\u0AE6-\u0AEF])' +
    '|([\\s\\S])', 'g');

  var IS_CONS = /[\u0A95-\u0AB9]/;
  function esc(x) { return x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

  function encodePiece(p, s, out) {
    // Greedy longest match of s against the font's pieces. A conjunct that the
    // font only has as a half form is written as half form + ા stem.
    var f = p.font, i = 0;
    while (i < s.length) {
      if (f.preNukta && IS_CONS.test(s[i]) && s[i + 1] === '\u0ABC') {
        // the nukta glyph is typed before its letter
        var sub = [];
        encodePiece(p, s[i] + (s[i + 2] === '\u0ACD' && p.rev[s[i] + '\u0ACD'] !== undefined ? '\u0ACD' : ''), sub);
        var used = sub.reduce(function (n, x) { return n + x[0].length; }, 0);
        out.push([s[i] + '\u0ABC', f.preNukta + sub.map(function (x) { return x[1]; }).join('')]);
        i += 2 + (used > 1 ? 1 : 0);
        continue;
      }
      var best = null;
      for (var L = Math.min(p.maxLen, s.length - i); L > 0; L--) {
        var piece = s.substr(i, L);
        if (p.rev[piece] !== undefined) { best = { len: L, piece: piece, code: p.rev[piece] }; break; }
        if (L > 1 && IS_CONS.test(piece[piece.length - 1]) && s[i + L] !== '\u0ACD' &&
            p.rev[piece + '\u0ACD'] !== undefined && f.stem) {
          best = { len: L, piece: piece, code: p.rev[piece + '\u0ACD'] + f.stem }; break;
        }
      }
      var ch = s[i];
      if (best && /\u0ACD$/.test(best.piece) && s[i + best.len] === 'ર' && s[i + best.len + 1] !== '\u0ACD' &&
          p.rev['\u0ACDર'] !== undefined) {
        // C + ્ર: write the full letter followed by the ra sign, not a half form + ર
        var shorter = best.piece.slice(0, -1);
        if (p.rev[shorter] !== undefined) best = { len: shorter.length, piece: shorter, code: p.rev[shorter] };
        else if (shorter.length === 1 && f.stem) best = { len: 1, piece: shorter, code: best.code + f.stem }; // font has only the half form
        else if (p.rev[shorter + '\u0ACD'] === undefined && shorter.length > 1 && p.rev[shorter.slice(0, -1)] === undefined) { /* keep */ }
      }
      // a letter with no half form takes the ra / ya sign instead of a visible halant
      var raNext = (s[i + 2] === 'ર' || s[i + 2] === 'ય') && s[i + 3] !== '\u0ACD' && p.rev['\u0ACD' + s[i + 2]] !== undefined;
      if (best && best.len === 1 && IS_CONS.test(ch) && s[i + 1] === '\u0ACD' && p.rev[ch + '\u0ACD'] === undefined && !raNext) {
        // half form missing: full letter + visible halant
        out.push([ch, best.code]); out.push(['\u0ACD', f.halant || '']); i += 2; continue;
      }
      if (best) {
        var code = best.code;
        if (best.piece === '\u0ACDર' && f.raRound && out.length && ROUND_BOTTOM[out[out.length - 1][0].slice(-1)]) code = f.raRound;
        if (f.signAfter && out.length) {
          var prevCh = out[out.length - 1][0].slice(-1);
          if (f.signAfter[prevCh] && f.signAfter[prevCh][best.piece] !== undefined) code = f.signAfter[prevCh][best.piece];
        }
        if (best.piece === '\u0ABC' && f.nuktaRound && out.length && ROUND_BOTTOM[out[out.length - 1][0].slice(-1)]) code = f.nuktaRound;
        out.push([best.piece, code]); i += best.len; continue;
      }
      if (IS_CONS.test(ch) && p.rev[ch + '\u0ACD'] !== undefined) {
        out.push([ch, p.rev[ch + '\u0ACD'] + (f.stem || '')]); i += 1; continue;
      }
      if (f.matraSeq && f.matraSeq[ch] !== undefined) { out.push([ch, f.matraSeq[ch]]); i++; continue; }
      if (ch === '\u0ACD' && f.halant) { out.push([ch, f.halant]); i++; continue; }
      out.push([ch, ch]); i++;
    }
  }

  // Quotes, dashes and brackets the font has no key for. Left as they are, many of
  // them would draw a letter (in Kruti Dev the " key is ष्), so the nearest sign the
  // font does have is used. Returns null when there is nothing to change.
  var STAND_IN = {
    '\u201C': ['\u2018\u2018', '"'], '\u201D': ['\u2019\u2019', '"'],
    '\u2018': ["'"], '\u2019': ["'"],
    '-': ['\u2013', '\u2014'], '\u2013': ['-', '\u2014'], '\u2014': ['\u2013', '-'],
    '[': ['('], '{': ['('], ']': [')'], '}': [')'],
    '\u0965': ['\u0964\u0964'], '\u0AE5': ['\u0AE4\u0AE4']
  };
  function standIn(p, ch, before) {
    if (p.rev[ch] !== undefined) return null;
    var drawn = p.decode[ch], options = STAND_IN[ch];
    if (ch === '"' || ch === "'") {
      if (drawn === undefined || drawn === ch) return null;
      var opens = !before || /[\s(\[{\u2013\u2014\u2018\u201C-]/.test(before);
      options = ch === "'" ? [opens ? '\u2018' : '\u2019', '\u2019', '\u2018']
        : opens ? ['\u201C', '\u2018\u2018'] : ['\u201D', '\u2019\u2019'];
    }
    if (!options) return null;
    if (drawn === undefined && /[-\[\]{}]/.test(ch)) return null;
    if (/[-\u2013\u2014]/.test(ch) && /^[-\u2013\u2014]$/.test(drawn || '')) return null;
    for (var i = 0; i < options.length; i++) {
      var codes = options[i].split('').map(function (c) { return p.rev[c]; });
      if (codes.indexOf(undefined) === -1) return codes.join('');
    }
    return null;
  }

  function toLegacy(text, font) {
    var p = prepare(font);
    var f = p.font;
    var result = '';
    text = text.normalize ? text.normalize('NFC') : text;
    if (font && font.spaceBeforeDanda) text = text.replace(SPACE_BEFORE_DANDA, '$1$2');
    if (p.dev) text = shiftUp(text);
    // ZWNJ / ZWJ only shape the Unicode rendering; legacy fonts have no use for them.
    text = text.replace(/[\u200C\u200D]/g, '');
    SYL_RE.lastIndex = 0;
    var m;
    while ((m = SYL_RE.exec(text))) {
      if (m[0] === '') { SYL_RE.lastIndex++; continue; }
      if (m[2]) {
        var hasReph = !!m[1], cluster = m[2], dead = !!m[3], matras = m[4] || '', mods = m[5] || '';
        var out = [];
        var preCode = '';
        var iIdx = matras.indexOf('િ');
        if (iIdx !== -1) {
          matras = matras.replace('િ', '');
          var anus = mods.indexOf('ં') !== -1;
          if (hasReph && anus && p.pre['ર્િં']) { preCode = p.pre['ર્િં']; hasReph = false; mods = mods.replace('ં', ''); }
          else if (hasReph && !anus && p.pre['ર્િ']) { preCode = p.pre['ર્િ']; hasReph = false; }
          else if (hasReph && anus && p.rephCombo['ં'] !== undefined) { preCode = p.pre['િ'] || ''; }
          else if (anus && p.pre['િં']) { preCode = p.pre['િં']; mods = mods.replace('ં', ''); }
          else preCode = p.pre['િ'] || '';
        }
        if (dead && f.halant) {
          // a word-final dead letter (જગત્) is written as the full letter + the halant
          // sign: a half letter on its own looks cut off
          encodePiece(p, cluster + matras + mods, out);
          out.push(['\u0ACD', f.halant]);
        } else encodePiece(p, cluster + (dead ? '\u0ACD' : '') + matras + mods, out);
        if (hasReph) {
          var lastPiece = out.length ? out[out.length - 1][0] : '';
          if (out.length && p.rephCombo[lastPiece] !== undefined && /^[\u0A81-\u0A83\u0ABE-\u0ACC]+$/.test(lastPiece)) {
            out[out.length - 1] = [lastPiece, p.rephCombo[lastPiece]];
          } else if (mods.indexOf('ં') !== -1 && p.rephCombo['ં'] !== undefined) {
            // the anusvara rides on the reph glyph: split it off a fused sign such as ોં
            out = [];
            encodePiece(p, cluster + (dead ? '\u0ACD' : '') + matras + mods.replace('ં', ''), out);
            out.push(['ર્ં', p.rephCombo['ં']]);
          } else out.push(['ર્', p.reph || '']);
        }
        result += preCode + out.map(function (x) { return x[1]; }).join('');
      } else if (m[6]) {
        var v = m[6], vm = m[7] || '';
        var both = v + vm;
        if (vm && p.rev[v + vm[0]] !== undefined) { result += p.rev[v + vm[0]]; vm = vm.slice(1); }
        else if (f.vowels && f.vowels[v] !== undefined) result += f.vowels[v];
        else if (p.rev[v] !== undefined) result += p.rev[v];
        else result += v;
        for (var k = 0; k < vm.length; k++) result += p.rev[vm[k]] !== undefined ? p.rev[vm[k]] : vm[k];
      } else if (m[8]) {
        result += f.digits === 'ascii' ? String(m[8].charCodeAt(0) - 0x0AE6) : (p.rev[m[8]] || m[8]);
      } else {
        var ch = m[9], other = standIn(p, ch, text[m.index - 1]);
        if (other !== null) result += other;
        else result += p.rev[ch] !== undefined && ch !== ' ' ? p.rev[ch] : ch;
      }
    }
    result = placeTails(result, f);
    (f.tidy || []).forEach(function (t) { result = result.replace(new RegExp(t[0], 'g'), t[1]); });
    // A character the font does not have goes back to Devanagari and stays as typed.
    return p.dev ? shiftDown(result) : result;
  }

  // Some fonts draw the right-hand part of a letter (the hook of क, the foot of ट)
  // as a separate glyph typed last: signs below or above the letter come before it.
  function placeTails(result, f) {
    var tails = f.tails || (f.tail ? [f.tail] : []);
    tails.forEach(function (t) {
      var code = esc(t.code);
      if (t.solo && t.solo.length) {
        // these signs move only when they come straight after the hook
        result = result.replace(new RegExp(code + '(' + t.solo.map(esc).join('|') + ')', 'g'), '$1' + t.code);
      }
      result = result.replace(new RegExp(code + '((?:' + t.inner.map(esc).join('|') + ')+)', 'g'), '$1' + t.code);
      if (t.drop && t.drop.length) result = result.replace(new RegExp(code + '(?=' + t.drop.map(esc).join('|') + ')', 'g'), '');
    });
    return result;
  }

  /* ---------------- Finding the font from the text ---------------- */

  // Text typed in one old font and converted with another comes out with signs
  // that have no letter before them, two vowel signs in a row, left-over Latin
  // letters and so on. detectFont converts a sample with each candidate font and
  // picks the one whose Unicode has the fewest such faults per letter.
  var SIGN = '[\u0900-\u0903\u093A-\u094F\u0955-\u0957\u0962\u0963\u0A81-\u0A83\u0ABC-\u0ACD\u0AE2\u0AE3]';
  var LONE_SIGN = new RegExp('(^|[^\u0900-\u097F\u0A80-\u0AFF\u200C\u200D])' + SIGN, 'g');
  var LETTER = /[\u0904-\u0939\u0958-\u0961\u0A85-\u0AB9\u0AE0\u0AE1]/g;
  var IN = '[\u0901-\u0963\u0A81-\u0AE3]';
  // A symbol or a digit in the middle of a word, a word ending in a bare halant,
  // and letters that hardly ever occur, all point to the wrong font.
  var INSIDE_WORD = new RegExp(IN + '[!-,/:-@\\[-`{-~](?=' + IN + ')', 'g');
  var DIGIT_AT_LETTER = new RegExp(IN + '[0-9\u0966-\u096F\u0AE6-\u0AEF]|[0-9\u0966-\u096F\u0AE6-\u0AEF](?=' + IN + ')', 'g');
  var DEAD_END = /[\u094D\u0ACD]\u200C?(?=[\s.,;:!?]|$)/g;
  var RARE = /[\u0904\u090C\u0919\u091E\u093D\u0944\u0950\u0960\u0A8C\u0A99\u0A9E\u0ABD\u0AC4\u0AD0\u0AE0]/g;
  function faults(u) {
    function n(re) { return (u.match(re) || []).length; }
    return n(LONE_SIGN) * 2 +
      n(/[\u093E-\u094C\u0ABE-\u0ACC][\u093E-\u094C\u0ABE-\u0ACC]/g) +
      n(/[\u094D\u0ACD][\u093E-\u094C\u0ABE-\u0ACC\u0901-\u0903\u0A81-\u0A83]/g) +
      n(/[\u0901-\u0903\u0A81-\u0A83][\u093E-\u094D\u0ABE-\u0ACD]/g) +
      n(/[A-Za-z\u00A1-\u00FF\u0152-\u02DC\u2013-\u2122]/g) +
      n(INSIDE_WORD) + n(DIGIT_AT_LETTER) + n(DEAD_END) + n(RARE);
  }
  // fonts: the font objects to choose from. Returns { font, ratio, next } for
  // the best one (ratio = faults per letter; next = the runner-up's ratio), or
  // null when the text is too short to judge.
  function detectFont(text, fonts) {
    var sample = String(text || '').slice(0, 4000);
    var best = null, next = Infinity;
    fonts.forEach(function (f) {
      var u = toUnicode(sample, f).normalize('NFC');
      var letters = (u.match(LETTER) || []).length;
      if (letters < 8) return;
      var r = faults(u) / letters;
      if (!best || r < best.ratio) { if (best) next = Math.min(next, best.ratio); best = { font: f, ratio: r }; }
      else next = Math.min(next, r);
    });
    if (best) best.next = next;
    return best;
  }

  // Chooses a font only when the text makes it clear, or returns null to leave
  // things as they are. current is the font picked now (or null); it stays when
  // the text reads well in it. The best font must also beat every font that would
  // give a different text, and a font outside the main list needs a longer sample.
  var READS_WELL = 0.02, CLEARLY_BETTER = 0.01, MORE_LETTERS = 40;
  function chooseFont(text, main, more, current) {
    function ratio(f) { var d = detectFont(text, [f]); return d ? d.ratio : null; }
    var now = current ? ratio(current) : null;
    if (now !== null && now < READS_WELL) return null;
    var seen = {}, scored = [];
    main.concat(more || []).forEach(function (f) {
      var layout = f.layout || f.id; // fonts with one layout give one text: try it once
      if (seen[layout]) return;
      if (f.sign && String(text).indexOf(f.sign) === -1) return; // told apart only by this code
      seen[layout] = 1;
      var r = ratio(f);
      if (r !== null) scored.push({ font: f, ratio: r });
    });
    scored.sort(function (a, b) { return a.ratio - b.ratio; });
    var best = scored[0];
    if (!best || best.ratio >= 0.05 || (now !== null && now - best.ratio <= 0.02)) return null;
    var sample = String(text).slice(0, 4000);
    var result = toUnicode(sample, best.font);
    if (main.indexOf(best.font) === -1 && (result.match(LETTER) || []).length < MORE_LETTERS) return null;
    for (var i = 1; i < scored.length; i++) {
      if (scored[i].ratio - best.ratio > CLEARLY_BETTER) break;
      if (toUnicode(sample, scored[i].font) !== result) return null;
    }
    return best.font === current ? null : best.font;
  }

  return { toUnicode: toUnicode, toLegacy: toLegacy, detectFont: detectFont, chooseFont: chooseFont, _prepare: prepare };
});
