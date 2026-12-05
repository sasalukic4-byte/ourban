# Lokalac: upoznaj grad očima lokalca

Platforma koja turistima u više gradova nudi dva načina da upoznaju grad:
**besplatno druženje sa lokalcima** koji im odgovaraju po interesovanjima, ili ture od **turističkih agencija koje smo proverili**.
Prototip za BizKod 9.1.

## Pokretanje (žiri)

Potrebno: **Node.js 20+** (ništa drugo, bez Dockera i bez cloud naloga).

```bash
npm install
npm run setup     # pravi .env, SQLite bazu i demo podatke
npm run dev       # http://localhost:3000
```

Ostale komande: `npm test` (unit testovi), `npm run db:reset` (vraća demo podatke na početak), `npm run build`.

### Demo nalozi (lozinka za sve: `demo1234`)

| Uloga | Email | Napomena |
|---|---|---|
| Turista | `emma@demo.com` | putuje u Beograd, upitnik već popunjen |
| Turista | `tom@demo.com` | putuje u Novi Sad, prolazi igru interesovanja od početka |
| Lokalac | `marko@demo.rs` | Beograd, ima jednu nepopunjenu anketu |
| Lokalac | `milica@demo.rs` | Beograd, ima zahtev koji čeka odgovor |
| Lokalac | `jovana@demo.rs` | Niš, 5 bodova do prvog vaučera |
| Lokalac | `vuk@demo.rs` | Novi Sad, nije verifikovan |

Stranica za partnere (bez prijave): `/partners`.

**Demo obe strane uživo:** turista na `http://localhost:3000`, lokalac na `http://127.0.0.1:3000` (ili u incognito prozoru).
Sesija ide preko kolačića, pa su to dve odvojene prijave u istom browseru.

## Poslovni model u proizvodu

| Ko | Šta dobija | Šta daje |
|---|---|---|
| **Turista** | besplatno: matchmaking sa lokalcima, proverene agencije, lokalni tipovi. **Premium pass**: popusti na taxi, rent-a-car, smeštaj, ostavu za prtljag, lokale | plaća agencijske ture i (opciono) Premium |
| **Lokalac** | **bodove** (potvrđena tura, ankete o gradu, lokalni tipovi) → **vaučeri za putovanja** kod partnerskih agencija | vreme i lokalno znanje; ne naplaćuje turistima |
| **Agencija** | nove kupce, oznaku „proverena“, prodaju vaučera lokalcima | proviziju po rezervaciji (10–12%), vaučere |
| **Ostali partneri** | kupce preko Premium-a; **anonimne zbirne uvide** o gradovima | popuste za Premium, pretplatu za uvide |

Prihodi platforme: provizija agencija · Premium pass · pretplata partnera na zbirne uvide.
Cene Premium-a su radne pretpostavke i menjaju se na jednom mestu: `src/lib/pricing.ts`.

## Glavni tokovi

**Turista:** registracija (bira grad) → igra „ovo ili ono“ → bira **Sa lokalcima** ili **Proverene agencije**.
- *Lokalci:* lista po % poklapanja → profil → besplatan zahtev → lokalac prihvata (kontakt se otključava) → posle ture **turista potvrđuje i ocenjuje** → lokalac dobija bodove.
- *Agencije:* lista proverenih agencija u gradu (licenca, osiguranje, recenzije) → tura → plaćanje (simulirano) → potvrda sa kodom.

**Lokalac:** panel (bodovi, zahtevi, iskustva) · **ankete o gradu** (+30) · **lokalni tipovi** (+15) · **vaučeri** za bodove.

## Tehničke odluke

