/* Cafetto Company · dúvidas em "Posso…?" (alternativa 3 das prévias, 22/12/2026).
   Sem JavaScript as respostas aparecem todas, uma embaixo da outra; aqui elas viram abas com a resposta grande. */
(function () {
  'use strict';
  var lista = document.getElementById('posso-lista'), painel = document.getElementById('posso-resposta');
  if (!lista || !painel) return;
  var grande = painel.children[0], porque = painel.children[1];
  var abas = Array.prototype.map.call(lista.children, function (li, n) {
    var b = document.createElement('button');
    b.type = 'button'; b.id = 'posso-' + n; b.setAttribute('role', 'tab'); b.setAttribute('aria-controls', 'posso-resposta');
    b.appendChild(document.createElement('span')).textContent = li.querySelector('b').textContent;
    b.resposta = li.querySelector('strong').textContent; b.porque = li.querySelector('span').textContent;
    return b;
  });
  var tabs = document.createElement('div');
  tabs.className = 'posso-lista'; tabs.setAttribute('role', 'tablist'); tabs.setAttribute('aria-orientation', 'vertical'); tabs.setAttribute('aria-labelledby', 'posso-titulo');
  abas.forEach(function (b) { tabs.appendChild(b); });
  lista.replaceWith(tabs); painel.hidden = false;

  function abre(b, foco) {
    abas.forEach(function (x) { x.setAttribute('aria-selected', String(x === b)); x.tabIndex = x === b ? 0 : -1; });
    grande.textContent = b.resposta; porque.textContent = b.porque;
    painel.setAttribute('aria-labelledby', b.id);
    painel.classList.toggle('nao', b.resposta === 'Não.');
    painel.classList.remove('entra'); void painel.offsetWidth; painel.classList.add('entra');
    if (foco) b.focus();
  }
  abas.forEach(function (b, n) {
    b.addEventListener('click', function () {
      abre(b);
      if (matchMedia('(max-width: 1020px)').matches) painel.scrollIntoView({ block: 'center' });   // no celular a resposta fica embaixo da lista
    });
    b.addEventListener('keydown', function (e) {
      var d = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (!d) return;
      e.preventDefault(); abre(abas[(n + d + abas.length) % abas.length], true);
    });
  });
  abre(abas[0]);
})();
