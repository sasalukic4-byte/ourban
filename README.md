# Lokalac: upoznaj grad očima lokalca

Platforma koja turiste povezuje sa proverenim lokalcima (domaćinima) u Beogradu, na osnovu poklapanja interesovanja.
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
| Turista | `emma@demo.com` | upitnik već popunjen, ide direktno na listu lokalaca |
| Turista | `tom@demo.com` | prolazi igru interesovanja od početka |
| Lokalac | `marko@demo.rs` | hrana i kafane |
| Lokalac | `milica@demo.rs` | ima zahtev koji čeka odgovor |
| Lokalac | `nikola@demo.rs` | nije verifikovan (prikaz verifikacije) |

**Demo obe strane uživo:** turista na `http://localhost:3000`, lokalac na `http://127.0.0.1:3000` (ili u incognito prozoru).
Sesija ide preko kolačića, pa su to dve odvojene prijave u istom browseru.

## Glavni tok

1. **Turista** se registruje → igra „ovo ili ono“ (8 pitanja) + jezici.
2. Vidi lokalce sortirane po **% poklapanja**, sa objašnjenjem („Zajedničko vam je: hrana i kafane · opušten tempo“), ocenama i oznakom verifikacije.
3. Na profilu domaćina vidi poređenje interesovanja, ponude i verifikovane ocene → **šalje zahtev** (tura, datum, broj osoba, poruka).
4. **Lokalac** dobija zahtev u panelu, vidi match i svoju zaradu posle provizije → **prihvata** ili odbija. Chat u aplikaciji.
5. Turista **plaća** (simulirano) → tek tada obe strane vide **kontakt** jedna drugoj. **Dogovoreno.**
6. Lokalac označava turu kao održanu (+bodovi) → turista ostavlja **ocenu** (moguća samo posle plaćene i završene ture).

Dodatno: lokalci objavljuju **lokalne tipove** (skrivena mesta) i skupljaju bodove za popuste kod partnera.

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
Objašnjenje navodi dimenzije koje su jake kod obe osobe. Pokriveno testovima (`src/lib/matching.test.ts`).

### Privatnost i bezbednost
- **Minimizacija podataka:** samo ime, email, lozinka (heš), jezici, interesovanja, opciono država i telefon. Bez adrese, datuma rođenja i dokumenata.
- **Kontakt tek posle plaćanja:** telefon i email se prikazuju drugoj strani samo kada je tura plaćena.
- **Maskiranje kontakata u chatu** pre plaćanja (telefoni, emailovi, @nalozi, WhatsApp/Viber…) štiti korisnike od prevara van platforme, a platformu od zaobilaženja provizije. `src/lib/privacy.ts` + testovi.
- **Autorizacija na serveru:** svaka akcija proverava ulogu i učešće u rezervaciji (`getRequestForUser`). Tuđa rezervacija vraća 404, a ne 403, da se ne otkrije ni da postoji.
- **Verifikovane ocene:** ocena je moguća samo za završenu, plaćenu turu, jedna po rezervaciji.
- **Lozinke:** bcrypt; ista poruka za nepostojeći nalog i pogrešnu lozinku.
- **Sesija:** httpOnly, sameSite=lax, secure u produkciji; JWT nosi samo id korisnika.
- Pravni okvir: GDPR / Zakon o zaštiti podataka o ličnosti (RS).

### Svesna pojednostavljenja (i šta bi bilo sledeće)
| Danas | U produkciji |
|---|---|
| Plaćanje simulirano | Stripe Checkout + Stripe Connect (novac se drži do ture, isplata domaćinu minus provizija) |
| Verifikacija identiteta simulirana | KYC servis (npr. Veriff/Onfido); čuvamo samo rezultat, ne dokumenta |
| Chat osvežavanjem na 5 s | WebSocket/SSE |
| Jedan grad (Beograd) | Više gradova: polje `city` već postoji u modelu |
| SQLite | PostgreSQL (jedna linija), deploy na Vercel/Railway |
| Bodovi se samo skupljaju | Iskorišćavanje kod partnera (QR kupon) |

### Skalabilnost
Modularni monolit: matchmaking (`lib/matching`), poslovna pravila (`lib/pricing`), privatnost (`lib/privacy`) i akcije
(`app/actions/*`) su odvojeni i mogu kasnije da postanu zasebni servisi. Upiti su indeksirani po korisniku; lista lokalaca
se učitava jednim upitom (bez N+1). Kada broj lokalaca poraste, match se računa unapred i kešira po paru korisnika.

## Struktura
```
prisma/schema.prisma     model podataka
prisma/seed.ts           demo podaci (Beograd)
src/lib/                 matching, pricing, privacy, auth, upiti
src/app/actions/         serverske akcije (auth, booking, host)
src/app/                 stranice: explore, hosts/[id], requests/[id], host, tips, quiz, profile
```