| Sloj | Izbor | Zašto |
|---|---|---|
| Aplikacija | Next.js 16 (App Router, Server Components, Server Actions), TypeScript | Jedan projekat za frontend i backend; logika i provera prava ostaju na serveru |
| Baza | SQLite + Prisma ORM | Pokretanje bez ikakve instalacije. Prelazak na PostgreSQL je promena jedne linije (`provider`) u `prisma/schema.prisma` |
| Stil | Tailwind CSS 4 | Brz, konzistentan UI, responzivan za telefon |
| Autentifikacija | Sopstvena: bcrypt heš + potpisan JWT (HS256) u httpOnly kolačiću | Malo koda koji može da se pregleda; bez spoljnog servisa |
| Validacija | Zod na svakoj serverskoj akciji | Ne verujemo podacima iz browsera |
| Matchmaking | Sopstveni algoritam (kosinusna sličnost) | Objašnjiv, testiran, besplatan; podaci ne idu nikakvom AI servisu |

### Matchmaking (`src/lib/matching.ts`)
Svaki odgovor u igri dodaje težine na 8 dimenzija (hrana, noćni život, istorija, priroda, umetnost, aktivno, opušten tempo, budžet).
Poklapanje = kosinusna sličnost dva vektora × 100. Bez zajedničkog jezika rezultat se prepolovi.
Objašnjenje navodi dimenzije koje su jake kod obe osobe. Pokriveno testovima.

### Bodovi i zaštita od zloupotrebe
- Bodove za turu dodeljuje **potvrda turiste**, a ne lokalac sam sebi.
- Bodovi se dobijaju za samo jednu turu po paru turista–lokalac (`MAX_REWARDED_TOURS_PER_PAIR`), pa se ne mogu „farmovati“ sa prijateljima.
- Potvrda nije moguća danima pre datuma ture.
- Zamena za vaučer je atomska (uslovno umanjenje stanja u transakciji), pa nema negativnog stanja ni dvostrukog trošenja.

### Privatnost i podaci za partnere
- **Minimizacija:** samo ime, email, lozinka (heš), grad, jezici, interesovanja, opciono država i telefon. Bez adrese, datuma rođenja i dokumenata.
- **Kontakt tek posle prihvatanja;** do tada se telefoni, emailovi i @nalozi u chatu automatski sakrivaju (`src/lib/privacy.ts`).
- **Uvidi za partnere su isključivo zbirni** (`src/lib/insights.ts`):
  - računaju se samo podaci korisnika koji su dali **izričitu saglasnost** (neoznačeno polje pri registraciji, može se povući u profilu);
  - grupa manja od **3 osobe** se ne prikazuje (k-anonimnost);
  - slobodan tekst iz anketa se nikad ne deli;
  - partner nikad ne dobija pojedinačne redove, imena ni kontakte.
- **Autorizacija na serveru:** svaka akcija proverava ulogu i vlasništvo. Tuđi zahtev ili rezervacija vraća 404.
- Pravni okvir: GDPR / Zakon o zaštiti podataka o ličnosti (RS). Prodaja *ličnih* podataka partnerima nije dozvoljena bez posebnog pravnog osnova, zato prodajemo samo anonimne agregate.

### Svesna pojednostavljenja (i šta bi bilo sledeće)
| Danas | U produkciji |
|---|---|
| Plaćanje (agencije, Premium) simulirano | Stripe Checkout + Stripe Connect (agencija dobija iznos minus proviziju) |
| Verifikacija identiteta simulirana | KYC servis (npr. Veriff/Onfido); čuvamo samo rezultat |
| Provera agencija ručno, podaci u seed-u | Partnerski panel za agencije + periodična re-verifikacija licence |
| Chat osvežavanjem na 5 s | WebSocket/SSE |
| Partnerski uvidi kao javna demo stranica | Nalozi partnera, pretplata, izvoz izveštaja |
| SQLite | PostgreSQL (jedna linija), deploy na Vercel/Railway |

## Struktura
```
prisma/schema.prisma     model podataka
prisma/seed.ts           demo podaci (Beograd, Novi Sad, Niš)
src/lib/                 matching, pricing (poslovna pravila), privacy, insights, surveys, cities, auth
src/app/actions/         serverske akcije (auth, booking, host)
src/app/                 explore, explore/locals, agencies, bookings, hosts, requests, host, rewards, surveys, tips, premium, partners
```
