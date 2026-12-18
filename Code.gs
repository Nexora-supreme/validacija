/**
 * NEXORA Validacija v3 — Google Apps Script (Web App)
 *
 * Postavljanje:
 * 1. Otvori tablicu "NEXORA – Baza validacija klijenata" → Proširenja → Apps Script.
 * 2. Zalijepi ovaj kod u Code.gs i spremi.
 * 3. Implementiraj → Nova implementacija → Vrsta: Web-aplikacija.
 *    - Pokreni kao: Ja (vlasnik)
 *    - Tko ima pristup: Svatko (Anyone)  ← potrebno da obrazac može slati bez prijave
 * 4. Kopiraj URL web-aplikacije (završava s /exec) i upiši ga u config.js kao API_URL.
 *
 * Sigurnost: doGet nikad ne vraća podatke iz tablice. Podaci se samo upisuju.
 */

var SPREADSHEET_ID = "1vU_176FM2UTOv6ULID8772Vzjp2ISy_c44cxRyArnAQ";
var SHEET_NAME = "Prijave";
var NOTIFY_EMAIL = "office@nexora-supreme.com";
var MAX_PAYLOAD = 90000; // znakova
var HEADERS = ["ID prijave", "Datum i vrijeme (CET)", "Naziv firme", "Pravni oblik", "Djelatnost",
  "Tržište", "Tip kupaca", "Tip stranice", "Kontakt osoba", "Email", "Telefon",
  "Obvezni cjenik (stavke)", "Sažetak", "Puni JSON", "Status"];

function doGet(e) {
  return json_({ ok: true, service: "NEXORA Validacija API" });
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    var raw = e && e.postData && e.postData.contents ? e.postData.contents : "";
    if (!raw) return json_({ ok: false, error: "Prazan zahtjev" });
    if (raw.length > MAX_PAYLOAD) return json_({ ok: false, error: "Prijava je prevelika" });

    var d;
    try { d = JSON.parse(raw); } catch (err) { return json_({ ok: false, error: "Neispravan JSON" }); }
    if (!d || typeof d !== "object") return json_({ ok: false, error: "Neispravni podaci" });

    // Skriveno polje protiv robota: ako je ispunjeno, tiho odbij bez upisa.
    if (d.zamka) return json_({ ok: false, error: "Prijava odbijena" });

    var nedostaje = [];
    if (!txt_(d.naziv)) nedostaje.push("naziv");
    if (!txt_(d.email)) nedostaje.push("email");
    if (d.gdpr !== true) nedostaje.push("gdpr");
    var kupci = txt_(d.kupci);
    var cjenik = cjenikTekst_(d);
    if (kupci !== "B2B" && !cjenik) nedostaje.push("cjenik");
    if (nedostaje.length) return json_({ ok: false, error: "Nedostaju obvezni podaci: " + nedostaje.join(", ") });

    lock.waitLock(20000);

    var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    var sheet = ss.getSheetByName(SHEET_NAME) || ss.getSheets()[0];
    if (sheet.getLastRow() === 0) sheet.appendRow(HEADERS);

    var now = new Date();
    var id = noviId_(sheet, now);
    var datum = Utilities.formatDate(now, "Europe/Zagreb", "dd.MM.yyyy. HH:mm:ss");
    var sazetak = sazetak_(d);
    var trziste = txt_(d.trziste) + (txt_(d.drzava) ? " (" + txt_(d.drzava) + ")" : "");

    var row = [
      id, datum, txt_(d.naziv), txt_(d.pravni_oblik), txt_(d.djelatnost),
      trziste, kupci, txt_(d.tip_stranice), txt_(d.kontakt_osoba), txt_(d.email), txt_(d.telefon),
      cjenik || "(B2B — cjenik nije dostavljen)", sazetak, JSON.stringify(d), "Novo"
    ].map(sigurno_);

    sheet.appendRow(row);
    SpreadsheetApp.flush();
    lock.releaseLock();

    try {
      MailApp.sendEmail({
        to: NOTIFY_EMAIL,
        subject: "Nova validacija " + id + " — " + txt_(d.naziv),
        body: "Stigla je nova prijava iz obrasca za validaciju.\n\n" +
          "Broj prijave: " + id + "\n" +
          "Vrijeme: " + datum + "\n\n" +
          sazetak + "\n\n" +
          "Tablica: https://docs.google.com/spreadsheets/d/" + SPREADSHEET_ID + "/edit"
      });
    } catch (mailErr) {
      // Prijava je spremljena; neuspjeh obavijesti ne smije srušiti odgovor.
      console.warn("E-mail obavijest nije poslana: " + mailErr);
    }

    return json_({ ok: true, id: id });
  } catch (err) {
    try { lock.releaseLock(); } catch (e2) {}
    return json_({ ok: false, error: "Greška poslužitelja" });
  }
}

