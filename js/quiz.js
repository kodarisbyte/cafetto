/* Cafetto Company · "Qual café combina com você?" (alternativa 1 das prévias, 22/12/2026).
   Três perguntas vão colando etiquetas numa embalagem em branco; no fim ela vira a do café escolhido.
   Nome, notas e preço vêm da própria prateleira da Torrefação: mudou lá, muda aqui.
   Os pontos ligam a resposta às notas do café. Café novo na prateleira só aparece no quiz se ganhar pontos. */
(function () {
  'use strict';
  var PERGUNTAS = [
    { q: 'O que você pediria de sobremesa?', o: [
      ['Chocolate', { mokolate: 3 }],
      ['Doce de leite ou caramelo', { 'caramelo-puxa': 3, umbela: 1, 'vista-do-brigadeiro': 1 }],
      ['Fruta fresca', { stardust: 2, bahia: 2, 'maca-verde': 2 }],
      ['Fruta em calda', { 'beija-flor': 3, umbela: 3, 'vista-do-brigadeiro': 1 }]] },
    { q: 'E no café, o que você procura?', o: [
      ['Um sabor conhecido', { mokolate: 1, 'caramelo-puxa': 1, umbela: 1, stardust: 1, 'beija-flor': 1 }],
      ['Algo que me surpreenda', { bahia: 2, 'maca-verde': 2, 'vista-do-brigadeiro': 3 }]] },
    { q: 'Escolha uma cor.', o: [
      ['Amarelo', { bahia: 2, stardust: 2, umbela: 2, 'vista-do-brigadeiro': 1 }],
      ['Verde', { 'maca-verde': 3 }],
      ['Roxo', { 'beija-flor': 2 }],
      ['Marrom', { mokolate: 2, 'caramelo-puxa': 2, 'vista-do-brigadeiro': 1 }]] }
  ];
  function resultado(respostas, ids) {
    var s = {}; ids.forEach(function (k) { s[k] = 0; });
    respostas.forEach(function (r, n) { var p = PERGUNTAS[n].o[r][1]; Object.keys(p).forEach(function (k) { if (k in s) s[k] += p[k]; }); });
    return ids.slice().sort(function (a, b) { return s[b] - s[a]; })[0];
  }
  if (typeof module === 'object' && module.exports) { module.exports = { PERGUNTAS: PERGUNTAS, resultado: resultado }; return; }

  var passo = document.getElementById('quiz-passo'), caixa = document.getElementById('quiz-caixa');
  if (!passo || !caixa) return;
  var CAFES = {}, ids = [];
  document.querySelectorAll('.prateleira .embalagem').forEach(function (e) {
    var id = e.querySelector('[data-cafe]').getAttribute('data-cafe'), p = e.querySelector('.embalagem-preco');
    CAFES[id] = { nome: e.querySelector('h3').textContent.trim(), notas: e.querySelector('.embalagem-notas').textContent.trim(), preco: p.querySelector('span').firstChild.textContent.trim(), peso: p.querySelector('small').textContent.trim() };
    ids.push(id);
  });
  if (!ids.length) { document.getElementById('quiz').hidden = true; return; }

  var respostas = [], titulo = caixa.querySelector('h3'), lista = caixa.querySelector('ul'), marca = caixa.querySelector('img'), peso = caixa.querySelector('.quiz-pe span');
  function li(t) { var e = document.createElement('li'); e.textContent = t; return e; }
  function encaixa(textos) { lista.replaceChildren.apply(lista, textos.map(li)); }

  function desenha(foco) {
    var n = respostas.length, fim = n === PERGUNTAS.length;
    caixa.classList.toggle('pronta', fim);
    marca.src = 'assets/marca/' + (fim ? 'logo-negativo' : 'logo') + '.webp';
    if (fim) {
      var id = resultado(respostas, ids), c = CAFES[id], notas = c.notas.split(/,\s*/).map(function (x) { return x.charAt(0).toLowerCase() + x.slice(1); });
      titulo.textContent = c.nome; peso.textContent = c.peso; encaixa(notas);
      var frase = notas.length > 1 ? notas.slice(0, -1).join(', ') + ' e ' + notas[notas.length - 1] : notas[0];
      passo.innerHTML = '<p class="quiz-pergunta" tabindex="-1">O seu é o ' + c.nome + '.</p><p class="quiz-notas">Tem notas de ' + frase + '.</p><p class="quiz-preco"><span>' + c.preco + '</span> ' + c.peso + '</p>' +
        '<div class="quiz-acoes"><button type="button" class="botao botao-cta" data-cafe="' + id + '">Adicionar</button><button type="button" class="botao rodape-linha" data-de-novo>Responder de novo</button></div>';
    } else {
      titulo.textContent = 'Seu café'; peso.textContent = '';
      encaixa(respostas.map(function (r, k) { return PERGUNTAS[k].o[r][0]; }));
      passo.innerHTML = '<p class="quiz-pergunta" id="quiz-pergunta" tabindex="-1">' + PERGUNTAS[n].q + '</p><div class="quiz-opcoes" role="group" aria-labelledby="quiz-pergunta">' + PERGUNTAS[n].o.map(function (o, k) { return '<button type="button" data-r="' + k + '">' + o[0] + '</button>'; }).join('') + '</div>' +
        '<p class="quiz-conta">Pergunta ' + (n + 1) + ' de ' + PERGUNTAS.length + (n ? ' <button type="button" data-volta>Voltar</button>' : '') + '</p>';
    }
    if (foco) passo.querySelector('.quiz-pergunta').focus({ preventScroll: true });   // leitor de tela e teclado seguem para a próxima
  }
  passo.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b || b.dataset.cafe) return;              // data-cafe é do js/loja.js
    if (b.dataset.r) respostas.push(+b.dataset.r); else if (b.hasAttribute('data-volta')) respostas.pop(); else respostas = [];
    desenha(true);
  });
  desenha(false);
})();
