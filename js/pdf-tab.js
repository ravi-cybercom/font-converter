// PDF tab: reads the text out of a PDF in the browser (pdf.js, no server) so
// text typed in an old non Unicode font can be copied or sent to the converter.
(function () {
  'use strict';

  var PDFJS_URL = 'vendor/pdfjs/pdf.min.mjs?v=1';
  var WORKER_URL = 'vendor/pdfjs/pdf.worker.min.mjs?v=1';

  // Which converter font a PDF font name points to. First match wins.
  var FONT_HINTS = [
    [/sulekh/i, function (n) { return /devn|devanag|hin/i.test(n) ? 'hi-sulekh' : 'sulekh'; }],
    [/gopika\s*-?\s*two|gopikatwo|gopika2/i, 'gopika-two'],
    [/sangam/i, 'hi-bharati-sangam-two'],
    [/amar\s*two|amartwo|bharti|bharati|gopika/i, 'bharti-gopika'],
    [/shree.?guj/i, 'shree-guj-768'],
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
      if (FONT_HINTS[i][0].test(name)) {
        var r = FONT_HINTS[i][1];
        return typeof r === 'function' ? r(name) : r;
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

  // Joins one page's text items into the same lines as the PDF: a new line where
  // the PDF moves down a line, a blank line where it leaves a bigger gap (a new
  // paragraph), and a space where words on one line are drawn apart.
  // When plain(fontName) says a run is in an ordinary font (English, numbers), the run
  // is wrapped in U+E000/U+E001 so the converter can leave it as it is.
  function pageText(items, plain) {
    var lines = [];          // finished lines; '' marks a blank line
    var cur = '';
    var lastY = null, lastEndX = null, lastH = 0;
    function endLine() { lines.push(cur.replace(/[ \t]+$/, '')); cur = ''; }
    // The usual distance between lines (the median), to tell a new line from a paragraph gap.
    var steps = [], py = null;
    items.forEach(function (it) {
      if (!it.str || !it.transform) return;
      var hh = Math.abs(it.height || it.transform[3] || 0) || 10;
      if (py !== null && Math.abs(py - it.transform[5]) > hh * 0.4) steps.push(Math.abs(py - it.transform[5]));
      py = it.transform[5];
    });
    steps.sort(function (a, b) { return a - b; });
    var lineStep = steps.length ? steps[Math.floor(steps.length / 2)] : null;
    items.forEach(function (it) {
      if (typeof it.str !== 'string') return;
      var t = it.transform || [1, 0, 0, 1, 0, 0];
      var x = t[4], y = t[5];
      var h = Math.abs(it.height || t[3] || 0) || lastH || 10;
      if (it.str === '' && !it.hasEOL) return;
      if (lastY !== null && it.str !== '') {
        var dy = lastY - y;
        if (Math.abs(dy) > h * 0.4) {
          // Moved to another line.
          if (cur !== '') endLine();
          if (lineStep !== null && Math.abs(dy) > Math.max(lineStep, h) * 1.5) lines.push('');
          lastEndX = null;
        } else if (lastEndX !== null && x - lastEndX > h * 0.2 && !/\s$/.test(cur) && !/^\s/.test(it.str)) {
          cur += ' ';
        }
      }
      var piece = cleanText(it.str);
      if (plain && piece && plain(it.fontName)) piece = '\uE000' + piece + '\uE001';
      cur += piece;
      if (it.str !== '') {
        lastY = y; lastH = h;
        lastEndX = x + (it.width || 0);
      }
      if (it.hasEOL) { if (cur !== '') endLine(); lastEndX = null; }
    });
    if (cur !== '') endLine();
    // Blank lines come only from the PDF's own gaps; never two in a row.
    var out = [];
    lines.forEach(function (l) {
      if (l === '' && (out.length === 0 || out[out.length - 1] === '')) return;
      out.push(l);
    });
    while (out.length && out[out.length - 1] === '') out.pop();
    return out.join('\n');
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
        return { text: marked.replace(/[\uE000\uE001]/g, ''), marked: marked, pages: pages.length, fonts: fontNames };
      });
    });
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

  var api = { readPdf: readPdf, convertMarked: convertMarked, pageText: pageText, cleanText: cleanText, fontFor: fontFor, guessFont: guessFont };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }
  window.GCPdf = api;

  // ---- Page wiring ----
  var fonts = window.GujFonts;
  var input = document.getElementById('pdfFile');
  var drop = document.getElementById('pdfDrop');
  var status = document.getElementById('pdfStatus');
  var out = document.getElementById('pdfText');
  var pick = document.getElementById('pdfFont');
  var countEl = document.getElementById('pdfTextCount');
  if (!input || !out) return;

  var lastRead = null;

  function count() {
    var n = Array.from(out.value).length;
    countEl.textContent = n + (n === 1 ? ' character' : ' characters');
  }

  function showFont() {
    var id = pick.value;
    var fam = window.GCApp && window.GCApp.familyCss(id);
    out.style.fontFamily = fam || '';
  }

  function handle(file) {
    if (!file) return;
    if (!/\.pdf$/i.test(file.name) && file.type !== 'application/pdf') {
      status.textContent = 'That file is not a PDF.';
      return;
    }
    status.textContent = 'Reading ' + file.name + '…';
    out.value = ''; count(); lastRead = null;
    file.arrayBuffer().then(function (buf) {
      return readPdf(new Uint8Array(buf), function (n, total) {
        status.textContent = 'Reading page ' + n + ' of ' + total + '…';
      });
    }).then(function (res) {
      out.value = res.text; count(); lastRead = res;
      var id = guessFont(res.fonts);
      if (id) pick.value = id;
      showFont();
      var pagesTxt = res.pages + (res.pages === 1 ? ' page' : ' pages');
      if (!res.text) {
        status.textContent = pagesTxt + ' read, but the PDF has no text in it. It may be a scanned image.';
      } else if (id) {
        status.textContent = pagesTxt + ' read. Font found: ' + fonts[id].name + ' (' + (fonts[id].lang === 'hi' ? 'Hindi' : 'Gujarati') + ').';
      } else {
        status.textContent = pagesTxt + ' read. Pick the font the PDF was typed in before you convert.';
      }
    }).catch(function (err) {
      var msg = err && err.name === 'PasswordException' ? 'This PDF is locked with a password, so its text could not be read.'
        : 'This PDF could not be read.';
      status.textContent = msg;
    });
  }

  input.addEventListener('change', function () { handle(input.files && input.files[0]); input.value = ''; });
  ['dragenter', 'dragover'].forEach(function (ev) {
    drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.add('dragging'); });
  });
  ['dragleave', 'drop'].forEach(function (ev) {
    drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.remove('dragging'); });
  });
  drop.addEventListener('drop', function (e) { handle(e.dataTransfer.files && e.dataTransfer.files[0]); });
  out.addEventListener('input', count);
  pick.addEventListener('change', showFont);
  document.getElementById('pdfConvert').addEventListener('click', function () {
    if (!window.GCApp) return;
    // If the text is as read from the PDF, English and numbers in ordinary fonts stay as they are.
    var unchanged = lastRead && lastRead.text === out.value && lastRead.marked !== lastRead.text;
    window.GCApp.openInConverter(out.value, pick.value, unchanged ? function (font, conv) { return convertMarked(lastRead.marked, font, conv); } : null);
  });
  showFont();
})();
