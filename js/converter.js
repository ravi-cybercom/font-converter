/*
 * Gujarati legacy font <-> Unicode converter engine.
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
  var MATRA = '[\u0ABE-\u0AC5\u0AC7-\u0AC9\u0ACB\u0ACC\u0AE2\u0AE3]';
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

  function prepare(font) {
    if (cache[font.id]) return cache[font.id];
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
    var p = { font: font, decode: decode, rev: rev, pre: pre, reph: reph, rephCombo: rephCombo, maxLen: maxLen };
    cache[font.id] = p;
    return p;
  }

  /* ---------------- Legacy -> Unicode ---------------- */

  function toUnicode(text, font) {
    var p = prepare(font);
    var out = '';
    for (var i = 0; i < text.length; i++) {
      var ch = text[i];
      out += Object.prototype.hasOwnProperty.call(p.decode, ch) ? p.decode[ch] : ch;
    }

    // A half form followed by a sign that starts with a halant (્ય, ્ર) needs one halant only.
    out = out.replace(/\u0ACD\u200C?\u0ACD/g, '\u0ACD');
    // A half form followed by the ા stem is the full letter.
    out = out.replace(/\u0ACD\u200C?\u0ABE/g, '');
    // Vowel signs typed in parts.
    out = out.replace(/\u0ABE\u0AC7/g, '\u0ACB')   // ા + ે = ો
             .replace(/\u0ABE\u0AC8/g, '\u0ACC')   // ા + ૈ = ૌ
             .replace(/\u0ABE\u0AC5/g, '\u0AC9');  // ા + ૅ = ૉ

    // Pre-base i sign moves after its consonant cluster.
    var preRe = new RegExp('([' + P_I + P_IA + P_RI + P_RIA + '])(' + CLUSTER + ')', 'g');
    out = out.replace(preRe, function (m, mark, cluster) {
      if (mark === P_I) return cluster + 'િ';
      if (mark === P_IA) return cluster + 'િં';
      if (mark === P_RI) return 'ર્' + cluster + 'િ';
      return 'ર્' + cluster + 'િં';
    });
    // Any pre-base sign with no cluster after it stays as a plain sign.
    out = out.replace(new RegExp(P_I, 'g'), 'િ').replace(new RegExp(P_IA, 'g'), 'િં')
             .replace(new RegExp(P_RI, 'g'), 'ર્િ').replace(new RegExp(P_RIA, 'g'), 'ર્િં');

    // Reph glyph comes after the cluster and its vowel signs: ર્ goes before the cluster.
    var rephRe = new RegExp('(' + CLUSTER + ')((?:' + MATRA + '|' + MOD + ')*)' + P_REPH);
    var guard = 0;
    while (out.indexOf(P_REPH) !== -1 && guard++ < 10000) {
      var next = out.replace(rephRe, function (m, cluster, signs) { return 'ર્' + cluster + signs; });
      if (next === out) { out = out.replace(P_REPH, 'ર્'); } else out = next;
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
    // The visarga glyph doubles as a colon: after a letter it is ઃ, on its own it is ':'.
    out = out.replace(/(^|[^\u0A81-\u0AFF\u200C\u200D])\u0A83/g, '$1:');
    return out;
  }

  /* ---------------- Unicode -> Legacy ---------------- */

  var SYL_RE = new RegExp(
    '(ર્(?=' + CONS + '))?(' + CLUSTER + ')(\u0ACD(?!' + CONS + '))?((?:' + MATRA + ')*)((?:' + MOD + ')*)' +
    '|([\u0A85-\u0A94\u0AE0\u0AE1])((?:' + MOD + ')*)' +
    '|([\u0AE6-\u0AEF])' +
    '|([\\s\\S])', 'g');

  var IS_CONS = /[\u0A95-\u0AB9]/;

  function encodePiece(p, s, out) {
    // Greedy longest match of s against the font's pieces. A conjunct that the
    // font only has as a half form is written as half form + ા stem.
    var f = p.font, i = 0;
    while (i < s.length) {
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

  function toLegacy(text, font) {
    var p = prepare(font);
    var f = font;
    var result = '';
    text = text.normalize ? text.normalize('NFC') : text;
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
        encodePiece(p, cluster + (dead ? '\u0ACD' : '') + matras + mods, out);
        if (hasReph) {
          var lastPiece = out.length ? out[out.length - 1][0] : '';
          if (out.length && p.rephCombo[lastPiece] !== undefined && /^[\u0A81-\u0A83\u0ABE-\u0ACC]+$/.test(lastPiece)) {
            out[out.length - 1] = [lastPiece, p.rephCombo[lastPiece]];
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
        var ch = m[9];
        result += p.rev[ch] !== undefined && ch !== ' ' ? p.rev[ch] : ch;
      }
    }
    return result;
  }

  return { toUnicode: toUnicode, toLegacy: toLegacy, _prepare: prepare };
});
