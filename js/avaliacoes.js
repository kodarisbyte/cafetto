/* Cafetto Company · página "Avaliações" (avaliacoes.html): a parede azul com os papéis e as fotos dos clientes
   (alternativa 2 das prévias, 22/12/2026). Frases e fotos em js/avaliacoes-dados.js.
   Só aparecem os filtros que têm alguma avaliação. Clicar numa foto abre ela grande, com a frase ao lado. */
(function () {
  'use strict';
  var L = window.CAFETTO_AVALIACOES || [], grade = document.getElementById('par-grade'), g = document.getElementById('av-grande');
  if (!grade || !L.length) return;
  var TEMAS = [['', 'Todas'], ['fotos', 'Com fotos'], ['comida', 'Comida'], ['cafe', 'Café'], ['lugar', 'Lugar'], ['atendimento', 'Atendimento'], ['seguranca', 'Segurança']];
  var GIRO = [-1.6, 1.2, -1, 1.7, -.8, 1.4, -1.3], quem = null, qual = 0;
  function el(tag, classe, texto) { var e = document.createElement(tag); if (classe) e.className = classe; if (texto) e.textContent = texto; return e; }
  function fotosDe(a) { return a.fotos || []; }
  function serve(a, f) { return !f || (f === 'fotos' ? fotosDe(a).length > 0 : [].concat(a.tema || []).indexOf(f) >= 0); }
  // quem disse: o crédito leva à avaliação original quando há link
  function credito(onde, a) {
    var n = a.nome || (a.texto ? 'Cliente no Google Maps' : 'Ler no Google Maps'); onde.textContent = '';
    if (!/^https:\/\//.test(a.link || '')) { onde.textContent = n; return; }
    var l = el('a', '', n); l.href = a.link; l.target = '_blank'; l.rel = 'noopener'; l.setAttribute('aria-label', n + ', ver a avaliação original'); onde.appendChild(l);
  }

  function amplia() {
    var f = fotosDe(quem)[qual], img = g.querySelector('img'); img.src = f.src; img.alt = f.alt;
    g.querySelector('blockquote').textContent = quem.texto || ''; credito(g.querySelector('.av-nome'), quem);
    g.querySelectorAll('[data-foto]').forEach(function (b) { b.hidden = fotosDe(quem).length < 2; });
  }
  g.addEventListener('click', function (e) {
    var b = e.target.closest('[data-foto]'), n = quem ? fotosDe(quem).length : 0;
    if (b) { qual = (qual + +b.getAttribute('data-foto') + n) % n; amplia(); }
    else if (e.target === g || e.target.closest('[data-fechar]')) g.close();
  });

  var papeis = L.map(function (a, n) {
    var fotos = fotosDe(a), papel = el('article', 'par-papel ' + (fotos.length ? 'com-foto' : 'bilhete')), fig = el('figure', 'av-frase'), cap = el('figcaption', 'av-nome');
    if (fotos.length) {
      var c = el('div', 'av-fotos n' + Math.min(fotos.length, 4));   // no papel cabem 4; as outras aparecem ao ampliar
      fotos.slice(0, 4).forEach(function (f, i) {
        var b = el('button', 'av-foto'), m = el('img'); b.type = 'button'; b.setAttribute('aria-label', 'Ampliar foto: ' + f.alt);
        m.loading = 'lazy'; m.decoding = 'async'; m.alt = ''; m.src = f.src; b.appendChild(m); c.appendChild(b);
        b.addEventListener('click', function () { quem = a; qual = i; amplia(); g.showModal(); });
      });
      papel.appendChild(c);
    }
    if (a.texto) fig.appendChild(el('blockquote', '', a.texto)); credito(cap, a); fig.appendChild(cap); papel.appendChild(fig);
    papel.style.setProperty('--gira', GIRO[n % GIRO.length] + 'deg'); grade.appendChild(papel); return papel;
  });
  if (window.CAFETTO_AVALIACOES_EXEMPLO) document.getElementById('av-aviso').hidden = false;

  // filtros
  var caixa = document.getElementById('par-filtros'), conta = document.getElementById('par-conta');
  var tem = TEMAS.filter(function (t) { var n = L.filter(function (a) { return serve(a, t[0]); }).length; return !t[0] || (n > 0 && n < L.length); });   // filtro que não separa nada não aparece
  function arruma(n) { grade.classList.toggle('poucas', n < 3); }
  arruma(L.length);
  if (tem.length < 3) return;   // com um filtro só não há o que escolher
  tem.forEach(function (t) {
    var b = el('button', '', t[1]); b.type = 'button'; b.setAttribute('aria-pressed', String(!t[0]));
    b.addEventListener('click', function () {
      var n = 0;
      caixa.querySelectorAll('button').forEach(function (o) { o.setAttribute('aria-pressed', String(o === b)); });
      L.forEach(function (a, i) { var ok = serve(a, t[0]); papeis[i].hidden = !ok; if (ok) n++; });
      arruma(n); conta.textContent = n + (n === 1 ? ' avaliação' : ' avaliações');
    });
    caixa.appendChild(b);
  });
  caixa.hidden = false;
})();
