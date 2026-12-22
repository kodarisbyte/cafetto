/* Cafetto Company · selos "Gluten Free" e "Milk Free" (seção Essência).
   Na 1ª vez que aparecem, entram rolando pela direita como moedas (a rotação casa com a distância)
   e balançam ao parar; o segundo chega e dá um tranco no primeiro. Escolhido entre alternativas
   (prévia interna, composição B). */
(function () {
  'use strict';
  var caixa = document.querySelector('.selos');
  if (!caixa || !('IntersectionObserver' in window) || !caixa.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var selos = [].slice.call(caixa.querySelectorAll('.selo'));
  function giro(s) { return parseFloat(getComputedStyle(s).getPropertyValue('--giro')) || 0; }
  function graus(px, raio) { return px / raio * 180 / Math.PI; }

  function rola(s, atraso, duracao) {
    var g = giro(s), img = s.querySelector('img'), r = img.getBoundingClientRect(), raio = r.width / 2 || 1;
    var dist = innerWidth - r.left + 40;   // vem de fora da tela
    img.animate([
      { transform: 'translateX(' + dist + 'px) rotate(' + (g + graus(dist, raio)) + 'deg)', easing: 'cubic-bezier(.25, .6, .35, 1)' },
      { transform: 'translateX(-6px) rotate(' + (g - graus(6, raio)) + 'deg)', offset: .8 },
      { transform: 'translateX(3px) rotate(' + (g + 2) + 'deg)', offset: .91 },
      { transform: 'translateX(0) rotate(' + g + 'deg)' }
    ], { duration: duracao, delay: atraso, fill: 'backwards' });
    return atraso + duracao * .8;   // instante em que chega
  }
  function tranco(s, quando) {
    var g = giro(s);
    s.querySelector('img').animate([
      { transform: 'rotate(' + g + 'deg)' },
      { transform: 'translate(-12px, 3px) rotate(' + (g - 7) + 'deg)', offset: .3 },
      { transform: 'translate(2px, 0) rotate(' + (g + 2) + 'deg)', offset: .7 },
      { transform: 'rotate(' + g + 'deg)' }
    ], { duration: 650, delay: quando, easing: 'ease-out' });
  }

  caixa.classList.add('espera');
  var obs = new IntersectionObserver(function (en) {
    if (!en[0].isIntersecting) return;
    obs.disconnect();
    caixa.classList.remove('espera');
    var pequena = innerWidth <= 900;
    var t1 = rola(selos[0], 0, pequena ? 1300 : 1700);
    var t2 = rola(selos[1], pequena ? 450 : 650, 1400);
    if (!pequena) tranco(selos[0], t2 - 40);
    caixa.querySelector('.selos-legenda').animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 500, delay: Math.max(t1, t2), easing: 'ease-out', fill: 'backwards' });
  }, { threshold: .35 });
  obs.observe(caixa);
})();
