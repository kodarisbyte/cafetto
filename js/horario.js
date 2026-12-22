/* Cafetto Company · "Aberto agora": calcula pelo horário de funcionamento, sempre no fuso de São Paulo.
   Em feriados e vésperas não afirma nada: pede para confirmar no WhatsApp (a Cafetto ainda não informou esses horários).
   Uso: <p data-horario hidden></p>. Teste: node ferramentas/testa-horario.cjs */
(function (raiz) {
  'use strict';
  // 0 = domingo; [abre, fecha] em horas; null = fechado
  var SEMANA = [[8, 13], null, [8, 20], [8, 20], [8, 20], [8, 20], [8, 20]];
  var DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
  // mês-dia: feriados nacionais fixos, vésperas de Natal e Ano Novo e aniversário de São José dos Campos (27/07)
  var FIXOS = ['01-01', '04-21', '05-01', '07-27', '09-07', '10-12', '11-02', '11-15', '11-20', '12-24', '12-25', '12-31'];
  var MOVEIS = [-48, -47, -2, 60]; // dias a partir da Páscoa: Carnaval (seg. e ter.), Sexta-feira Santa, Corpus Christi

  function pascoa(ano) { // algoritmo de Meeus
    var a = ano % 19, b = Math.floor(ano / 100), c = ano % 100, d = Math.floor(b / 4), e = b % 4,
      g = Math.floor((8 * b + 13) / 25), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4,
      l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114;
    return Date.UTC(ano, Math.floor(n / 31) - 1, n % 31 + 1);
  }
  // dia do calendário como meia-noite em UTC: somar dias não sofre com fuso
  function especial(dia) {
    var d = new Date(dia), chave = d.toISOString().slice(5, 10), base = pascoa(d.getUTCFullYear());
    return FIXOS.indexOf(chave) >= 0 || MOVEIS.some(function (n) { return base + n * 864e5 === dia; });
  }
  function emSaoPaulo(data) {
    var p = {};
    new Intl.DateTimeFormat('en-US', { timeZone: 'America/Sao_Paulo', hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' })
      .formatToParts(data).forEach(function (x) { p[x.type] = +x.value; });
    return { dia: Date.UTC(p.year, p.month - 1, p.day), hora: p.hour + p.minute / 60 };
  }

  function status(data) {
    var agora = emSaoPaulo(data), semana = new Date(agora.dia).getUTCDay(), hoje = SEMANA[semana];
    if (especial(agora.dia)) return { estado: 'conferir', texto: 'Hoje o horário pode mudar: confirme no WhatsApp' };
    if (hoje && agora.hora >= hoje[0] && agora.hora < hoje[1]) return { estado: 'aberto', texto: 'Aberto agora, até as ' + hoje[1] + 'h' };
    if (hoje && agora.hora < hoje[0]) return { estado: 'fechado', texto: 'Fechado agora, abre hoje às ' + hoje[0] + 'h' };
    for (var n = 1; n < 8; n++) {
      var dia = agora.dia + n * 864e5, s = new Date(dia).getUTCDay(), quando = n === 1 ? 'amanhã' : DIAS[s];
      if (!SEMANA[s]) continue;
      if (especial(dia)) return { estado: 'conferir', texto: 'Fechado agora. O horário de ' + quando + ' pode mudar: confirme no WhatsApp' };
      return { estado: 'fechado', texto: 'Fechado agora, abre ' + quando + ' às ' + SEMANA[s][0] + 'h' };
    }
  }
  if (typeof module === 'object' && module.exports) { module.exports = status; return; }

  var alvos = raiz.document.querySelectorAll('[data-horario]');
  function mostra() {
    var s = status(new Date());
    alvos.forEach(function (el) { el.textContent = s.texto; el.setAttribute('data-estado', s.estado); el.hidden = false; });
  }
  if (alvos.length) { mostra(); setInterval(mostra, 60000); }
})(this);
