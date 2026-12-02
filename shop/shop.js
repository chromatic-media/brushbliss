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
/* cart, recently viewed, share (2026-12-02). Checkout itself happens on her Etsy shop. */
(function () {
  var P = window.BB_P || {}, ETSY = window.BB_ETSY || 'https://www.etsy.com/shop/brushblissarts';
  function get(k, d) { try { return JSON.parse(localStorage.getItem(k) || 'null') || d; } catch (e) { return d; } }
  function put(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  var cart = get('bb-shop-cart', {});
  Object.keys(cart).forEach(function (k) { if (!P[k]) delete cart[k]; });
  function money(n) { return '$' + n.toFixed(2); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function count() { return Object.keys(cart).reduce(function (a, k) { return a + cart[k]; }, 0); }
  var tt;
  function toast(msg, link) {
    var t = document.querySelector('.toast'); if (!t) { t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.innerHTML = esc(msg) + (link ? ' <a href="cart.html">View cart ›</a>' : ''); t.classList.add('show');
    clearTimeout(tt); tt = setTimeout(function () { t.classList.remove('show'); }, 3200);
  }
  function badge() {
    var n = count();
    [].forEach.call(document.querySelectorAll('[data-cart-n]'), function (s) { s.textContent = n; s.hidden = !n; });
    [].forEach.call(document.querySelectorAll('[data-add]'), function (b) {
      var ks = b.dataset.add.split(' '), all = ks.every(function (k) { return cart[k]; });
      b.classList.toggle('incart', all);
      var l = b.querySelector('[data-add-label]'); if (l) l.textContent = all ? 'In your cart ✓' : (l.dataset.addLabel || 'Add to cart');
    });
  }
  function add(ks) {
    var added = 0, one = 0;
    ks.forEach(function (k) { if (!P[k]) return; if (P[k].m) { cart[k] = Math.min((cart[k] || 0) + 1, 5); added++; } else if (!cart[k]) { cart[k] = 1; added++; } else one++; });
    put('bb-shop-cart', cart); badge(); render();
    toast(added ? (added === 1 && ks.length === 1 ? 'Added to your cart.' : 'Added ' + added + ' to your cart.') : 'Already in your cart: there is only one.', true);
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-add]');
    if (a) { e.preventDefault(); e.stopPropagation(); add(a.dataset.add.split(' ')); return; }
    var q = e.target.closest('[data-qty]');
    if (q) { e.preventDefault(); var k = q.dataset.k, d = +q.dataset.qty; cart[k] = Math.max(0, Math.min((cart[k] || 0) + d, P[k] && P[k].m ? 5 : 1)); if (!cart[k]) delete cart[k]; put('bb-shop-cart', cart); badge(); render(); return; }
    var s = e.target.closest('[data-share]');
    if (s) {
      e.preventDefault(); var url = location.href.split('?')[0], title = document.title;
      if (navigator.share) navigator.share({ title: title, url: url }).catch(function () {});
      else if (navigator.clipboard) navigator.clipboard.writeText(url).then(function () { toast('Link copied. Paste it anywhere to share.'); }, function () { toast(url); });
      else toast(url);
    }
  });
  function render() {
    var box = document.querySelector('[data-cart]'); if (!box) return;
    var ks = Object.keys(cart), n = count(), sum = ks.reduce(function (a, k) { return a + P[k].p * cart[k]; }, 0);
    if (!ks.length) { box.innerHTML = '<div class="cempty"><b>Your cart is empty.</b><span>Tap Add to cart on any painting or mat.</span><a class="ckeep" href="index.html">Keep shopping</a></div>'; return; }
    box.innerHTML = '<div class="clines">' + ks.map(function (k) {
      var p = P[k], find = ETSY + '?search_query=' + encodeURIComponent(p.s);
      var qty = p.m ? '<span class="cq"><button data-qty="-1" data-k="' + k + '" aria-label="One less">−</button><b>' + cart[k] + '</b><button data-qty="1" data-k="' + k + '" aria-label="One more"' + (cart[k] >= 5 ? ' disabled' : '') + '>+</button></span>' : '<span class="cone">One of a kind</span>';
      return '<div class="cl"><a href="' + p.u + '"><img src="../img/' + k + '.jpg" alt=""></a><div class="ci"><a class="cn" href="' + p.u + '">' + esc(p.n) + '</a><span class="cp">' + money(p.p) + '</span>' + qty +
        '<span class="cx"><button data-qty="-9" data-k="' + k + '">Remove</button> · <a href="' + find + '" target="_blank" rel="noopener">Find it on Etsy</a></span></div></div>';
    }).join('') + '</div><div class="csum"><div class="ctot">Subtotal (' + n + (n === 1 ? ' item' : ' items') + '): <b>' + money(sum) + '</b></div>' +
      '<a class="cgo" href="' + ETSY + '" target="_blank" rel="noopener">Check out on Etsy</a>' +
      '<p class="cnote">Her Etsy shop finishes the order, with shipping and tax. It opens in a new tab: add each piece there by name (the "Find it on Etsy" links help). Your list here stays on this phone.</p>' +
      '<a class="ckeep" href="index.html">Keep shopping</a></div>';
  }
  // recently viewed
  var rec = get('bb-shop-recent', []).filter(function (k) { return P[k]; });
  var me = document.body.dataset.k;
  if (me && P[me]) { rec = [me].concat(rec.filter(function (k) { return k !== me; })).slice(0, 8); put('bb-shop-recent', rec); }
  var rb = document.querySelector('[data-recent]');
  if (rb && rec.length) {
    rb.innerHTML = rec.map(function (k) { var p = P[k]; return '<a class="rv" href="' + p.u + '"><span class="ri' + (p.m ? ' mat' : '') + '"><img src="../img/' + k + '.jpg" alt=""></span><span class="rn">' + esc(p.n) + '</span><b>' + money(p.p) + '</b></a>'; }).join('');
    var w = rb.closest('[data-recent-wrap]'); if (w) w.hidden = false;
  }
  badge(); render();
})();
