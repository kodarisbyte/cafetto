/* Cafetto Company · achar um item no cardápio (mistura das prévias "Etiquetas" e "Lista", 22/12/2026).
   A busca fica sempre à vista: digitou, a roda dá lugar à lista de resultados; limpou, a roda volta.
   As etiquetas filtram a roda e a lista. Só vale o que o cardápio declara: "sem castanhas" não entra
   sem a lista de alergênicos de cada item. */
(function () {
  'use strict';
  var A = window.CafettoCardapio, area = document.getElementById('busca'), lista = document.getElementById('lista');
  if (!A || !area || !lista) return;
  var campo = document.getElementById('busca-campo'), limpar = area.querySelector('.busca-limpar'), botao = area.querySelector('.busca-lista');
  var aviso = area.querySelector('.busca-aviso'), fala = area.querySelector('[role=status]'), raiz = document.body;

  function vegano(i) { return i.selos.indexOf('vg') >= 0; }
  var FILTROS = {
    vegano: vegano,
    ovo: function (i) { return vegano(i) || /(sem|n[ãa]o cont[ée]m) ovos?|al[ée]rgicos? a ovo/i.test(i.desc || ''); },
    acucar: function (i) { return /(sem|zero) a[çc][úu]car/i.test(i.nome); }   // só pelo nome: "granola sem açúcar" na descrição não conta
  };
  // tira o acento letra por letra, para a posição achada valer também no texto original
  function simples(s) { return Array.prototype.map.call(s, function (c) { return c.normalize('NFD').charAt(0).toLowerCase().charAt(0); }).join(''); }
  function itens(n) { return n + (n === 1 ? ' item' : ' itens'); }

  var etiquetas = Array.prototype.slice.call(area.querySelectorAll('[data-filtro]')), porId = {}, TODOS = [];
  A.todos.forEach(function (m, n) { m.grupos.forEach(function (g) { g.itens.forEach(function (i) { porId[i.id] = i; TODOS.push({ i: i, m: n, nome: simples(i.nome), desc: simples(i.desc || '') }); }); }); });
  etiquetas.forEach(function (b) { b.querySelector('span').textContent = TODOS.filter(function (x) { return FILTROS[b.dataset.filtro](x.i); }).length; });

  var naLista = false, rodaVelha = false;
  function serve(i) { return etiquetas.every(function (b) { return b.getAttribute('aria-pressed') !== 'true' || FILTROS[b.dataset.filtro](i); }); }
  function ligada() { return etiquetas.some(function (b) { return b.getAttribute('aria-pressed') === 'true'; }); }
  function termo() { return simples(campo.value.trim()); }

  // achou só na descrição: mostra o trecho, para ficar claro por que o item apareceu ("não contém ovos" não é "tem ovo")
  function trecho(x, q) {
    var k = x.desc.indexOf(q); if (k < 0) return '';
    var d = x.i.desc, a = Math.max(0, k - 34), b = Math.min(d.length, k + q.length + 34);
    if (a) a = d.indexOf(' ', a) < k && d.indexOf(' ', a) >= 0 ? d.indexOf(' ', a) + 1 : a;
    if (b < d.length) b = Math.max(d.lastIndexOf(' ', b), k + q.length);
    return '<small>' + (a ? '…' : '') + A.esc(d.slice(a, k)) + '<mark>' + A.esc(d.slice(k, k + q.length)) + '</mark>' + A.esc(d.slice(k + q.length, b)) + (b < d.length ? '…' : '') + '</small>';
  }
  function linha(x, q) {
    var i = x.i, noNome = !q || x.nome.indexOf(q) >= 0;
    return '<li><button type="button" data-id="' + i.id + '">' + (i.img ? '<img src="' + i.img + '" alt="" width="52" height="52" loading="lazy">' : '<span class="sem-foto"></span>') +
      '<span class="ln">' + A.esc(i.nome) + (vegano(i) ? ' <em>Vegano</em>' : '') + (noNome ? '' : trecho(x, q)) + '</span><span class="lp">' + (i.varios ? 'desde ' : '') + A.reais(i.preco) + '</span></button></li>';
  }
  function desenhaLista() {
    var q = termo(), achados = TODOS.filter(function (x) { return serve(x.i) && (!q || x.nome.indexOf(q) >= 0 || x.desc.indexOf(q) >= 0); });
    // quem tem a palavra no nome vem antes de quem só cita na descrição
    var html = A.todos.map(function (m, n) {
      var l = achados.filter(function (x) { return x.m === n; });
      if (q) l.sort(function (a, b) { return (b.nome.indexOf(q) >= 0) - (a.nome.indexOf(q) >= 0); });
      return l.length ? { nome: l.some(function (x) { return x.nome.indexOf(q) >= 0; }), h: '<section><h2>' + A.esc(A.nomeCurto(m.nome)) + '</h2><ul>' + l.map(function (x) { return linha(x, q); }).join('') + '</ul></section>' } : null;
    }).filter(Boolean);
    if (q) html.sort(function (a, b) { return b.nome - a.nome; });
    var n = achados.length, frase = n ? itens(n) + (q ? ' com “' + campo.value.trim() + '”' : '') : 'Nada com “' + campo.value.trim() + '”' + (ligada() ? ' nessas etiquetas' : '') + '.';
    if (!n && !q) frase = 'Nenhum item tem todas essas etiquetas.';
    lista.innerHTML = '<p class="lista-conta">' + A.esc(frase) + '</p>' + (n ? '<div class="lista-colunas' + (n < 9 ? ' poucas' : '') + '">' + html.map(function (x) { return x.h; }).join('') + '</div>' : '<p class="lista-vazia">Tente uma palavra mais curta, como “bolo” ou “café”, ou veja o cardápio inteiro.</p><button type="button" class="botao botao-linha" data-tudo>Ver tudo</button>');
    fala.textContent = frase;
  }
  function desenha() {
    var q = termo(), modo = naLista || !!q, on = ligada(), n = TODOS.filter(function (x) { return serve(x.i); }).length;
    if (!n) modo = true;                               // combinação sem item: a lista explica
    if (modo) { desenhaLista(); rodaVelha = true; }
    raiz.classList.toggle('na-lista', modo); lista.hidden = !modo;
    limpar.hidden = !campo.value; aviso.hidden = !(on || q);
    botao.querySelector('span').textContent = modo ? 'Voltar para a roda' : on ? 'Ver os ' + n + ' em lista' : 'Ver tudo em lista';
    botao.classList.toggle('volta', modo);
    if (!modo) {
      window.dispatchEvent(new Event('resize'));       // a roda estava escondida: mede de novo antes de abrir o leque
      A.filtra(serve); rodaVelha = false;
      fala.textContent = itens(n) + ' no cardápio';
    }
  }
  function tudo() { campo.value = ''; etiquetas.forEach(function (b) { b.setAttribute('aria-pressed', 'false'); }); }

  campo.addEventListener('input', function () { if (termo() || rodaVelha) desenha(); else limpar.hidden = !campo.value; });
  campo.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') campo.blur();               // no celular, recolhe o teclado e mostra os resultados
    else if (e.key === 'Escape' && campo.value) { campo.value = ''; desenha(); }
  });
  limpar.addEventListener('click', function () { campo.value = ''; desenha(); campo.focus(); });
  etiquetas.forEach(function (b) { b.addEventListener('click', function () { b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true')); desenha(); }); });
  botao.addEventListener('click', function () {
    if (raiz.classList.contains('na-lista')) { naLista = false; campo.value = ''; if (!TODOS.some(function (x) { return serve(x.i); })) tudo(); } else naLista = true;
    desenha();
  });
  lista.addEventListener('click', function (e) {
    var b = e.target.closest('[data-id]');
    if (b) A.abreItem(porId[b.dataset.id]);
    else if (e.target.closest('[data-tudo]')) { tudo(); naLista = true; desenha(); }
  });
  // busca guardada pelo navegador ao voltar para a página
  if (campo.value) desenha();
})();
