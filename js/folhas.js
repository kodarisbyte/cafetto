/* Cafetto Company · vento nas folhas do mural (.folha).
   A base fica presa na borda da tela e só a ponta se move. Para não pesar: a folha só balança enquanto está
   na tela, e em 30 passos por segundo (o deslocamento é de poucos pixels; redesenhar a cada quadro do
   monitor custava várias vezes mais e não se via diferença). Sem JS ou com movimento reduzido, fica parada. */
(function () {
  'use strict';
  if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var PASSOS = 30;
  var VENTO = [
    { transform: 'skewY(0deg) scaleX(1)', easing: 'ease-in-out' },
    { transform: 'skewY(-1.5deg) scaleX(.988)', offset: .22, easing: 'ease-in-out' },
    { transform: 'skewY(-.7deg) scaleX(.995)', offset: .38, easing: 'ease-in-out' },
    { transform: 'skewY(-1.2deg) scaleX(.99)', offset: .52, easing: 'ease-in-out' },
    { transform: 'skewY(.9deg) scaleX(1)', offset: .78, easing: 'ease-in-out' },
    { transform: 'skewY(0deg) scaleX(1)' }
  ];
  function segundos(el, nome, padrao) { var v = parseFloat(getComputedStyle(el).getPropertyValue(nome)); return isNaN(v) ? padrao : v; }
  var vistas = new IntersectionObserver(function (entradas) {
    entradas.forEach(function (en) {
      var el = en.target;
      if (!en.isIntersecting) { if (el.vento) el.vento.pause(); return; }
      if (el.vento) { el.vento.play(); el.vento.startTime = 0; return; }
      var ritmo = segundos(el, '--ritmo', 8);
      if (!el.animate) return;
      el.vento = el.animate(VENTO, { duration: ritmo * 1000, delay: segundos(el, '--atraso', 0) * 1000, iterations: Infinity, easing: 'steps(' + Math.round(ritmo * PASSOS) + ')' });
      el.vento.startTime = 0;   // todas no mesmo relógio: os passos caem juntos, num redesenho só
    });
  });
  document.querySelectorAll('.folha').forEach(function (el) { vistas.observe(el); });
})();
