/* Cafetto Company · fundo do cardápio: grãos de café (recortes do hero) espalhados em profundidade,
   com desfoque, paralaxe do mouse e um empurrãozinho a cada giro da roda; luz quente atrás da roda.
   CafettoFundo(camada) devolve a função que js/cardapio.js chama a cada giro. */
(function () {
  'use strict';
  var REDUZ = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // x, y em % da tela; t = tamanho em px; z = profundidade (0 longe, 1 perto); r = giro inicial
  var GRAOS = [
    { x: 6, y: 22, t: 120, z: .9, r: 20 }, { x: 93, y: 30, t: 150, z: 1, r: -35 }, { x: 14, y: 78, t: 90, z: .6, r: 70 },
    { x: 86, y: 82, t: 110, z: .75, r: 140 }, { x: 28, y: 12, t: 46, z: .15, r: -60 }, { x: 70, y: 14, t: 54, z: .25, r: 100 },
    { x: 3, y: 52, t: 60, z: .3, r: 10 }, { x: 97, y: 58, t: 70, z: .35, r: -120 }, { x: 40, y: 90, t: 40, z: .1, r: 45 },
    { x: 62, y: 93, t: 50, z: .2, r: -20 }, { x: 22, y: 45, t: 34, z: .05, r: 160 }, { x: 78, y: 48, t: 38, z: .08, r: -80 }
  ];

  window.CafettoFundo = function (camada) {
    if (!camada) return function () {};
    camada.innerHTML = '<span class="fundo-luz"></span>';
    var pequena = innerWidth < 620;
    var graos = GRAOS.map(function (g, i) {
      var el = document.createElement('img');
      el.src = 'assets/graos/grao-' + (i % 4) + '.webp'; el.alt = ''; el.className = 'fundo-grao'; el.decoding = 'async';
      el.style.left = g.x + '%'; el.style.top = g.y + '%'; el.style.width = Math.round(g.t * (pequena ? .6 : 1)) + 'px';
      var borrao = g.z > .7 ? (g.z - .7) * 14 : (.35 - Math.min(g.z, .35)) * 9;
      el.style.filter = 'blur(' + borrao.toFixed(1) + 'px) drop-shadow(0 ' + (6 + g.z * 14) + 'px ' + (8 + g.z * 12) + 'px rgba(60,30,10,' + (.15 + g.z * .2) + '))';
      el.style.opacity = (.55 + g.z * .45).toFixed(2);
      el.style.animationDelay = (-i * 1.3) + 's'; el.style.animationDuration = (7 + (i % 5)) + 's';
      camada.appendChild(el);
      return { el: el, g: g, giro: g.r };
    });
    var mx = 0, my = 0, ax = 0, ay = 0, rodando = false;
    function quadro() {
      ax += (mx - ax) * .06; ay += (my - ay) * .06;
      graos.forEach(function (o) { o.el.style.transform = 'translate(-50%,-50%) translate3d(' + (ax * 40 * o.g.z).toFixed(1) + 'px,' + (ay * 26 * o.g.z).toFixed(1) + 'px,0) rotate(' + o.giro.toFixed(1) + 'deg)'; });
      if (Math.abs(mx - ax) > .001 || Math.abs(my - ay) > .001) requestAnimationFrame(quadro); else rodando = false;
    }
    function mexe() { if (!rodando && !REDUZ) { rodando = true; requestAnimationFrame(quadro); } }
    addEventListener('pointermove', function (e) { if (e.pointerType !== 'mouse') return; mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; mexe(); }, { passive: true });
    quadro();
    return function () {
      if (REDUZ) return;
      graos.forEach(function (o, i) { o.giro += (i % 2 ? -1 : 1) * (6 + o.g.z * 14); });
      rodando = false; mexe();
    };
  };
})();
