// Font picker: a pill button with its own list, drawn over each <select class="chip-select">.
// The <select> stays in the page (hidden) and holds the value, so the rest of the
// code reads and sets it as before; call GCDropdown.sync(select) after setting
// its value or options from code.
(function () {
  'use strict';
  var all = [];
  var uid = 0;

  function make(select) {
    var id = 'dd' + (++uid);
    var wrap = document.createElement('div');
    wrap.className = 'dd';
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'dd-button';
    btn.id = id + '-button';
    btn.setAttribute('aria-haspopup', 'listbox');
    btn.setAttribute('aria-expanded', 'false');
    btn.innerHTML = '<span class="dd-value"></span><span class="dd-note"></span><svg class="dd-chevron" width="12" height="8" viewBox="0 0 12 8" aria-hidden="true"><path d="M1 1.5l5 5 5-5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    var list = document.createElement('ul');
    list.className = 'dd-list';
    list.id = id + '-list';
    list.setAttribute('role', 'listbox');
    list.setAttribute('tabindex', '-1');
    list.hidden = true;
    btn.setAttribute('aria-controls', list.id);

    select.parentNode.insertBefore(wrap, select);
    wrap.appendChild(select);
    wrap.appendChild(btn);
    wrap.appendChild(list);
    select.classList.add('dd-native');
    select.setAttribute('tabindex', '-1');
    select.setAttribute('aria-hidden', 'true');
    // A <label for> on the select now names and focuses the button.
    var label = document.querySelector('label[for="' + select.id + '"]');
    if (label) label.setAttribute('for', btn.id);

    var dd = { select: select, label: label, wrap: wrap, btn: btn, list: list, active: -1 };
    all.push(dd);

    btn.addEventListener('click', function () { isOpen(dd) ? close(dd) : open(dd); });
    btn.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); open(dd); }
    });
    list.addEventListener('keydown', function (e) { keys(dd, e); });
    list.addEventListener('click', function (e) {
      var li = e.target.closest('[role="option"]');
      if (li) choose(dd, Number(li.getAttribute('data-index')));
    });
    list.addEventListener('mousemove', function (e) {
      var li = e.target.closest('[role="option"]');
      if (li) setActive(dd, Number(li.getAttribute('data-index')));
    });
    select.addEventListener('change', function () { sync(select); });
    new MutationObserver(function () { sync(select); }).observe(select, { childList: true, subtree: true });
    sync(select);
  }

  function options(dd) { return Array.prototype.slice.call(dd.select.options); }

  function render(dd) {
    var html = '';
    var lastGroup = null;
    options(dd).forEach(function (o, i) {
      var g = o.parentNode && o.parentNode.tagName === 'OPTGROUP' ? o.parentNode.label : null;
      if (g && g !== lastGroup) html += '<li class="dd-group" role="presentation">' + esc(g) + '</li>';
      lastGroup = g;
      var sel = i === dd.select.selectedIndex;
      html += '<li role="option" class="dd-option" id="' + dd.list.id + '-' + i + '" data-index="' + i + '" aria-selected="' + sel + '">' +
        '<span>' + esc(o.textContent) + '</span>' +
        '<svg class="dd-check" width="14" height="11" viewBox="0 0 14 11" aria-hidden="true"><path d="M1.5 5.5l4 4 7-8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></li>';
    });
    dd.list.innerHTML = html;
  }

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  function sync(select) {
    all.forEach(function (dd) {
      if (dd.select !== select) return;
      var o = select.options[select.selectedIndex];
      dd.btn.querySelector('.dd-value').textContent = o ? o.textContent : '';
      // When two groups hold a font of the same name, the group shows too.
      var twin = o && options(dd).some(function (x) { return x !== o && x.textContent === o.textContent; });
      var group = twin && o.parentNode.tagName === 'OPTGROUP' ? o.parentNode.label : '';
      dd.btn.querySelector('.dd-note').textContent = group;
      if (dd.label) dd.btn.setAttribute('aria-label', [dd.label.textContent.trim() + ':', o ? o.textContent : '', group].join(' ').trim());
      dd.btn.disabled = select.disabled;
      render(dd);
    });
  }

  function isOpen(dd) { return !dd.list.hidden; }

  function open(dd) {
    all.forEach(function (o) { if (o !== dd) close(o); });
    render(dd);
    dd.list.hidden = false;
    dd.wrap.classList.add('open');
    dd.btn.setAttribute('aria-expanded', 'true');
    setActive(dd, Math.max(0, dd.select.selectedIndex));
    dd.list.focus();
  }

  function close(dd, focusButton) {
    if (!isOpen(dd)) return;
    dd.list.hidden = true;
    dd.wrap.classList.remove('open');
    dd.btn.setAttribute('aria-expanded', 'false');
    dd.list.removeAttribute('aria-activedescendant');
    if (focusButton) dd.btn.focus();
  }

  function setActive(dd, i) {
    var n = dd.select.options.length;
    if (!n) return;
    i = Math.max(0, Math.min(n - 1, i));
    dd.active = i;
    Array.prototype.forEach.call(dd.list.querySelectorAll('[role="option"]'), function (li) {
      li.classList.toggle('active', Number(li.getAttribute('data-index')) === i);
    });
    var li = document.getElementById(dd.list.id + '-' + i);
    if (li) {
      dd.list.setAttribute('aria-activedescendant', li.id);
      if (li.scrollIntoView) li.scrollIntoView({ block: 'nearest' });
    }
  }

  function choose(dd, i) {
    if (dd.select.selectedIndex !== i) {
      dd.select.selectedIndex = i;
      dd.select.dispatchEvent(new Event('change', { bubbles: true }));
    }
    sync(dd.select);
    close(dd, true);
  }

  function keys(dd, e) {
    var n = dd.select.options.length;
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive(dd, dd.active + 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(dd, dd.active - 1); }
    else if (e.key === 'Home') { e.preventDefault(); setActive(dd, 0); }
    else if (e.key === 'End') { e.preventDefault(); setActive(dd, n - 1); }
    else if (e.key === 'Enter' || (e.key === ' ' && !(dd.typed && Date.now() - dd.typedAt < 800))) { e.preventDefault(); choose(dd, dd.active); }
    else if (e.key === 'Escape') { e.preventDefault(); close(dd, true); }
    else if (e.key === 'Tab') { close(dd); }
    else if (e.key.length === 1) {
      // Jump to the next font whose name starts with the letters typed so far.
      var now = Date.now();
      dd.typed = (now - (dd.typedAt || 0) < 800 ? dd.typed : '') + e.key.toLowerCase();
      dd.typedAt = now;
      for (var j = dd.typed.length > 1 ? 0 : 1; j <= n; j++) {
        var idx = (dd.active + j) % n;
        if (dd.select.options[idx].textContent.trim().toLowerCase().indexOf(dd.typed) === 0) { setActive(dd, idx); break; }
      }
    }
  }

  document.addEventListener('mousedown', function (e) {
    all.forEach(function (dd) { if (!dd.wrap.contains(e.target)) close(dd); });
  });
  window.addEventListener('blur', function () { all.forEach(function (dd) { close(dd); }); });

  window.GCDropdown = { sync: sync };
  Array.prototype.forEach.call(document.querySelectorAll('select.chip-select:not([disabled])'), make);
})();
