// Version pour vieux navigateurs (télés Samsung 2020, vieux téléphones). Remplace ce qu'ils ne savent pas faire :
// les sélecteurs :has(), :is() et :not() à plusieurs choix, l'espacement gap des flex, min() et max(). Les listes viennent de tools/compat.mjs.
(function () {
  var TOK = __TOKENS__, LEN = __LENGTHS__, GAP = __GAPS__, AUTO = __AUTOS__, root = document.documentElement;
  if (typeof globalThis === 'undefined') window.globalThis = window;
  if (!window.queueMicrotask) window.queueMicrotask = function (f) { Promise.resolve().then(f); };
  if (!Object.fromEntries) Object.fromEntries = function (l) { var o = {}; Array.from(l).forEach(function (e) { o[e[0]] = e[1]; }); return o; };
  if (!Object.hasOwn) Object.hasOwn = function (o, k) { return Object.prototype.hasOwnProperty.call(o, k); };
  if (window.AbortSignal && !AbortSignal.timeout) AbortSignal.timeout = function (ms) { var c = new AbortController(); setTimeout(function () { c.abort(); }, ms); return c.signal; };
  if (!Element.prototype.replaceChildren) Element.prototype.replaceChildren = function () { this.textContent = ''; this.append.apply(this, arguments); };

  function px(s) {
    s = s.trim(); var m = /^(min|max|clamp)\((.*)\)$/.exec(s);
    if (m) { var a = split(m[2]).map(px); return m[1] === 'min' ? Math.min.apply(0, a) : m[1] === 'max' ? Math.max.apply(0, a) : Math.max(a[0], Math.min(a[1], a[2])); }
    m = /^calc\((.*)\)$/.exec(s); if (m) s = m[1];
    s = s.replace(/env\([^)]*\)/g, '0').replace(/([\d.]+)d?vh/g, function (_, n) { return n * innerHeight / 100; }).replace(/([\d.]+)vw/g, function (_, n) { return n * innerWidth / 100; }).replace(/px/g, '');
    return /^[-+*/().\d\s]+$/.test(s) ? Function('return ' + s)() : 0;
  }
  function split(s) { var out = [], d = 0, c = ''; for (var i = 0; i < s.length; i++) { var x = s[i]; if (x === '(') d++; if (x === ')') d--; if (x === ',' && !d) { out.push(c); c = ''; } else c += x; } out.push(c); return out; }
  function sizes() { LEN.forEach(function (e, i) { root.style.setProperty('--m' + i, px(e) + 'px'); }); }

  function tokens() {
    var set = new Map(), old = document.querySelectorAll('[data-h]');
    function add(el, i) { var l = set.get(el); if (!l) set.set(el, l = []); if (l.indexOf(i) < 0) { l.push(i); el.setAttribute('data-h', l.join(' ')); } }
    var had = new Map(); old.forEach(function (el) { had.set(el, el.getAttribute('data-h')); el.removeAttribute('data-h'); });
    TOK.forEach(function (t, i) {
      document.querySelectorAll(t[1]).forEach(function (el) {
        if (t[0] === 'is') return add(el, i);
        for (var p = el.parentElement; p; p = p.parentElement) add(p, i);
      });
    });
  }
  function hold(n) { return n.nodeType === 3 ? /\S/.test(n.data) : n.nodeType === 1; }
  function gaps() {
    document.querySelectorAll(GAP).forEach(function (el) {
      var cs = getComputedStyle(el); if (cs.display.indexOf('flex') < 0) return;
      var col = cs.flexDirection.indexOf('column') === 0, wrap = cs.flexWrap !== 'nowrap', cg = parseFloat(cs.columnGap) || 0, rg = parseFloat(cs.rowGap) || 0;
      var kids = [].filter.call(el.childNodes, function (n) { if (!hold(n)) return false; if (n.nodeType === 3) return true; var c = getComputedStyle(n); return c.position !== 'absolute' && c.position !== 'fixed' && c.display !== 'none'; });
      var key = [col, wrap, cg, rg, kids.length, root.getAttribute('data-theme'), innerWidth, innerHeight].join(); if (el._gap === key) return; el._gap = key;
      kids.forEach(function (n) { if (n._gap1) { n.style.marginRight = n.style.marginBottom = n.style.marginLeft = n.style.marginTop = ''; n._gap1 = 0; } });
      function put(n, side, v) { if (v && !(AUTO[side] && n.matches(AUTO[side]))) { n.style['margin' + side] = (parseFloat(getComputedStyle(n)['margin' + side]) || 0) + v + 'px'; n._gap1 = 1; return true; } }
      kids.forEach(function (n, i) {
        if (i === kids.length - 1) { if (wrap && n.nodeType === 1) put(n, 'Bottom', 0); return; }
        var next = kids[i + 1], end = col ? 'Bottom' : 'Right', start = col ? 'Top' : 'Left', v = col ? rg : cg;
        if (!(n.nodeType === 1 && put(n, end, v)) && next.nodeType === 1) put(next, start, v);
      });
      if (wrap && !col && rg) kids.forEach(function (n) { if (n.nodeType === 1) put(n, 'Bottom', rg); });
    });
  }
  function all() { tokens(); gaps(); }
  sizes();
  addEventListener('resize', function () { sizes(); all(); });
  addEventListener('load', all);
  new MutationObserver(function (l) {
    for (var i = 0; i < l.length; i++) {
      var m = l[i];
      if (m.type === 'attributes' ? m.target === document.body || m.target === root || m.attributeName !== 'class' : [].some.call(m.addedNodes, function (n) { return n.nodeType === 1; }) || [].some.call(m.removedNodes, function (n) { return n.nodeType === 1; })) return all();
    }
  }).observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'data-theme', 'aria-pressed', 'data-new'] });
})();
