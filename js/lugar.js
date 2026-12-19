/* Cafetto Company · "Conheça o lugar": o salão começa apagado e a cordinha acende a luz.
   Quem rola sem puxar também acende; as três fotos menores acendem quando aparecem na tela.
   Sem JavaScript tudo já nasce aceso (css/lugar.css). */
(function () {
  'use strict';
  var noite = document.getElementById('noite'), cordao = document.getElementById('cordao');
  if (!noite || !cordao) return;
  var mexeu = false;

  function luz(liga) {
    noite.classList.toggle('acesa', liga);
    cordao.textContent = liga ? 'Apagar as luzes' : 'Acender as luzes';   // o rótulo já diz o estado
  }
  cordao.addEventListener('click', function () {
    mexeu = true;
    cordao.classList.add('puxado');
    setTimeout(function () { cordao.classList.remove('puxado'); }, 140);
    luz(!noite.classList.contains('acesa'));
  });
  function rolou() {
    if (window.scrollY < window.innerHeight * .18) return;
    removeEventListener('scroll', rolou);
    if (!mexeu) luz(true);
  }
  addEventListener('scroll', rolou, { passive: true });
  rolou();   // página recarregada já rolada

  var cantos = Array.prototype.slice.call(document.querySelectorAll('.canto'));
  if (!('IntersectionObserver' in window)) { cantos.forEach(function (c) { c.classList.add('acesa'); }); return; }
  var olho = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      olho.unobserve(e.target);
      // lado a lado, acendem em sequência; empilhadas (celular), uma de cada vez ao rolar
      setTimeout(function () { e.target.classList.add('acesa'); }, window.innerWidth > 760 ? cantos.indexOf(e.target) * 350 : 0);
    });
  }, { threshold: .4 });
  cantos.forEach(function (c) { olho.observe(c); });
})();
