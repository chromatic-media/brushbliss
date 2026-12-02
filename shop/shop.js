/* Brush Bliss shop looks: filters, search, saved hearts, picture thumbs, Back. Shared by the bargain + store looks. */
(function () {
  var KEY = 'bb-shop-saved', saved = {};
  try { saved = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { saved = {}; }
  function keep() { try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch (e) {} }
  var items = [].slice.call(document.querySelectorAll('.filt [data-k]'));
  var onIndex = items.length > 0;
  var state = { c: 'all', q: '' };
  var labels = {};
  [].forEach.call(document.querySelectorAll('[data-f]'), function (a) { if (!labels[a.dataset.f]) labels[a.dataset.f] = a.dataset.label || a.textContent.trim(); });

  function apply(scroll) {
    var q = state.q.trim().toLowerCase(), words = q ? q.split(/\s+/) : [], n = 0;
    items.forEach(function (el) {
      var ok = state.c === 'all' || (state.c === 'saved' ? !!saved[el.dataset.k] : (' ' + el.dataset.c + ' ').indexOf(' ' + state.c + ' ') >= 0);
      if (ok && words.length) ok = words.every(function (w) { return el.dataset.s.indexOf(w) >= 0 || el.dataset.s.indexOf(w.replace(/s$/, '')) >= 0; });
      el.hidden = !ok; if (ok && el.closest('[data-results]')) n++;
    });
    [].forEach.call(document.querySelectorAll('[data-f]'), function (a) { a.classList.toggle('on', a.dataset.f === state.c && !q); });
    var busy = state.c !== 'all' || !!q;
    document.body.classList.toggle('filtering', busy);
    var what = q ? '“' + state.q.trim() + '”' : (state.c === 'saved' ? 'Saved' : (labels[state.c] || 'Everything'));
    [].forEach.call(document.querySelectorAll('[data-count]'), function (s) { s.textContent = n + (n === 1 ? ' result' : ' results') + (busy ? ' for ' + what : ''); });
    [].forEach.call(document.querySelectorAll('[data-empty]'), function (s) { s.hidden = n > 0; s.textContent = state.c === 'saved' && !q ? 'Nothing saved yet. Tap a heart to save a favourite.' : 'Nothing matched. Try "moon", "mat" or "flowers".'; });
    [].forEach.call(document.querySelectorAll('input[name=q]'), function (i) { if (document.activeElement !== i) i.value = state.q; });
    if (scroll) { var r = document.querySelector('[data-scroll]') || document.querySelector('[data-results]'); if (r) { var y = r.getBoundingClientRect().top + window.scrollY - (document.querySelector('[data-stick]') ? document.querySelector('[data-stick]').offsetHeight + 8 : 8); window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' }); } }
  }
  function go(c, q, scroll) {
    if (!onIndex) { location.href = 'index.html' + (q ? '?q=' + encodeURIComponent(q) : (c && c !== 'all' ? '?c=' + c : '')); return; }
    state.c = c || 'all'; state.q = q || '';
    try { history.replaceState(null, '', location.pathname + (state.q ? '?q=' + encodeURIComponent(state.q) : (state.c !== 'all' ? '?c=' + state.c : ''))); } catch (e) {}
    apply(scroll);
  }
  document.addEventListener('click', function (e) {
    var f = e.target.closest('[data-f]');
    if (f) { if (onIndex) { e.preventDefault(); go(f.dataset.f, '', !f.hasAttribute('data-top')); if (f.hasAttribute('data-top')) window.scrollTo({ top: 0, behavior: 'smooth' }); } return; }
    var h = e.target.closest('[data-save]');
    if (h) { e.preventDefault(); e.stopPropagation(); var k = h.dataset.save; if (saved[k]) delete saved[k]; else saved[k] = 1; keep(); mark(); if (onIndex && state.c === 'saved') apply(false); return; }
    var t = e.target.closest('.thumbs img');
    if (t) { var big = document.querySelector('.big img'); big.src = t.src; big.alt = t.alt; [].forEach.call(document.querySelectorAll('.thumbs img'), function (x, i) { x.classList.toggle('on', x === t); if (x === t) { var c = document.querySelector('.cnt'); if (c) c.textContent = (i + 1) + ' / ' + document.querySelectorAll('.thumbs img').length; } }); return; }
    var b = e.target.closest('[data-back]');
    if (b) { e.preventDefault(); var same = document.referrer && document.referrer.indexOf(location.origin) === 0; if (same && history.length > 1) history.back(); else location.href = 'index.html'; }
  });
  [].forEach.call(document.querySelectorAll('form.search'), function (fm) {
    var i = fm.querySelector('input[name=q]');
    fm.addEventListener('submit', function (e) { e.preventDefault(); i.blur(); go('all', i.value, true); });
    if (onIndex) i.addEventListener('input', function () { state.c = 'all'; state.q = i.value; apply(false); });
  });
  function mark() {
    var n = Object.keys(saved).length;
    [].forEach.call(document.querySelectorAll('[data-save]'), function (h) { var on = !!saved[h.dataset.save]; h.classList.toggle('on', on); h.setAttribute('aria-pressed', on); var l = h.querySelector('em'); if (l) l.textContent = on ? 'Saved' : 'Save'; });
    [].forEach.call(document.querySelectorAll('[data-saved-n]'), function (s) { s.textContent = n; s.hidden = !n; });
  }
  mark();
  if (onIndex) { var p = new URLSearchParams(location.search); state.c = p.get('c') || 'all'; state.q = p.get('q') || ''; apply(!!(p.get('c') || p.get('q'))); }
})();
