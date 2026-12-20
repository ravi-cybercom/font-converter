(function () {
  'use strict';
  var fonts = window.GujFonts;
  var conv = window.GujConverter;
  var langs = {
    gu: { name: 'Gujarati', fonts: ['sulekh', 'bharti-gopika', 'gopika-two', 'shree-guj-768'] },
    hi: { name: 'Hindi', fonts: ['hi-sulekh', 'hi-bharati-sangam-two', 'hi-shree-dev-0714'] }
  };

  // Font family names the legacy fonts install under, tried in order.
  var families = {
    'sulekh': ['GC Sulekh', 'Sulekh', 'Guj_Regular_Bold_SULEKH', 'Guj_Simple_Normal_SULEKH', 'SULEKH'],
    'bharti-gopika': ['GC Bharti Gopika', 'Bharti Gopika', 'B Bharati AmarTwo', 'BhartiGopika', 'Gopika'],
    'gopika-two': ['GC Gopika Two', 'Gopika Two', 'GopikaTwo', 'Gopika2'],
    'shree-guj-768': ['Shree-Guj-0768', 'SHREE_GUJ_OTF_0768', 'Shree Guj 768', 'Shree768'],
    'hi-sulekh': ['GC Hindi Sulekh', 'Hin_Devnagri_Bold_SULEKH', 'Hindi Sulekh', 'SULEKH'],
    'hi-bharati-sangam-two': ['B Bharati Sangam Two', 'BBharatiSangamTwo', 'Bharati Sangam Two'],
    'hi-shree-dev-0714': ['SHREE-DEV-0714', 'Shree-Dev-0714', 'Shree Dev 0714', 'SHREE_DEV_OTF_0714']
  };

  var sel = document.getElementById('legacyFont');
  var legacy = document.getElementById('legacy');
  var unicode = document.getElementById('unicode');
  var title = document.getElementById('title');
  var fontStatus = document.getElementById('fontStatus');
  var lang = 'gu';

  function fillFonts() {
    sel.innerHTML = '';
    langs[lang].fonts.forEach(function (id) {
      var o = document.createElement('option');
      o.value = id; o.textContent = fonts[id].name;
      sel.appendChild(o);
    });
  }

  function setLang(next, fontId) {
    lang = next;
    document.querySelectorAll('.tab').forEach(function (t) {
      t.setAttribute('aria-selected', t.getAttribute('data-lang') === lang ? 'true' : 'false');
    });
    document.querySelectorAll('.lang-name').forEach(function (el) { el.textContent = langs[lang].name; });
    unicode.setAttribute('lang', lang);
    fillFonts();
    if (fontId && langs[lang].fonts.indexOf(fontId) !== -1) sel.value = fontId;
    applyFont();
  }

  var loaded = {}; // font id -> family loaded from a file

  function applyFont() {
    var id = sel.value;
    var list = (loaded[id] ? ['"' + loaded[id] + '"'] : []).concat(families[id].map(function (f) { return '"' + f + '"'; }));
    legacy.style.fontFamily = list.join(', ') + ', serif';
    var name = fonts[id].name;
    title.textContent = langs[lang].name + ' ' + name + ' to Unicode Converter';
    document.title = name + ' to Unicode | Unicode to ' + name + ' | ' + langs[lang].name + ' Font Converter';
    if (history.replaceState) history.replaceState(null, '', '#' + id);
    fontStatus.textContent = loaded[id] ? 'Using the font file you loaded.' : '';
  }

  function count(el, out) {
    var n = Array.from(el.value).length;
    document.getElementById(out).textContent = n + (n === 1 ? ' character' : ' characters');
  }

  document.querySelectorAll('.tab').forEach(function (t) {
    t.addEventListener('click', function () {
      var next = t.getAttribute('data-lang');
      if (next === lang) return;
      legacy.value = ''; unicode.value = '';
      count(legacy, 'legacyCount'); count(unicode, 'unicodeCount');
      setLang(next);
    });
  });

  document.getElementById('toUnicode').addEventListener('click', function () {
    unicode.value = conv.toUnicode(legacy.value, fonts[sel.value]);
    count(unicode, 'unicodeCount');
  });
  document.getElementById('toLegacy').addEventListener('click', function () {
    legacy.value = conv.toLegacy(unicode.value, fonts[sel.value]);
    count(legacy, 'legacyCount');
  });
  legacy.addEventListener('input', function () { count(legacy, 'legacyCount'); });
  unicode.addEventListener('input', function () { count(unicode, 'unicodeCount'); });
  sel.addEventListener('change', applyFont);

  document.querySelectorAll('[data-copy]').forEach(function (b) {
    b.addEventListener('click', function () {
      var el = document.getElementById(b.getAttribute('data-copy'));
      var done = function () { b.textContent = 'Copied'; setTimeout(function () { b.textContent = 'Copy'; }, 1200); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(el.value).then(done, function () { el.select(); document.execCommand('copy'); done(); });
      else { el.select(); document.execCommand('copy'); done(); }
    });
  });
  document.querySelectorAll('[data-clear]').forEach(function (b) {
    b.addEventListener('click', function () {
      var id = b.getAttribute('data-clear');
      document.getElementById(id).value = '';
      count(document.getElementById(id), id + 'Count');
    });
  });

  document.getElementById('fontFile').addEventListener('change', function (e) {
    var file = e.target.files && e.target.files[0];
    if (!file || !window.FontFace) return;
    var id = sel.value;
    var family = 'user-' + id;
    file.arrayBuffer().then(function (buf) {
      var ff = new FontFace(family, buf);
      return ff.load().then(function (f) {
        document.fonts.add(f);
        loaded[id] = family;
        applyFont();
      });
    }).catch(function () {
      fontStatus.textContent = 'That file could not be read as a font.';
    });
  });

  // #hindi, #hi or a Hindi font id opens the Hindi tab
  var hash = (location.hash || '').replace('#', '');
  if (hash === 'hindi' || hash === 'hi') setLang('hi');
  else if (hash === 'gujarati' || hash === 'gu') setLang('gu');
  else if (fonts[hash] && fonts[hash].lang === 'hi') setLang('hi', hash);
  else setLang('gu', fonts[hash] ? hash : null);
})();
