/* Entwicklerbereich Nordic Maklerportal: liest status.json (oder window.STATUS_INLINE) und baut die Übersicht. */
(function () {
  'use strict';

  var REPO = 'https://github.com/fastline20/nordic-maklerportal/blob/main/';
  var STATUS_ORDER = ['echt', 'prototyp', 'im-bau', 'offen'];
  var STATUS_LABEL = { echt: 'echt', prototyp: 'Prototyp', 'im-bau': 'im Bau', offen: 'offen' };
  var STUFE_ORDER = { kritisch: 0, dringend: 1, normal: 2, info: 3 };
  var daten = null;
  var bereichIndex = {};
  var letzterAusloeser = null;

  // ---------- Helfer ----------
  function h(tag, attrs) {
    var el = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        var v = attrs[k];
        if (v == null || v === false) return;
        if (k === 'class') el.className = v;
        else if (k === 'text') el.textContent = v;
        else if (k === 'style') el.setAttribute('style', v);
        else if (k.indexOf('on') === 0) el.addEventListener(k.slice(2), v);
        else el.setAttribute(k, v === true ? '' : v);
      });
    }
    for (var i = 2; i < arguments.length; i++) anhaengen(el, arguments[i]);
    return el;
  }
  function anhaengen(el, kind) {
    if (kind == null || kind === false) return;
    if (Array.isArray(kind)) { kind.forEach(function (k) { anhaengen(el, k); }); return; }
    el.appendChild(typeof kind === 'string' || typeof kind === 'number' ? document.createTextNode(String(kind)) : kind);
  }
  function liste(x) { return Array.isArray(x) ? x : []; }
  function leeren(el) { while (el.firstChild) el.removeChild(el.firstChild); }
  function sichereUrl(u) { return /^https?:\/\//i.test(u) ? u : null; }

  function datumTeile(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/.exec(iso || '');
    if (!m) return null;
    return { j: +m[1], mo: +m[2], t: +m[3], std: m[4], min: m[5] };
  }
  function datumKurz(iso) { var d = datumTeile(iso); return d ? pad(d.t) + '.' + pad(d.mo) + '.' : ''; }
  function datumLang(iso) { var d = datumTeile(iso); return d ? pad(d.t) + '.' + pad(d.mo) + '.' + d.j : ''; }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function tageBis(iso) {
    var d = datumTeile(iso); if (!d) return null;
    var heute = new Date(); heute.setHours(0, 0, 0, 0);
    var ziel = new Date(d.j, d.mo - 1, d.t);
    return Math.round((ziel - heute) / 86400000);
  }
  function vorname(rolle) { return (rolle && rolle.name ? rolle.name : '').split(/\s+/)[0] || ''; }

  function zaehlen(features) {
    var z = { echt: 0, prototyp: 0, 'im-bau': 0, offen: 0 };
    liste(features).forEach(function (f) { var s = z.hasOwnProperty(f.status) ? f.status : 'offen'; z[s]++; });
    return z;
  }
  function zaehlText(z) {
    var teile = [];
    STATUS_ORDER.forEach(function (s) { if (z[s] || s === 'offen') teile.push((z[s] + ' ' + STATUS_LABEL[s]).replace(/ /g, '\u00a0')); });
    return teile.join(' · ');
  }
  function balken(z) {
    var summe = z.echt + z.prototyp + z['im-bau'] + z.offen;
    var el = h('div', { class: 'balken', role: 'img', 'aria-label': zaehlText(z) });
    if (!summe) return el;
    STATUS_ORDER.forEach(function (s) {
      if (z[s]) el.appendChild(h('i', { class: 's-' + s, style: 'flex:' + z[s] + ' 1 0' }));
    });
    return el;
  }
  function sortiert(arr) {
    return liste(arr).slice().sort(function (a, b) {
      var sa = STUFE_ORDER.hasOwnProperty(a.stufe) ? STUFE_ORDER[a.stufe] : 2;
      var sb = STUFE_ORDER.hasOwnProperty(b.stufe) ? STUFE_ORDER[b.stufe] : 2;
      if (sa !== sb) return sa - sb;
      var fa = a.frist || '9999', fb = b.frist || '9999';
      return fa < fb ? -1 : fa > fb ? 1 : 0;
    });
  }
  function bereichNamen(ids) {
    return liste(ids).map(function (id) { return bereichIndex[id] ? bereichIndex[id].bereich.name : id; }).join(', ');
  }

  // ---------- Kopf ----------
  function kopf() {
    var p = document.getElementById('projekt');
    p.textContent = [daten.projekt, daten.kunde].filter(Boolean).join(' · ');
    if (daten.projekt) document.title = 'Entwicklerbereich · ' + daten.projekt;
    var c = document.getElementById('chips'); leeren(c);
    function chip(fett, text, extra) {
      c.appendChild(h('span', { class: 'chip' + (extra ? ' ' + extra : '') }, h('b', { text: fett }), text ? h('span', { text: text }) : null));
    }
    if (daten.fokus) chip('Fokus', daten.fokus);
    var st = datumTeile(daten.stand);
    if (st) chip(datumLang(daten.stand), 'Stand' + (st.std ? ', ' + st.std + ':' + st.min + ' Uhr' : ''));
    liste(daten.termine).slice().sort(function (a, b) { return (a.datum || '') < (b.datum || '') ? -1 : 1; }).forEach(function (t) {
      var n = tageBis(t.datum);
      if (n == null || n < 0) return;
      var fett = n === 0 ? 'heute' : n === 1 ? 'morgen' : 'noch ' + n + ' Tage';
      chip(fett, (n === 0 ? '' : 'bis ') + (t.text || '') + ' (' + datumKurz(t.datum) + ')', 'countdown');
    });
    liste(daten.hinweise).forEach(function (x) { chip(x.fett || '', x.text || ''); });
  }

  // ---------- Organigramm ----------
  function organigramm() {
    var wurzel = document.getElementById('org'); leeren(wurzel);
    var rollen = liste(daten.rollen);
    if (rollen.length) {
      var r = h('div', { class: 'rollen' });
      rollen.forEach(function (ro) {
        var art = ['entscheidet', 'leitung', 'fach'].indexOf(ro.art) >= 0 ? ro.art : 'sonst';
        r.appendChild(h('div', { class: 'rolle ' + art },
          h('div', { class: 'r-name', text: ro.name || '' }),
          ro.aufgabe ? h('div', { class: 'r-auf', text: ro.aufgabe }) : null));
      });
      wurzel.appendChild(r);
    }
    var gruppen = liste(daten.gruppen);
    if (!gruppen.length) { wurzel.appendChild(h('p', { class: 'leer', text: 'Noch keine Bereiche erfasst.' })); return; }
    var verb = h('div', { class: 'verbinder', 'aria-hidden': 'true' }, h('span', { class: 'stamm' }), h('span', { class: 'quer' }));
    wurzel.appendChild(verb);
    var gr = h('div', { class: 'gruppen' });
    var spalten = gruppen.map(function (g) { return liste(g.bereiche).length > 3 ? 2 : 1; });
    gr.style.gridTemplateColumns = spalten.map(function (s) { return 'minmax(0,' + s + 'fr)'; }).join(' ');
    gruppen.forEach(function (g, gi) {
      var adr = g.adresse ? (function () {
        var url = sichereUrl(g.adresse) || sichereUrl('https://' + g.adresse);
        return h('a', { class: 'g-adr', href: url, target: '_blank', rel: 'noopener', text: g.adresse.replace(/^https?:\/\//, '') });
      })() : null;
      var raster = h('div', { class: 'g-raster', style: 'grid-template-columns:repeat(' + spalten[gi] + ',minmax(0,1fr))' });
      liste(g.bereiche).forEach(function (b) { raster.appendChild(bereichKarte(b)); });
      gr.appendChild(h('div', { class: 'gruppe' }, h('div', { class: 'g-kopf' }, h('h3', { text: g.name || '' }), adr), raster));
    });
    wurzel.appendChild(gr);

    var leg = document.getElementById('legende'); leeren(leg);
    STATUS_ORDER.forEach(function (s) {
      var erkl = { echt: 'läuft mit echten Daten', prototyp: 'gebaut, Musterdaten', 'im-bau': 'in Arbeit', offen: 'noch nicht begonnen' }[s];
      leg.appendChild(h('span', null, h('i', { class: 'punkt p-' + s }), h('b', { text: STATUS_LABEL[s] }), ' ' + erkl));
    });
    verbinderSetzen();
  }

  function verbinderSetzen() {
    var verb = document.querySelector('.verbinder'); if (!verb) return;
    var gs = document.querySelectorAll('.gruppe');
    var quer = verb.querySelector('.quer');
    Array.prototype.forEach.call(verb.querySelectorAll('.ast'), function (a) { a.remove(); });
    var basis = verb.getBoundingClientRect();
    if (!basis.width || !gs.length) return;
    var mitten = Array.prototype.map.call(gs, function (g) { var r = g.getBoundingClientRect(); return r.left + r.width / 2 - basis.left; });
    var mitte = basis.width / 2;
    var links = Math.min.apply(null, mitten.concat(mitte)), rechts = Math.max.apply(null, mitten.concat(mitte));
    quer.style.left = links + 'px'; quer.style.width = (rechts - links) + 'px';
    mitten.forEach(function (x) { var a = document.createElement('span'); a.className = 'ast'; a.style.left = x + 'px'; verb.appendChild(a); });
  }

  function bereichKarte(b) {
    var z = zaehlen(b.features);
    var n = liste(b.features).length;
    return h('button', { type: 'button', class: 'bk', 'data-bereich': b.id, 'aria-haspopup': 'dialog', onclick: function (e) { oeffnen(b.id, e.currentTarget); } },
      h('div', { class: 'bk-kopf' }, h('span', { class: 'bk-name', text: b.name || b.id }), h('span', { class: 'bk-proz', title: n + (n === 1 ? ' Funktion' : ' Funktionen'), text: String(n) })),
      balken(z),
      h('div', { class: 'bk-zahl', text: zaehlText(z) }),
      b.naechstes ? h('div', { class: 'bk-next' }, h('b', { text: 'Als Nächstes: ' }), b.naechstes) : null);
  }

  // ---------- Listen ----------
  function eintrag(e, zusatz) {
    var stufe = STUFE_ORDER.hasOwnProperty(e.stufe) ? e.stufe : 'normal';
    var markeStufe = stufe === 'kritisch' ? 'kritisch' : stufe;
    var unter = [];
    if (zusatz) unter.push(zusatz);
    if (liste(e.bereiche).length) unter.push(bereichNamen(e.bereiche));
    return h('li', { class: 'eintrag' + (stufe === 'kritisch' ? ' kritisch' : '') },
      h('div', { class: 'e-titel', text: e.titel || '' }),
      e.marke ? h('span', { class: 'marke-pille m-' + markeStufe, text: e.marke }) : h('span'),
      e.text ? h('div', { class: 'e-text', text: e.text }) : null,
      unter.length ? h('div', { class: 'e-bereiche', text: unter.join(' · ') }) : null);
  }
  function eintragsListe(arr, zusatzFn) {
    var s = sortiert(arr);
    var frag = document.createDocumentFragment();
    var krit = s.filter(function (e) { return e.stufe === 'kritisch'; });
    var rest = s.filter(function (e) { return e.stufe !== 'kritisch'; });
    if (krit.length) frag.appendChild(h('ul', { class: 'liste' }, krit.map(function (e) { return eintrag(e, zusatzFn && zusatzFn(e)); })));
    if (rest.length) frag.appendChild(h('ul', { class: 'liste' }, rest.map(function (e) { return eintrag(e, zusatzFn && zusatzFn(e)); })));
    if (!s.length) frag.appendChild(h('p', { class: 'leer', text: 'Nichts offen.' }));
    return frag;
  }

  function wartet() {
    var el = document.getElementById('wartet'); leeren(el);
    var alle = liste(daten.wartetAuf);
    var rollen = liste(daten.rollen);
    var fast = rollen.filter(function (r) { return r.id === 'fast'; })[0];
    if (fast) document.getElementById('t-wartet').textContent = 'Wartet auf ' + vorname(fast);
    el.appendChild(eintragsListe(alle.filter(function (e) { return e.wer === 'fast'; })));
    var andere = rollen.filter(function (r) { return r.id !== 'fast'; }).map(function (r) { return r.id; });
    alle.forEach(function (e) { if (e.wer !== 'fast' && andere.indexOf(e.wer) < 0) andere.push(e.wer); });
    andere.forEach(function (id) {
      var eig = alle.filter(function (e) { return e.wer === id; });
      if (!eig.length) return;
      var ro = rollen.filter(function (r) { return r.id === id; })[0];
      el.appendChild(h('h3', { class: 'zwischen' }, 'Wartet auf ' + (ro ? vorname(ro) : id), h('span', { class: 'unter', text: eig.length + (eig.length === 1 ? ' Punkt' : ' Punkte') })));
      el.appendChild(eintragsListe(eig));
    });
  }

  function pruefung() {
    var el = document.getElementById('pruefung'); leeren(el);
    el.appendChild(eintragsListe(daten.pruefung));
    var stufen = liste(daten.stufen);
    if (stufen.length) {
      el.appendChild(h('h3', { class: 'klein-titel', text: 'Stufenplan' }));
      var box = h('div');
      stufen.forEach(function (s) {
        var st = STATUS_LABEL[s.status] ? s.status : (s.status === 'fertig' ? 'echt' : 'offen');
        var label = s.status === 'fertig' ? 'fertig' : (STATUS_LABEL[s.status] || s.status || 'offen');
        var meta = [s.zeitraum, s.stunden != null ? s.stunden + ' Std.' : null].filter(Boolean).join(' · ');
        box.appendChild(h('div', { class: 'stufe' },
          h('span', { class: 'st-id', text: s.id || '' }),
          h('span', { class: 'st-name', text: s.name || '' }),
          h('span', { class: 'st-status' }, h('i', { class: 'punkt p-' + st }), label),
          meta ? h('span', { class: 'st-meta', text: meta }) : null));
      });
      el.appendChild(box);
    }
    var verlauf = liste(daten.verlauf).slice().sort(function (a, b) { return (a.datum || '') < (b.datum || '') ? 1 : -1; });
    if (verlauf.length) {
      el.appendChild(h('h3', { class: 'klein-titel', text: 'Verlauf' }));
      el.appendChild(h('ul', { class: 'verlauf' }, verlauf.map(function (v) {
        return h('li', null, h('time', { datetime: v.datum, text: datumKurz(v.datum) }), h('span', { text: v.text || '' }));
      })));
    }
  }

  // ---------- Detailansicht ----------
  function oeffnen(id, ausloeser) {
    var eintragB = bereichIndex[id]; if (!eintragB) return;
    var b = eintragB.bereich, g = eintragB.gruppe;
    letzterAusloeser = ausloeser || document.activeElement;
    var d = document.getElementById('detail'); leeren(d);
    var z = zaehlen(b.features);

    var feats = liste(b.features).slice().sort(function (a, c) { return STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(c.status); });
    var featureListe = h('div', null, feats.map(function (f) {
      var st = STATUS_LABEL[f.status] ? f.status : 'offen';
      return h('div', { class: 'feature' },
        h('div', { class: 'f-zeile' },
          h('i', { class: 'punkt p-' + st, 'aria-hidden': 'true' }),
          h('span', { class: 'f-name', text: f.name || f.id }),
          f.stufe ? h('span', { class: 'f-stufe', title: 'Stufe', text: f.stufe }) : null,
          h('span', { class: 'f-status', text: STATUS_LABEL[st] })),
        liste(f.abhaengig).length ? h('div', { class: 'f-mehr' }, h('b', { text: 'Voraussetzungen: ' }), f.abhaengig.join(', ')) : null,
        f.notiz ? h('div', { class: 'f-mehr', text: f.notiz }) : null);
    }));
    if (!feats.length) featureListe = h('p', { class: 'leer', text: 'Noch keine Funktionen erfasst.' });

    var rollen = liste(daten.rollen);
    function werName(w) { var r = rollen.filter(function (x) { return x.id === w; })[0]; return r ? vorname(r) : w; }
    var offen = liste(daten.wartetAuf).filter(function (e) { return liste(e.bereiche).indexOf(id) >= 0; }).map(function (e) { return { e: e, z: 'wartet auf ' + werName(e.wer) }; })
      .concat(liste(daten.pruefung).filter(function (e) { return liste(e.bereiche).indexOf(id) >= 0; }).map(function (e) { return { e: e, z: 'zur Prüfung' }; }));
    var offenSort = sortiert(offen.map(function (o) { o.e = Object.assign({}, o.e, { _z: o.z, bereiche: [] }); return o.e; }));

    var bauplanUrl = b.bauplan ? REPO + String(b.bauplan).replace(/^\/+/, '').split('/').map(encodeURIComponent).join('/') : null;

    d.appendChild(h('div', { class: 'd-kopf' },
      h('div', { class: 'd-gruppe', text: g.name || '' }),
      h('h2', { id: 'd-titel', text: b.name || b.id }),
      h('button', { type: 'button', class: 'd-zu', 'aria-label': 'Schließen', onclick: schliessen }, '×')));
    d.appendChild(h('div', { class: 'd-inhalt' },
      b.kurz ? h('p', { class: 'd-kurz', text: b.kurz }) : null,
      h('div', { class: 'd-balken' }, balken(z)),
      h('div', { class: 'bk-zahl', text: zaehlText(z) }),
      b.naechstes ? h('div', { class: 'naechstes-box' }, h('b', { text: 'Als Nächstes: ' }), b.naechstes) : null,
      bauplanUrl ? h('div', { class: 'd-bauplan' },
        h('a', { class: 'bauplan-link', href: bauplanUrl, target: '_blank', rel: 'noopener' }, 'Bauplan öffnen ↗'),
        h('span', { class: 'bauplan-pfad', text: b.bauplan })) : null,
      h('section', { class: 'd-abschnitt' }, h('h3', { text: 'Funktionen' }), featureListe),
      offenSort.length ? h('section', { class: 'd-abschnitt' }, h('h3', { text: 'Offene Punkte' }),
        h('ul', { class: 'liste' }, offenSort.map(function (e) { return eintrag(e, e._z); }))) : null,
null));

    document.getElementById('schleier').hidden = false;
    d.hidden = false;
    document.body.style.overflow = 'hidden';
    d.scrollTop = 0;
    var zu = d.querySelector('.d-zu'); (zu || d).focus();
  }
  function schliessen() {
    var d = document.getElementById('detail');
    if (d.hidden) return;
    d.hidden = true;
    document.getElementById('schleier').hidden = true;
    document.body.style.overflow = '';
    if (letzterAusloeser && document.contains(letzterAusloeser)) letzterAusloeser.focus();
  }
  document.addEventListener('keydown', function (e) {
    var d = document.getElementById('detail');
    if (d.hidden) return;
    if (e.key === 'Escape') { e.preventDefault(); schliessen(); return; }
    if (e.key === 'Tab') {
      var f = d.querySelectorAll('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])');
      if (!f.length) return;
      var erst = f[0], letzt = f[f.length - 1];
      if (e.shiftKey && document.activeElement === erst) { e.preventDefault(); letzt.focus(); }
      else if (!e.shiftKey && document.activeElement === letzt) { e.preventDefault(); erst.focus(); }
      else if (!d.contains(document.activeElement)) { e.preventDefault(); erst.focus(); }
    }
  });
  document.getElementById('schleier').addEventListener('click', schliessen);

  // ---------- Start ----------
  function aufbauen(json) {
    daten = json || {};
    bereichIndex = {};
    liste(daten.gruppen).forEach(function (g) { liste(g.bereiche).forEach(function (b) { bereichIndex[b.id] = { bereich: b, gruppe: g }; }); });
    kopf(); organigramm(); wartet(); pruefung();
    var id = (location.hash || '').replace(/^#bereich-/, '');
    if (id && bereichIndex[id]) oeffnen(id, document.querySelector('.bk[data-bereich="' + CSS.escape(id) + '"]'));
  }
  var rt;
  window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(verbinderSetzen, 60); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(verbinderSetzen);

  if (window.STATUS_INLINE) {
    aufbauen(window.STATUS_INLINE);
  } else {
    fetch('status.json', { cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(aufbauen)
      .catch(function (err) {
        var o = document.getElementById('org'); leeren(o);
        o.appendChild(h('p', { class: 'leer', text: 'status.json konnte nicht geladen werden (' + err.message + ').' }));
      });
  }
})();
