# NEXORA Online Obrazac za validaciju klijenata v3

Statički frontend (HTML/CSS/JS) + Google Apps Script + privatna Google tablica.

## Datoteke
| Datoteka | Namjena |
|---|---|
| `index.html` | Obrazac u 6 koraka |
| `styles.css` | NEXORA tamni dizajn, mobitel i desktop |
| `app.js` | Logika: koraci, provjere, nacrt u pregledniku, slanje, potvrda/greška |
| `config.js` | `API_URL` — URL Google Apps Script Web Appa (`/exec`) |
| `Code.gs` | Apps Script: upis u tablicu, e-mail obavijest, odgovor `{ ok: true, id }` |

## Koraci obrasca
1. **Poslovanje** — naziv, pravni oblik, djelatnost, opis, pitanja po djelatnosti
2. **Stranica** — tržište (RH / druga članica EU / izvan EU), tip kupaca (B2C / B2B / oboje), vrsta stranice (informativna / rezervacije i termini / webshop), postojeća stranica, domena i logotip
3. **Obvezni cjenik** — tablica (naziv, maloprodajna cijena EUR, posebni oblik prodaje DA/NE, bazna cijena) ili zalijepljeni tekst; preskok samo za isključivo B2B
4. **Zakonski podaci** — OIB, sjedište, registar, podaci za d.o.o./j.d.o.o., e-mail za prigovore, javni kontakt; za webshop dodatno opći uvjeti, povrat 14 dana, dostava, plaćanje, jedinične cijene
5. **Funkcije i stil** — integracije i vizuali filtrirani po djelatnosti, kolačići (zadano samo nužni), recenzije, stil, fotografije, rok
6. **Kontakt i slanje** — kontakt osoba, e-mail, telefon, sažetak, GDPR privola, potvrda točnosti, „Pošalji validaciju“

## Spajanje baze (radi vlasnik Google računa)
1. Tablica **NEXORA – Baza validacija klijenata**: `1vU_176FM2UTOv6ULID8772Vzjp2ISy_c44cxRyArnAQ`
2. U tablici: Proširenja → Apps Script → zalijepiti `Code.gs` → spremiti.
3. Implementiraj → Nova implementacija → Web-aplikacija → Pokreni kao: **Ja**; Pristup: **Svatko**.
4. Kopirati URL koji završava s `/exec` i upisati ga u `config.js` kao `API_URL`, zatim objaviti izmjenu.

Dok je `API_URL` prazan, obrazac iskreno javlja „Validacija NIJE poslana“ i nudi „Kopiraj sažetak“. Nacrt ostaje spremljen u pregledniku.

## Lokalna provjera
```
python3 -m http.server 8765
node --check app.js
```
