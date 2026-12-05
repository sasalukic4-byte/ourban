# Lokalac: pronađi svoj talas u svakom gradu

Platforma za putnike u Srbiji sa dva režima:

- **Go Local:** besplatan susret sa **Insiderom** (lokalcem) koji ti odgovara po interesovanjima, na javnom mestu.
- **Guided:** katalog tura **licenciranih vodiča i agencija** (**Pro Guide**), sa plaćanjem u aplikaciji.

Prototip za BizKod 9.1, rađen po dokumentu „Koncept proizvoda i MVP“. Radni nazivi su na jednom mestu: `src/i18n/names.ts`.
Interfejs je na srpskom i engleskom (dugme u zaglavlju).

## Pokretanje

Potrebno: **Node.js 20+**. Bez Dockera i bez cloud naloga.

```bash
npm install
npm run setup     # pravi .env, SQLite bazu i demo podatke
npm run dev       # http://localhost:3000
```

Ostale komande:

- `npm test`: unit testovi.
- `npm run db:reset`: briše bazu i vraća demo podatke na početak.
- `npm run build`: produkcijski build.

Opciono: `ANTHROPIC_API_KEY` u `.env` uključuje AI asistenta (Claude Haiku). Bez ključa asistent odgovara iz ugrađenih čestih pitanja.

### Demo nalozi (lozinka za sve: `demo1234`)

| Uloga | Email | Šta pokazuje |
|---|---|---|
| Explorer | `emma@demo.com` | Beograd, nivo 2, upitnik popunjen, bez City Passa (1 besplatan zahtev) |
| Explorer | `tom@demo.com` | Novi Sad, nivo 1, bez upitnika: ceo onboarding (upitnik → travel profil → verifikacija) |
| Explorer | `sara@demo.com` | Week Pass. Susret sa Jelenom traje upravo sada (Safe Meet, SOS, telefon vidljiv). Jučerašnji susret sa Stefanom čeka njenu ocenu. |
| Insider | `marko@demo.rs` | Beograd, Founding Insider, ima zahtev koji čeka odgovor |
| Insider | `jelena@demo.rs` | Beograd, nivo Ambassador, upitnik čeka moderaciju |
| Insider | `petar@demo.rs`, `vuk@demo.rs` | nivo 1: profil sakriven dok ne završe proveru identiteta |
| Pro Guide | `beogradske@demo.rs` | agencija sa turama, rezervacije za potvrdu, isplate |
| Pro Guide | `savawalks@demo.rs` | licenca čeka odobrenje admina |
| Admin | `admin@demo.rs` | prijave, ocene sigurnosti ispod 3, licence, skrivena mesta, upitnici, merila uspeha |

Bez prijave: `/partners` (zbirni izveštaj) i `/safety` (sva pravila).

**Obe strane uživo u istom browseru:** jedna osoba na `http://localhost:3000`, druga na `http://127.0.0.1:3000` (ili u incognito prozoru).
Sesija ide preko kolačića, pa su to dve odvojene prijave.

Predlog za demo (5 minuta):

1. Emma šalje zahtev Marku.
2. Marko predlaže vreme i Safe Spot kafić. Pokušaj da pošalje broj telefona u chatu biva blokiran.
3. Emma potvrđuje termin.
4. Sara: „Sreli smo se“ i SOS, pa ocena Stefana, posle koje se obe ocene objavljuju istovremeno.
5. Sara rezerviše Guided turu, a `beogradske@` je potvrđuje.
6. Admin: redovi za proveru i merila uspeha.

## Uloge i tokovi

**Explorer (putnik):** registracija → verifikacija (SMS kod u demu: `246810`) → upitnik „ovo ili ono“ (10 kartica) → travel profil (klub, uloga, kartica za deljenje) → Istraži.

- *Go Local:* Insideri rangirani po poklapanju → zahtev sa porukom od najmanje 2 rečenice (traži nivo 2) → Insider predlaže vreme i javno mesto → potvrda → Safe Meet → obostrane ocene.
- *Guided:* filteri (datum, cena, trajanje, kategorija, jezik), sortiranje „Preporučeno“, poređenje do 3 ture, plaćanje (simulirano), Pro Guide potvrđuje.

**Insider (lokalac):** panel (nivo, značke, pouzdanost, dostupnost). Bodovi se dobijaju za:

- održane susrete;
- brz odgovor;
- skrivena mesta;
- upitnike o gradu;
- preporučene ture.

Bodovi se menjaju za vaučere partner agencija. Tu su još mesečna rang lista po gradu i kvartu i potvrda o angažovanju.

**Pro Guide:** registracija sa licencom (admin odobrava, nivo 3) → ture i termini → rezervacije (potvrdi/odbij) → simulirane isplate.

