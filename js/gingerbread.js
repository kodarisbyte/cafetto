/* Cafetto Company · convite do cardápio: gingerbread da casa com biscoitos menores em volta,
   em camadas de profundidade (como os grãos do hero): paralaxe pelo mouse, biscoitos fogem do
   cursor e voltam com mola, flutuação leve e entrada em voo. Recortes da foto real do produto. */
(function () {
  'use strict';
  var cena = document.getElementById('ginger-cena');
  if (!cena) return;
  var REDUZ = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // x, y: centro em % da cena; l: largura em % da cena; r: giro; z: profundidade (-1 longe, 0 principal, +1 perto)
  var PECAS = [
    { img: 'arvore', x: 6, y: 92, l: 12, r: 35, z: -1.1 },
    { img: 'bengala', x: 52, y: 5, l: 11, r: 62, z: -1.1 },
    { img: 'bengala', x: 74, y: 93, l: 14, r: -38, z: -.9 },
    { img: 'arvore-macia', x: 13, y: 68, l: 17, r: 12, z: -.8 },
    { img: 'boneco-macio', x: 88, y: 70, l: 19, r: 18, z: -.7 },
    { img: 'arvore', x: 84, y: 17, l: 18, r: -16, z: -.45 },
    { img: 'bengala', x: 16, y: 20, l: 19, r: 24, z: -.35 },
    { img: 'boneco', x: 50, y: 52, l: 56, r: -9, z: 0, principal: true },
    { img: 'arvore', x: -2, y: 42, l: 26, r: -26, z: .75 },
    { img: 'boneco', x: 100, y: 43, l: 30, r: 32, z: .9 }
  ];

  var itens = PECAS.map(function (p, n) {
    var el = document.createElement('img');
    el.src = 'assets/gingerbread/' + p.img + '.webp';
    el.alt = ''; el.decoding = 'async'; el.draggable = false;
    el.className = 'ginger' + (p.principal ? ' ginger-principal' : '');
    el.style.width = p.l + '%';
    el.style.left = p.x + '%'; el.style.top = p.y + '%';
    el.style.zIndex = Math.round(10 + p.z * 10);
    var desfoque = p.principal ? 0 : Math.abs(p.z) < .5 ? .6 : Math.abs(p.z) * (p.z > 0 ? 5 : 2.6);
    if (desfoque > .3) el.style.filter = 'blur(' + desfoque.toFixed(1) + 'px)';
    cena.appendChild(el);
    return { p: p, el: el, x: 0, y: 0, vx: 0, vy: 0, r: 0, vr: 0, fase: n * 1.7, atraso: p.principal ? .15 : .05 * n };
  });
  var sombra = document.createElement('span'); sombra.className = 'ginger-sombra'; cena.appendChild(sombra);

  var olhar = { x: 0, y: 0, ax: 0, ay: 0 }, cursor = { x: 0, y: 0, ativo: false };
  var caixa = cena.getBoundingClientRect(), visivel = false, entrada = REDUZ ? 1 : -1, t0 = 0, rodando = false, ultimo = 0;

  function lim(v, a, b) { return v < a ? a : v > b ? b : v; }
  function saida(k) { return 1 - Math.pow(1 - k, 3); }
  function volta(k) { var c = 1.6; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); } // passa um pouco e volta

  function quadro(agora) {
    if (ultimo && agora - ultimo < 13) { requestAnimationFrame(quadro); return; }   // ~60 quadros/s, também em monitor de 165 Hz
    var dt = Math.min((agora - (ultimo || agora)) / 1000, .05); ultimo = agora;
    var t = agora / 1000;
    // o horário do quadro pode vir um pouco antes de t0: sem o max, a entrada ficava negativa e os biscoitos nunca apareciam
    if (entrada >= 0 && entrada < 1) entrada = Math.max(0, Math.min((agora - t0) / 1400, 1));
    var e = 1 - Math.exp(-dt * 5);
    olhar.x += (olhar.ax - olhar.x) * e; olhar.y += (olhar.ay - olhar.y) * e;
    var largura = caixa.width;

    itens.forEach(function (it) {
      var p = it.p, prof = p.z + .35;           // quanto mais perto, mais se mexe
      // empurrão do cursor (em px), com mola de volta
      if (cursor.ativo && !REDUZ) {
        var cx = p.x / 100 * caixa.width + it.x, cy = p.y / 100 * caixa.height + it.y;
        var dx = cx - cursor.x, dy = cy - cursor.y, d = Math.hypot(dx, dy) || 1, R = p.l / 100 * largura * .7 + 60;
        if (d < R && !p.principal) { var f = 1 - d / R; it.vx += dx / d * f * f * 2400 * dt; it.vy += dy / d * f * f * 2400 * dt; it.vr += (dx > 0 ? 1 : -1) * f * 140 * dt; }
      }
      it.vx -= it.x * 34 * dt; it.vy -= it.y * 34 * dt; it.vr -= it.r * 26 * dt;
      var am = Math.exp(-dt * 6.5); it.vx *= am; it.vy *= am; it.vr *= Math.exp(-dt * 5);
      it.x = lim(it.x + it.vx * dt, -110, 110); it.y = lim(it.y + it.vy * dt, -110, 110); it.r = lim(it.r + it.vr * dt, -45, 45);

      // entrada: cada biscoito chega voando de fora, o principal cai de cima
      var k = entrada < 0 ? 0 : lim((entrada * 1.4 - it.atraso) / .9, 0, 1), ex = 0, ey = 0, er = 0, op = 1;
      if (k < 1) {
        if (p.principal) { var v = volta(k); ey = (1 - v) * -largura * .55; er = (1 - v) * -18; op = lim(k * 4, 0, 1); }
        else { var s = 1 - saida(k), ang = Math.atan2(p.y - 50, p.x - 50); ex = Math.cos(ang) * largura * .7 * s; ey = Math.sin(ang) * largura * .7 * s - largura * .25 * s; er = s * (p.z > 0 ? 120 : -90); op = lim(k * 3, 0, 1); }
      }
      var flut = REDUZ ? 0 : 1;
      var fx = Math.sin(t * .7 + it.fase) * 4 * flut, fy = Math.sin(t * .9 + it.fase * 1.3) * (p.principal ? 7 : 9) * flut, fr = Math.sin(t * .5 + it.fase) * 3 * flut;
      var px = olhar.x * 34 * prof, py = olhar.y * 22 * prof;
      it.el.style.opacity = op;
      it.el.style.transform = 'translate(-50%,-50%) translate3d(' + (it.x + fx + px + ex).toFixed(1) + 'px,' + (it.y + fy + py + ey).toFixed(1) + 'px,0) rotate(' + (p.r + it.r + fr + er).toFixed(2) + 'deg)';
      if (p.principal) {
        var alt = (fy + ey) / largura; // sombra encolhe quando o biscoito sobe
        sombra.style.opacity = (op * .55 * (1 + alt * 2)).toFixed(3);
        sombra.style.transform = 'translate(-50%,-50%) translateX(' + (px * .6).toFixed(1) + 'px) scale(' + (1 + alt * 1.5).toFixed(3) + ')';
      }
    });
    if (visivel && !REDUZ) requestAnimationFrame(quadro); else rodando = false;
  }
  function roda() { if (!rodando) { rodando = true; ultimo = 0; requestAnimationFrame(quadro); } }

  new IntersectionObserver(function (es) {
    visivel = es[0].isIntersecting;
    if (visivel) {
      caixa = cena.getBoundingClientRect();
      if (entrada < 0) { entrada = 0; t0 = performance.now(); }
      roda();
    }
  }, { threshold: .2 }).observe(cena);
  if (REDUZ) requestAnimationFrame(quadro);

  addEventListener('resize', function () { caixa = cena.getBoundingClientRect(); }, { passive: true });
  addEventListener('scroll', function () { if (visivel) caixa = cena.getBoundingClientRect(); }, { passive: true });
  var secao = cena.closest('section') || cena;
  secao.addEventListener('pointermove', function (e) {
    caixa = cena.getBoundingClientRect();
    cursor.x = e.clientX - caixa.left; cursor.y = e.clientY - caixa.top; cursor.ativo = true;
    if (e.pointerType === 'mouse') { olhar.ax = lim((cursor.x / caixa.width - .5) * 2, -1.2, 1.2); olhar.ay = lim((cursor.y / caixa.height - .5) * 2, -1.2, 1.2); }
  }, { passive: true });
  secao.addEventListener('pointerleave', function () { cursor.ativo = false; olhar.ax = olhar.ay = 0; });
})();
