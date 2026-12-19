/* Hero Cafetto Company: a cena do vídeo refeita em camadas, desenhada em canvas.
   Cada peça (fundo, sombra, pires, xícara, café, logo, jarra, leite, grãos) é um elemento
   separado que segue a trajetória medida no vídeo. Nenhum vídeo é reproduzido. */
(function () {
  'use strict';

  var PAINEL_INICIAL = true; // painel cinza à esquerda nos primeiros 0,7 s, como no vídeo

  var D = window.CAFETTO_DADOS;
  var W = 1920, H = 1080;            // coordenadas da cena
  var LARGURA_MINIMA = 860;          // em telas em pé, largura da cena que sempre aparece
  var CENTRO_X = 968;                // centro da xícara

  var tela = document.getElementById('cena');
  var c = tela.getContext('2d', { alpha: false });
  var img = {}, fundos = [], ruido, vista = { s: 1, x: 0, y: 0, fundo: H, esq: 0, dir: W };
  var quadro = 0;

  /* ---------- utilidades ---------- */
  function lim(v, a, b) { return v < a ? a : v > b ? b : v; }
  function mix(a, b, t) { return a + (b - a) * t; }
  function suave(a, b, v) { v = lim((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); }
  function mixLista(a, b, t) { return a.map(function (v, i) { return mix(v, b[i], t); }); }

  // amostra uma lista de vetores por quadro, com curva suave entre quadros
  function amostra(lista, i) {
    var n = lista.length - 1; i = lim(i, 0, n);
    var b = Math.min(Math.floor(i), n - 1 < 0 ? 0 : n - 1), t = i - b;
    if (n < 1) return lista[0];
    var p0 = lista[Math.max(b - 1, 0)], p1 = lista[b], p2 = lista[b + 1], p3 = lista[Math.min(b + 2, n)];
    return p1.map(function (_, j) { return curva(p0[j], p1[j], p2[j], p3[j], t); });
  }
  function curva(a, b, d, e, t) {
    var m1 = (d - a) / 2, m2 = (e - b) / 2, dl = d - b;
    if (m1 * dl <= 0) m1 = 0; else if (Math.abs(m1) > 3 * Math.abs(dl)) m1 = 3 * dl;
    if (m2 * dl <= 0) m2 = 0; else if (Math.abs(m2) > 3 * Math.abs(dl)) m2 = 3 * dl;
    var t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * b + (t3 - 2 * t2 + t) * m1 + (3 * t2 - 2 * t3) * d + (t3 - t2) * m2;
  }
  // posição de k numa lista crescente: índice e fração
  function trecho(ks, k) {
    var i = 0; while (i < ks.length - 2 && ks[i + 1] <= k) i++;
    return { i: i, t: lim((k - ks[i]) / (ks[i + 1] - ks[i]), 0, 1) };
  }
  function tabela(ks, vs, k) { var p = trecho(ks, k); return mix(vs[p.i], vs[p.i + 1], p.t); }

  function usar(m) { c.transform(m[0], m[1], m[2], m[3], m[4], m[5]); }
  function com(alfa, fn) { if (alfa <= 0.003) return; c.save(); c.globalAlpha *= Math.min(alfa, 1); fn(); c.restore(); }

  // transformação que leva três pontos (a) a outros três (b)
  function afim(a, b) {
    var x0 = a[0][0], y0 = a[0][1], x1 = a[1][0] - x0, y1 = a[1][1] - y0, x2 = a[2][0] - x0, y2 = a[2][1] - y0;
    var d = x1 * y2 - x2 * y1, u1 = b[1][0] - b[0][0], v1 = b[1][1] - b[0][1], u2 = b[2][0] - b[0][0], v2 = b[2][1] - b[0][1];
    var A = (u1 * y2 - u2 * y1) / d, C = (u2 * x1 - u1 * x2) / d, B = (v1 * y2 - v2 * y1) / d, E = (v2 * x1 - v1 * x2) / d;
    return [A, B, C, E, b[0][0] - A * x0 - C * y0, b[0][1] - B * x0 - E * y0];
  }
  // passagem entre duas imagens alinhadas sem ficar transparente no meio
  function passagem(t, antes, depois) {
    com(t >= 1 ? 0 : Math.min(1, 2 * (1 - t)), antes);
    com(Math.min(1, 2 * t), depois);
  }

  /* ---------- fundo ---------- */
  function desenhaFundo(k) {
    var h = amostra(horizonte, k)[0], p = trecho(D.fundos, k), esq = vista.esq, larg = vista.dir - vista.esq;
    var sx = lim(esq / W, 0, 1) * 127 + .5, sw = lim(larg / W, 0, 1) * 127;
    function par(i) {
      c.drawImage(fundos[i].parede, sx, .5, sw, 71, esq, -2, larg, h + 2.5);
      c.drawImage(fundos[i].mesa, sx, .5, sw, 71, esq, h, larg, Math.max(vista.fundo, H) - h + 2);
    }
    par(p.i); com(p.t, function () { par(p.i + 1); });
    // encontro suave entre parede e mesa
    for (var j = 0; j < 4; j++) com(.75 - j * .2, function () { c.drawImage(fundos[p.i].mesa, sx, .5, sw, 1, esq, h - 1.5 * (j + 1), larg, 1.5); });
  }

  var costura = [784, 775, 766, 756, 746, 734, 723, 710, 698, 686, 673, 662, 651, 641, 631, 622, 612, 602];
  var painelParede = [1, 1, 1, 1, 1, 1, .9, .78, .56, .24, .14, .08, .05, .03, .02, .01, 0, 0];
  var painelMesa = [1, 1, 1, 1, 1, 1, 1, 1, .96, .86, .66, .47, .38, .3, .2, .08, 0, 0];
  function naLista(l, k) { k = lim(k, 0, l.length - 1.001); var i = Math.floor(k); return mix(l[i], l[i + 1], k - i); }

  var conjunto; // xícara + pires + café + C, já montados, para a abertura
  function montaConjunto() {
    var q = document.createElement('canvas'), antes = c; q.width = 1420; q.height = 1000; c = q.getContext('2d');
    pecaPires(); pecaXicara(); pecaCafe(56); logoInicial(D.logo.caixa[6], D.logo.caixaGrao[6], 'rgb(24,62,134)', 'rgb(212,62,46)');
    c = antes; conjunto = q;
  }
  function desenhaPainel(k) {
    if (!PAINEL_INICIAL || k >= 16) return;
    var x = naLista(costura, k), h = amostra(horizonte, k)[0];
    c.fillStyle = 'rgb(231,229,223)';
    com(naLista(painelParede, k), function () { c.fillRect(vista.esq - 2, -2, x - vista.esq + 2, h + 2); });
    com(naLista(painelMesa, k), function () { c.fillRect(vista.esq - 2, h, x - vista.esq + 2, Math.max(vista.fundo, H) - h + 2); });
    if (k > 10.5) return;
    c.save(); c.beginPath(); c.rect(vista.esq - 2, -2, x - vista.esq + 2, 1100); c.clip();
    var m = amostra(D.painel, k);
    if (k >= 9) { m = m.slice(); m[5] -= (k - 9) * 125; }
    com(1 - suave(3.4, 5, k), function () { c.save(); usar(m); sombraDoPires(); c.restore(); });
    var s = k < 3.4 ? null : [tabela([3.4, 5, 6, 7, 8, 9.5], [310, 385, 427, 445, 520, 600], k), tabela([3.4, 5, 6, 7, 8, 9.5], [535, 520, 505, 484, 428, 400], k), 300, tabela([3.4, 5, 6, 8], [60, 76, 94, 110], k), tabela([3.4, 5, 6, 7, 8, 9.5], [0, .2, .18, .14, .07, 0], k)];
    if (s) manchaDeSombra(s[0], s[1], s[2], s[3], s[4]);
    // ao subir, o conjunto ganha desfoque de movimento: média de cópias deslocadas
    var b = tabela([4, 5, 6, 8, 10], [0, 5, 9, 13, 16], k), n = b > .5 ? 6 : 1;
    for (var i = 0; i < n; i++) com(1 / (i + 1), function () {
      if (n > 1) c.translate(0, mix(-b, b, i / (n - 1))); usar(m); c.drawImage(conjunto, 0, 0);
    });
    c.restore();
  }

  /* ---------- sombras ---------- */
  function manchaDeSombra(x, y, rx, ry, alfa) {
    com(alfa, function () {
      c.translate(x, y); c.scale(rx, ry);
      var g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
      g.addColorStop(0, 'rgba(112,86,56,1)'); g.addColorStop(.45, 'rgba(112,86,56,.84)'); g.addColorStop(.75, 'rgba(112,86,56,.34)'); g.addColorStop(1, 'rgba(112,86,56,0)');
      c.fillStyle = g; c.fillRect(-1, -1, 2, 2);
    });
  }
  // em coordenadas da foto da xícara
  function sombraDoPires() { c.save(); usar(inversaFoto); c.drawImage(img.sombra, 470, 540, 1250, 530); c.restore(); }
  var inversaFoto;

  /* ---------- xícara, pires, café e logo (coordenadas da foto) ---------- */
  function pecaPires() { c.drawImage(img.pires, 50, 470); }
  function pecaXicara() { c.drawImage(img.xicara, 260, 40); }
  function pecaCafe(k) {
    var C = D.cafe, p = trecho(C.ks, k);
    function q(i) { c.drawImage(img.cafe, (i % C.col) * C.w, Math.floor(i / C.col) * C.h, C.w, C.h, C.x, C.y, C.w, C.h); }
    q(p.i); com(k <= C.ks[0] ? 0 : p.t, function () { q(p.i + 1); });
  }

  var formas;
  function encaixa(de, para) { // leva a caixa original da forma à caixa medida no vídeo
    var sx = (para[2] - para[0]) / (de[2] - de[0]), sy = (para[3] - para[1]) / (de[3] - de[1]);
    return [sx, 0, 0, sy, para[0] - de[0] * sx, para[1] - de[1] * sy];
  }
  function forma(p, de, para, cor) { c.save(); usar(encaixa(de, para)); c.fillStyle = cor; c.fill(p); c.restore(); }
  function logoInicial(caixa, grao, azul, laranja) {
    forma(formas.c1, D.logo.c1.bbox, caixa, azul); forma(formas.g1, D.logo.c1.bbean, grao, laranja);
  }
  // o C redondo do início vira o C da marca
  function formaDoMeio(t, caixa) {
    var a = D.logo.meio[0], b = D.logo.meio[1], lx = caixa[2] - caixa[0], ly = caixa[3] - caixa[1];
    c.beginPath(); for (var i = 0; i < a.length; i += 2) c.lineTo(caixa[0] + lx * mix(a[i], b[i], t), caixa[1] + ly * mix(a[i + 1], b[i + 1], t));
    c.closePath(); c.fill();
  }
  function tinta(cor, caixa, brilho) { // reflexo de luz que passa pela marca
    if (brilho < .02) return 'rgb(' + cor + ')';
    var g = c.createLinearGradient(caixa[0], 0, caixa[2], 0);
    g.addColorStop(0, 'rgb(' + cor.map(function (v) { return Math.round(v + 26 * brilho); }) + ')'); g.addColorStop(.3, 'rgb(' + cor.map(function (v) { return Math.round(v + 12 * brilho); }) + ')'); g.addColorStop(1, 'rgb(' + cor.map(function (v) { return Math.max(0, Math.round(v - 44 * brilho)); }) + ')');
    return g;
  }
  function desenhaLogo(k) {
    var L = D.logo, i = k - 26, caixa = amostra(L.caixa, i), grao = amostra(L.caixaGrao, i), cor = amostra(L.cor, i).map(Math.round), op = amostra(L.op, i);
    var azul = tinta(cor.slice(0, 3), caixa, tabela([34, 40, 44, 50, 56, 64], [0, .6, 1, .9, .5, 0], k)), lar = 'rgb(' + cor.slice(3, 6) + ')', t = suave(38, 50, k);
    if (k > 35) {
      var e = suave(80, 110, k), texto = 'rgb(' + [mix(68, 56, e), mix(62, 50, e), mix(58, 46, e)].map(Math.round) + ')';
      c.save(); usar(encaixa(L.c2.bbox, k < 60 ? mixLista(L.c2.bbox, caixa, suave(52, 60, k)) : caixa)); c.fillStyle = texto; c.translate(0, tabela([38, 41, 44, 48, 54, 58], [-22, -22, -17, -11, -3, 0], k));
      formas.letras.forEach(function (p, j) { com(op[j], function () { c.fill(p); }); });
      com(op[6], function () { c.fill(formas.company); });
      c.restore();
    }
    c.fillStyle = azul; formaDoMeio(t, caixa);
    passagem(t, function () { forma(formas.g1, L.c1.bbean, grao, lar); }, function () { forma(formas.g2, L.c2.bbean, grao, lar); });
  }

  function poseApoio(k) { // três pontos de apoio do pires durante a queda
    var v = amostra(apoioPlano, k - 9); return [[v[0], v[1]], [v[2], v[3]], [v[4], v[5]]];
  }
  var apoioPlano, horizonte;

  function desenhaPires(k) {
    if (k < 9) return;
    var q = D.quedas;
    // sombra que se aproxima enquanto o pires cai
    var a = tabela([11, 12, 14, 16, 17, 18, 19, 20.2], [0, .06, .13, .25, .34, .42, .4, 0], k);
    if (k > 11 && k < 20.2) manchaDeSombra(tabela([11, 12, 14, 16, 17, 18, 19, 20.2], [1780, 1700, 1590, 1400, 1270, 1150, 1120, 1080], k), tabela([11, 14, 16, 17, 18, 19, 20.2], [836, 852, 866, 883, 903, 918, 925], k), tabela([11, 16, 18, 20], [440, 400, 370, 330], k), tabela([11, 14, 17, 20], [95, 95, 92, 66], k), a);
    if (k >= 26) { c.save(); usar(amostra(D.pires, k - 26)); sombraDoPires(); pecaPires(); c.restore(); return; }
    var alvo = poseApoio(k), foto = afim(D.apoioFoto, alvo);
    com(suave(18.6, 20.2, k), function () { usar(foto); sombraDoPires(); });
    var refs = [12, 13, 14, 15, 16, 17, 18, 19, 20, 21];
    function r(n) { return function () { usar(afim(poseApoio(n), alvo)); var p = q.pos['p' + n], o = q.pires[n]; c.drawImage(img.quedas, p[0], p[1], p[2], p[3], o[0], o[1], p[2], p[3]); }; }
    function daFoto() { usar(foto); pecaPires(); }
    if (k < 12) { c.save(); r(12)(); c.restore(); return; }
    if (k >= 21) { passagem(lim(k - 25, 0, 1), r(21), daFoto); return; }
    var p = trecho(refs, k); passagem(p.t, r(refs[p.i]), r(refs[p.i + 1]));
  }

  var quedaK = [17, 18, 19, 20, 21, 22, 23, 24, 25, 26], quedaY = [-470, -382, -298, -209, -108, 0, 112, 221, 318, 418], quedaX = [6, 6, 6, 5, 3, 0, -3, -7, -12, -16];
  function posQueda(k) { var p = trecho(quedaK, k), y = amostra(quedaPlana, p.i + p.t); return y; }
  var quedaPlana = quedaK.map(function (_, i) { return [quedaX[i], quedaY[i]]; });

  // ao pousar, a xícara balança e a borda de trás fica mais baixa do que na foto
  var BORDA = [[262, 235], [276, 190], [287, 163], [299, 145], [311, 134], [335, 120], [371, 107], [419, 95], [479, 84], [551, 75], [623, 70], [707, 68], [791, 70], [863, 75], [923, 82], [983, 95], [1043, 112], [1079, 128], [1103, 144], [1116, 158], [1126, 200]];
  function recortaBorda(k) {
    var d = tabela([26, 27, 28, 29, 30, 32, 34, 38], [9, 13, 25, 21, 18, 10, 5, 0], k);
    if (k >= 38) return;
    c.beginPath(); c.moveTo(200, 235);
    BORDA.forEach(function (q) { c.lineTo(q[0], q[1] + d * suave(0, 170, Math.min(q[0] - 287, 1126 - q[0]))); });
    c.lineTo(1420, 200); c.lineTo(1420, 900); c.lineTo(200, 900); c.closePath(); c.clip();
  }
  function xicaraInteira(k) { c.save(); recortaBorda(k); pecaXicara(); pecaCafe(k); c.restore(); desenhaLogo(k); }
  function desenhaXicara(k) {
    if (k < 17) return;
    if (k >= 26) { c.save(); usar(amostra(D.xicara, k - 26)); xicaraInteira(k); c.restore(); return; }
    var aqui = posQueda(k), q = D.quedas;
    function r(n) { return function () { var d = posQueda(n), p = q.pos['x' + n], o = q.xicara[n]; c.drawImage(img.quedas, p[0], p[1], p[2], p[3], o[0] + aqui[0] - d[0], o[1] + aqui[1] - d[1], p[2], p[3]); }; }
    if (k <= 22) return r(22)();
    if (k < 24) { var i = Math.floor(k); return passagem(k - i, r(i), r(i + 1)); }
    var fim = posQueda(26);
    passagem(suave(24.9, 25.9, k), r(24), function () { c.translate(aqui[0] - fim[0], aqui[1] - fim[1]); usar(D.xicara[0]); xicaraInteira(26); });
  }

  /* ---------- jarra e leite ---------- */
  function movJarra(ref, k) {
    var M = D.jarra.mov[ref], a = Math.floor(k), A = M[a], B = M[a + 1];
    if (!A) return B || null; return B ? mixLista(A, B, k - a) : A;
  }
  function desenhaJarra(k) {
    if (k < 32 || k > 92) return;
    var R = D.jarra.refs, p = k <= R[0] ? { i: -1, t: 1 } : k >= R[R.length - 1] ? { i: R.length - 1, t: 0 } : trecho(R, k);
    function r(n) { return function () { var m = movJarra(n, k); if (!m) return; usar(m); var q = D.jarra.pos[n], o = D.jarra.org[n]; c.drawImage(img.jarra, q[0], q[1], q[2], q[3], o[0], o[1], q[2], q[3]); }; }
    if (p.i < 0) { c.save(); r(R[0])(); c.restore(); } else if (p.i === R.length - 1) { c.save(); r(R[p.i])(); c.restore(); }
    else passagem(p.t, r(R[p.i]), r(R[p.i + 1]));
  }
  var leiteK;
  function desenhaLeite(k) {
    if (k < 57.4 || k > 90.6) return;
    var p = trecho(leiteK, k), a = D.leite[leiteK[p.i]], b = D.leite[leiteK[p.i + 1]], t = p.t, v = a.map(function (q, i) { return mixLista(q, b[i], t); });
    function fita(larg, desvio, cor) { // contorno suave dos dois lados da linha central
      var e = [], d = [];
      v.forEach(function (q, i) {
        var n = v[Math.min(i + 1, v.length - 1)], o = v[Math.max(i - 1, 0)], dx = n[0] - o[0], dy = n[1] - o[1], z = Math.hypot(dx, dy) || 1, nx = dy / z, ny = -dx / z, r = q[2] / 2;
        e.push([q[0] - nx * r * larg + nx * r * desvio, q[1] - ny * r * larg + ny * r * desvio]); d.unshift([q[0] + nx * r * larg + nx * r * desvio, q[1] + ny * r * larg + ny * r * desvio]);
      });
      var u = e.concat(d); c.beginPath();
      u.forEach(function (q, i) { var n = u[(i + 1) % u.length], mx = (q[0] + n[0]) / 2, my = (q[1] + n[1]) / 2; if (i) c.quadraticCurveTo(q[0], q[1], mx, my); else c.moveTo(mx, my); });
      c.closePath(); c.fillStyle = cor; c.fill();
    }
    com(Math.min(suave(57.4, 59, k), 1 - suave(89, 90.6, k)), function () {
      fita(1.06, 0, 'rgba(232,226,217,.55)'); fita(.98, 0, 'rgb(230,224,215)'); fita(.8, -.14, 'rgb(243,240,234)'); fita(.5, -.22, 'rgb(250,248,244)');
    });
  }

  /* ---------- grãos ---------- */
  function valor(T, nome, p) {
    var v = T[nome], i = p.i, n = v.length - 1;
    if (n < 1) return v[0];
    return curva(v[Math.max(i - 1, 0)], v[i], v[i + 1], v[Math.min(i + 2, n)], p.t);
  }
  function carimbo(n, x, y, a, b, g) {
    var s = D.graos.sprites[n];
    c.translate(x, y); c.rotate(g * Math.PI / 180); c.scale(a / s[6], b / s[7]); c.rotate(-s[8] * Math.PI / 180);
    c.drawImage(img.graos, s[0], s[1], s[2], s[3], -s[4], -s[5], s[2], s[3]);
  }
  var NA_MESA = { 46: 1, 47: 1, 49: 1 };
  // foco como no cardápio: o vídeo desfocava os grãos perto da câmera; aqui os de perto ficam nítidos
  // e só os pequenos, lá no fundo, ganham um leve desfoque (cada grão tem 8 versões: 0 nítido ... 7 borrado)
  function foco(n, a) { return n - n % 8 + (a >= 50 ? 0 : a >= 30 ? 1 : 2); }
  function desenhaGrao(T, k) {
    var ks = T.k, n = ks.length - 1; if (k < ks[0] || k > ks[n] + (ks[n] >= D.fim ? 1 : 0)) return;
    var p = trecho(ks, k), x = valor(T, 'x', p), y = valor(T, 'y', p), a = valor(T, 'a', p), b = valor(T, 'b', p) * (T.f || 1), g = valor(T, 'g', p);
    var alfa = T.o ? valor(T, 'o', p) : entrada[T.id] !== undefined ? suave(ks[0], ks[0] + entrada[T.id], k) : 1;
    if (saida[T.id]) alfa *= 1 - suave(ks[n] - saida[T.id], ks[n], k);
    // como no cardápio: paralaxe pelo mouse (mais perto da câmera, mais se mexe) e, depois da abertura, flutuação lenta
    var prof = lim(a / 140, .25, 3), n = parseInt(T.id, 10) || 0;
    x += olhar.x * 22 * prof; y += olhar.y * 14 * prof;
    if (flutua > 0) y -= (1 - Math.cos(relogio / (7 + n % 5) * Math.PI + n * 1.3)) * 9 * Math.min(prof, 1.6) * flutua;
    if (NA_MESA[T.id]) manchaDeSombra(x + a * .3, y + Math.abs(b) * .36, a * .72, Math.abs(b) * .36, .34);
    var S = T.s, m = S.length - 1, u = 0; while (u < m && S[u + 1][0] <= k) u++;
    function d(i) { return function () { carimbo(foco(S[i][1], a), x, y, a, b, g); }; }
    com(alfa, function () {
      if (u >= m || k <= S[u][0]) return d(u)();
      passagem((k - S[u][0]) / (S[u + 1][0] - S[u][0]), d(u), d(u + 1));
    });
  }
  var entrada = { 11: .3, 12: .3, 15: .5, 17: .3, 20: 1 }, saida = { 16: 1.2 };
  function desenhaGraos(k, atras) {
    D.graos.trilhas.forEach(function (T) { if ((T.id === '20' && k < 41) === atras) desenhaGrao(T, k); });
  }

  /* ---------- grãos vivos (igual ao fundo do cardápio) ---------- */
  var INTERAGE = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var olhar = { x: 0, y: 0, alvoX: 0, alvoY: 0 };   // paralaxe, de -1 a 1, pelo mouse em qualquer lugar da janela
  var relogio = 0, flutua = 0, visivel = true;       // flutuação: começa depois da abertura e entra devagar
  function fisica(dt) {
    var e = 1 - Math.exp(-dt * 3.6);
    olhar.x += (olhar.alvoX - olhar.x) * e; olhar.y += (olhar.alvoY - olhar.y) * e;
    if (!tocando && avisado) { relogio += dt; flutua = Math.min(1, flutua + dt / 1.5); }
    return (avisado && visivel) || Math.abs(olhar.alvoX - olhar.x) + Math.abs(olhar.alvoY - olhar.y) > .002;
  }
  if (INTERAGE) {
    window.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      olhar.alvoX = lim((e.clientX / innerWidth - .5) * 2, -1, 1); olhar.alvoY = lim((e.clientY / innerHeight - .5) * 2, -1, 1);
      if (visivel) acorda();
    }, { passive: true });
    // fora da tela o hero não redesenha
    if ('IntersectionObserver' in window) new IntersectionObserver(function (en) { visivel = en[0].isIntersecting; if (visivel) acorda(); }).observe(tela);
  }

  /* ---------- quadro ---------- */
  function desenha(k) {

    quadro = k = lim(k, 0, D.fim);
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1;
    c.setTransform(vista.s, 0, 0, vista.s, vista.x, vista.y);
    desenhaFundo(k); desenhaPainel(k);
    desenhaGraos(k, true);
    desenhaPires(k); desenhaXicara(k);
    desenhaLeite(k); desenhaJarra(k);
    desenhaGraos(k, false);
    c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = ruido; c.fillRect(0, 0, tela.width, tela.height); // tira as faixas do degradê
  }

  function ajusta() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2), w = Math.round(tela.clientWidth * dpr), h = Math.round(tela.clientHeight * dpr);
    if (!w || !h) return;
    if (tela.width !== w) tela.width = w; if (tela.height !== h) tela.height = h;
    var s = Math.max(w / W, h / H), emPe = w / s < LARGURA_MINIMA; if (emPe) s = w / LARGURA_MINIMA;
    var x = lim(w / 2 - CENTRO_X * s, w - W * s, 0), y = emPe ? 0 : (h - H * s) / 2;
    vista = { s: s, x: x, y: y, esq: -x / s, dir: (w - x) / s, fundo: (h - y) / s };
    c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
  }

  /* ---------- preparação ---------- */
  function carrega(nome, arq) {
    return new Promise(function (ok, erro) { var i = new Image(); i.onload = function () { // guarda já decodificada
      var q = document.createElement('canvas'); q.width = i.naturalWidth; q.height = i.naturalHeight; q.getContext('2d').drawImage(i, 0, 0); img[nome] = q; ok();
    }; i.onerror = function () { erro(new Error('Não carregou ' + arq)); }; i.src = 'assets/hero/' + arq; });
  }
  function prepara() {
    horizonte = D.horizonte.map(function (v) { return [v]; });
    apoioPlano = D.apoio.map(function (p) { return [p[0][0], p[0][1], p[1][0], p[1][1], p[2][0], p[2][1]]; });
    leiteK = Object.keys(D.leite).map(Number).sort(function (a, b) { return a - b; });
    var L = D.logo;
    formas = { c1: new Path2D(L.c1.c), g1: new Path2D(L.c1.bean), c2: new Path2D(L.c2.c), g2: new Path2D(L.c2.bean), letras: L.letras.map(function (d) { return new Path2D(d); }), company: new Path2D(L.company) };
    var m = D.xicara[D.xicara.length - 1], d = m[0] * m[3] - m[1] * m[2];
    inversaFoto = [m[3] / d, -m[1] / d, -m[2] / d, m[0] / d, (m[2] * m[5] - m[3] * m[4]) / d, (m[1] * m[4] - m[0] * m[5]) / d];
    D.fundos.forEach(function (_, i) {
      function corte(y) { var q = document.createElement('canvas'); q.width = 128; q.height = 72; q.getContext('2d').drawImage(img.fundo, i * 128, y, 128, 72, 0, 0, 128, 72); return q; }
      fundos.push({ parede: corte(0), mesa: corte(72) });
    });
    montaConjunto();
    var q = document.createElement('canvas'); q.width = q.height = 128; var z = q.getContext('2d'), px = z.createImageData(128, 128);
    for (var i = 0; i < px.data.length; i += 4) { var v = Math.random() < .5 ? 0 : 255; px.data[i] = px.data[i + 1] = px.data[i + 2] = v; px.data[i + 3] = Math.random() * 5; }
    z.putImageData(px, 0, 0); ruido = c.createPattern(q, 'repeat');
  }

  var tocando = false, rodando = false, kAtual = 0, ultimo = null, espera = 0;
  function laco(agora) {
    // depois da abertura os grãos só flutuam: ~60 quadros/s bastam (em monitor de 165 Hz eram 165 cenas inteiras por segundo)
    if (!tocando && ultimo !== null && agora - ultimo < 13) { animacao = requestAnimationFrame(laco); return; }
    var dt = ultimo === null ? 0 : Math.min(agora - ultimo, 60) / 1000, k = quadro; ultimo = agora; // um engasgo atrasa a cena, não pula quadros
    if (tocando) {
      if (espera > 0) { espera--; dt = 0; k = 0; } // o relógio só começa depois que o primeiro quadro está na tela
      else { kAtual += dt * D.fps; k = kAtual; if (kAtual >= D.fim) { tocando = false; avisaFim(); } } // para no último quadro
    }
    var mexe = INTERAGE && fisica(dt);
    desenha(k);
    if (tocando || mexe) animacao = requestAnimationFrame(laco); else { rodando = false; ultimo = null; }
  }
  // antes das imagens e da preparação, o mouse não pode ligar o laço: ele desenharia sem dados, quebraria
  // e ficaria marcado como "rodando", e a abertura nunca começava (travava ao recarregar mexendo o mouse)
  var pronto = false;
  function acorda() { if (pronto && !rodando) { rodando = true; ultimo = null; animacao = requestAnimationFrame(laco); } }
  function toca() { tocando = true; kAtual = 0; espera = 2; acorda(); }
  var animacao = 0, parado = false, avisado = false;
  function avisaFim() { if (avisado) return; avisado = true; acorda(); document.dispatchEvent(new CustomEvent('cafetto:hero-fim')); }

  // ensaia a cena num canvas fora da tela: a placa de vídeo prepara cada imagem e cada efeito
  // antes do play, e a primeira exibição não engasga quando uma peça aparece pela primeira vez
  function aquece() {
    var q = document.createElement('canvas'), antes = c; q.width = tela.width; q.height = tela.height;
    c = q.getContext('2d', { alpha: false }); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
    try { for (var k = 0; k <= D.fim; k += 3) desenha(k); } finally { c = antes; quadro = 0; }
    return window.createImageBitmap ? createImageBitmap(q).then(function (b) { if (b.close) b.close(); }, function () {}) : Promise.resolve();
  }

  Promise.all([carrega('xicara', 'xicara.webp'), carrega('pires', 'pires.webp'), carrega('cafe', 'cafe.webp'), carrega('graos', 'graos.webp'), carrega('jarra', 'jarra.webp'), carrega('quedas', 'quedas.webp'), carrega('sombra', 'sombra.webp'), carrega('fundo', 'fundo.png')]).then(function () {
    prepara(); ajusta(); pronto = true;
    desenha(0);
    window.addEventListener('resize', function () { ajusta(); desenha(quadro); });
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { desenha(D.fim); avisaFim(); }
    else aquece().then(function () { if (!parado) toca(); });
    window.heroCafetto = { toca: function () { parado = false; toca(); }, vaiPara: function (k) { parado = true; tocando = false; rodando = false; cancelAnimationFrame(animacao); desenha(k); } };
  }).catch(function (e) { console.error(e); avisaFim(); });
})();
