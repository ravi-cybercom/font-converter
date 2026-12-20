(function () {
  'use strict';
  var fonts = window.GujFonts;
  var conv = window.GujConverter;
  var order = ['sulekh', 'bharti-gopika', 'shree-guj-768'];

  // Font family names the legacy fonts install under, tried in order.
  var families = {
    'sulekh': ['Sulekh', 'Guj_Simple_Normal_SULEKH', 'SULEKH'],
    'bharti-gopika': ['Bharti Gopika', 'BhartiGopika', 'Gopika'],
    'shree-guj-768': ['Shree-Guj-0768', 'SHREE_GUJ_OTF_0768', 'Shree Guj 768', 'Shree768']
  };

  var sel = document.getElementById('legacyFont');
  var legacy = document.getElementById('legacy');
  var unicode = document.getElementById('unicode');
  var title = document.getElementById('title');
  var fontStatus = document.getElementById('fontStatus');

  order.forEach(function (id) {
    var o = document.createElement('option');
    o.value = id; o.textContent = fonts[id].name;
    sel.appendChild(o);
  });

  var fromHash = (location.hash || '').replace('#', '');
  if (fonts[fromHash]) sel.value = fromHash;

  var loaded = {}; // font id -> family loaded from a file

  function applyFont() {
    var id = sel.value;
    var list = (loaded[id] ? ['"' + loaded[id] + '"'] : []).concat(families[id].map(function (f) { return '"' + f + '"'; }));
    legacy.style.fontFamily = list.join(', ') + ', serif';
    title.textContent = fonts[id].name + ' to Unicode Converter';
    document.title = fonts[id].name + ' to Unicode | Unicode to ' + fonts[id].name + ' | Gujarati Font Converter';
    if (history.replaceState) history.replaceState(null, '', '#' + id);
    fontStatus.textContent = loaded[id] ? 'Using the font file you loaded.' : '';
  }

  function count(el, out) {
    var n = Array.from(el.value).length;
    document.getElementById(out).textContent = n + (n === 1 ? ' character' : ' characters');
  }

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

  applyFont();
})();
