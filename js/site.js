/* Cafetto Company · comportamento da página (topo, menu e entradas ao rolar). */
(function () {
  'use strict';
  var raiz = document.documentElement, topo = document.getElementById('topo');

  // abertura: topo e frase do hero esperam a animação da xícara terminar (ou a pessoa rolar)
  var reduz = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function abre() { raiz.classList.remove('abrindo'); }
  document.addEventListener('cafetto:hero-fim', abre);
  setTimeout(abre, 9000); // segurança: se o hero demorar a carregar, não esconde o topo para sempre

  // topo sólido depois do hero
  function rolou() {
    if (window.scrollY > 40) abre();
    topo.classList.toggle('solido', topo.classList.contains('fixo-solido') || window.scrollY > window.innerHeight * 0.6);
  }
  window.addEventListener('scroll', rolou, { passive: true });
  rolou();

  // frase de época: depois da data (inclusive), troca sozinha pelo texto de data-depois
  document.querySelectorAll('[data-ate]').forEach(function (el) {
    var p = el.getAttribute('data-ate').split('-');
    if (new Date() >= new Date(+p[0], p[1] - 1, +p[2] + 1)) el.textContent = el.getAttribute('data-depois');
  });

  // menu do celular
  var botao = document.getElementById('menu-botao'), menu = document.getElementById('menu');
  function fecha() { raiz.classList.remove('menu-aberto'); botao.setAttribute('aria-expanded', 'false'); botao.setAttribute('aria-label', 'Abrir menu'); }
  botao.addEventListener('click', function () {
    var aberto = raiz.classList.toggle('menu-aberto');
    botao.setAttribute('aria-expanded', String(aberto));
    botao.setAttribute('aria-label', aberto ? 'Fechar menu' : 'Abrir menu');
  });
  menu.addEventListener('click', function (e) { if (e.target.closest('a')) fecha(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') fecha(); });

  // entradas ao rolar, em cascata dentro de cada grupo
  var itens = document.querySelectorAll('.revela');
  if (reduz || !('IntersectionObserver' in window)) { itens.forEach(function (el) { el.classList.add('visivel'); }); return; }
  var vistos = new IntersectionObserver(function (entradas) {
    entradas.forEach(function (en) {
      if (!en.isIntersecting) return;
      var irmaos = Array.prototype.filter.call(en.target.parentElement.children, function (el) { return el.classList.contains('revela'); });
      en.target.style.setProperty('--atraso', Math.min(irmaos.indexOf(en.target), 6) * 0.08 + 's');
      en.target.classList.add('visivel');
      vistos.unobserve(en.target);
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
  itens.forEach(function (el) { vistos.observe(el); });
})();

// Torra: a embalagem vira para mostrar a ficha do café; setas rolam a prateleira
(function () {
  'use strict';
  document.querySelectorAll('.embalagem-virar').forEach(function (b) {
    b.addEventListener('click', function () {
      var virada = b.closest('.embalagem').classList.toggle('virada');
      b.textContent = virada ? 'Ver notas' : 'Ver ficha';
    });
  });
  var prateleira = document.querySelector('.prateleira');
  if (!prateleira) return;
  document.querySelectorAll('[data-prateleira]').forEach(function (b) {
    b.addEventListener('click', function () {
      var passo = prateleira.firstElementChild.getBoundingClientRect().width + 20;
      prateleira.scrollBy({ left: passo * +b.getAttribute('data-prateleira'), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    });
  });
})();
