(function () {
  'use strict';
  var fonts = window.GujFonts;
  var conv = window.GujConverter;
  var langs = {
    gu: {
      name: 'Gujarati',
      fonts: ['sulekh', 'bharti-gopika', 'gopika-two', 'shree-guj-768'],
      // Used now and then: listed after the main fonts.
      more: [
        'lmg-arun', 'lmg-laxmi', 'lmg-manoj', 'lmg-paras', 'lmg-rupen',
        'terafont-varun', 'terafont-akash', 'terafont-chandan', 'terafont-kinnari', 'terafont-trilochan',
        'harikrishna', 'hari', 'ghanshyam', 'nilkanth', 'nil', 'yogi', 'amrut', 'ankit', 'fancy', 'muni', 'pragji', 'sugam', 'viragb',
        'gopika', 'gopika-two-arpita', 'title-two', 'sms-alok-two', 'kap-127', 'eklg-13b'
      ]
    },
    hi: {
      name: 'Hindi',
      fonts: ['hi-sulekh', 'hi-bharati-sangam-two', 'hi-shree-dev-0714'],
      more: [
        'hi-kruti-dev-010', 'hi-kruti-dev-020', 'hi-kruti-dev-040', 'hi-kruti-dev-050', 'hi-kruti-dev-060', 'hi-kruti-dev-080', 'hi-kruti-dev-140',
        'hi-devlys-010', 'hi-devlys-020', 'hi-devlys-030', 'hi-agra',
        'hi-chanakya', 'hi-walkman-chanakya',
        'hi-shree-dev-0708', 'hi-shree-dev-0709', 'hi-shree-dev-0710', 'hi-shree-dev7-0708', 'hi-shree-dev7-0709', 'hi-shree-dev7-0712',
        'hi-dv-tt-surekh', 'hi-dv-tt-yogesh', 'hi-dvb-tt-yogesh-en', 'hi-dv-tt-ganesh', 'hi-dv-shree-0709',
        'hi-shusha', 'hi-shusha-02', 'hi-shusha-05', 'hi-shivaji-01', 'hi-shivaji-02', 'hi-shivaji-05'
      ]
    }
  };

  // Font family names the legacy fonts install under, tried in order.
  var families = {
    'sulekh': ['GC Sulekh', 'Sulekh', 'Guj_Regular_Bold_SULEKH', 'Guj_Simple_Normal_SULEKH', 'SULEKH'],
    'bharti-gopika': ['GC Bharti Gopika', 'Bharti Gopika', 'B Bharati AmarTwo', 'BhartiGopika', 'Gopika'],
    'gopika-two': ['GC Gopika Two', 'Gopika Two', 'GopikaTwo', 'Gopika2'],
    'shree-guj-768': ['GC Shree Guj', 'Shree-Guj-0768', 'SHREE_GUJ_OTF_0768', 'Shree Guj 768', 'Shree768'],
    'hi-sulekh': ['GC Hindi Sulekh', 'Hin_Devnagri_Bold_SULEKH', 'Hindi Sulekh', 'SULEKH'],
    'hi-bharati-sangam-two': ['GC Bharati Kautilya', 'B Bharati Sangam Two', 'BBharatiSangamTwo', 'Bharati Sangam Two'],
    'hi-shree-dev-0714': ['GC Shree Dev', 'SHREE-DEV-0714', 'Shree-Dev-0714', 'Shree Dev 0714', 'SHREE_DEV_OTF_0714']
  };

  // The other fonts are shown with the copy installed on the computer, if any.
  var installed = {
    'lmg-arun': ['LMG-Arun', 'Lohit BKMAN'], 'lmg-laxmi': ['LMG-Laxmi'], 'lmg-manoj': ['LMG-Manoj'], 'lmg-paras': ['LMG-Paras'], 'lmg-rupen': ['LMG-Rupen'],
    'terafont-varun': ['TERAFONT-VARUN'], 'terafont-akash': ['TERAFONT-AKASH', 'TERAFONT-AAKASH'], 'terafont-chandan': ['TERAFONT-CHANDAN', 'TERAFONT-CHANDANA'],
    'terafont-kinnari': ['TERAFONT-KINNARI'], 'terafont-trilochan': ['TERAFONT-TRILOCHAN', 'TERAFONT-TRILOCHANA'],
    'gopika-two-arpita': ['GopikaTwo'], 'title-two': ['TitleTwo'], 'sms-alok-two': ['AlokTwo', 'SMS Alok Two'],
    'kap-127': ['KAP127', 'KAP 127'], 'eklg-13b': ['EKLG-13B', 'EKLG-13'],
    'hi-chanakya': ['Chanakya'], 'hi-walkman-chanakya': ['Walkman-Chanakya-905', 'Walkman-Chanakya905', 'W-C905N'],
    'hi-shree-dev-0708': ['SHREE-DEV-0708'], 'hi-shree-dev-0709': ['SHREE-DEV-0709'], 'hi-shree-dev-0710': ['SHREE-DEV-0710'],
    'hi-shree-dev7-0708': ['SHREE-DEV7-0708'], 'hi-shree-dev7-0709': ['SHREE-DEV7-0709'], 'hi-shree-dev7-0712': ['SHREE-DEV7-0712'],
    'hi-dv-tt-surekh': ['DV-TTSurekh', 'DVB-TTSurekh', 'DVW-TTSurekh'], 'hi-dv-tt-yogesh': ['DV-TTYogesh', 'DVB-TTYogesh', 'DVW-TTYogesh'],
    'hi-dvb-tt-yogesh-en': ['DVB-TTYogeshEN', 'DV-TTYogeshEN'], 'hi-dv-tt-ganesh': ['DV-TTGanesh', 'DVB-TTGanesh'], 'hi-dv-shree-0709': ['DV-SHREE-0709'],
    'hi-shusha-02': ['Shusha02'], 'hi-shusha-05': ['Shusha05'], 'hi-shivaji-01': ['Shivaji01'], 'hi-shivaji-02': ['Shivaji02'], 'hi-shivaji-05': ['Shivaji05']
  };
  function allFonts(l) { return langs[l].fonts.concat(langs[l].more || []); }
  allFonts('gu').concat(allFonts('hi')).forEach(function (id) {
    if (!families[id]) families[id] = (installed[id] || []).concat(fonts[id].name);
  });

  var sel = document.getElementById('legacyFont');
  var legacy = document.getElementById('legacy');
  var unicode = document.getElementById('unicode');
  var lang = 'gu';
  // Each language keeps its own text and font while the other one is open.
  var drafts = {};

  function addGroup(select, label) {
    var g = document.createElement('optgroup');
    g.label = label;
    select.appendChild(g);
    return g;
  }
  function addOptions(parent, ids) {
    ids.forEach(function (id) {
      var o = document.createElement('option');
      o.value = id; o.textContent = fonts[id].name;
      parent.appendChild(o);
    });
  }
  var pdfFont = document.getElementById('pdfFont');
  if (pdfFont) {
    addOptions(addGroup(pdfFont, 'Gujarati'), langs.gu.fonts);
    addOptions(addGroup(pdfFont, 'Hindi'), langs.hi.fonts);
    addOptions(addGroup(pdfFont, 'Other Gujarati Fonts'), langs.gu.more);
    addOptions(addGroup(pdfFont, 'Other Hindi Fonts'), langs.hi.more);
  }

  function fillFonts() {
    sel.innerHTML = '';
    if (!langs[lang].more) { addOptions(sel, langs[lang].fonts); return; }
    addOptions(addGroup(sel, 'Most Used'), langs[lang].fonts);
    addOptions(addGroup(sel, 'Other Fonts'), langs[lang].more);
  }

  var converterView = document.getElementById('converterView');
  var pdfView = document.getElementById('pdfView');

  // Shows the converter or the PDF tab and marks the chosen tab.
  function showView(view) {
    if (converterView) converterView.hidden = view !== 'converter';
    if (pdfView) pdfView.hidden = view !== 'pdf';
    document.querySelectorAll('.tab').forEach(function (t) {
      var on = view === 'pdf' ? t.getAttribute('data-view') === 'pdf' : t.getAttribute('data-lang') === lang;
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.tabIndex = on ? 0 : -1;
      if (on && view !== 'pdf') converterView.setAttribute('aria-labelledby', t.id);
    });
    if (view === 'pdf' && history.replaceState) history.replaceState(null, '', '#pdf');
    moveIndicator();
  }

  // Slides the white pill under the chosen tab.
  function moveIndicator() {
    var bar = document.querySelector('.tabs');
    var pill = bar && bar.querySelector('.tab-indicator');
    var on = bar && bar.querySelector('.tab[aria-selected="true"]');
    if (!pill || !on || !on.offsetWidth) return;
    pill.style.width = on.offsetWidth + 'px';
    pill.style.transform = 'translateX(' + on.offsetLeft + 'px)';
    bar.classList.add('ready');
  }
  window.addEventListener('resize', moveIndicator);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(moveIndicator);

  function setLang(next, fontId) {
    if (next !== lang) {
      drafts[lang] = { legacy: legacy.value, unicode: unicode.value, font: sel.value };
      var draft = drafts[next] || { legacy: '', unicode: '', font: null };
      legacy.value = draft.legacy; unicode.value = draft.unicode;
      fontId = fontId || draft.font;
    }
    lang = next;
    showView('converter');
    document.querySelectorAll('.lang-name').forEach(function (el) { el.textContent = langs[lang].name; });
    unicode.setAttribute('lang', lang);
    fillFonts();
    if (fontId && allFonts(lang).indexOf(fontId) !== -1) sel.value = fontId;
    applyFont();
    count(legacy, 'legacyCount'); count(unicode, 'unicodeCount');
  }

  function applyFont() {
    var id = sel.value;
    var list = (families[id].map(function (f) { return '"' + f + '"'; }));
    legacy.style.fontFamily = list.join(', ') + ', serif';
    if (window.GCDropdown) window.GCDropdown.sync(sel);
    if (history.replaceState) history.replaceState(null, '', '#' + id);
  }

  function count(el, out) {
    var n = Array.from(el.value).length;
    document.getElementById(out).textContent = n + (n === 1 ? ' character' : ' characters');
    syncTools(el);
  }

  // Copy and Clear only work when their box has text.
  function syncTools(el) {
    document.querySelectorAll('[data-copy="' + el.id + '"], [data-clear="' + el.id + '"]').forEach(function (b) {
      b.disabled = !el.value;
    });
  }

  function say(text) {
    var live = document.getElementById('live');
    if (live) live.textContent = text;
  }

  // Shows a result from its first line, and scrolls to it when the boxes are
  // stacked and it is off the screen.
  function reveal(el) {
    el.scrollTop = 0;
    el.closest('.card').scrollIntoView({ block: 'nearest' });
    say('Converted');
  }

  // With nothing to convert, points to the box that needs text and leaves the
  // other box as it is.
  function needsText(el) {
    if (el.value.trim()) return false;
    el.focus();
    return true;
  }

  document.querySelectorAll('.tab').forEach(function (t) {
    t.addEventListener('click', function () {
      if (t.getAttribute('data-view') === 'pdf') { showView('pdf'); return; }
      var next = t.getAttribute('data-lang');
      if (next === lang && converterView && !converterView.hidden) return;
      if (next === lang) { setLang(next, sel.value); return; }
      setLang(next);
    });
  });

  // Arrow keys, Home and End move between the tabs.
  document.querySelector('.tabs').addEventListener('keydown', function (e) {
    var tabs = Array.prototype.slice.call(document.querySelectorAll('.tab'));
    var at = tabs.indexOf(document.activeElement);
    var to = { ArrowRight: at + 1, ArrowLeft: at - 1, Home: 0, End: tabs.length - 1 }[e.key];
    if (at < 0 || to === undefined) return;
    e.preventDefault();
    var tab = tabs[(to + tabs.length) % tabs.length];
    tab.focus();
    tab.click();
  });

  // Shows a spinner on the button while the text converts. The work starts after
  // the browser has drawn the spinner, so it shows even for very long text.
  function busy(btn, work) {
    if (btn.classList.contains('busy')) return;
    var buttons = document.querySelectorAll('#toUnicode, #toLegacy, #pdfConvert');
    Array.prototype.forEach.call(buttons, function (b) { b.disabled = true; });
    btn.classList.add('busy');
    btn.setAttribute('aria-busy', 'true');
    var done = function () {
      btn.classList.remove('busy');
      btn.removeAttribute('aria-busy');
      Array.prototype.forEach.call(buttons, function (b) { b.disabled = false; });
    };
    (window.requestAnimationFrame || function (f) { return setTimeout(f, 16); })(function () {
      setTimeout(function () {
        try { work(); } finally { done(); }
      }, 0);
    });
  }

  document.getElementById('toUnicode').addEventListener('click', function () {
    var btn = this;
    if (needsText(legacy)) return;
    busy(btn, function () {
      unicode.value = conv.toUnicode(legacy.value, fonts[sel.value]);
      count(unicode, 'unicodeCount');
      reveal(unicode);
    });
  });
  document.getElementById('toLegacy').addEventListener('click', function () {
    var btn = this;
    if (needsText(unicode)) return;
    busy(btn, function () {
      legacy.value = conv.toLegacy(unicode.value, fonts[sel.value]);
      count(legacy, 'legacyCount');
      reveal(legacy);
    });
  });
  // After a paste, switch the font picker to the font the text looks typed in,
  // when that font is clearly a better fit than the one picked.
  function pickFontFor(text) {
    var pick = function (ids) { return (ids || []).map(function (id) { return fonts[id]; }); };
    var font = conv.chooseFont(text, pick(langs[lang].fonts), pick(langs[lang].more), fonts[sel.value]);
    if (font) { sel.value = font.id; applyFont(); }
  }
  legacy.addEventListener('paste', function () {
    setTimeout(function () { pickFontFor(legacy.value); }, 0);
  });
  legacy.addEventListener('input', function () { count(legacy, 'legacyCount'); });
  unicode.addEventListener('input', function () { count(unicode, 'unicodeCount'); });
  sel.addEventListener('change', applyFont);

  document.querySelectorAll('[data-copy]').forEach(function (b) {
    b.addEventListener('click', function () {
      var el = document.getElementById(b.getAttribute('data-copy'));
      var done = function () { b.textContent = 'Copied'; say('Copied'); setTimeout(function () { b.textContent = 'Copy'; say(''); }, 1200); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(el.value).then(done, function () { el.select(); document.execCommand('copy'); done(); });
      else { el.select(); document.execCommand('copy'); done(); }
    });
  });
  document.querySelectorAll('[data-clear]').forEach(function (b) {
    b.addEventListener('click', function () {
      var id = b.getAttribute('data-clear');
      var el = document.getElementById(id);
      el.value = '';
      count(el, id + 'Count');
      el.focus();
    });
  });

  // Used by the PDF tab.
  window.GCApp = {
    syncTools: syncTools,
    needsText: needsText,
    familyCss: function (id) {
      return families[id] ? families[id].map(function (f) { return '"' + f + '"'; }).join(', ') + ', serif' : '';
    },
    openInConverter: function (text, fontId, convert) {
      busy(document.getElementById('pdfConvert'), function () {
        var next = fonts[fontId] && fonts[fontId].lang === 'hi' ? 'hi' : 'gu';
        setLang(next, fontId);
        legacy.value = text;
        unicode.value = convert ? convert(fonts[sel.value], conv) : conv.toUnicode(text, fonts[sel.value]);
        count(legacy, 'legacyCount'); count(unicode, 'unicodeCount');
        reveal(unicode);
      });
    }
  };

  // #pdf opens the PDF tab; #hindi, #hi or a Hindi font id opens the Hindi tab
  var hash = (location.hash || '').replace('#', '');
  if (hash === 'hindi' || hash === 'hi') setLang('hi');
  else if (hash === 'gujarati' || hash === 'gu') setLang('gu');
  else if (fonts[hash] && fonts[hash].lang === 'hi') setLang('hi', hash);
  else setLang('gu', fonts[hash] ? hash : null);
  if (hash === 'pdf') showView('pdf');
})();
