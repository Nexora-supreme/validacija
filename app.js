/* NEXORA Validacija v3 — logika obrasca */
(function () {
  "use strict";

  var VERZIJA = "v3";
  var KLJUC = "nexora-validacija-v3";
  var UKUPNO = 6;
  var NAZIVI = ["Poslovanje", "Stranica", "Cjenik", "Zakonski podaci", "Funkcije i stil", "Kontakt"];
  function apiUrl() {
    return (window.NEXORA_CONFIG && typeof window.NEXORA_CONFIG.API_URL === "string") ? window.NEXORA_CONFIG.API_URL.trim() : "";
  }

  var $ = function (id) { return document.getElementById(id); };
  var forma = $("forma");
  var korak = 1, natragSmjer = false, salje = false, zadnjiSazetak = "", poslano = false;
  var redniBroj = 0;

  /* ---------- Opcije filtrirane po djelatnosti ---------- */
  var FUNKCIJE = {
    "Smještaj": ["Obrazac za upit gostiju", "Kalendar dostupnosti", "Povezivanje kalendara s Booking.com / Airbnb-om", "Online plaćanje (kapara ili puna uplata)", "Višejezična stranica", "Automatski mailovi gostima", "Karta lokacije"],
    "Salon": ["Online naručivanje termina s kalendarom", "Cjenik s gumbom za poziv ili poruku", "Poveznica na Instagram", "Poklon-bonovi", "Online plaćanje kapare", "Podsjetnici klijentima", "Galerija radova"],
    "Restoran ili kafić": ["Digitalni jelovnik (QR na stolu)", "Online rezervacija stolova", "Online narudžbe / dostava", "Višejezični jelovnik", "Galerija jela", "Karta i radno vrijeme"],
    "Trgovina ili webshop": ["Košarica i online plaćanje", "Dostava i praćenje pošiljke", "Katalog proizvoda bez kupnje", "Poklon-bonovi", "Višejezična stranica", "Automatski mailovi kupcima"],
    "Obrt ili usluge": ["Obrazac za upit / ponudu", "Online naručivanje termina", "Galerija izvedenih radova", "Višejezična stranica", "Automatski mailovi i baza kontakata"],
    "Drugo": ["Obrazac za upit", "Online naručivanje termina", "Višejezična stranica", "Automatski mailovi i baza kontakata"]
  };
  var VIZUALI = {
    "Smještaj": ["Profesionalne fotografije", "Video-obilazak smještaja", "3D virtualna tura", "Snimke iz zraka (dron)"],
    "Salon": ["Fotografije prostora i radova", "Kratki video salona", "Prije / poslije prikazi"],
    "Restoran ili kafić": ["Fotografije jela i prostora", "Kratki videi jela", "3D prikaz prostora"],
    "Trgovina ili webshop": ["Fotografije proizvoda", "Proizvod u 3D / 360° prikazu", "Kratki reklamni video proizvoda"],
    "Obrt ili usluge": ["Fotografije radova", "Kratki video usluge"],
    "Drugo": ["Fotografije", "Kratki video"]
  };

  function radio(name) {
    var el = forma.querySelector('input[name="' + name + '"]:checked');
    return el ? el.value : "";
  }
  function checks(name) {
    return Array.prototype.map.call(forma.querySelectorAll('input[name="' + name + '"]:checked'), function (e) { return e.value; });
  }
  function val(id) { var e = $(id); return e ? e.value.trim() : ""; }
  function djelatnost() { return radio("djelatnost"); }
  function kupci() { return radio("kupci"); }
  function tipStranice() { return radio("tip_stranice"); }
  function jeWebshop() { return tipStranice() === "Webshop / online narudžbe"; }
  function jeRezervacije() { return tipStranice() === "Stranica sa sustavom rezervacija / termina"; }
  function samoB2B() { return kupci() === "B2B"; }
  function stranoTrziste() { var t = radio("trziste"); return t === "Druga članica EU" || t === "Izvan EU"; }
  // RH B2C (i „oboje“): bazna cijena je obvezan stupac za svaku stavku
  function rhB2C() { return radio("trziste") === "Hrvatska" && !samoB2B(); }
  function pravniOblik() {
    var p = radio("pravni_oblik");
    return p === "Drugo" ? (val("pravni_oblik_drugo") ? "Drugo: " + val("pravni_oblik_drugo") : "Drugo") : p;
  }
  function trzisteTekst() {
    var t = radio("trziste");
    if ((t === "Druga članica EU" || t === "Izvan EU") && val("drzava")) return t + " (" + val("drzava") + ")";
    return t;
  }

  /* ---------- Dinamički prikazi ---------- */
  function osvjeziGrane() {
    var d = djelatnost();
    document.querySelectorAll(".grana[data-grana]").forEach(function (g) {
      g.classList.toggle("vid", g.getAttribute("data-grana") === d);
    });
  }

  function nacrtajOpcije(okvirId, naslov, popis, ime) {
    var okvir = $(okvirId);
    var odabrano = checks(ime);
    okvir.innerHTML = "";
    if (!popis || !popis.length) return;
    var fs = document.createElement("fieldset");
    var lg = document.createElement("legend");
    lg.innerHTML = naslov + ' <span class="op">(više odgovora, opcionalno)</span>';
    fs.appendChild(lg);
    var mreza = document.createElement("div");
    mreza.className = "mreza m2";
    popis.forEach(function (o) {
      var lb = document.createElement("label");
      lb.className = "izbor";
      var inp = document.createElement("input");
      inp.type = "checkbox"; inp.name = ime; inp.value = o;
      if (odabrano.indexOf(o) !== -1) inp.checked = true;
      var ozn = document.createElement("span"); ozn.className = "ozn";
      var t = document.createElement("span");
      var tt = document.createElement("span"); tt.className = "t"; tt.textContent = o;
      t.appendChild(tt);
      lb.appendChild(inp); lb.appendChild(ozn); lb.appendChild(t);
      mreza.appendChild(lb);
    });
    fs.appendChild(mreza);
    okvir.appendChild(fs);
  }

  function osvjeziOpcije() {
    var d = djelatnost() || "Drugo";
    var nastavak = djelatnost() ? " za: " + d.toLowerCase() : "";
    nacrtajOpcije("funkcije-okvir", "Funkcije i integracije" + nastavak, FUNKCIJE[d], "funkcije");
    nacrtajOpcije("vizuali-okvir", "Vizuali" + nastavak, VIZUALI[d], "vizuali");
  }

  function osvjeziUvjete() {
    var p = radio("pravni_oblik");
    $("pravni-drugo-okvir").hidden = p !== "Drugo";
    var drustvo = p === "d.o.o." || p === "j.d.o.o.";
    $("kapital-okvir").hidden = !drustvo;
    $("uprava-okvir").hidden = !drustvo;

    var t = radio("trziste");
    $("drzava-okvir").hidden = !(t === "Druga članica EU" || t === "Izvan EU");
    $("ciljne-drzave-okvir").hidden = t !== "Hrvatska";

    // Strana tržišta: bez hrvatskih baznih datuma, uz napomenu o valuti i formatu
    var strano = stranoTrziste();
    $("cjenik-strano-info").hidden = !strano || b2bRano();
    $("cjenik-obvezan-rh").hidden = strano;
    $("cjenik-obvezan-strano").hidden = !strano;
    $("cjenik-pomoc-rh").hidden = strano;
    $("cjenik-pomoc-strano").hidden = !strano;
    $("cjenik-tekst-pomoc-rh").hidden = strano;
    $("cjenik-tekst-pomoc-strano").hidden = !strano;
    osvjeziOznakeCjenika(strano);

    // Prigovori: za čisto B2B opcionalno
    var b2bP = samoB2B();
    $("prigovor-zv").hidden = b2bP;
    $("prigovor-op").hidden = !b2bP;

    var w = radio("ima_web");
    $("web-okvir").hidden = !(w === "Da" || w === "Samo društvene mreže");

    $("recenzije-okvir").hidden = radio("recenzije") !== "Da";

    $("webshop-blok").hidden = !jeWebshop();
    $("rezervacije-blok").hidden = !jeRezervacije();

    // Cjenik
    var b2b = samoB2B();
    $("cjenik-obvezan-info").hidden = b2b;
    $("cjenik-b2b-info").hidden = !b2b;
    $("cjenik-preskoci-izbor").hidden = !b2b;
    $("cjenik-zv").hidden = b2b;
    // Cjenik — glavni izbor: "Unijet ću cjenik sada" (tablica ili tekst) ili "Poslat ću naknadno"
    var gl = radio("cjenik_glavni");
    var nn = radio("cjenik_nacin");
    if (cjenikGlavniKlik && gl === "Unijet ću cjenik sada" && nn !== "Tablica" && nn !== "Zalijepljeni tekst") {
      // zadnji korišteni način unosa, inače tablica
      var zadnji = zadnjiUnosCjenika === "Zalijepljeni tekst" ? "Zalijepljeni tekst" : "Tablica";
      var zr = forma.querySelector('input[name="cjenik_nacin"][value="' + zadnji + '"]');
      if (zr) { zr.checked = true; nn = zadnji; }
    }
    if (!b2b && radio("cjenik_nacin") === "Preskačem (samo B2B)") {
      var ps = forma.querySelector('input[name="cjenik_nacin"][value="Preskačem (samo B2B)"]');
      if (ps) ps.checked = false;
    }
    var n = radio("cjenik_nacin");
    if (n === "Tablica" || n === "Zalijepljeni tekst") {
      zadnjiUnosCjenika = n;
      var gs = forma.querySelector('input[name="cjenik_glavni"]');
      if (gs) gs.checked = true;
    } else {
      var gs2 = forma.querySelector('input[name="cjenik_glavni"]');
      if (gs2) gs2.checked = false;
    }
    $("cjenik-podizbor").hidden = !(n === "Tablica" || n === "Zalijepljeni tekst");
    $("cjenik-tablica-okvir").hidden = n !== "Tablica";
    $("cjenik-tekst-okvir").hidden = n !== "Zalijepljeni tekst";
    $("cjenik-naknadno-okvir").hidden = n !== "Poslat ću naknadno";
    if (n === "Tablica" && !$("cjenik-tijelo").children.length) { dodajRed(); dodajRed(); dodajRed(); }
  }

  var zadnjiUnosCjenika = "Tablica";
  var cjenikGlavniKlik = false;
  function b2bRano() { return samoB2B(); }
  function osvjeziOznakeCjenika(strano) {
    var cijena = strano ? "Maloprodajna cijena" : "Maloprodajna cijena (EUR)";
    var bazna = strano ? "Bazna cijena" : "Bazna cijena (EUR)";
    var th = document.querySelectorAll("#cjenik-tablica thead th");
    if (th.length >= 5) { th[2].textContent = cijena; th[4].textContent = bazna; }
    $("cjenik-tijelo").querySelectorAll('td[data-c-stupac="cijena"]').forEach(function (td) { td.setAttribute("data-l", cijena); });
    $("cjenik-tijelo").querySelectorAll('td[data-c-stupac="bazna"]').forEach(function (td) { td.setAttribute("data-l", bazna); });
  }

  /* ---------- Tablica cjenika ---------- */
  function dodajRed(podaci) {
    redniBroj++;
    var id = redniBroj;
    var tr = document.createElement("tr");
    tr.innerHTML =
      '<td class="rb"></td>' +
      '<td data-l="Naziv usluge / proizvoda"><input type="text" maxlength="160" data-c="naziv" aria-label="Naziv usluge ili proizvoda"></td>' +
      '<td data-l="Maloprodajna cijena (EUR)" data-c-stupac="cijena"><input type="text" inputmode="decimal" maxlength="14" data-c="cijena" aria-label="Maloprodajna cijena"></td>' +
      '<td data-l="Posebni oblik prodaje"><select data-c="posebni" aria-label="Posebni oblik prodaje"><option value="NE">NE</option><option value="DA">DA</option></select></td>' +
      '<td data-l="Bazna cijena (EUR)" data-c-stupac="bazna"><input type="text" inputmode="decimal" maxlength="14" data-c="bazna" aria-label="Bazna cijena u eurima"></td>' +
      '<td class="akc"><button type="button" class="ukloni" aria-label="Ukloni stavku" title="Ukloni stavku">×</button></td>';
    if (podaci) {
      tr.querySelector('[data-c="naziv"]').value = podaci.naziv || "";
      tr.querySelector('[data-c="cijena"]').value = podaci.cijena || "";
      tr.querySelector('[data-c="posebni"]').value = podaci.posebni === "DA" ? "DA" : "NE";
      tr.querySelector('[data-c="bazna"]').value = podaci.bazna || "";
    }
    tr.querySelector(".ukloni").addEventListener("click", function () {
      tr.remove();
      if (!$("cjenik-tijelo").children.length) dodajRed();
      prenumeriraj();
      spremi();
    });
    tr.setAttribute("data-id", String(id));
    $("cjenik-tijelo").appendChild(tr);
    prenumeriraj();
    osvjeziOznakeCjenika(stranoTrziste());
    return tr;
  }
  function prenumeriraj() {
    Array.prototype.forEach.call($("cjenik-tijelo").children, function (tr, i) { tr.querySelector(".rb").textContent = String(i + 1); });
  }
  function stavkeCjenika() {
    return Array.prototype.map.call($("cjenik-tijelo").children, function (tr) {
      return {
        naziv: tr.querySelector('[data-c="naziv"]').value.trim(),
        cijena: tr.querySelector('[data-c="cijena"]').value.trim(),
        posebni: tr.querySelector('[data-c="posebni"]').value,
        bazna: tr.querySelector('[data-c="bazna"]').value.trim()
      };
    }).filter(function (s) { return s.naziv || s.cijena || s.bazna; });
  }
  // Bazna cijena za izlaz: upisana ručno ili (ako je prazna i nije posebna ponuda) jednaka maloprodajnoj
  function baznaStavke(x) {
    if (x.bazna) return { baznaCijena: x.bazna, baznaIzvor: "upisana" };
    if (x.posebni !== "DA" && x.cijena) return { baznaCijena: x.cijena, baznaIzvor: "jednaka_maloprodajnoj" };
    return { baznaCijena: "", baznaIzvor: "nije_navedena" };
  }
  function stavkeCjenikaIzlaz() {
    return stavkeCjenika().map(function (x) {
      var b = baznaStavke(x);
      return { naziv: x.naziv, cijena: x.cijena, posebni: x.posebni, bazna: b.baznaCijena, baznaCijena: b.baznaCijena, baznaIzvor: b.baznaIzvor };
    });
  }
  function brojOk(s) { return /^\d{1,7}([.,]\d{1,2})?$/.test(s.replace(/\s|€|eur/gi, "")); }

  function cjenikTekst() {
    var n = radio("cjenik_nacin");
    if (n === "Tablica") {
      var s = stavkeCjenika();
      if (!s.length) return "";
      var valuta = stranoTrziste() ? "" : " EUR";
      return s.map(function (x, i) {
        var b = baznaStavke(x);
        var bt = b.baznaCijena ? b.baznaCijena + valuta + (b.baznaIzvor === "jednaka_maloprodajnoj" ? " (jednaka maloprodajnoj cijeni na referentni dan)" : "") : "—";
        return (i + 1) + ". " + (x.naziv || "(bez naziva)") + " — " + (x.cijena || "?") + valuta + "; posebni oblik prodaje: " + x.posebni + "; bazna cijena: " + bt;
      }).join("\n");
    }
    if (n === "Zalijepljeni tekst") return val("cjenik_tekst");
    if (n === "Poslat ću naknadno") return "Cjenik će biti poslan naknadno.";
    if (n === "Preskačem (samo B2B)") return "Preskočeno — poslovanje isključivo s firmama (B2B).";
    return "";
  }

  /* ---------- Spremanje nacrta ---------- */
  var nacrtTimer = null;
  function skupiStanje() {
    var polja = {};
    var grupe = {};
    Array.prototype.forEach.call(forma.elements, function (el) {
      if (!el.name || el.name === "web_stranica_potvrda") return;
      if (el.type === "radio" || el.type === "checkbox") {
        if (!grupe[el.name]) grupe[el.name] = [];
        if (el.checked) grupe[el.name].push(el.value === "on" ? true : el.value);
      } else if (el.tagName === "TEXTAREA" || el.tagName === "SELECT" || el.tagName === "INPUT") {
        polja[el.name] = el.value;
      }
    });
    var tablica = Array.prototype.map.call($("cjenik-tijelo").children, function (tr) {
      return {
        naziv: tr.querySelector('[data-c="naziv"]').value,
        cijena: tr.querySelector('[data-c="cijena"]').value,
        posebni: tr.querySelector('[data-c="posebni"]').value,
        bazna: tr.querySelector('[data-c="bazna"]').value
      };
    });
    return { v: VERZIJA, korak: korak, polja: polja, grupe: grupe, cjenik: tablica, vrijeme: Date.now() };
  }

  // Ima li nacrt stvarni sadržaj (barem jedan unos, odabir, redak cjenika ili pomak na kasniji korak)?
  function imaSadrzaj(s) {
    if (!s) return false;
    if ((parseInt(s.korak, 10) || 1) > 1) return true;
    var k;
    for (k in (s.polja || {})) { if (String(s.polja[k] || "").trim()) return true; }
    // zadani odabiri koje obrazac sam postavlja ne računaju se kao korisnikov unos
    var zadano = { kolacici: "Samo nužni kolačići (preporuka, bez obavijesti o kolačićima)" };
    for (k in (s.grupe || {})) {
      var g = s.grupe[k] || [];
      if (!g.length) continue;
      if (zadano[k] !== undefined && g.length === 1 && g[0] === zadano[k]) continue;
      return true;
    }
    return (s.cjenik || []).some(function (r) {
      return String(r.naziv || "").trim() || String(r.cijena || "").trim() || String(r.bazna || "").trim() || r.posebni === "DA";
    });
  }
  var nacrtAktivan = false; // status "Nacrt spremljen" tek nakon stvarnog unosa ili vraćenog nacrta

  function spremi() {
    if (poslano) return;
    try {
      var stanje = skupiStanje();
      if (!nacrtAktivan && !imaSadrzaj(stanje)) return; // prazan obrazac: ništa ne spremamo i ne prikazujemo status
      nacrtAktivan = true;
      localStorage.setItem(KLJUC, JSON.stringify(stanje));
      var n = $("nacrt");
      var d = new Date();
      n.textContent = "Nacrt spremljen · " + String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
      n.classList.add("vid");
    } catch (e) { /* privatni način rada može blokirati spremanje */ }
  }
  function spremiOdgodjeno() { clearTimeout(nacrtTimer); nacrtTimer = setTimeout(spremi, 250); }

  function vrati() {
    var raw = null;
    try { raw = localStorage.getItem(KLJUC); } catch (e) { return false; }
    if (!raw) return false;
    var s;
    try { s = JSON.parse(raw); } catch (e) { return false; }
    if (!s || s.v !== VERZIJA) return false;
    if (!imaSadrzaj(s)) { obrisiNacrt(); return false; } // prazan stari nacrt ne računa se kao vraćeni nacrt
    Object.keys(s.polja || {}).forEach(function (ime) {
      var el = forma.elements[ime];
      if (el && el.tagName !== undefined && "value" in el) el.value = s.polja[ime];
    });
    Object.keys(s.grupe || {}).forEach(function (ime) {
      var lista = s.grupe[ime];
      Array.prototype.forEach.call(forma.querySelectorAll('input[name="' + ime + '"]'), function (el) {
        if (el.type === "radio" || el.type === "checkbox") {
          el.checked = lista.indexOf(el.value === "on" ? true : el.value) !== -1;
        }
      });
    });
    osvjeziGrane();
    // dinamičke opcije po djelatnosti, zatim vrati njihove odabire
    osvjeziOpcije();
    ["funkcije", "vizuali"].forEach(function (ime) {
      var lista = (s.grupe || {})[ime] || [];
      Array.prototype.forEach.call(forma.querySelectorAll('input[name="' + ime + '"]'), function (el) {
        el.checked = lista.indexOf(el.value) !== -1;
      });
    });
    $("cjenik-tijelo").innerHTML = "";
    (s.cjenik || []).forEach(function (r) { dodajRed(r); });
    osvjeziUvjete();
    korak = Math.min(Math.max(parseInt(s.korak, 10) || 1, 1), UKUPNO);
    return true;
  }

  function obrisiNacrt() { try { localStorage.removeItem(KLJUC); } catch (e) {} }

  /* ---------- Prikaz koraka ---------- */
  function prikazi(n, pomakni) {
    natragSmjer = n < korak;
    korak = n;
    document.querySelectorAll(".korak").forEach(function (s) {
      var akt = +s.getAttribute("data-korak") === n;
      s.classList.toggle("akt", akt);
      s.classList.toggle("natrag", natragSmjer);
    });
    $("korak-tekst").textContent = "Korak " + n + " od " + UKUPNO;
    $("korak-naziv").textContent = NAZIVI[n - 1];
    $("traka").style.width = (n / UKUPNO * 100) + "%";
    $("traka-uloga").setAttribute("aria-valuenow", String(n));
    Array.prototype.forEach.call($("tocke").children, function (li, i) {
      li.classList.toggle("akt", i === n - 1);
      li.classList.toggle("got", i < n - 1);
    });
    $("natrag").hidden = n === 1;
    $("dalje").hidden = n === UKUPNO;
    $("posalji").hidden = n !== UKUPNO;
    $("najava").textContent = "Korak " + n + " od " + UKUPNO + ": " + NAZIVI[n - 1];
    if (n === 5) osvjeziOpcije(), vratiDinamicke();
    if (n === UKUPNO) nacrtajPregled("pregled-dl");
    if (pomakni) {
      var k = $("upitnik").getBoundingClientRect().top + window.pageYOffset - 8;
      window.scrollTo({ top: k, behavior: "smooth" });
      var h = document.querySelector('.korak[data-korak="' + n + '"] h2');
      if (h) h.focus({ preventScroll: true });
    }
    spremiOdgodjeno();
  }

  // Čuva odabire dinamičkih opcija kad se korak 5 ponovno nacrta
  var dinamickiKes = { funkcije: null, vizuali: null };
  function zapamtiDinamicke() {
    if ($("funkcije-okvir").children.length) dinamickiKes.funkcije = checks("funkcije");
    if ($("vizuali-okvir").children.length) dinamickiKes.vizuali = checks("vizuali");
  }
  function vratiDinamicke() {
    ["funkcije", "vizuali"].forEach(function (ime) {
      if (!dinamickiKes[ime]) return;
      Array.prototype.forEach.call(forma.querySelectorAll('input[name="' + ime + '"]'), function (el) {
        el.checked = dinamickiKes[ime].indexOf(el.value) !== -1;
      });
    });
  }

  /* ---------- Provjere ---------- */
  function greska(n, poruke, fokus) {
    var g = $("gr-" + n);
    if (!poruke.length) { g.classList.remove("vid"); g.textContent = ""; return true; }
    g.textContent = poruke.join("\n");
    g.classList.add("vid");
    if (fokus) {
      try { pomakniOdmah(fokus); if (fokus.focus) fokus.focus({ preventScroll: true }); } catch (e) {}
    } else {
      pomakniOdmah(g);
    }
    return false;
  }
  // Pomicanje bez animacije (html ima scroll-behavior: smooth): glatko pomicanje nakon greške
  // može trajati i pomaknuti gumb između mousedown i mouseup pa klik mišem ne okine.
  function pomakniOdmah(el) {
    var de = document.documentElement;
    var prije = de.style.scrollBehavior;
    de.style.scrollBehavior = "auto";
    el.scrollIntoView({ block: "center" });
    de.style.scrollBehavior = prije;
  }
  function oznaci(el, lose) { if (el) el.classList.toggle("lose-polje", !!lose); }
  function emailOk(s) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s); }

  function provjeri(n) {
    var p = [], fokus = null;
    function trazi(uvjet, poruka, el) { if (!uvjet) { p.push(poruka); if (!fokus && el) fokus = el; } if (el && el.classList) oznaci(el, !uvjet); }

    if (n === 1) {
      trazi(val("naziv"), "• Upišite naziv firme, obrta ili objekta.", $("naziv"));
      trazi(radio("pravni_oblik"), "• Odaberite pravni oblik.");
      if (radio("pravni_oblik") === "Drugo") trazi(val("pravni_oblik_drugo"), "• Navedite pravni oblik.", $("pravni_oblik_drugo"));
      trazi(djelatnost(), "• Odaberite čime se bavite.");
    }
    if (n === 2) {
      trazi(radio("trziste"), "• Odaberite tržište / državu poslovanja.");
      var t = radio("trziste");
      if (t === "Druga članica EU" || t === "Izvan EU") trazi(val("drzava"), "• Navedite državu poslovanja.", $("drzava"));
      trazi(kupci(), "• Odaberite kome prodajete (potrošačima, firmama ili oboje).");
      trazi(tipStranice(), "• Odaberite kakvu stranicu trebate.");
    }
    if (n === 3) {
      var nac = radio("cjenik_nacin");
      if (!samoB2B()) {
        trazi(nac && nac !== "Preskačem (samo B2B)", "• Odaberite: „Unijet ću cjenik sada“ ili „Poslat ću cjenik naknadno“.");
        if (nac === "Tablica") {
          var s = stavkeCjenika();
          trazi(s.length > 0, "• Upišite barem jednu stavku cjenika.");
          s.forEach(function (x, i) {
            var br = i + 1;
            if (!x.naziv) p.push("• Stavka " + br + ": upišite naziv usluge ili proizvoda.");
            if (!x.cijena) p.push("• Stavka " + br + ": upišite maloprodajnu cijenu u eurima.");
            else if (!brojOk(x.cijena)) p.push("• Stavka " + br + ": cijena mora biti broj, npr. 25 ili 25,50.");
            if (x.bazna && !brojOk(x.bazna)) p.push("• Stavka " + br + ": bazna cijena mora biti broj.");
            if (x.posebni === "DA" && !x.bazna) p.push("• Stavka " + br + ": za posebni oblik prodaje (DA) upišite baznu cijenu ručno.");
          });
        }
        if (nac === "Zalijepljeni tekst") trazi(val("cjenik_tekst").length >= 3, "• Zalijepite tekst cjenika.", $("cjenik_tekst"));
      } else if (nac === "Tablica") {
        stavkeCjenika().forEach(function (x, i) {
          if (x.cijena && !brojOk(x.cijena)) p.push("• Stavka " + (i + 1) + ": cijena mora biti broj.");
        });
      }
    }
    if (n === 4) {
      var kasnije = $("podaci_kasnije").checked;
      var oib = val("oib").replace(/\s/g, "");
      if (!kasnije) trazi(oib, "• Upišite OIB / porezni broj ili označite da ćete podatke dopuniti naknadno.", $("oib"));
      if (oib && radio("trziste") === "Hrvatska") trazi(/^\d{11}$/.test(oib), "• OIB u Hrvatskoj ima točno 11 znamenki.", $("oib"));
      trazi(val("sjediste"), "• Upišite sjedište / poslovnu adresu.", $("sjediste"));
      var pe = val("prigovor_email");
      if (!kasnije && !samoB2B()) trazi(pe, "• Upišite e-mail za pisane prigovore.", $("prigovor_email"));
      if (pe) trazi(emailOk(pe), "• E-mail za pisane prigovore nije ispravan.", $("prigovor_email"));
      trazi(val("javni_kontakt"), "• Upišite javni telefon ili e-mail za stranicu.", $("javni_kontakt"));
      if (jeWebshop()) {
        trazi(radio("ws_uvjeti"), "• Webshop: označite imate li opće uvjete poslovanja.");
        trazi(val("ws_dostava"), "• Webshop: upišite načine, rokove i cijene dostave.", $("ws_dostava"));
        trazi(val("ws_placanje"), "• Webshop: upišite prihvaćene načine plaćanja.", $("ws_placanje"));
        trazi(radio("ws_jedinicne"), "• Webshop: označite prodajete li robu koja se mjeri (kg, l, m).");
        trazi(radio("ws_velicina"), "• Webshop: odaberite veličinu poslovanja.");
      }
    }
    if (n === 6) {
      trazi(val("kontakt_osoba"), "• Upišite ime i prezime kontakt osobe.", $("kontakt_osoba"));
      trazi(emailOk(val("email")), "• Upišite ispravan e-mail.", $("email"));
      trazi(val("telefon").replace(/\D/g, "").length >= 6, "• Upišite telefon.", $("telefon"));
      trazi($("gdpr").checked, "• Za slanje je potrebno potvrditi da ste upoznati s obradom podataka.", $("gdpr"));
      trazi($("tocnost").checked, "• Potvrdite da su upisani podaci točni te da ćete dopune i cjenik dostaviti prije objave.", $("tocnost"));
    }
    return greska(n, p, fokus);
  }

  /* ---------- Podaci i sažetak ---------- */
  // Stil + paleta + font spojeni u polje "stil" kako Apps Script (sažetak i tablica) ništa ne izgubi.
  function stilZaSlanje() {
    var d = [];
    if (radio("stil")) d.push(radio("stil"));
    if (radio("paleta")) d.push("Paleta boja: " + radio("paleta"));
    if (radio("font")) d.push("Stil teksta: " + radio("font"));
    return d.join(" | ");
  }

  function skupiPodatke() {
    zapamtiDinamicke();
    var d = {
      verzija: VERZIJA,
      naziv: val("naziv"),
      pravni_oblik: pravniOblik(),
      djelatnost: djelatnost(),
      cime: val("cime"),
      detalji_djelatnosti: {},
      trziste: radio("trziste"),
      drzava: val("drzava"),
      ciljne_drzave: radio("trziste") === "Hrvatska" ? val("ciljne_drzave") : "",
      kupci: kupci(),
      tip_stranice: tipStranice(),
      ima_web: radio("ima_web"),
      web_url: val("web_url"),
      domena_logo: checks("domena_logo"),
      cjenik: {
        obvezan: !samoB2B(),
        nacin: radio("cjenik_nacin"),
        stavke: radio("cjenik_nacin") === "Tablica" ? stavkeCjenikaIzlaz() : [],
        tekst: radio("cjenik_nacin") === "Zalijepljeni tekst" ? val("cjenik_tekst") : "",
        napomena: val("cjenik_napomena")
      },
      zakonski: {
        oib: val("oib"), pdv_id: val("pdv_id"), sjediste: val("sjediste"), registar: val("registar"),
        kapital: val("kapital"), uprava: val("uprava"), banka: val("banka"), nadzorno: val("nadzorno"),
        prigovor_email: val("prigovor_email"), javni_kontakt: val("javni_kontakt"), dopuna_kasnije: $("podaci_kasnije").checked
      },
      webshop: jeWebshop() ? {
        opci_uvjeti: radio("ws_uvjeti"), povrat_14_dana: val("ws_povrat"), dostava: val("ws_dostava"),
        placanje: val("ws_placanje"), jedinicne_cijene: radio("ws_jedinicne"), komercijalno_jamstvo: radio("ws_jamstvo"), velicina: radio("ws_velicina")
      } : null,
      rezervacije: jeRezervacije() ? { opci_uvjeti_rezervacije: radio("rez_uvjeti"), otkazivanje: val("rez_otkaz"), placanje: val("rez_placanje") } : null,
      funkcije: dinamickiKes.funkcije || checks("funkcije"),
      vizuali: dinamickiKes.vizuali || checks("vizuali"),
      kolacici: radio("kolacici"),
      recenzije: radio("recenzije"),
      recenzije_izvor: val("recenzije_izvor"),
      stil: stilZaSlanje(),
      stil_stranice: radio("stil"),
      paleta_boja: radio("paleta"),
      stil_fonta: radio("font"),
      fotografije: radio("fotografije"),
      uzori: [val("uzor1"), val("uzor2")].filter(Boolean),
      rok: radio("rok"),
      kontakt_osoba: val("kontakt_osoba"),
      email: val("email"),
      telefon: val("telefon"),
      napomena: val("napomena"),
      gdpr: $("gdpr").checked,
      tocnost_potvrdjena: $("tocnost").checked,
      poslano_iz: location.href.split("#")[0]
    };
    var grane = {
      "Smještaj": { "Jedinice": radio("s_jedinice"), "Portali": checks("s_portali").join(", "), "Jezici gostiju": checks("s_jezici").join(", ") },
      "Salon": { "Djelatnici": radio("sa_djelatnici"), "Naručivanje danas": checks("sa_narucivanje").join(", ") },
      "Restoran ili kafić": { "Dostava": radio("r_dostava"), "Rezervacija stolova": radio("r_stolovi") },
      "Trgovina ili webshop": { "Broj proizvoda": radio("t_proizvodi"), "Hrana/piće/kozmetika/kućanstvo": radio("t_hrana") }
    };
    d.detalji_djelatnosti = grane[d.djelatnost] || {};
    // skrivene grane drugih djelatnosti ne ulaze
    if (d.ima_web === "Ne" || !d.ima_web) d.web_url = "";
    return d;
  }

  function redoviSazetka(d) {
    var r = [];
    function dodaj(k, v) {
      if (Array.isArray(v)) v = v.join(", ");
      if (v === true) v = "Da"; if (v === false) v = "Ne";
      if (v !== undefined && v !== null && String(v).trim() !== "") r.push([k, String(v)]);
    }
    dodaj("Naziv", d.naziv);
    dodaj("Pravni oblik", d.pravni_oblik);
    dodaj("Djelatnost", d.djelatnost);
    dodaj("Čime se bave", d.cime);
    Object.keys(d.detalji_djelatnosti).forEach(function (k) { dodaj(k, d.detalji_djelatnosti[k]); });
    dodaj("Tržište", trzisteTekst());
    dodaj("Ciljne države kupaca", d.ciljne_drzave);
    dodaj("Tip kupaca", d.kupci);
    dodaj("Tip stranice", d.tip_stranice);
    dodaj("Postojeća stranica", d.ima_web + (d.web_url ? " — " + d.web_url : ""));
    dodaj("Domena i logotip", d.domena_logo);
    dodaj("Cjenik (" + (d.cjenik.obvezan ? "obvezan" : "opcionalan za B2B") + ")", cjenikTekst());
    dodaj("Napomena uz cjenik", d.cjenik.napomena);
    var z = d.zakonski;
    dodaj("OIB / porezni broj", z.oib);
    dodaj("PDV ID", z.pdv_id);
    dodaj("Sjedište", z.sjediste);
    dodaj("Registar i broj upisa", z.registar);
    dodaj("Temeljni kapital", z.kapital);
    dodaj("Uprava", z.uprava);
    dodaj("Banka i IBAN", z.banka);
    dodaj("Nadzorno tijelo", z.nadzorno);
    dodaj("E-mail za prigovore", z.prigovor_email);
    dodaj("Javni kontakt", z.javni_kontakt);
    if (z.dopuna_kasnije) dodaj("Zakonski podaci", "Dio podataka bit će dopunjen naknadno.");
    if (d.webshop) {
      dodaj("Webshop — opći uvjeti", d.webshop.opci_uvjeti);
      dodaj("Webshop — povrat 14 dana", d.webshop.povrat_14_dana || "Nije navedeno");
      dodaj("Webshop — dostava", d.webshop.dostava);
      dodaj("Webshop — plaćanje", d.webshop.placanje);
      dodaj("Webshop — roba koja se mjeri (jedinične cijene)", d.webshop.jedinicne_cijene);
      dodaj("Webshop — komercijalno jamstvo trajnosti", d.webshop.komercijalno_jamstvo);
      dodaj("Webshop — veličina poslovanja", d.webshop.velicina);
    }
    if (d.rezervacije) {
      dodaj("Rezervacije — opći uvjeti rezervacije", d.rezervacije.opci_uvjeti_rezervacije);
      dodaj("Rezervacije — otkazivanje", d.rezervacije.otkazivanje);
      dodaj("Rezervacije — plaćanje", d.rezervacije.placanje);
    }
    dodaj("Funkcije i integracije", d.funkcije);
    dodaj("Vizuali", d.vizuali);
    dodaj("Kolačići", d.kolacici);
    dodaj("Recenzije", d.recenzije + (d.recenzije_izvor ? " — " + d.recenzije_izvor : ""));
    dodaj("Stil", d.stil_stranice);
    dodaj("Paleta boja", d.paleta_boja);
    dodaj("Stil teksta / tipografija", d.stil_fonta);
    dodaj("Fotografije", d.fotografije);
    dodaj("Uzori", d.uzori);
    dodaj("Rok", d.rok);
    dodaj("Kontakt osoba", d.kontakt_osoba);
    dodaj("E-mail", d.email);
    dodaj("Telefon", d.telefon);
    dodaj("Napomena", d.napomena);
    return r;
  }

  function tekstSazetka(d, id) {
    var l = ["NEXORA — validacija klijenta " + VERZIJA];
    if (id) l.push("Broj prijave: " + id);
    redoviSazetka(d).forEach(function (x) { l.push(x[0] + ": " + x[1]); });
    return l.join("\n");
  }

  function nacrtajPregled(ciljId, d) {
    d = d || skupiPodatke();
    var dl = $(ciljId);
    var redovi = redoviSazetka(d);
    // Isti sadržaj se ne crta ponovno: izlazak iz polja (change) tada ne mijenja raspored
    // i gumb „Pošalji validaciju” ostaje na mjestu između pritiska i otpuštanja.
    var potpis = JSON.stringify(redovi);
    if (dl.getAttribute("data-potpis") === potpis) return;
    dl.setAttribute("data-potpis", potpis);
    dl.innerHTML = "";
    redovi.forEach(function (x) {
      var dt = document.createElement("dt"); dt.textContent = x[0];
      var dd = document.createElement("dd"); dd.textContent = x[1];
      dl.appendChild(dt); dl.appendChild(dd);
    });
  }

  function kopiraj(tekst, statusEl) {
    function ok() { statusEl.classList.remove("lose"); statusEl.textContent = "Sažetak je kopiran."; }
    function ne() {
      statusEl.classList.add("lose"); statusEl.textContent = "Kopiranje nije uspjelo. Označite tekst sažetka i kopirajte ga ručno.";
    }
    function rezerva() {
      try {
        var ta = document.createElement("textarea");
        ta.value = tekst; ta.setAttribute("readonly", "");
        ta.style.position = "fixed"; ta.style.opacity = "0";
        document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, tekst.length);
        var uspjeh = document.execCommand("copy");
        ta.remove();
        uspjeh ? ok() : ne();
      } catch (e) { ne(); }
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(tekst).then(ok, rezerva);
    } else rezerva();
  }

  /* ---------- Slanje ---------- */
  function postaviSlanje(aktivno) {
    salje = aktivno;
    $("posalji").disabled = aktivno;
    $("spinner").hidden = !aktivno;
    $("posalji-txt").textContent = aktivno ? "Šaljem…" : "Pošalji validaciju";
  }

  function prikaziZavrsni(koji) {
    forma.hidden = true;
    $("napredak").hidden = true;
    $("vraceno").hidden = true;
    $("potvrda").hidden = koji !== "potvrda";
    $("neuspjeh").hidden = koji !== "neuspjeh";
    var el = $(koji);
    var k = $("upitnik").getBoundingClientRect().top + window.pageYOffset - 8;
    window.scrollTo({ top: k, behavior: "smooth" });
    el.focus({ preventScroll: true });
  }

  function neuspjeh(razlog) {
    $("neuspjeh-razlog").textContent = razlog;
    prikaziZavrsni("neuspjeh");
  }

  function posalji() {
    if (salje) return;
    if (!provjeri(6)) return;
    var d = skupiPodatke();
    d.zamka = val("web_stranica_potvrda");
    zadnjiSazetak = tekstSazetka(d, "");
    spremi();

    if (!apiUrl()) {
      neuspjeh("Online slanje još nije spojeno, pa prijava nije poslana. Kopirajte sažetak i pošaljite nam ga, ili pokušajte ponovno kasnije.");
      return;
    }
    if (!/^https:\/\//.test(apiUrl())) {
      neuspjeh("Adresa za slanje nije ispravno postavljena, pa prijava nije poslana.");
      return;
    }

    postaviSlanje(true);
    var kontrola = typeof AbortController !== "undefined" ? new AbortController() : null;
    var isteklo = false;
    var timer = setTimeout(function () { isteklo = true; if (kontrola) kontrola.abort(); }, 30000);

    fetch(apiUrl(), {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(d),
      redirect: "follow",
      signal: kontrola ? kontrola.signal : undefined
    }).then(function (res) {
      return res.text().then(function (t) {
        var j = null;
        try { j = JSON.parse(t); } catch (e) { j = null; }
        return { status: res.status, ok: res.ok, json: j };
      });
    }).then(function (r) {
      clearTimeout(timer);
      postaviSlanje(false);
      if (r.json && r.json.ok === true && typeof r.json.id === "string" && /^VAL-/.test(r.json.id)) {
        $("ref-id").textContent = r.json.id;
        zadnjiSazetak = tekstSazetka(d, r.json.id);
        nacrtajPregled("potvrda-dl", d);
        poslano = true;
        obrisiNacrt();
        prikaziZavrsni("potvrda");
      } else if (r.json && r.json.ok === false) {
        neuspjeh("Poslužitelj nije prihvatio prijavu" + (r.json.error ? " (" + String(r.json.error).slice(0, 160) + ")" : "") + ".");
      } else {
        neuspjeh("Poslužitelj nije potvrdio primitak (odgovor " + r.status + "), pa ne možemo tvrditi da je prijava stigla.");
      }
    }).catch(function () {
      clearTimeout(timer);
      postaviSlanje(false);
      neuspjeh(isteklo ? "Slanje je trajalo predugo i nije potvrđeno." : "Nema veze s poslužiteljem ili je slanje prekinuto.");
    });
  }

  /* ---------- Događaji ---------- */
  forma.addEventListener("input", function () {
    // Sažetak se osvježava već tijekom unosa, a ne tek na izlasku iz polja — inače bi se
    // na blur sadržaj iznad gumba promijenio i prvi klik na „Pošalji validaciju” bi promašio.
    if (korak === UKUPNO) nacrtajPregled("pregled-dl");
    spremiOdgodjeno();
  });
  forma.addEventListener("change", function (e) {
    var n = e.target && e.target.name;
    cjenikGlavniKlik = n === "cjenik_glavni";
    if (n === "djelatnost") { osvjeziGrane(); zapamtiDinamicke(); dinamickiKes = { funkcije: null, vizuali: null }; osvjeziOpcije(); }
    if (e.target.closest && e.target.closest("#funkcije-okvir, #vizuali-okvir")) zapamtiDinamicke();
    osvjeziUvjete();
    if (korak === UKUPNO) nacrtajPregled("pregled-dl");
    spremiOdgodjeno();
  });
  var zadnjeSlanje = 0;
  function pokreniSlanje() {
    var t = Date.now();
    if (t - zadnjeSlanje < 400) return; // isti klik ne smije pokrenuti slanje dvaput (click + submit)
    zadnjeSlanje = t;
    posalji();
  }
  forma.addEventListener("submit", function (e) { e.preventDefault(); pokreniSlanje(); });
  // Rezervni put: klik mišem/dodir na gumb šalje i ako submit događaj izostane.
  $("posalji").addEventListener("click", function () { if (korak === UKUPNO) pokreniSlanje(); });

  $("dodaj-red").addEventListener("click", function () {
    var tr = dodajRed();
    tr.querySelector('[data-c="naziv"]').focus();
    spremiOdgodjeno();
  });

  $("dalje").addEventListener("click", function () {
    if (!provjeri(korak)) return;
    if (korak < UKUPNO) prikazi(korak + 1, true);
  });
  $("natrag").addEventListener("click", function () {
    if (korak > 1) { $("gr-" + korak).classList.remove("vid"); prikazi(korak - 1, true); }
  });

  $("ocisti").addEventListener("click", function () {
    if (!window.confirm("Želite li obrisati sve upisane odgovore i početi ispočetka?")) return;
    obrisiNacrt();
    forma.reset();
    $("cjenik-tijelo").innerHTML = "";
    dinamickiKes = { funkcije: null, vizuali: null };
    osvjeziGrane(); osvjeziOpcije(); osvjeziUvjete();
    $("nacrt").classList.remove("vid");
    $("nacrt").textContent = "";
    nacrtAktivan = false;
    $("vraceno").hidden = true;
    document.querySelectorAll(".greska").forEach(function (g) { g.classList.remove("vid"); });
    prikazi(1, true);
  });

  $("kopiraj-potvrda").addEventListener("click", function () { kopiraj(zadnjiSazetak, $("status-potvrda")); });
  $("kopiraj-neuspjeh").addEventListener("click", function () { kopiraj(zadnjiSazetak || tekstSazetka(skupiPodatke(), ""), $("status-neuspjeh")); });
  $("ponovno-posalji").addEventListener("click", function () {
    $("neuspjeh").hidden = true;
    forma.hidden = false;
    $("napredak").hidden = false;
    prikazi(UKUPNO, true);
    posalji();
  });
  $("natrag-na-obrazac").addEventListener("click", function () {
    $("neuspjeh").hidden = true;
    forma.hidden = false;
    $("napredak").hidden = false;
    prikazi(UKUPNO, true);
  });
  $("nova-prijava").addEventListener("click", function () { window.location.reload(); });

  window.addEventListener("pagehide", spremi);

  /* ---------- Pokretanje ---------- */
  var vraceno = vrati();
  if (!vraceno) { osvjeziGrane(); osvjeziOpcije(); osvjeziUvjete(); }
  if (vraceno) {
    nacrtAktivan = true;
    $("vraceno").hidden = false;
    $("nacrt").textContent = "Nacrt spremljen";
    $("nacrt").classList.add("vid");
    // vrati dinamičke odabire u keš
    try {
      var s = JSON.parse(localStorage.getItem(KLJUC) || "{}");
      dinamickiKes.funkcije = (s.grupe || {}).funkcije || null;
      dinamickiKes.vizuali = (s.grupe || {}).vizuali || null;
      vratiDinamicke();
    } catch (e) {}
  }
  prikazi(korak, false);
})();
