/* Roda de cartões (referência: componente "Roda de cartões" do Webild).
   Os cartões ficam presos num arco cujo centro está bem abaixo da tela: o do meio em pé e um pouco
   mais alto, os vizinhos inclinados e mais baixos, os das pontas somem. Gira com mola.
   Uso: var r = new Roda(elemento, { passo: 12, aoMudar(i), aoEscolher(i, dados) });
        r.definir([{ html, cls, dados }], { entrada: 'baixo'|'leque'|'nenhuma', saida: 'baixo'|'leque', inicio: 0 });
   Controles: arrastar, setas do teclado, rodinha/trackpad na horizontal, clique no cartão do lado
   (traz para o meio) e no do meio (escolhe). */
(function () {
  'use strict';
  function lim(v, a, b) { return v < a ? a : v > b ? b : v; }
  function saida(k) { return 1 - Math.pow(1 - k, 3); }
  function suave(k) { return k * k * (3 - 2 * k); }
  var REDUZ = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  window.Roda = function (el, op) {
    op = op || {};
    var eu = this, passo = op.passo || 12, espaco = op.espaco || 1.12;
    var itens = [], saindo = [], pos = 0, alvo = 0, vel = 0, quadro = 0, ultimo = 0, atualVisto = -1;
    var cw = 220, raio = 1000, H = 400;
    var trilho = document.createElement('div'); trilho.className = 'roda-trilho'; el.appendChild(trilho);
    el.tabIndex = 0;

    function mede() {
      var c = itens[0] && itens[0].el;
      if (c && c.offsetWidth) cw = c.offsetWidth;
      raio = cw * espaco / (2 * Math.sin(passo * Math.PI / 360));
      H = el.clientHeight || 400;
    }
    function pose(d) {
      var th = d * passo * Math.PI / 180, a = Math.min(Math.abs(d), 1);
      return { x: raio * Math.sin(th), y: raio * (1 - Math.cos(th)) - (op.levanta || 14) * (1 - a), r: d * passo, s: 1 + .05 * (1 - a),
               o: 1 - suave(lim((Math.abs(d) - 2.3) / 1.5, 0, 1)) };
    }
    function aplica(it, p) {
      var st = it.el.style;
      if (p.o <= .01) { if (st.visibility !== 'hidden') st.visibility = 'hidden'; return; }
      st.visibility = '';
      st.transform = 'translate3d(' + p.x.toFixed(1) + 'px,' + p.y.toFixed(1) + 'px,0) rotate(' + p.r.toFixed(2) + 'deg) scale(' + p.s.toFixed(3) + ')';
      st.opacity = p.o.toFixed(3);
      st.zIndex = p.z;
    }
    // como o cartão chega ou sai: 'baixo' (sobe da base da roda) ou 'leque' (abre a partir do cartão do meio)
    function mistura(p, modo, e, d) {
      if (e >= 1) return p;
      if (modo === 'leque') {
        var c = pose(0);
        return { x: c.x + (p.x - c.x) * e, y: c.y + (p.y - c.y) * e, r: p.r * e, s: p.s * (.55 + .45 * e), o: p.o * lim(e * 3, 0, 1), z: p.z };
      }
      var lado = d < 0 ? -1 : 1;
      return { x: p.x + lado * (1 - e) * cw * .4, y: p.y + (1 - e) * (H * .95), r: p.r + (1 - e) * 18 * lado, s: p.s, o: p.o, z: p.z };
    }

    function quadroLaco(agora) {
      var dt = Math.min((agora - (ultimo || agora)) / 1000, 1 / 20); ultimo = agora;
      if (!arrasto.ativo) {
        if (REDUZ) { pos = alvo; vel = 0; }
        else { vel += (alvo - pos) * 165 * dt; vel *= Math.exp(-21 * dt); pos += vel * dt; if (Math.abs(alvo - pos) < .0005 && Math.abs(vel) < .0005) { pos = alvo; vel = 0; } }
      }
      var animando = pos !== alvo || arrasto.ativo;
      itens.forEach(function (it, i) {
        var d = i - pos, p = pose(d); p.z = 100 - Math.round(Math.abs(d) * 10);
        if (it.ent) {
          var e = REDUZ ? 1 : saida(lim((agora - it.ent.t0 - it.ent.atraso) / it.ent.dur, 0, 1));
          p = mistura(p, it.ent.modo, e, d);
          if (e >= 1) it.ent = null; else animando = true;
        }
        aplica(it, p);
      });
      saindo = saindo.filter(function (it) {
        var e = REDUZ ? 1 : lim((agora - it.sai.t0 - it.sai.atraso) / it.sai.dur, 0, 1), k = 1 - saida(1 - e) ;
        var p = pose(it.sai.d); p.z = 100 - Math.round(Math.abs(it.sai.d) * 10);
        p = mistura(p, it.sai.modo, 1 - k, it.sai.d);
        aplica(it, p);
        if (e >= 1) { it.el.remove(); return false; }
        animando = true; return true;
      });
      var agoraI = Math.round(lim(pos, 0, itens.length - 1));
      if (agoraI !== atualVisto && itens.length) { atualVisto = agoraI; if (op.aoMudar) op.aoMudar(agoraI, itens[agoraI].dados); }
      quadro = animando ? requestAnimationFrame(quadroLaco) : 0;
    }
    function roda() { if (!quadro) { ultimo = 0; quadro = requestAnimationFrame(quadroLaco); } }

    this.definir = function (lista, modo) {
      modo = modo || {};
      var agora = performance.now(), velho = Math.round(pos);
      itens.forEach(function (it, i) {
        var d = i - pos;
        if (Math.abs(d) > 4) { it.el.remove(); return; }
        it.ent = null;
        it.sai = { t0: agora, atraso: Math.abs(d) * 45, dur: 420, modo: modo.saida || 'baixo', d: d };
        it.el.style.pointerEvents = 'none';
        saindo.push(it);
      });
      var atrasoBase = saindo.length && modo.saida ? (modo.espera != null ? modo.espera : 180) : 0;
      pos = alvo = lim(modo.inicio || 0, 0, Math.max(lista.length - 1, 0)); vel = 0; atualVisto = -1;
      itens = lista.map(function (c, i) {
        var b = document.createElement('button'); b.type = 'button';
        b.className = 'cartao ' + (c.cls || ''); b.innerHTML = c.html; b.dataset.i = i;
        if (c.rotulo) b.setAttribute('aria-label', c.rotulo);
        trilho.appendChild(b);
        var d = Math.abs(i - pos);
        return { el: b, dados: c.dados, ent: modo.entrada === 'nenhuma' ? null : { t0: agora, atraso: atrasoBase + Math.min(d, 5) * (modo.entrada === 'leque' ? 70 : 55), dur: modo.entrada === 'leque' ? 620 : 560, modo: modo.entrada || 'baixo' } };
      });
      mede(); roda();
      return velho;
    };
    this.ir = function (i) { alvo = lim(i, 0, itens.length - 1); roda(); };
    this.prox = function () { eu.ir(Math.round(alvo) + 1); };
    this.ant = function () { eu.ir(Math.round(alvo) - 1); };
    this.atual = function () { return Math.round(alvo); };
    this.total = function () { return itens.length; };
    this.cartao = function (i) { return itens[i] && itens[i].el; };

    // ---------- arrastar / clicar ----------
    var arrasto = { ativo: false, x0: 0, p0: 0, mov: 0, hist: [] };
    el.addEventListener('pointerdown', function (e) {
      if (e.button) return;
      arrasto = { ativo: true, x0: e.clientX, p0: pos, mov: 0, hist: [[performance.now(), pos]], alvoEl: e.target.closest('.cartao'), id: e.pointerId };
      vel = 0; roda();
    });
    el.addEventListener('pointermove', function (e) {
      if (!arrasto.ativo || e.pointerId !== arrasto.id) return;
      var dx = e.clientX - arrasto.x0; arrasto.mov = Math.max(arrasto.mov, Math.abs(dx));
      if (arrasto.mov > 6 && !el.hasPointerCapture(e.pointerId)) el.setPointerCapture(e.pointerId);
      pos = lim(arrasto.p0 - dx / (cw * espaco), -.35, itens.length - .65);
      arrasto.hist.push([performance.now(), pos]); if (arrasto.hist.length > 6) arrasto.hist.shift();
      roda();
    });
    function solta(e) {
      if (!arrasto.ativo) return;
      arrasto.ativo = false;
      if (arrasto.mov <= 6) {                 // foi clique
        var c = arrasto.alvoEl;
        if (c && c.dataset.i != null) {
          var i = +c.dataset.i;
          if (i === Math.round(alvo) && op.aoEscolher) op.aoEscolher(i, itens[i].dados, c);
          else eu.ir(i);
        }
        return;
      }
      var h = arrasto.hist, a = h[0], b = h[h.length - 1], v = (b[1] - a[1]) / Math.max((b[0] - a[0]) / 1000, .016);
      alvo = lim(Math.round(pos + lim(v, -12, 12) * .12), 0, itens.length - 1); vel = v; roda();
    }
    el.addEventListener('pointerup', solta); el.addEventListener('pointercancel', solta);
    el.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); eu.prox(); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); eu.ant(); }
      else if ((e.key === 'Enter' || e.key === ' ') && op.aoEscolher && !e.target.closest('.cartao')) { e.preventDefault(); var i = eu.atual(); op.aoEscolher(i, itens[i].dados, itens[i].el); }
    });
    // Enter/espaço com foco num cartão: o navegador gera um "click" sem pointerdown
    el.addEventListener('click', function (e) {
      if (e.detail !== 0) return;
      var c = e.target.closest('.cartao'); if (!c) return;
      var i = +c.dataset.i;
      if (i === eu.atual() && op.aoEscolher) op.aoEscolher(i, itens[i].dados, c); else eu.ir(i);
    });
    var rodinha = 0;
    el.addEventListener('wheel', function (e) {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;   // rolagem vertical continua rolando a página
      e.preventDefault();
      var agora = performance.now(); if (agora - rodinha < 220) return; rodinha = agora;
      if (e.deltaX > 0) eu.prox(); else eu.ant();
    }, { passive: false });
    addEventListener('resize', function () { mede(); roda(); });
  };

  // Anterior · indicador · Próximo (pontinhos até 12 cartões; depois "3 / 24")
  window.Roda.controles = function (roda, lugar) {
    lugar.innerHTML = '<button type="button" class="roda-ant">Anterior</button><span class="roda-indicador" aria-live="polite"></span><button type="button" class="roda-prox">Próximo</button>';
    lugar.querySelector('.roda-ant').addEventListener('click', function () { roda.ant(); });
    lugar.querySelector('.roda-prox').addEventListener('click', function () { roda.prox(); });
    var ind = lugar.querySelector('.roda-indicador');
    return function atualiza(i) {
      var n = roda.total();
      lugar.querySelector('.roda-ant').disabled = i <= 0;
      lugar.querySelector('.roda-prox').disabled = i >= n - 1;
      if (n <= 12) ind.innerHTML = Array.from({ length: n }, function (_, k) { return '<i' + (k === i ? ' class="ativo"' : '') + '></i>'; }).join('');
      else ind.textContent = (i + 1) + ' / ' + n;
      ind.classList.toggle('numeros', n > 12);
    };
  };
})();
