/* Cafetto Company · loja de DEMONSTRAÇÃO (sacola e assinaturas).
   Preços, tamanhos e opções copiados de cafettocompany.com.br em 18/12/2026.
   Nada é enviado nem cobrado: o pedido termina numa tela de demonstração. */
(function () {
  'use strict';

  var FRETE_GRATIS = 299; // "FRETE GRÁTIS para compras acima de R$299" (loja atual)

  var CAFES = {
    'beija-flor': { nome: 'Beija-Flor', preco: 64, peso: '250 g' },
    'mokolate': { nome: 'Mokolate', preco: 49, peso: '250 g' },
    'stardust': { nome: 'Stardust', preco: 89, peso: '250 g' },
    'vista-do-brigadeiro': { nome: 'Vista do Brigadeiro', preco: 75, peso: '250 g' },
    'umbela': { nome: 'Umbela', preco: 75, peso: '250 g' },
    'maca-verde': { nome: 'Maçã Verde', preco: 39, peso: '100 g' },
    'bahia': { nome: 'Bahia', preco: 75, peso: '250 g' },
    'caramelo-puxa': { nome: 'Caramelo Puxa', preco: 75, peso: '250 g' }
  };

  var MOAGEM = { nome: 'Moagem', campo: 'moagem', itens: [
    { valor: 'Em grãos' },
    { valor: 'Moagem média fina', nota: 'para filtrados' },
    { valor: 'Moagem grossa', nota: 'para prensa francesa' }
  ] };
  var PERFIL = { nome: 'Perfil sensorial', campo: 'perfil', itens: [
    { valor: 'Doce', nota: 'caramelo, chocolate ao leite, castanhas e frutas maduras' },
    { valor: 'Frutado', nota: 'frutas vermelhas, cítricas ou tropicais; acidez mais pronunciada' }
  ] };
  var TAMANHO = { nome: 'Quantidade por mês', campo: 'tamanho', itens: [
    { valor: '1 kg', preco: 135, nota: '7% de desconto no site' },
    { valor: '2 kg', preco: 249, nota: '15% de desconto no site' }
  ] };

  var PLANOS = {
    'descobridor': { nome: 'Plano Descobridor', resumo: '2 cafés diferentes de 250 g', preco: 129, opcoes: [MOAGEM] },
    'especialista': { nome: 'Plano Especialista', resumo: '4 cafés de 250 g + brinde', preco: 249, opcoes: [MOAGEM] },
    'kilao-filtrados': { nome: 'Plano “Kilão”: Filtrados', resumo: 'O mesmo café todo mês', opcoes: [PERFIL, TAMANHO, MOAGEM] },
    'kilao-espresso': { nome: 'Plano “Kilão”: Espresso', resumo: 'O mesmo café todo mês, torra para espresso', opcoes: [PERFIL, TAMANHO] }
  };

  /* ---------- estado ---------- */
  var CHAVE = 'cafetto-sacola-demo';
  var itens = [];
  try { itens = JSON.parse(sessionStorage.getItem(CHAVE)) || []; } catch (e) { itens = []; }
  function guarda() { try { sessionStorage.setItem(CHAVE, JSON.stringify(itens)); } catch (e) {} }

  function reais(v) { return 'R$ ' + v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function el(id) { return document.getElementById(id); }

  var sacola = el('sacola'), corpo = el('sacola-corpo'), rodape = el('sacola-rodape');
  var botaoSacola = el('sacola-botao'), contador = el('sacola-n');
  var dialogoPlano = el('plano-dialogo'), formPlano = el('plano-form'), toast = el('toast');

  /* ---------- sacola ---------- */
  function conta() { return itens.reduce(function (s, i) { return s + i.qtd; }, 0); }
  function somaDe(tipo) { return itens.filter(function (i) { return i.tipo === tipo; }).reduce(function (s, i) { return s + i.preco * i.qtd; }, 0); }

  function atualizaBotao(pulo) {
    var n = conta();
    botaoSacola.hidden = n === 0;
    contador.textContent = n;
    botaoSacola.setAttribute('aria-label', 'Abrir sacola, ' + n + (n === 1 ? ' item' : ' itens'));
    if (pulo && n) { botaoSacola.classList.remove('pula'); void botaoSacola.offsetWidth; botaoSacola.classList.add('pula'); }
  }

  function desenhaSacola() {
    if (!itens.length) {
      corpo.innerHTML = '<div class="sacola-vazia"><p>Sua sacola está vazia.</p><a class="botao botao-linha" href="#torrefacao" data-fechar>Ver os cafés</a></div>';
      rodape.innerHTML = '';
      return;
    }
    corpo.innerHTML = '<ul class="sacola-lista">' + itens.map(function (i, n) {
      var qtd = i.tipo === 'cafe'
        ? '<div class="qtd" role="group" aria-label="Quantidade de ' + i.nome + '"><button type="button" data-menos="' + n + '" aria-label="Diminuir">−</button><span>' + i.qtd + '</span><button type="button" data-mais="' + n + '" aria-label="Aumentar">+</button></div>'
        : '<span class="item-mensal">por mês</span>';
      return '<li class="item item-' + i.tipo + '"><div class="item-info"><strong>' + i.nome + '</strong><span>' + esc(i.detalhe) + '</span>' + (i.recado ? '<span class="item-recado">“' + esc(i.recado) + '”</span>' : '') + '</div>' +
        '<div class="item-lado"><span class="item-preco">' + reais(i.preco * i.qtd) + '</span>' + qtd + '<button type="button" class="item-tirar" data-tirar="' + n + '">Remover</button></div></li>';
    }).join('') + '</ul>';

    var cafes = somaDe('cafe'), planos = somaDe('plano'), linhas = '';
    if (cafes) {
      var falta = FRETE_GRATIS - cafes;
      linhas += '<p class="linha"><span>Cafés</span><span>' + reais(cafes) + '</span></p>';
      linhas += falta > 0
        ? '<div class="frete"><p>Faltam <strong>' + reais(falta) + '</strong> em cafés para o frete grátis</p><div class="frete-barra"><span style="width:' + Math.round(cafes / FRETE_GRATIS * 100) + '%"></span></div></div>'
        : '<p class="frete frete-ok">Frete grátis nos cafés</p>';
    }
    if (planos) linhas += '<p class="linha"><span>Assinaturas <small>(1º mês, frete grátis)</small></span><span>' + reais(planos) + '</span></p>';
    rodape.innerHTML = linhas +
      '<p class="linha linha-total"><span>Total hoje</span><span>' + reais(cafes + planos) + '</span></p>' +
      '<button type="button" class="botao botao-cta sacola-finalizar" data-finalizar>Finalizar pedido</button>';
  }

  function concluido() {
    corpo.innerHTML = '<div class="sacola-ok"><svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="21"/><path d="M14 24.5l7 7 13-14"/></svg>' +
      '<h3>Pedido de demonstração concluído!</h3><p>Na versão final, aqui entram entrega, pagamento e a conta do assinante. Nenhum pedido foi enviado.</p>' +
      '<button type="button" class="botao botao-linha" data-fechar>Continuar navegando</button></div>';
    rodape.innerHTML = '';
    itens = []; guarda(); atualizaBotao(false);
  }

  function abreSacola() { desenhaSacola(); if (!sacola.open) sacola.showModal(); }

  function adiciona(item) {
    var igual = itens.find(function (i) { return i.chave === item.chave; });
    if (igual) {
      if (igual.tipo === 'cafe') igual.qtd++;
      else return avisa(item.nome + ' já está na sacola.', true);
    } else itens.push(item);
    guarda(); atualizaBotao(true);
    avisa(item.nome + ' foi para a sacola.', true);
  }

  /* ---------- aviso rápido ---------- */
  var tempoAviso = 0;
  function avisa(texto, comBotao) {
    toast.innerHTML = '<span>' + texto + '</span>' + (comBotao ? '<button type="button" data-abrir-sacola>Ver sacola</button>' : '');
    toast.classList.add('aberto');
    clearTimeout(tempoAviso);
    tempoAviso = setTimeout(function () { toast.classList.remove('aberto'); }, 3200);
  }

  /* ---------- montagem do plano ---------- */
  var planoAtual = null;
  function opcaoHtml(grupo, primeira) {
    return '<fieldset class="opcao"><legend>' + grupo.nome + '</legend><div class="opcao-lista">' + grupo.itens.map(function (o, i) {
      return '<label class="escolha"><input type="radio" name="' + grupo.campo + '" value="' + o.valor + '"' + (i === 0 ? ' checked' : '') + '>' +
        '<span><strong>' + o.valor + (o.preco ? ' (' + reais(o.preco) + ')' : '') + '</strong>' + (o.nota ? '<small>' + o.nota + '</small>' : '') + '</span></label>';
    }).join('') + '</div></fieldset>';
  }
  // o que a pessoa digita aqui vai para a sacola: sempre passar por esc() ao desenhar
  var PRESENTE = '<fieldset class="opcao"><legend>Para quem é</legend>' +
    '<label class="escolha"><input type="checkbox" name="presente" value="sim" aria-controls="presente-dados"><span><strong>É um presente</strong><small>quem recebe é outra pessoa</small></span></label>' +
    '<div class="presente-dados" id="presente-dados" hidden>' +
    '<label>Nome de quem vai receber<input type="text" name="para" maxlength="40" autocomplete="off"></label>' +
    '<label>Recado (opcional)<textarea name="recado" maxlength="140" rows="2"></textarea></label></div></fieldset>';
  function precoPlano() {
    var p = PLANOS[planoAtual], t = formPlano.elements.tamanho;
    if (!t) return p.preco;
    return TAMANHO.itens.find(function (o) { return o.valor === t.value; }).preco;
  }
  function abrePlano(id) {
    planoAtual = id;
    var p = PLANOS[id];
    el('plano-titulo').textContent = p.nome;
    el('plano-opcoes').innerHTML = '<p class="plano-resumo">' + p.resumo + '</p>' + p.opcoes.map(opcaoHtml).join('') + PRESENTE;
    el('plano-total').textContent = reais(precoPlano());
    dialogoPlano.showModal();
  }
  formPlano.addEventListener('change', function (e) {
    if (e.target.name !== 'presente') return;
    el('presente-dados').hidden = !e.target.checked;
    formPlano.elements.para.required = e.target.checked; // campo escondido não pode travar o envio
    if (e.target.checked) formPlano.elements.para.focus();
  });
  formPlano.addEventListener('change', function () { el('plano-total').textContent = reais(precoPlano()); });
  formPlano.addEventListener('submit', function () {
    var p = PLANOS[planoAtual], partes = p.opcoes.map(function (g) { return formPlano.elements[g.campo].value; });
    var presente = formPlano.elements.presente.checked, recado = presente ? formPlano.elements.recado.value.trim() : '';
    if (presente) partes.push('presente para ' + formPlano.elements.para.value.trim());
    adiciona({ chave: planoAtual + '|' + partes.join('|'), tipo: 'plano', nome: p.nome, detalhe: partes.join(', '), recado: recado, preco: precoPlano(), qtd: 1 });
  });

  /* ---------- cliques ---------- */
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-cafe],[data-plano],[data-fechar],[data-abrir-sacola],[data-mais],[data-menos],[data-tirar],[data-finalizar],#sacola-botao');
    if (!b) return;
    if (b.dataset.cafe) {
      var c = CAFES[b.dataset.cafe];
      adiciona({ chave: b.dataset.cafe, tipo: 'cafe', nome: c.nome, detalhe: c.peso, preco: c.preco, qtd: 1 });
      b.classList.add('ok'); b.textContent = 'Adicionado';
      setTimeout(function () { b.classList.remove('ok'); b.textContent = 'Adicionar'; }, 1400);
    } else if (b.dataset.plano) abrePlano(b.dataset.plano);
    else if (b.id === 'sacola-botao' || b.hasAttribute('data-abrir-sacola')) { toast.classList.remove('aberto'); abreSacola(); }
    else if (b.hasAttribute('data-fechar')) { var d = b.closest('dialog'); if (d) d.close(); }
    else if (b.dataset.mais) { itens[+b.dataset.mais].qtd++; guarda(); atualizaBotao(false); desenhaSacola(); }
    else if (b.dataset.menos) { var i = itens[+b.dataset.menos]; if (--i.qtd < 1) itens.splice(+b.dataset.menos, 1); guarda(); atualizaBotao(false); desenhaSacola(); }
    else if (b.dataset.tirar) { itens.splice(+b.dataset.tirar, 1); guarda(); atualizaBotao(false); desenhaSacola(); }
    else if (b.hasAttribute('data-finalizar')) concluido();
  });
  // clicar fora do painel fecha
  [sacola, dialogoPlano].forEach(function (d) {
    d.addEventListener('click', function (e) { if (e.target === d) d.close(); });
  });

  atualizaBotao(false);
})();