**Admin:** sve što zahteva čoveka:

- SOS i neodgovorene provere posle susreta;
- prijave;
- ocene sigurnosti ispod 3;
- licence;
- skrivena mesta;
- upitnici;
- pitanja koja je asistent prosledio.

Na posebnoj stranici su merila uspeha.

## Poslovni model u proizvodu

| Ko | Plaća | Dobija |
|---|---|---|
| Explorer | **City Pass** (Weekend 5,99 €, Week 12,99 €, Year 39,99 €) i Guided ture | besplatno: 1 Go Local zahtev po putovanju, 2 skrivena mesta, 3 događaja. Uz Pass: neograničeno, popusti partnera, −10% na ture |
| Insider | ništa, i ne naplaćuje susrete | bodove → nivoi i vaučeri za putovanja |
| Pro Guide | proviziju po rezervaciji | kupce, oznake „Brz odgovor“ i „Najbolje ocenjeno“, preporuke Insidera |
| Partneri | sponzorisana mesta (uvek označena) i zbirne uvide | kupce sa City Passom, anonimnu statistiku |

Svi brojevi (cene, bodovi, pragovi) su u `src/lib/pass.ts` i `src/lib/rules.ts`.

## Sistem poverenja (`/safety`)

1. **Nivoi verifikacije:** 1 = email i telefon, 2 = dokument i selfi (simulirano, uz ekran za izričit pristanak), 3 = licenca.
2. **Kontakt:** chat blokira telefon, email i linkove dok obe strane ne potvrde termin. Telefon se vidi od 2h pre do 24h posle susreta.
3. **Mesto:** prvi susret samo na javnom mestu sa mape, između 8 i 23h. Safe Spot partneri su označeni.
4. **Safe Meet:** obostrano „Sreli smo se“, SOS (192 i osoba od poverenja), provera 30 minuta posle kraja, eskalacija posle 60 minuta.
5. **Ocene:** 4 stavke, rok 7 dana, objavljuju se istovremeno. Sigurnost ispod 3 ide na proveru.
6. **Prijave i blokiranje:** blokiranje je obostrano. Dve nezavisne prijave suspenduju profil do provere.
7. **Pouzdanost:** kasna otkazivanja i nedolasci se beleže. 3 nedolaska za 90 dana znače suspenziju na 30 dana.

## Tehničke odluke

| Sloj | Izbor |
|---|---|
| Aplikacija | Next.js 16 (App Router, Server Components, Server Actions), TypeScript |
| Baza | SQLite + Prisma. Za PostgreSQL se menja samo `provider` |
| Stil | Tailwind CSS 4, responzivno za telefon |
| Autentifikacija | bcrypt heš + potpisan JWT u httpOnly kolačiću |
| Validacija | Zod na svakoj serverskoj akciji |
| i18n | sopstveni, tipizirani ključevi (`src/i18n`), srpska množina |
| Matchmaking | `src/lib/matching.ts`: 100 · (0,6 · kosinusna sličnost interesovanja + 0,3 · stil + 0,1 · format), posle tvrdih filtera (grad, jezik, datumi, nivo 2, blokade) |
| AI asistent | Claude Haiku preko `fetch` (opciono), sa FAQ rezervom. Pitanja o bezbednosti uvek idu čoveku |

## Privatnost

- **Minimizacija:** bez adrese, datuma rođenja i slike dokumenta. Od provere identiteta čuvamo samo status, datum i ID.
- **Javno je malo:** ime, avatar, jezici, nivo, značke, ocene. Interesovanja se vide samo kao procenat poklapanja.
- **Partneri** dobijaju isključivo zbirne podatke korisnika koji su dali saglasnost, za grupe od najmanje 20 osoba (`src/lib/insights.ts`).
- **AI asistentu** ne idu ime, email, telefon ni lokacija. Kontakti u pitanju se maskiraju.
- **Okvir:** ZZPL (Sl. glasnik RS 87/2018) i GDPR.

## Svesna pojednostavljenja

Sve je simulirano i jasno označeno u interfejsu:

- plaćanje i isplate;
- SMS kod;
- provera identiteta;
- poziv na 192;
- obaveštenje osobi od poverenja.

Mapa je šematska i radi bez spoljnog servisa. Za produkciju sledi:

- pravi KYC provajder;
- Stripe Connect;
- SMS gateway;
- push obaveštenja;
- procena uticaja na zaštitu podataka.

## Struktura

- `prisma/`: šema i demo podaci.
- `src/lib/`: poslovna pravila (matching, rules, pass, catalog, privacy, insights) sa testovima.
- `src/i18n/`: nazivi, rečnici i formatiranje.
- `src/app/`: stranice po ulogama i `actions/` (serverske akcije).
