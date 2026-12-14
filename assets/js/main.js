/* S.P.GOMME — script del sito (nessun cookie, nessun tracciamento) */
(function () {
  'use strict';

  var WA_NUMBER = '393202363679';
  var GIORNI = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];
  var MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto',
    'settembre', 'ottobre', 'novembre', 'dicembre'];

  // Orari in minuti dalla mezzanotte (fonte: scheda Google, ottobre 2026)
  var MATTINA = [480, 780];      // 8:00-13:00
  var POMERIGGIO = [900, 1140];  // 15:00-19:00
  var ORARI = {
    0: [],
    1: [MATTINA, POMERIGGIO],
    2: [MATTINA, POMERIGGIO],
    3: [MATTINA, POMERIGGIO],
    4: [MATTINA, POMERIGGIO],
    5: [MATTINA, POMERIGGIO],
    6: [MATTINA]
  };

  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }

  /* ---------- ora italiana (Europe/Rome) ---------- */
  function oraDiRoma() {
    var d = new Date();
    try {
      var parti = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Europe/Rome', year: 'numeric', month: 'numeric', day: 'numeric',
        hour: 'numeric', minute: 'numeric', weekday: 'short', hourCycle: 'h23'
      }).formatToParts(d);
      var p = {};
      parti.forEach(function (x) { p[x.type] = x.value; });
      var wd = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday);
      var h = parseInt(p.hour, 10) % 24;
      if (wd >= 0) {
        return { y: +p.year, m: +p.month, d: +p.day, h: h, min: +p.minute, wd: wd };
      }
    } catch (e) { /* browser senza fusi orari: uso l'ora del dispositivo */ }
    return { y: d.getFullYear(), m: d.getMonth() + 1, d: d.getDate(), h: d.getHours(), min: d.getMinutes(), wd: d.getDay() };
  }

  /* ---------- festività (orari da verificare) ---------- */
  function pasqua(y) {
    var a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4;
    var f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
    var h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4;
    var l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
    var mese = Math.floor((h + l - 7 * m + 114) / 31), giorno = ((h + l - 7 * m + 114) % 31) + 1;
    return { m: mese, d: giorno };
  }

  var FESTE = {
    '1-1': 'Capodanno', '1-6': 'Epifania', '4-25': 'Festa della Liberazione', '5-1': 'Festa del lavoro',
    '6-2': 'Festa della Repubblica', '8-15': 'Ferragosto', '9-4': 'Santa Rosa, patrona di Viterbo',
    '10-4': 'San Francesco, patrono d’Italia', '11-1': 'Ognissanti', '12-8': 'Immacolata',
    '12-25': 'Natale', '12-26': 'Santo Stefano'
  };

  function festa(y, m, d) {
    if (FESTE[m + '-' + d]) return FESTE[m + '-' + d];
    var p = pasqua(y);
    var lunedi = new Date(Date.UTC(y, p.m - 1, p.d + 1));
    if (lunedi.getUTCMonth() + 1 === m && lunedi.getUTCDate() === d) return 'Lunedì dell’Angelo';
    return null;
  }

  function hhmm(min) {
    var h = Math.floor(min / 60), m = min % 60;
    return h + ':' + (m < 10 ? '0' : '') + m;
  }

  /* ---------- aperto / chiuso ---------- */
  function statoApertura(now) {
    var t = now.h * 60 + now.min;
    var nomeFesta = festa(now.y, now.m, now.d);
    if (nomeFesta) {
      return {
        state: 'holiday', short: 'Oggi festivo', title: 'Oggi è festivo',
        sub: nomeFesta + ': gli orari possono variare, meglio chiamare prima.',
        line: 'Oggi è festivo: meglio chiamare prima'
      };
    }
    var oggi = ORARI[now.wd];
    for (var i = 0; i < oggi.length; i++) {
      if (t >= oggi[i][0] && t < oggi[i][1]) {
        var resta = oggi[i][1] - t;
        var sub = resta <= 30
          ? 'Chiude tra ' + resta + (resta === 1 ? ' minuto' : ' minuti') + ', alle ' + hhmm(oggi[i][1]) + '.'
          : 'Chiude alle ' + hhmm(oggi[i][1]) + '.';
        return { state: 'open', short: 'Aperto ora', title: 'Aperto ora', sub: sub, line: 'Aperto ora · ' + sub.replace(/\.$/, '').replace(/^C/, 'c') };
      }
    }
    var quando = null;
    for (var j = 0; j < oggi.length; j++) {
      if (oggi[j][0] > t) { quando = 'oggi alle ' + hhmm(oggi[j][0]); break; }
    }
    if (!quando) {
      for (var k = 1; k <= 9; k++) {
        var dt = new Date(Date.UTC(now.y, now.m - 1, now.d + k));
        var wd = dt.getUTCDay();
        if (festa(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate())) continue;
        if (ORARI[wd].length) {
          quando = (k === 1 ? 'domani' : GIORNI[wd]) + ' alle ' + hhmm(ORARI[wd][0][0]);
          break;
        }
      }
    }
    var testo = 'Riapre ' + (quando || 'presto') + '.';
    return { state: 'closed', short: 'Chiuso ora', title: 'Chiuso ora', sub: testo, line: 'Chiuso ora · riapre ' + (quando || 'presto') };
  }

  function aggiornaStato() {
    var now = oraDiRoma();
    var s = statoApertura(now);
    $$('[data-status]').forEach(function (el) {
      el.setAttribute('data-state', s.state);
      var a = $('[data-status-short]', el); if (a) a.textContent = s.short;
      var b = $('[data-status-title]', el); if (b) b.textContent = s.title;
      var c = $('[data-status-line]', el); if (c) c.textContent = s.line;
    });
    var pill = $('.status-pill');
    if (pill) pill.setAttribute('aria-label', s.title + '. ' + s.sub + ' Vai agli orari.');
    var sub = $('[data-status-sub]'); if (sub) sub.textContent = s.sub;
    $$('.hours tr').forEach(function (tr) {
      tr.classList.toggle('is-today', +tr.getAttribute('data-day') === now.wd);
    });
    return now;
  }

  /* ---------- stagione delle gomme invernali ---------- */
  function giorno(y, m, d) { return Date.UTC(y, m - 1, d) / 86400000; }

  function aggiornaStagione(now) {
    var box = $('[data-season]');
    if (!box) return;
    var oggi = giorno(now.y, now.m, now.d);
    var md = now.m * 100 + now.d;
    var fase, target = null, targetLabel = '';

    if (md >= 1115 || md <= 415) fase = 'inverno';
    else if (md > 415 && md <= 515) fase = 'primavera';
    else if (md >= 901 && md < 1115) fase = 'autunno';
    else fase = 'estate';

    var testi = {
      autunno: {
        eyebrow: 'Cambio gomme invernali',
        title: 'Le invernali, prima che servano.',
        lead: null
      },
      inverno: {
        eyebrow: 'Periodo invernale in corso',
        title: 'Fino al 15 aprile: invernali o catene a bordo.',
        lead: 'Sulle strade dove un’ordinanza lo prevede (lo segnalano i cartelli) servono gomme invernali montate oppure catene da neve a bordo. Se non hai ancora fatto il cambio, chiama o scrivi per prenotarlo.'
      },
      primavera: {
        eyebrow: 'Ritorno alle estive',
        title: 'Dalle invernali alle estive, entro il 15 maggio.',
        lead: 'Le invernali con codice di velocità più basso di quello sul libretto vanno smontate entro il 15 maggio: è il momento di prenotare il cambio con le estive.'
      },
      estate: {
        eyebrow: 'Cambio gomme stagionale',
        title: 'D’estate, gomme estive.',
        lead: 'Le invernali si potranno rimontare dal 15 ottobre; l’obbligo, dove previsto, torna dal 15 novembre al 15 aprile.'
      }
    }[fase];

    var e = $('[data-season-eyebrow]', box); if (e) e.textContent = testi.eyebrow;
    var t = $('[data-season-title]', box); if (t) t.textContent = testi.title;
    var l = $('[data-season-lead]', box); if (l && testi.lead) l.textContent = testi.lead;

    if (fase === 'autunno') { target = giorno(now.y, 11, 15); targetLabel = 'al 15 novembre'; }
    if (fase === 'primavera') { target = giorno(now.y, 5, 15); targetLabel = 'al 15 maggio'; }

    var n = target !== null ? Math.round(target - oggi) : null;
    var cd = $('[data-countdown]', box);
    if (cd) {
      if (n !== null) {
        $('[data-countdown-n]', cd).textContent = String(n);
        $('[data-countdown-unit]', cd).textContent = n === 1 ? 'giorno' : 'giorni';
        $('[data-countdown-to]', cd).textContent = targetLabel;
        $('[data-countdown-today]', cd).textContent = 'Oggi è ' + GIORNI[now.wd] + ' ' + now.d + ' ' + MESI[now.m - 1];
        cd.hidden = false;
      } else {
        cd.hidden = true;
      }
    }

    // segnaposto "oggi" sulla barra a tre fasi (15 ott -> 15 nov -> 15 apr -> 15 mag)
    var marker = $('[data-season-today]', box);
    if (marker) {
      var a = now.m >= 10 ? now.y : now.y - 1;
      var p0 = giorno(a, 10, 15), p1 = giorno(a, 11, 15), p2 = giorno(a + 1, 4, 15), p3 = giorno(a + 1, 5, 15);
      var pos = null;
      if (oggi >= p0 && oggi < p1) pos = (oggi - p0) / (p1 - p0) / 3;
      else if (oggi >= p1 && oggi <= p2) pos = 1 / 3 + (oggi - p1) / (p2 - p1) / 3;
      else if (oggi > p2 && oggi <= p3) pos = 2 / 3 + (oggi - p2) / (p3 - p2) / 3;
      if (pos !== null) {
        marker.style.setProperty('--at', (pos * 100).toFixed(2) + '%');
        marker.hidden = false;
      } else {
        marker.hidden = true;
      }
    }

    // richiamo stagionale nell'apertura della pagina
    var chip = $('[data-season-chip]');
    if (chip) {
      var testo = $('[data-season-chip-text]', chip);
      var giorniTxt = function (k) { return (k === 1 ? 'manca ' : 'mancano ') + '§' + k + (k === 1 ? ' giorno' : ' giorni') + '§'; };
      var frase = {
        autunno: 'Gomme invernali: ' + giorniTxt(n) + ' al 15 novembre',
        inverno: 'Periodo invernale: invernali o catene a bordo fino al 15 aprile',
        primavera: 'Ritorno alle estive: ' + giorniTxt(n) + ' al 15 maggio',
        estate: null
      }[fase];
      if (frase) {
        testo.textContent = '';
        frase.split('§').forEach(function (pezzo, i) {
          if (!pezzo) return;
          if (i % 2 === 1) { var b = document.createElement('b'); b.textContent = pezzo; testo.appendChild(b); }
          else testo.appendChild(document.createTextNode(pezzo));
        });
        chip.hidden = false;
      } else {
        chip.hidden = true;
      }
    }
  }

  /* ---------- messaggio WhatsApp ---------- */
  function pulisci(s) {
    return String(s || '').replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim();
  }

  function initBuilder() {
    var box = $('[data-builder]');
    if (!box) return;
    var preview = $('[data-preview]', box);
    var link = $('[data-wa-link]', box);
    var qty = $('[data-qty]', box);
    var misura = $('#misura', box);
    var veicolo = $('#veicolo', box);
    var quando = $('#quando', box);

    function valore(name, def) {
      var el = $('input[name="' + name + '"]:checked', box);
      return el ? el.value : def;
    }

    function componi() {
      var servizio = valore('servizio', 'cambio');
      var n = valore('quantita', '4');
      qty.hidden = servizio !== 'nuove';
      var apertura = {
        cambio: 'Ciao, vorrei prenotare il cambio gomme.',
        nuove: 'Ciao, vorrei un prezzo per ' + (n === '1' ? '1 gomma nuova.' : n + ' gomme nuove.'),
        foratura: 'Ciao, ho una gomma forata: quando posso passare?',
        equilibratura: 'Ciao, vorrei fare l’equilibratura delle ruote.',
        altro: 'Ciao, avrei bisogno di un’informazione.'
      }[servizio];
      var righe = [apertura];
      var mis = pulisci(misura.value).toUpperCase();
      var auto = pulisci(veicolo.value);
      if (mis) righe.push('Misura: ' + mis);
      if (auto) righe.push('Auto: ' + auto);
      if (quando.value) righe.push('Preferirei passare ' + quando.value + '.');
      if (righe.length > 1) righe.push('Grazie!');
      var testo = righe.join('\n');
      preview.textContent = testo;
      link.href = 'https://wa.me/' + WA_NUMBER + '?text=' + encodeURIComponent(testo);
    }

    box.addEventListener('input', componi);
    box.addEventListener('change', componi);
    componi();
  }

  /* ---------- menu del telefono ---------- */
  function initMenu() {
    var dlg = $('#menu');
    var apri = $('[data-menu-open]');
    if (!dlg || !apri) return;
    if (typeof dlg.showModal !== 'function') {
      apri.addEventListener('click', function () { location.hash = '#orari'; });
      return;
    }
    apri.addEventListener('click', function () {
      dlg.showModal();
      apri.setAttribute('aria-expanded', 'true');
    });
    dlg.addEventListener('close', function () { apri.setAttribute('aria-expanded', 'false'); });
    $('[data-menu-close]', dlg).addEventListener('click', function () { dlg.close(); });
    dlg.addEventListener('click', function (ev) { if (ev.target === dlg) dlg.close(); });
    $$('a[href^="#"]', dlg).forEach(function (a) {
      a.addEventListener('click', function () { dlg.close(); });
    });
    window.addEventListener('resize', function () {
      if (window.innerWidth >= 900 && dlg.open) dlg.close();
    });
  }

  /* ---------- intestazione al primo scorrimento ---------- */
  function initHeader() {
    var header = $('[data-header]');
    if (!header) return;
    var ticking = false;
    function check() {
      header.classList.toggle('is-scrolled', window.scrollY > 24);
      ticking = false;
    }
    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; window.requestAnimationFrame(check); }
    }, { passive: true });
    check();
  }

  /* ---------- comparsa dei blocchi ---------- */
  function initReveal() {
    var items = $$('[data-reveal]');
    var ridotto = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (ridotto || !('IntersectionObserver' in window)) {
      items.forEach(function (el) { el.classList.add('is-in'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.06 });
    items.forEach(function (el) { io.observe(el); });
  }

  function init() {
    var now = aggiornaStato();
    aggiornaStagione(now);
    var anno = $('[data-year]'); if (anno) anno.textContent = String(now.y);
    initBuilder();
    initMenu();
    initHeader();
    initReveal();
    window.setInterval(function () { aggiornaStagione(aggiornaStato()); }, 60000);
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) aggiornaStagione(aggiornaStato());
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
