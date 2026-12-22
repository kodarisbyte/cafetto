/* Cafetto Company · cardápio do salão em roda de cartões (dados em js/cardapio-dados.js, vindos do Goomer).
   Escolhido entre 3 alternativas (prévia interna): "baralho que abre".
   Categorias numa roda de polaroids; ao escolher uma, ela vira capa no topo e os itens se abrem em
   leque a partir do meio; cada grupo vira um cartão azul escrito à mão dentro da roda.
   Fundo: grãos de café flutuando (js/cardapio-fundo.js). Roda: js/roda.js. */
(function () {
  'use strict';
  var TODOS = window.CAFETTO_CARDAPIO || [], MENUS = TODOS;   // MENUS = o que as etiquetas deixam passar
  var palco = document.getElementById('palco'), topo = document.getElementById('roda-topo');
  var dialogo = document.getElementById('prato-dialogo');
  if (!palco || !MENUS.length || !window.Roda) return;

  var SELOS = { vg: 'Vegano', vt: 'Vegetariano' }; // "sem glúten/sem leite" valem para a casa toda
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function reais(v) { return 'R$ ' + v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function tiraParenteses(s) { return s.replace(/\s*\(.*\)\s*/g, ' ').trim(); }
  function itensDe(m) { return m.grupos.reduce(function (l, g) { return l.concat(g.itens.map(function (i) { return { item: i, grupo: g.nome }; })); }, []); }
  function semAcento(s) { return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }

  // itens feitos só por encomenda: a ficha ganha o botão que abre a conversa com o pedido já escrito
  var ZAP = 'https://wa.me/5512996057161?text=', deEncomenda = {};
  MENUS.forEach(function (m) { m.grupos.forEach(function (g) { if (/encomenda/i.test(m.nome + ' ' + g.nome)) g.itens.forEach(function (i) { deEncomenda[i.id] = true; }); }); });

  // capa = a foto mais apetitosa da categoria; as outras viram a "vitrine" de miniaturas (ids do Goomer, escolhidos à mão)
  // a chave é o começo do nome da categoria, sem acento; categoria nova sem capa usa a foto do 1º item
  var CAPAS = {
    'especial de natal': [1804455, 1784657, 1804456, 1776800],
    'rabanada': [1729270],
    'carta de cafes': [626730, 475267, 1393886, 475271],
    'reforcados': [1141177, 985893, 831527, 919068],
    'confeitaria': [500766, 1652255, 475224, 475232],
    'bebidas': [475290, 475295, 475289, 501449],
    'carta de chas': [501198, 501446, 524193, 856792],
    'combos': [647217, 668466, 668467],
    'alcoolicos': [1700361, 1700362, 849509, 711778],
    'lojinha': [1136624, 556380, 627992],
    'encomendas': [512065, 1634449, 1776334, 853318]
  };
  var porId = {}; MENUS.forEach(function (m) { itensDe(m).forEach(function (x) { porId[x.item.id] = x.item; }); });
  function fotosDe(n) {
    var nome = semAcento(MENUS[n].nome), chave = Object.keys(CAPAS).filter(function (k) { return nome.indexOf(k) === 0; })[0];
    var ids = (CAPAS[chave] || []).filter(function (id) { return itensDe(MENUS[n]).some(function (x) { return x.item.id === id && x.item.img; }); });
    if (!ids.length) ids = itensDe(MENUS[n]).filter(function (x) { return x.item.img; }).slice(0, 1).map(function (x) { return x.item.id; });
    return ids.map(function (id) { return porId[id].img; });
  }

  // ---------- cartões ----------
  function cartaoCategoria(m, n) {
    var f = fotosDe(n), qtd = itensDe(m).length, nome = tiraParenteses(m.nome);
    return { cls: 'cartao-categoria', rotulo: nome + ', ' + qtd + (qtd === 1 ? ' item' : ' itens'), dados: { menu: n, img: f[0], nome: nome },
      html: '<span class="foto">' + (f[0] ? '<img src="' + f[0] + '" alt="" loading="lazy" draggable="false">' : '') + '<span class="fita"></span></span>' +
            '<span class="legenda">' + esc(nome) + '</span> ' +
            '<span class="rodape-cartao">' + (f.length > 1 ? '<span class="vitrine">' + f.slice(1).map(function (u) { return '<img src="' + u + '" alt="" loading="lazy" draggable="false">'; }).join('') + '</span>' : '') +
            '<span class="conta">' + qtd + (qtd === 1 ? ' item' : ' itens') + '</span></span>' };
  }
  function cartaoItem(x) {
    var i = x.item;
    return { cls: 'cartao-item', rotulo: i.nome + ', ' + (i.varios ? 'a partir de ' : '') + reais(i.preco), dados: { item: i, grupo: x.grupo, img: i.img, nome: i.nome },
      html: '<span class="foto">' + (i.img ? '<img src="' + i.img + '" alt="" loading="lazy" draggable="false">' : '') + '</span>' +
            '<span class="nome">' + esc(i.nome) + '</span> <span class="preco">' + (i.varios ? 'a partir de ' : '') + reais(i.preco) + '</span>' };
  }
  function cartaoGrupo(g) {
    var n = g.itens.length;
    return { cls: 'cartao-grupo', rotulo: 'Grupo ' + g.nome + ', ' + n + (n === 1 ? ' item' : ' itens') + ', gire para ver', dados: { grupo: g.nome, divisoria: true, nome: g.nome },
      html: '<span class="grupo-papel"><span class="grupo-nome">' + esc(g.nome) + '</span> <span class="grupo-conta">' + n + (n === 1 ? ' item' : ' itens') + '</span> <span class="grupo-seta">gire para ver</span></span>' };
  }

  // ---------- detalhe do item ----------
  function abreItem(i) {
    dialogo.querySelector('.prato-det').innerHTML =
      (i.img ? '<img class="prato-det-foto" src="' + i.img + '" alt="' + esc(i.nome) + '">' : '') +
      '<div class="prato-det-texto"><h2>' + esc(i.nome) + '</h2>' +
      '<p class="prato-det-preco">' + (i.varios ? 'a partir de ' : '') + reais(i.preco) + '</p>' +
      (i.precos ? '<ul class="prato-det-precos">' + i.precos.map(function (p) { return '<li><span>' + esc(p.nome) + '</span><span>' + reais(p.preco) + '</span></li>'; }).join('') + '</ul>' : '') +
      '<p class="prato-selos">' + i.selos.filter(function (s) { return SELOS[s]; }).map(function (s) { return '<span class="selo-' + s + '">' + SELOS[s] + '</span>'; }).join('') + '</p>' +
      (deEncomenda[i.id] ? '<a class="botao botao-cta prato-encomendar" href="' + ZAP + encodeURIComponent('Olá! Quero encomendar: ' + i.nome + '. Vi no cardápio do site.') + '" target="_blank" rel="noopener">Encomendar pelo WhatsApp</a>' : '') +
      (i.desc ? '<p class="prato-det-desc">' + esc(i.desc) + '</p>' : '') + '</div>';
    dialogo.setAttribute('aria-label', i.nome);
    dialogo.showModal();
  }
  dialogo.addEventListener('click', function (e) { if (e.target === dialogo || e.target.closest('[data-fechar]')) dialogo.close(); });

  // ---------- a roda ----------
  var fundo = window.CafettoFundo ? window.CafettoFundo(document.getElementById('fundo')) : function () {};
  var area = document.createElement('div'); area.className = 'roda'; area.setAttribute('role', 'group'); area.setAttribute('aria-label', 'Cardápio: use as setas para girar e Enter para abrir'); palco.appendChild(area);
  var ctl = document.createElement('div'); ctl.className = 'roda-controles'; palco.appendChild(ctl);
  var atualiza, menuAtual = -1;
  var roda = new Roda(area, {
    aoMudar: function (i, d) {
      if (atualiza) atualiza(i);
      var g = topo.querySelector('.roda-grupo'); if (g && d && d.grupo) g.textContent = d.grupo;
      fundo();
    },
    aoEscolher: function (i, d) { if (d.item) abreItem(d.item); else if (d.divisoria) roda.prox(); else abreMenu(d.menu); }
  });
  atualiza = Roda.controles(roda, ctl);

  function lista(m) {
    var l = [];
    m.grupos.forEach(function (g) { if (m.grupos.length > 1) l.push(cartaoGrupo(g)); g.itens.forEach(function (i) { l.push(cartaoItem({ item: i, grupo: g.nome })); }); });
    return l;
  }
  function mostraCategorias(volta) {
    topo.classList.remove('com-capa');
    topo.innerHTML = '<p class="roda-dica">Escolha uma categoria</p>';
    roda.definir(MENUS.map(cartaoCategoria), volta ? { entrada: 'leque', saida: 'leque', inicio: menuAtual, espera: 380 } : { entrada: 'leque' });
    if (volta) area.focus({ preventScroll: true });
  }
  function abreMenu(n) {
    menuAtual = n; var m = MENUS[n], nome = tiraParenteses(m.nome), qtd = itensDe(m).length, capa = fotosDe(n)[0];
    topo.classList.add('com-capa');
    topo.innerHTML = '<button type="button" class="roda-voltar"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 5l-7 7 7 7M4 12h16"/></svg>Categorias</button>' +
      '<span class="capa">' + (capa ? '<img src="' + capa + '" alt="">' : '') + '<span class="capa-texto"><span class="capa-nome">' + esc(nome) + '</span><span class="capa-conta">' + qtd + (qtd === 1 ? ' item' : ' itens') + '</span></span></span>' +
      '<p class="roda-grupo">' + esc(m.grupos[0].nome) + '</p>';
    roda.definir(lista(m), { entrada: 'leque', saida: 'leque', espera: 380 });
  }
  topo.addEventListener('click', function (e) { if (e.target.closest('.roda-voltar')) mostraCategorias(true); });
  mostraCategorias(false);

  // para o js/cardapio-busca.js: fica na roda só o que passa em 'serve'; categoria e grupo vazios somem
  window.CafettoCardapio = {
    todos: TODOS, abreItem: abreItem, esc: esc, reais: reais, nomeCurto: tiraParenteses,
    filtra: function (serve) {
      var aberto = topo.classList.contains('com-capa') ? MENUS[menuAtual].nome : null;
      MENUS = TODOS.map(function (m) {
        return { nome: m.nome, grupos: m.grupos.map(function (g) { return { nome: g.nome, itens: g.itens.filter(serve) }; }).filter(function (g) { return g.itens.length; }) };
      }).filter(function (m) { return m.grupos.length; });
      var n = MENUS.findIndex(function (m) { return m.nome === aberto; });
      menuAtual = Math.max(n, 0);
      if (n >= 0) abreMenu(n); else mostraCategorias(false);   // quem está dentro de uma categoria continua nela
    }
  };
})();
