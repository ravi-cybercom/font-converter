// PDF tab: reads the text out of a PDF in the browser (pdf.js, no server) so
// text typed in an old non Unicode font can be copied or sent to the converter.
(function () {
  'use strict';

  var PDFJS_URL = 'vendor/pdfjs/pdf.min.mjs?v=1';
  var WORKER_URL = 'vendor/pdfjs/pdf.worker.min.mjs?v=1';

  // Which converter font a PDF font name points to. First match wins.
  var FONT_HINTS = [
    [/sulekh/i, function (n) { return /devn|devanag|hin/i.test(n) ? 'hi-sulekh' : 'sulekh'; }],
    [/^lmg[-\s]*(arun|laxmi|manoj|paras|rupen)/i, function (n, m) { return 'lmg-' + m[1].toLowerCase(); }],
    [/terafont[-\s]*(varun|akash|chandan|kinnari|trilochan)/i, function (n, m) { return 'terafont-' + m[1].toLowerCase(); }],
    [/terafont[-\s]*aakash/i, 'terafont-akash'],
    [/^kap[-\s]*127/i, 'kap-127'],
    [/^eklg[-\s]*13/i, 'eklg-13b'],
    [/^(harikrishna|hari|ghanshyam|nilkanth|nil|yogi|amrut|ankit|fancy|muni|pragji|sugam|viragb)(?![a-z])/i, function (n, m) { return m[1].toLowerCase(); }],
    [/title\s*-?\s*two/i, 'title-two'],
    [/alok\s*-?\s*two/i, 'sms-alok-two'],
    [/^gopika(?![a-z\s]*(two|three|2|3))(?![a-z])/i, 'gopika'],
    [/gopika\s*-?\s*two|gopikatwo|gopika2/i, 'gopika-two'],
    [/sangam|kautilya/i, 'hi-bharati-sangam-two'],
    [/amar\s*two|amartwo|bharti|bharati|gopika/i, 'bharti-gopika'],
    [/shree.?guj/i, 'shree-guj-768'],
    [/kruti\s*-?\s*dev[-_\s]*(\d{3})?/i, function (n, m) { return 'hi-kruti-dev-' + (/^(010|020|040|050|060|080|140)$/.test(m[1]) ? m[1] : '010'); }],
    [/devlys[-_\s]*(\d{3})?/i, function (n, m) { return 'hi-devlys-' + (/^(010|020|030)$/.test(m[1]) ? m[1] : '010'); }],
    [/^agra(?![a-z])/i, 'hi-agra'],
    [/walkman[-_\s]*chanakya/i, 'hi-walkman-chanakya'],
    [/^chanakya(?![a-z])/i, 'hi-chanakya'],
    [/^dv[bw]?w?[-_\s]*tt[-_\s]*yogesh\s*en/i, 'hi-dvb-tt-yogesh-en'],
    [/^dv[bw]?w?[-_\s]*tt[-_\s]*(surekh|yogesh|ganesh)(?!\s*en)/i, function (n, m) { return 'hi-dv-tt-' + m[1].toLowerCase(); }],
    [/^dv[-_\s]*shree[-_\s]*07/i, 'hi-dv-shree-0709'],
    [/^shusha[-_\s]*(02|05)?(?!\d)/i, function (n, m) { return 'hi-shusha' + (m[1] ? '-' + m[1] : ''); }],
    [/^shivaji[-_\s]*(01|02|05)(?!\d)/i, function (n, m) { return 'hi-shivaji-' + m[1]; }],
    [/shree.?dev[-_\s]*(0708|0709|0710)/i, function (n, m) { return 'hi-shree-dev-' + m[1]; }],
    [/shree.?dev7[-_\s]*(0708|0709|0712)/i, function (n, m) { return 'hi-shree-dev7-' + m[1]; }],
    [/shree.?dev/i, 'hi-shree-dev-0714']
  ];

  // Bytes 0x80-0x9F as Windows-1252, the code page the old fonts were typed in.
  var CP1252 = {
    0x80: 0x20AC, 0x82: 0x201A, 0x83: 0x0192, 0x84: 0x201E, 0x85: 0x2026, 0x86: 0x2020, 0x87: 0x2021,
    0x88: 0x02C6, 0x89: 0x2030, 0x8A: 0x0160, 0x8B: 0x2039, 0x8C: 0x0152, 0x8E: 0x017D,
    0x91: 0x2018, 0x92: 0x2019, 0x93: 0x201C, 0x94: 0x201D, 0x95: 0x2022, 0x96: 0x2013, 0x97: 0x2014,
    0x98: 0x02DC, 0x99: 0x2122, 0x9A: 0x0161, 0x9B: 0x203A, 0x9C: 0x0153, 0x9E: 0x017E, 0x9F: 0x0178
  };

  function fontFor(name) {
    if (!name) return null;
    for (var i = 0; i < FONT_HINTS.length; i++) {
      var m = FONT_HINTS[i][0].exec(name);
      if (m) {
        var r = FONT_HINTS[i][1];
        return typeof r === 'function' ? r(name, m) : r;
      }
    }
    return null;
  }

  // Symbol fonts often come out in the private use area (U+F020-U+F0FF), and some
  // PDFs give raw C1 bytes. Both are put back to the characters the converter uses.
  function cleanText(s) {
    var out = '';
    for (var i = 0; i < s.length; i++) {
      var c = s.charCodeAt(i);
      if (c >= 0xF020 && c <= 0xF0FF) c -= 0xF000;
      if (c >= 0x80 && c <= 0x9F && CP1252[c]) c = CP1252[c];
      out += String.fromCharCode(c);
    }
    return out;
  }

  function cleanName(n) { return String(n || '').replace(/^[A-Z]{6}\+/, ''); }

  // Joins one page's text items into the same lines as the PDF. Items are put
  // into lines by where they sit on the page, not by the order the PDF stores
  // them, because many PDFs draw the text of each line first and the verse
  // numbers or other right-hand parts afterwards. Within a line items go left to
  // right, with a space where they are drawn apart; a bigger gap between lines
  // (a new paragraph) becomes a blank line.
  // When plain(fontName) says a run is in an ordinary font (English, numbers), the run
  // is wrapped in U+E000/U+E001 so the converter can leave it as it is.
  function pageText(items, plain) {
    var runs = [];
    items.forEach(function (it, i) {
      if (typeof it.str !== 'string' || it.str === '') return;
      var t = it.transform || [1, 0, 0, 1, 0, 0];
      var h = Math.abs(it.height || t[3] || 0) || 10;
      runs.push({ it: it, x: t[4], y: t[5], h: h, w: it.width || 0, i: i });
    });
    if (!runs.length) return '';

    // Group runs whose baselines are close into one line, top of the page first.
    var byY = runs.slice().sort(function (a, b) { return b.y - a.y || a.i - b.i; });
    var lines = [];
    byY.forEach(function (r) {
      var line = lines[lines.length - 1];
      if (line && Math.abs(line.y - r.y) <= Math.max(line.h, r.h) * 0.5) {
        line.runs.push(r);
        if (r.it.str.trim() && r.h > line.h) line.h = r.h;
      } else {
        lines.push({ y: r.y, h: r.h, runs: [r] });
      }
    });

    // The usual distance between lines (the median), to tell a new line from a paragraph gap.
    var steps = [];
    for (var k = 1; k < lines.length; k++) steps.push(lines[k - 1].y - lines[k].y);
    steps.sort(function (a, b) { return a - b; });
    var lineStep = steps.length ? steps[Math.floor(steps.length / 2)] : null;

    // Build each line's text and note where its ink starts and ends.
    lines.forEach(function (line) {
      line.runs.sort(function (a, b) { return a.x - b.x || a.i - b.i; });
      var text = '', endX = null, startX = null;
      line.runs.forEach(function (r) {
        var piece = cleanText(r.it.str);
        if (endX !== null && r.x - endX > r.h * 0.2 && !/\s$/.test(text) && !/^\s/.test(piece)) text += ' ';
        if (plain && piece.trim() && plain(r.it.fontName)) piece = '\uE000' + piece + '\uE001';
        text += piece;
        if (piece.trim()) {
          if (startX === null) startX = r.x;
          endX = Math.max(endX === null ? -Infinity : endX, r.x + r.w);
        }
      });
      line.text = text.replace(/[ \t]+$/, '').replace(/^[ \t]+/, '');
      line.startX = startX;
      line.endX = endX;
    });
    lines = lines.filter(function (l) { return l.text !== ''; });
    if (!lines.length) return '';

    // The text block's left and right edges, to tell a wrapped line from the
    // end of a paragraph: a line that runs to the right edge carries on into the
    // next line, unless the next one is indented (a new paragraph).
    var starts = lines.map(function (l) { return l.startX; }).sort(function (a, b) { return a - b; });
    var ends = lines.map(function (l) { return l.endX; }).sort(function (a, b) { return a - b; });
    var left = starts[Math.floor(starts.length * 0.25)];
    var right = ends[Math.ceil((ends.length - 1) * 0.9)];

    var out = '';
    lines.forEach(function (line, n) {
      if (n === 0) { out = line.text; return; }
      var prev = lines[n - 1];
      var gap = prev.y - line.y;
      var h = Math.max(prev.h, line.h);
      if (lineStep !== null && gap > Math.max(lineStep, line.h) * 1.5) { out += '\n\n' + line.text; return; }
      // Would the next line's first word have fitted at the end of this one? If
      // not, the line was wrapped. (The word's width is estimated from its share
      // of the line's characters.)
      var plainNext = line.text.replace(/[\uE000\uE001]/g, '');
      var firstWord = plainNext.split(/\s+/)[0] || '';
      var wordW = plainNext.length ? (line.endX - line.startX) * firstWord.length / plainNext.length : 0;
      var full = right - left > h * 8 && right - prev.endX < Math.max(h * 1.5, wordW + h * 0.3);
      var indented = line.startX - left > h * 0.8;
      var sameLeft = Math.abs(prev.startX - left) <= h * 0.8 || prev.startX - left > h * 0.8;
      // U+E002 marks a wrapped line; readPdf turns it into a space, or back
      // into a line break when the line ends with a verse mark.
      // A line in an ordinary font after one in the old font (or the other way
      // round) is a different piece of text, so it keeps its own line.
      var sameKind = allPlain(prev.text) === allPlain(line.text);
      out += (full && !indented && sameLeft && sameKind ? '\uE002' : '\n') + line.text;
    });
    return out;
  }

  function allPlain(t) { return /^(?:\s*\uE000[^\uE001]*\uE001)+\s*$/.test(t); }

  // Joins wrapped lines into paragraphs, but keeps verse lines apart. A line
  // stays on its own when it ends with a danda (। ।।), with a verse number
  // (...૪૧), or with ; or , when the next line ends with a verse number (the
  // first half of a couplet).
  var SEMI_CODE = { 'sulekh': 'ñ', 'hi-sulekh': 'ñ' };
  // toUni (optional) converts old-font text to Unicode, so a line's real last
  // character is checked even when the PDF has stray codes after it that draw
  // nothing.
  function joinWrapped(text, fontId, toUni) {
    var danda = '\u0964\u0965' + (DANDA_CODE[fontId] || '');
    var pause = ',;' + (SEMI_CODE[fontId] || '');
    var digit = /[0-9\u0966-\u096F\u0AE6-\u0AEF]/;
    var TRAIL = /[\s\u00AD\u200B-\u200D\uFEFF\uE000\uE001)\]'"\u2019\u201D]+$/;
    function lastChar(t) {
      var raw = t.replace(TRAIL, '');
      var c = raw.charAt(raw.length - 1);
      if (toUni && raw) {
        // Convert only the old-font part of the line's end.
        var tail = raw.slice(-12).replace(/\uE000[^\uE001]*(\uE001|$)/g, function (m) { return m; });
        var u = '';
        try { u = tail.split(/(\uE000[^\uE001]*\uE001?)/).map(function (part) {
          return part.charAt(0) === '\uE000' ? part : toUni(part);
        }).join('').replace(TRAIL, ''); } catch (e) { u = ''; }
        if (u) c = u.charAt(u.length - 1);
      }
      return c;
    }
    function endsVerse(t) { var c = lastChar(t); return !!c && (digit.test(c) || danda.indexOf(c) >= 0); }
    var parts = text.split(/(\n|\uE002)/);
    var out = parts[0];
    for (var k = 1; k < parts.length; k += 2) {
      var prev = parts[k - 1], next = parts[k + 1] || '';
      if (parts[k] === '\n') { out += '\n' + next; continue; }
      var c = lastChar(prev);
      var keep = endsVerse(prev) || (!!c && pause.indexOf(c) >= 0 && endsVerse(next));
      out = out.replace(/[ \t]+$/, '') + (keep ? '\n' : ' ') + next.replace(/^[ \t]+/, '');
    }
    return out;
  }

  // The fonts used most: these need less text to be recognised than the others.
  var MAIN_FONTS = ['sulekh', 'bharti-gopika', 'gopika-two', 'shree-guj-768', 'hi-sulekh', 'hi-bharati-sangam-two', 'hi-shree-dev-0714'];

  // The converter and fonts, when the page has them (tests can set them).
  var convHook = null;
  function setConverter(conv, fonts) { convHook = { conv: conv, fonts: fonts }; }
  // When the PDF's font names say nothing, judge the font from the text itself.
  function fontFromText(marked) {
    var h = convHook || (typeof window !== 'undefined' && window.GujConverter && window.GujFonts ? { conv: window.GujConverter, fonts: window.GujFonts } : null);
    if (!h || !h.conv.chooseFont) return null;
    var sample = marked.replace(/\uE000[^\uE001]*\uE001/g, ' ').replace(/[\uE002]/g, ' ').slice(0, 4000);
    var main = [], more = [];
    Object.keys(h.fonts).forEach(function (id) { (MAIN_FONTS.indexOf(id) !== -1 ? main : more).push(h.fonts[id]); });
    var font = h.conv.chooseFont(sample, main, more, null);
    return font ? font.id : null;
  }

  function toUniFor(fontId) {
    var h = convHook || (typeof window !== 'undefined' && window.GujConverter && window.GujFonts ? { conv: window.GujConverter, fonts: window.GujFonts } : null);
    if (!h || !fontId || !h.fonts[fontId]) return null;
    return function (s) { return s ? h.conv.toUnicode(s, h.fonts[fontId]) : ''; };
  }

  var lib = null;
  function loadLib() {
    if (lib) return Promise.resolve(lib);
    return import(new URL(PDFJS_URL, document.baseURI).href).then(function (m) {
      m.GlobalWorkerOptions.workerSrc = new URL(WORKER_URL, document.baseURI).href;
      lib = m;
      return m;
    });
  }

  // Reads every page. onPage(done, total) reports progress.
  function readPdf(data, onPage) {
    var task = null;
    return loadLib().then(function (pdfjs) {
      task = pdfjs.getDocument({ data: data, disableFontFace: true, fontExtraProperties: true, isEvalSupported: false });
      return task.promise;
    }).then(function (doc) {
      var pages = [];
      var fontNames = {};
      var chain = Promise.resolve();
      for (var p = 1; p <= doc.numPages; p++) {
        (function (n) {
          chain = chain.then(function () { return doc.getPage(n); }).then(function (page) {
            // The real font names are only known after the page's drawing operators load.
            return page.getOperatorList().then(function () {
              return page.getTextContent({ disableNormalization: true });
            }).then(function (tc) {
              var realName = {};
              function nameOf(id) {
                if (!(id in realName)) {
                  var name = id;
                  try { var f = page.commonObjs.get(id); if (f && f.name) name = f.name; } catch (e) { /* not loaded */ }
                  realName[id] = cleanName(name);
                }
                return realName[id];
              }
              tc.items.forEach(function (it) {
                if (it.fontName && it.str && it.str.trim()) {
                  var nm = nameOf(it.fontName);
                  fontNames[nm] = (fontNames[nm] || 0) + it.str.length;
                }
              });
              pages.push(pageText(tc.items, function (id) { return !fontFor(nameOf(id)); }));
              page.cleanup();
              if (onPage) onPage(n, doc.numPages);
            });
          });
        })(p);
      }
      return chain.then(function () {
        var marked = pages.filter(function (t) { return t; }).join('\n\n');
        // Marks only matter when the PDF also has text in one of the old fonts.
        var hasOld = Object.keys(fontNames).some(function (nm) { return fontFor(nm); });
        if (!hasOld) marked = marked.replace(/[\uE000\uE001]/g, '');
        task.destroy();
        var fontId = guessFont(fontNames) || fontFromText(marked);
        marked = spaceDandas(joinWrapped(marked, fontId, toUniFor(fontId)), fontId);
        return { text: marked.replace(/[\uE000\uE001]/g, ''), marked: marked, pages: pages.length, fonts: fontNames, fontId: fontId };
      });
    });
  }

  // The danda (।) as each old font stores it.
  var DANDA_CODE = {
    'sulekh': 'ó', 'hi-sulekh': 'ó', 'bharti-gopika': '>', 'gopika-two': '>',
    'gopika': '>', 'gopika-two-arpita': '>', 'title-two': '>', 'sms-alok-two': '>', 'eklg-13b': '>',
    'shree-guj-768': '&', 'hi-shree-dev-0714': '&', 'hi-bharati-sangam-two': 'J',
    'hi-chanakya': 'Ð', 'hi-walkman-chanakya': 'A'
  };
  ['010', '020', '040', '050', '060', '080', '140'].forEach(function (n) { DANDA_CODE['hi-kruti-dev-' + n] = 'A'; });
  ['hi-devlys-010', 'hi-devlys-020', 'hi-devlys-030', 'hi-agra'].forEach(function (id) { DANDA_CODE[id] = 'A'; });
  ['-0708', '-0709', '-0710', '7-0708', '7-0709', '7-0712'].forEach(function (n) { DANDA_CODE['hi-shree-dev' + n] = '&'; });
  ['hi-dv-tt-surekh', 'hi-dv-tt-yogesh', 'hi-dvb-tt-yogesh-en', 'hi-dv-tt-ganesh', 'hi-dv-shree-0709'].forEach(function (id) { DANDA_CODE[id] = '*'; });
  ['hi-shusha', 'hi-shusha-02', 'hi-shusha-05'].forEach(function (id) { DANDA_CODE[id] = '.'; });

  // PDFs place the verse marks ।। a little closer or further from the word
  // before them, so some lines came out with a space and some without. Every ।।
  // that ends a line or comes just before a verse number now gets one space
  // before it, in Unicode text and in the old font's own code alike. The marks
  // after a verse number (।।४३।।) are left joined to it.
  function spaceDandas(text, fontId) {
    var d = '\u0964\u0965' + (DANDA_CODE[fontId] ? DANDA_CODE[fontId].replace(/[\\\]^-]/g, '\\$&') : '');
    var digits = '0-9\u0966-\u096F\u0AE6-\u0AEF';
    var re = new RegExp('([^\\s\uE000\uE001' + d + digits + '])([\uE000\uE001]*)((?:[' + d + '][\uE000\uE001]*)+)(?=$|[' + digits + '])', 'gm');
    return text.replace(re, '$1 $2$3');
  }

  // Picks the converter font used for the most characters.
  function guessFont(fontNames) {
    var best = null, bestCount = 0;
    Object.keys(fontNames).forEach(function (n) {
      var id = fontFor(n);
      if (id && fontNames[n] > bestCount) { best = id; bestCount = fontNames[n]; }
    });
    return best;
  }

  // Converts text from readPdf().marked, leaving runs in ordinary fonts as they are.
  function convertMarked(marked, font, conv) {
    return marked.split(/(\uE000[^\uE001]*\uE001)/).map(function (part) {
      if (part.charAt(0) === '\uE000') return part.slice(1, -1);
      return part ? conv.toUnicode(part, font) : '';
    }).join('');
  }

  var api = { readPdf: readPdf, convertMarked: convertMarked, spaceDandas: spaceDandas, joinWrapped: joinWrapped, setConverter: setConverter, pageText: pageText, cleanText: cleanText, fontFor: fontFor, guessFont: guessFont };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }
  window.GCPdf = api;

  // ---- Page wiring ----
  var fonts = window.GujFonts;
  var input = document.getElementById('pdfFile');
  var view = document.getElementById('pdfView');
  var status = document.getElementById('pdfStatus');
  var out = document.getElementById('pdfText');
  var pick = document.getElementById('pdfFont');
  var countEl = document.getElementById('pdfTextCount');
  if (!input || !out) return;

  var lastRead = null;

  function count() {
    var n = Array.from(out.value).length;
    countEl.textContent = n + (n === 1 ? ' character' : ' characters');
    if (window.GCApp) window.GCApp.syncTools(out);
  }

  function setStatus(text, isError) {
    status.textContent = text;
    status.classList.toggle('error', !!isError);
  }

  function showFont() {
    var id = pick.value;
    var fam = window.GCApp && window.GCApp.familyCss(id);
    out.style.fontFamily = fam || '';
    if (window.GCDropdown) window.GCDropdown.sync(pick);
  }

  function handle(file) {
    if (!file) return;
    if (!/\.pdf$/i.test(file.name) && file.type !== 'application/pdf') {
      setStatus('That file is not a PDF. Choose a file that ends in .pdf.', true);
      return;
    }
    setStatus('Reading ' + file.name + '…');
    out.value = ''; count(); lastRead = null;
    file.arrayBuffer().then(function (buf) {
      return readPdf(new Uint8Array(buf), function (n, total) {
        setStatus('Reading page ' + n + ' of ' + total + '…');
      });
    }).then(function (res) {
      out.value = res.text; count(); lastRead = res;
      var id = res.fontId || guessFont(res.fonts);
      if (id) pick.value = id;
      showFont();
      var pagesTxt = res.pages + (res.pages === 1 ? ' page' : ' pages');
      if (!res.text) {
        setStatus(pagesTxt + ' read, but the PDF has no text in it. It may be a scanned image.', true);
      } else if (id) {
        setStatus(pagesTxt + ' read.');
      } else {
        setStatus(pagesTxt + ' read. Pick the font the PDF was typed in before you convert.');
      }
    }).catch(function (err) {
      var msg = err && err.name === 'PasswordException' ? 'This PDF is locked with a password, so its text could not be read.'
        : 'This PDF could not be read.';
      setStatus(msg, true);
    });
  }

  input.addEventListener('change', function () { handle(input.files && input.files[0]); input.value = ''; });
  // A PDF can be dropped anywhere on the PDF tab. On the other tabs a dropped
  // file is refused, because the browser would open it in place of the page.
  function hasFiles(e) {
    return !!e.dataTransfer && Array.prototype.indexOf.call(e.dataTransfer.types || [], 'Files') !== -1;
  }
  ['dragenter', 'dragover'].forEach(function (ev) {
    window.addEventListener(ev, function (e) {
      if (!hasFiles(e)) return;
      e.preventDefault();
      if (view.hidden) e.dataTransfer.dropEffect = 'none';
      else view.classList.add('dragging');
    });
  });
  window.addEventListener('dragleave', function (e) { if (!e.relatedTarget) view.classList.remove('dragging'); });
  window.addEventListener('drop', function (e) {
    view.classList.remove('dragging');
    if (!hasFiles(e)) return;
    e.preventDefault();
    if (!view.hidden) handle(e.dataTransfer.files[0]);
  });
  out.addEventListener('input', count);
  pick.addEventListener('change', showFont);
  document.getElementById('pdfConvert').addEventListener('click', function () {
    if (!window.GCApp || window.GCApp.needsText(out)) return;
    // If the text is as read from the PDF, English and numbers in ordinary fonts stay as they are.
    var unchanged = lastRead && lastRead.text === out.value && lastRead.marked !== lastRead.text;
    window.GCApp.openInConverter(out.value, pick.value, unchanged ? function (font, conv) { return convertMarked(lastRead.marked, font, conv); } : null);
  });
  showFont();
  count();
})();
