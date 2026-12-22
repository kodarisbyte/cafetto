/* Cafetto Company · transição para o cardápio: "gingerbread mergulha" (alternativa 3 da prévia,
   escolhida em 18/12/2026; prévia interna).
   Página principal: o gingerbread do convite salta para o meio da tela, o latte sobe por baixo, ele
   mergulha (coroa de respingo + gotas) e o latte sobe até cobrir tudo; aí abre cardapio.html.
   Página do cardápio: nasce coberta pelo latte, que escorre para a direita revelando o conteúdo.
   Links com data-latte disparam. Sem o biscoito na tela (ex.: botão da seção Cozinha) só o latte sobe.
   Movimento reduzido: cortina simples da mesma cor. Canvas 2D. */
(function () {
  'use strict';
  var REDUZ = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var raiz = document.documentElement;
  var NIVEL_FIM = -140;                 // altura da superfície quando o latte cobriu a tela (px acima do topo)
  var DURACAO_SAIDA = .7;               // s, escorrendo para a direita
  var tela, ctx, quadro = 0;

  function fase(t, a, b) { return t <= a ? 0 : t >= b ? 1 : (t - a) / (b - a); }
  function saida(k) { return 1 - Math.pow(1 - k, 3); }
  function entrada(k) { return k * k * k; }
  function suave(k) { return k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; }
  var semente = 7;
  function rand() { semente = (semente * 16807) % 2147483647; return (semente - 1) / 2147483646; }

  function prepara() {
    if (!tela) {
      tela = document.createElement('canvas');
      tela.className = 'latte-tela'; tela.setAttribute('aria-hidden', 'true');
      document.body.appendChild(tela);
      ctx = tela.getContext('2d');
    }
    tela.style.display = 'block';
    return !!ctx;
  }
  function ajusta() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = Math.round(innerWidth * dpr), h = Math.round(innerHeight * dpr);
    if (tela.width !== w || tela.height !== h) { tela.width = w; tela.height = h; }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { W: w / dpr, H: h / dpr };
  }
  function anima(passo, fim) {
    var ini = null, ultimo = 0;
    cancelAnimationFrame(quadro);
    function laco(agora) {
      if (ini === null) ini = agora;
      var t = (agora - ini) / 1000, dt = Math.min((agora - (ultimo || agora)) / 1000, 1 / 20); ultimo = agora;
      if (passo(t, dt) === false) { if (fim) fim(); return; }
      quadro = requestAnimationFrame(laco);
    }
    quadro = requestAnimationFrame(laco);
  }

  // ---------- desenho do líquido ----------
  var coroa = null;
  function superficie(x, nivel, t, amp) {
    var y = nivel + amp * (Math.sin(x * .011 + t * 5.2) * .6 + Math.sin(x * .027 - t * 7.1) * .4);
    if (coroa) { var k = coroa.k; y += Math.exp(-Math.pow((x - coroa.x) / (coroa.w * .7), 2)) * 46 * Math.sin(Math.PI * Math.min(k * 1.4, 1)) * (1 - k); }
    return y;
  }
  // o líquido da superfície para baixo; com xEsq, é o latte escorrendo para a direita (borda esquerda ondulada)
  function corpo(t, W, H, nivel, amp, xEsq) {
    ctx.beginPath();
    if (xEsq) {
      ctx.moveTo(W + 10, -10);
      for (var y = -10; y <= H + 10; y += 12) ctx.lineTo(xEsq(y), y);
      ctx.lineTo(W + 10, H + 10);
    } else {
      ctx.moveTo(-10, H + 10);
      for (var x = -10; x <= W + 10; x += 10) ctx.lineTo(x, superficie(x, nivel, t, amp));
      ctx.lineTo(W + 10, H + 10);
    }
    ctx.closePath();
    var g = ctx.createLinearGradient(0, Math.max(nivel - 30, -60), 0, Math.max(nivel, 0) + H * .7);
    g.addColorStop(0, '#f4e7d4'); g.addColorStop(.04, '#e6caa5'); g.addColorStop(.13, '#cc9d6e'); g.addColorStop(1, '#9c6840');
    ctx.save(); ctx.shadowColor = 'rgba(60,30,10,.3)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = -6;
    ctx.fillStyle = g; ctx.fill(); ctx.restore();
    if (xEsq) return;
    // reflexos: cópias suaves da onda, mais fundas e mais apagadas
    ctx.save(); ctx.clip(); ctx.lineCap = 'round';
    [[34, .22, 5], [80, .14, 9], [150, .09, 14], [240, .06, 20]].forEach(function (c, i) {
      ctx.beginPath();
      for (var x3 = -10; x3 <= W + 10; x3 += 14) { var y3 = superficie(x3 * (1 - i * .08) + i * 90, nivel, t * (1 - i * .15), amp * (1 + i * .3)) + c[0]; if (x3 === -10) ctx.moveTo(x3, y3); else ctx.lineTo(x3, y3); }
      ctx.strokeStyle = 'rgba(255,240,220,' + c[1] + ')'; ctx.lineWidth = c[2]; ctx.stroke();
    });
    ctx.restore();
    // espuma e brilho na linha da superfície
    ctx.beginPath();
    for (var x2 = -10; x2 <= W + 10; x2 += 10) { var yy = superficie(x2, nivel, t, amp); if (x2 === -10) ctx.moveTo(x2, yy); else ctx.lineTo(x2, yy); }
    ctx.strokeStyle = 'rgba(255,252,246,.85)'; ctx.lineWidth = 3; ctx.stroke();
    ctx.strokeStyle = 'rgba(250,236,214,.5)'; ctx.lineWidth = 12; ctx.stroke();
  }
  function gota(g) {
    ctx.fillStyle = '#cfa074'; ctx.beginPath(); ctx.ellipse(g.x, g.y, g.r, g.r * (1 + Math.min(Math.abs(g.vy) / 1600, .6)), 0, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,250,240,.7)'; ctx.beginPath(); ctx.arc(g.x - g.r * .3, g.y - g.r * .35, g.r * .32, 0, 7); ctx.fill();
  }
  function bordaSaida(k, t, W) {
    return function (y) { return -60 + k * (W + 160) + 28 * Math.sin(y * .012 + t * 4) + 12 * Math.sin(y * .033 - t * 3); };
  }

  // ---------- sem animação: cortina simples ----------
  function cortina(cobre, fim) {
    var c = document.querySelector('.latte-cortina') || document.body.appendChild(Object.assign(document.createElement('div'), { className: 'latte-cortina' }));
    c.style.background = '#c99a6b';
    if (REDUZ) { c.style.transition = 'none'; c.style.transform = cobre ? 'none' : 'translateX(100%)'; if (fim) setTimeout(fim, 0); return; }
    c.style.transition = 'transform .7s cubic-bezier(.7,0,.3,1)';
    c.style.transform = cobre ? 'translateX(-100%)' : 'none';
    requestAnimationFrame(function () { requestAnimationFrame(function () { c.style.transform = cobre ? 'none' : 'translateX(100%)'; }); });
    if (fim) setTimeout(fim, 720);
  }

  // ---------- página principal: mergulho ----------
  function biscoitoNaTela() {
    var el = document.querySelector('.ginger-principal');
    if (!el || !el.complete || !el.naturalWidth || getComputedStyle(el).opacity < .5) return null;
    var r = el.getBoundingClientRect();
    return r.bottom > 0 && r.top < innerHeight && r.width > 0 ? { el: el, caixa: r } : null;
  }

  function cobrir(fim) {
    raiz.classList.add('latte-ativo');
    if (REDUZ || !prepara()) return cortina(true, fim);
    var b = biscoitoNaTela();
    // sem o biscoito, só o latte sobe (mais rápido)
    var T = b ? { pula: [0, .42], cai: [.42, .74], sobe: [.1, .55], inunda: [.78, 1.3] }
              : { sobe: [0, .35], inunda: [.38, .9] };
    var gotas = [], entrou = false;
    coroa = null; semente = 7;
    if (b) b.el.style.visibility = 'hidden';
    anima(function (t, dt) {
      var d = ajusta(), W = d.W, H = d.H;
      ctx.clearRect(0, 0, W, H);
      var subida = H + 60 - (H * .44 + 60) * saida(fase(t, T.sobe[0], T.sobe[1]));
      var nivel = subida - (subida - NIVEL_FIM) * suave(fase(t, T.inunda[0], T.inunda[1]));
      var amp = 10 + 16 * fase(t, T.inunda[0], T.inunda[1]);

      if (b) {   // o biscoito salta para o alto e para o meio, depois cai de cabeça
        var bw = b.caixa.width, bh = b.caixa.height;
        var x0 = b.caixa.left + bw / 2, y0 = b.caixa.top + bh / 2, xm = W / 2, ym = H * .3;
        var kp = saida(fase(t, T.pula[0], T.pula[1])), kc = entrada(fase(t, T.cai[0], T.cai[1]));
        var bx = x0 + (xm - x0) * kp, by = y0 + (ym - y0) * kp - Math.sin(Math.PI * kp) * 40 + kc * (H * .75);
        var rot = (-9 - 22 * kp + 40 * kc) * Math.PI / 180, esc = 1 + .22 * kp;
        if (!entrou && kc > 0 && by > superficie(bx, nivel, t, amp)) {   // entrou no latte: respingo
          entrou = true; coroa = { x: bx, w: bw * .55, k: 0 };
          for (var i = 0; i < 34; i++) {
            var lado = rand() < .5 ? -1 : 1;
            gotas.push({ x: bx + lado * rand() * bw * .35, y: by - 10, vx: lado * (80 + rand() * 380), vy: -(520 + rand() * 900), r: 3 + Math.pow(rand(), 2) * 11 });
          }
        }
        if (t < T.cai[1] + .2) {
          ctx.save(); ctx.translate(bx, by); ctx.rotate(rot); ctx.scale(esc, esc);
          ctx.shadowColor = 'rgba(70,35,10,.35)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 18;
          ctx.drawImage(b.el, -bw / 2, -bh / 2, bw, bh); ctx.restore();
        }
      }
      if (coroa) coroa.k = Math.min(1, coroa.k + dt / .5);
      corpo(t, W, H, nivel, amp, null);

      if (coroa && coroa.k < 1) {   // coroa do respingo
        var hk = Math.sin(Math.PI * coroa.k) * 150, base = superficie(coroa.x, nivel, t, amp) + 6;
        ctx.fillStyle = '#e0bf97';
        for (var s = 0; s < 9; s++) {
          var f = (s / 8 - .5) * 2, px = coroa.x + f * coroa.w * (1 + coroa.k * .5), alt = hk * (1 - Math.abs(f) * .45) * (.7 + .3 * Math.sin(s * 2.3));
          ctx.beginPath(); ctx.moveTo(px - 34, base); ctx.bezierCurveTo(px - 8, base - alt * .3, px - 9, base - alt * .8, px, base - alt); ctx.bezierCurveTo(px + 9, base - alt * .8, px + 8, base - alt * .3, px + 34, base); ctx.fill();
          ctx.beginPath(); ctx.arc(px, base - alt - 9, 7 * (1 - coroa.k * .6), 0, 7); ctx.fill();
        }
      }
      gotas.forEach(function (g) { g.vy += 2400 * dt; g.x += g.vx * dt; g.y += g.vy * dt; });
      gotas = gotas.filter(function (g) { return g.y < superficie(g.x, nivel, t, amp) + 4 || g.vy < 0; });
      gotas.forEach(gota);

      if (t >= T.inunda[1]) return false;   // coberto: a tela fica assim até a outra página abrir
    }, fim);
  }

  // ---------- página do cardápio: escorre para a direita ----------
  function revelar(fim) {
    if (REDUZ || !prepara()) { cortina(false, fim); raiz.classList.remove('latte-chegando'); return; }
    coroa = null;
    var d = ajusta();
    corpo(0, d.W, d.H, NIVEL_FIM, 26, bordaSaida(0, 0, d.W));
    raiz.classList.remove('latte-chegando');   // a capa de cor sai: o canvas já está desenhado por cima
    anima(function (t) {
      var d2 = ajusta(), k = suave(fase(t, 0, DURACAO_SAIDA));
      ctx.clearRect(0, 0, d2.W, d2.H);
      if (k >= 1) return false;
      corpo(t, d2.W, d2.H, NIVEL_FIM, 26, bordaSaida(k, t, d2.W));
    }, function () { tela.style.display = 'none'; if (fim) fim(); });
  }

  window.latte = { cobrir: cobrir, revelar: revelar };

  // links com data-latte: o latte cobre a tela e só então a página do cardápio abre
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[data-latte]');
    if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    if (raiz.classList.contains('latte-ativo')) return;   // clique duplo durante a transição
    try { sessionStorage.setItem('cafetto-latte', '1'); } catch (x) {}
    cobrir(function () { location.href = a.href; });
  });
  // voltar pelo navegador (página guardada em cache): tira o latte da frente e devolve o biscoito
  addEventListener('pageshow', function (e) {
    if (!e.persisted) return;
    cancelAnimationFrame(quadro);
    if (tela) tela.style.display = 'none';
    var c = document.querySelector('.latte-cortina'); if (c) c.remove();
    var g = document.querySelector('.ginger-principal'); if (g) g.style.visibility = '';
    raiz.classList.remove('latte-ativo', 'latte-chegando');
  });
  // chegada: a página foi aberta pela transição (classe posta no <head>)
  if (raiz.classList.contains('latte-chegando')) {
    var vai = function () { requestAnimationFrame(function () { setTimeout(revelar, 60); }); };
    if (document.readyState === 'complete') vai(); else addEventListener('load', vai);
    setTimeout(function () { if (raiz.classList.contains('latte-chegando')) revelar(); }, 2500);
  }
})();