/** ID oblika VAL-YYYYMMDD-XXXX, jedinstven unutar tablice. */
function noviId_(sheet, now) {
  var dan = Utilities.formatDate(now, "Europe/Zagreb", "yyyyMMdd");
  var postojeci = {};
  var zadnji = sheet.getLastRow();
  if (zadnji > 1) {
    sheet.getRange(2, 1, zadnji - 1, 1).getValues().forEach(function (r) { postojeci[String(r[0])] = true; });
  }
  var znakovi = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  for (var pokusaj = 0; pokusaj < 50; pokusaj++) {
    var s = "";
    for (var i = 0; i < 4; i++) s += znakovi.charAt(Math.floor(Math.random() * znakovi.length));
    var id = "VAL-" + dan + "-" + s;
    if (!postojeci[id]) return id;
  }
  return "VAL-" + dan + "-" + String(now.getTime()).slice(-4);
}

function cjenikTekst_(d) {
  var c = d.cjenik || {};
  var nacin = txt_(c.nacin);
  if (nacin === "Tablica" && Array.isArray(c.stavke)) {
    var redovi = c.stavke.filter(function (s) { return s && (txt_(s.naziv) || txt_(s.cijena)); });
    if (!redovi.length) return "";
    return redovi.map(function (s, i) {
      return (i + 1) + ". " + (txt_(s.naziv) || "(bez naziva)") + " — " + (txt_(s.cijena) || "?") + " EUR" +
        "; posebni oblik prodaje: " + (txt_(s.posebni) || "NE") +
        "; bazna cijena: " + (txt_(s.bazna) ? txt_(s.bazna) + " EUR" : "—");
    }).join("\n");
  }
  if (nacin === "Zalijepljeni tekst") return txt_(c.tekst);
  if (nacin === "Poslat ću naknadno") return "Cjenik će biti poslan naknadno.";
  if (nacin === "Preskačem (samo B2B)" && txt_(d.kupci) === "B2B") return "Preskočeno — poslovanje isključivo s firmama (B2B).";
  return "";
}

function sazetak_(d) {
  var l = [];
  function dodaj(k, v) {
    if (Array.isArray(v)) v = v.join(", ");
    if (v === true) v = "Da";
    if (v === false) v = "Ne";
    if (v !== undefined && v !== null && String(v).trim() !== "") l.push(k + ": " + String(v));
  }
  var z = d.zakonski || {};
  dodaj("Naziv", d.naziv);
  dodaj("Pravni oblik", d.pravni_oblik);
  dodaj("Djelatnost", d.djelatnost);
  dodaj("Čime se bave", d.cime);
  if (d.detalji_djelatnosti) Object.keys(d.detalji_djelatnosti).forEach(function (k) { dodaj(k, d.detalji_djelatnosti[k]); });
  dodaj("Tržište", txt_(d.trziste) + (txt_(d.drzava) ? " (" + txt_(d.drzava) + ")" : ""));
  dodaj("Tip kupaca", d.kupci);
  dodaj("Tip stranice", d.tip_stranice);
  dodaj("Postojeća stranica", txt_(d.ima_web) + (txt_(d.web_url) ? " — " + txt_(d.web_url) : ""));
  dodaj("Domena i logotip", d.domena_logo);
  dodaj("Cjenik", cjenikTekst_(d));
  if (d.cjenik) dodaj("Napomena uz cjenik", d.cjenik.napomena);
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
    dodaj("Webshop — povrat 14 dana", d.webshop.povrat_14_dana);
    dodaj("Webshop — dostava", d.webshop.dostava);
    dodaj("Webshop — plaćanje", d.webshop.placanje);
    dodaj("Webshop — jedinične cijene", d.webshop.jedinicne_cijene);
    dodaj("Webshop — veličina poslovanja", d.webshop.velicina);
  }
  if (d.rezervacije) {
    dodaj("Rezervacije — otkazivanje", d.rezervacije.otkazivanje);
    dodaj("Rezervacije — plaćanje", d.rezervacije.placanje);
  }
  dodaj("Funkcije i integracije", d.funkcije);
  dodaj("Vizuali", d.vizuali);
  dodaj("Kolačići", d.kolacici);
  dodaj("Recenzije", txt_(d.recenzije) + (txt_(d.recenzije_izvor) ? " — " + txt_(d.recenzije_izvor) : ""));
  dodaj("Stil", d.stil);
  dodaj("Fotografije", d.fotografije);
  dodaj("Uzori", d.uzori);
  dodaj("Rok", d.rok);
  dodaj("Kontakt osoba", d.kontakt_osoba);
  dodaj("E-mail", d.email);
  dodaj("Telefon", d.telefon);
  dodaj("Napomena", d.napomena);
  return l.join("\n");
}

function txt_(v) {
  if (v === undefined || v === null) return "";
  return String(v).trim().slice(0, 45000);
}

/** Sprječava da tekst koji počinje s = + - @ bude izvršen kao formula u tablici. */
function sigurno_(v) {
  var s = String(v === undefined || v === null ? "" : v);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
