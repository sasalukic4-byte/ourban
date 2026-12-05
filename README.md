# OURBAN: pronađi svoj talas u svakom gradu

> „Jedina aplikacija u kojoj ti grad pokazuje neko ko je na tvom talasu, a ti zauzvrat pokažeš svoj grad nekom drugom.“

Platforma za putnike u Srbiji sa dva režima:

- **Go Local:** besplatan susret sa **Ourbanite-om** (lokalcem) koji ti odgovara po interesovanjima, na javnom mestu. Ourbanite je *domaćin iskustva, ne vodič*: druženje, kafa, šetnja kvartom, noćni život.
- **Guided:** katalog tura **Pathmakera** (licenciranih agencija i vodiča), sa plaćanjem u aplikaciji i garancijama koje direktna rezervacija nema.

Uloge su **Wanderer** (turista), **Ourbanite** (lokalac) i **Pathmaker** (agencija ili licencirani vodič).
Prototip za BizKod 9.1, rađen po dokumentu „Koncept proizvoda i MVP“. Nazivi su na jednom mestu: `src/i18n/names.ts`.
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
- Treća sesija sa odvojenim kolačićima: `http://demo.localhost:3000` (ili bilo koje `ime.localhost`).
- `npm run db:extra`: samo dodaje sintetičke podatke (7 dostupnih Ourbanite-a, 20 skrivenih mesta i bar 7 Guided tura po gradu), ništa ne briše. Bezbedno je pokrenuti ga više puta.
- `npm run build`: produkcijski build.

Opciono: `ANTHROPIC_API_KEY` u `.env` uključuje AI (Claude Haiku) za asistenta i za Lični favorit. Bez ključa oba rade sa ugrađenim pravilima.

### Demo nalozi (lozinka za sve: `demo1234`)

| Uloga | Email | Šta pokazuje |
|---|---|---|
| Wanderer | `emma@demo.com` | Beograd, nivo 2, upitnik popunjen, bez City Passa (1 besplatan zahtev), 2 sačuvane ture |
| Wanderer | `tom@demo.com` | Novi Sad, nivo 1, bez upitnika: ceo onboarding (upitnik → travel profil → verifikacija) |
| Wanderer | `sara@demo.com` | Week Pass, 4 sačuvane ture (Lični favorit). Susret sa Jelenom traje upravo sada (Safe Meet, SOS, telefon vidljiv). Jučerašnji susret sa Stefanom čeka njenu ocenu. |
| Ourbanite | `marko@demo.rs` | Founding (proveren video-pozivom), prima „Dokument proveren“ goste, zahtev za 2 osobe čeka odgovor |
| Ourbanite | `jelena@demo.rs` | nivo Ambassador, slobodna ovog vikenda, upitnik čeka moderaciju |
| Ourbanite + Wanderer | `nina@demo.rs` | obe uloge na jednom nalogu: Ourbanite u Novom Sadu, Wanderer u Beogradu (prekidač ispod menija) |
| Ourbanite | `petar@demo.rs`, `vuk@demo.rs` | nivo 1, bez recenzija, sa preporukama poznanika |
| Pathmaker | `bwt@demo.rs` | Belgrade Walking Tours: stvarne ture i cene iz dokumenta, prvih 6 meseci bez provizije |
| Pathmaker | `yugotour@demo.rs` | Yugotour: privatne ture, licenca ističe za 25 dana (upozorenje) |
| Pathmaker | `beogradske@demo.rs` | izmišljena agencija sa rezervacijama za potvrdu i isplatama |
| Pathmaker | `savawalks@demo.rs` | licenca čeka odobrenje admina |
| Admin | `admin@demo.rs` | prijave, ocene sigurnosti ispod 3, licence, skrivena mesta, upitnici, postupak za incident, merila uspeha |

Bez prijave: `/partners` (pregled zbirnog izveštaja) i `/safety` (sva pravila).

Belgrade Walking Tours i Yugotour su prikazani pod pravim imenima sa cenama sa njihovih sajtova (5. 12. 2026), ali **još nisu partneri**: to je demo, a razgovor sa receptivnim agencijama je sledeći korak.

Fotografije gradova na Guided turama (`public/tours`) su slobodno licencirane fotografije sa Wikimedia Commons (CC BY, CC BY-SA, CC0 i javni domen). Autor, licenca i link stoje na stranici svake ture i u `public/tours/credits.json`. Agencije i ture su izmišljene, a znamenitosti su stvarne.

Profilne slike Ourbanite-a (`public/avatars`) su AI-generisana lica ljudi koji ne postoje (StyleGAN, thispersondoesnotexist.com). Služe samo za demo; pravi korisnici postavljaju svoje slike.

**Više strana uživo u istom browseru:** jedna osoba na `http://localhost:3000`, druga na `http://127.0.0.1:3000` (ili u incognito prozoru).
Sesija ide preko kolačića, pa su to odvojene prijave.

Predlog za demo (5 minuta):

1. Emma šalje zahtev Marku.
2. Marko predlaže vreme i Safe Spot kafić. Broj telefona u chatu biva blokiran.
3. Emma potvrđuje termin.
4. Sara: „Sreli smo se“ i SOS, pa ocena Stefana, posle koje se obe ocene objavljuju istovremeno.
5. Sara: Lični favorit među sačuvanim turama, pa rezervacija, a Pathmaker je potvrđuje.
6. City Pass: kalkulator uštede („Pass se isplati već na prvom ručku“).
7. Admin: redovi za proveru i merila uspeha.

## Uloge i tokovi

**Wanderer:**

1. Registracija i SMS kod (u demu: `246810`).
2. Upitnik „ovo ili ono“ (10 kartica).
3. Travel profil u stilu Wrapped: klub, uloga, blizanac, ture za tebe, kartica za deljenje.
4. Provera identiteta (nivo 2), tek pred prvi zahtev.
5. Istraži: Go Local ili Guided.

Go Local:

- Ourbanite-i rangirani po poklapanju, sa svojim kategorijama: „Noć u gradu“, „Kvart kao domaći“, „Gde jedu lokalci“.
- Zahtev za 1-4 osobe (do 6 uz grupni pass), sa porukom od najmanje 2 rečenice.
- Ourbanite predlaže vreme i javno mesto, Wanderer potvrđuje.
- Na susretu Safe Meet, posle susreta obostrane ocene.

Guided:

- Filteri, sortiranje „Preporučeno“, poređenje do 3 ture.
- Sačuvane ture i **Lični favorit**.
- Plaćanje (simulirano). Novac čuvamo do početka ture.
- Besplatno otkazivanje do 24 sata pre početka, **Loš dan** uz City Pass, garancija povraćaja.

**Ourbanite:** panel (nivo, značke, pouzdanost, dostupnost, „slobodan sam ovog vikenda“). Ekran nagrada **počinje razmenom**: ko ugosti goste, dobija prioritet kod Ourbanite-a u gradu u koji putuje. Ispod toga su nagrade koje isporučujemo sami. Popusti agencija dolaze tek na kraju, sa oznakom „u pregovorima“.

Bodovi se dobijaju za:

- održane susrete (najviše 2 dnevno, isti Wanderer samo jednom);
- brz odgovor;
- skrivena mesta (uz automatske provere i moderatora);
- upitnike;
- preporučene ture.

Odbijen unos ne donosi bodove, a 3 odbijena za 30 dana zaključavaju unos sadržaja na 30 dana. Lažan ili plaćen unos znači gubitak svih bodova od sadržaja.

Tu su još razmena (ugosti 2 gosta, pa imaš prioritet kad putuješ), nagrade koje isporučujemo mi, značke, mesečna rang lista i potvrda o angažovanju. Njen QR kod se pravi lokalno i vodi na javnu stranicu `/cert/[kod]`, bez kontakt podataka.

**Pathmaker:**

1. Registracija: broj licence iz APR-a, vrsta (organizator, posrednik ili vodič) i rok važenja. Admin odobrava (nivo 3).
2. Ture i termini, kvalitet oglasa.
3. Rezervacije: potvrda, otkazivanja, prijave problema.
4. Licenca se automatski pauzira kad istekne.
5. U panelu: besplatni mesečni mini-izveštaj sa 3 uvida i simulirane isplate.

**Admin:** sve što zahteva čoveka:

- SOS i neodgovorene provere posle susreta;
- prijave;
- ocene sigurnosti ispod 3;
- licence;
- skrivena mesta (odobri, izmeni, odbij uz razlog, „lažan unos“);
- upitnici;
- pitanja koja je asistent prosledio.

Uz to idu postupak za incident u 5 koraka i merila uspeha.

## Poslovni model u proizvodu

| Ko | Plaća | Dobija |
|---|---|---|
| Wanderer | **City Pass** po putovanju, bez automatske obnove, sa povraćajem u 24h: Weekend 5,99 €, Weekend za dvoje 8,99 €, Weekend za grupu 3-4 14,99 €, Week 12,99 €, Year 39,99 € | besplatno: 1 Go Local zahtev po putovanju, 2 skrivena mesta, 3 događaja. Uz Pass: neograničeno, popusti partnera (smeštaj, restorani, taksi, muzej), Lični favorit, Loš dan, −10% na ture |
| Ourbanite | ništa, i ne naplaćuje susrete | ljude i jezike, prioritet kad putuje, bodove → nivoi i nagrade |
| Pathmaker | proviziju 12-15%, prvih 6 meseci 0% | kupce, garancije koje direktna prodaja nema, oznake, mini-izveštaje |
| Partneri | sponzorisana mesta (uvek označena) i, posle 6 meseci i 1.000+ korisnika, zbirne izveštaje | goste sa City Passom; pravilo iste cene |

Svi brojevi (cene, bodovi, pragovi) su u `src/lib/pass.ts` i `src/lib/rules.ts`.

## Sistem poverenja (`/safety`)

1. **Nivoi verifikacije:** 1 = email i telefon, 2 = identitet. Za nivo 2 postoje tri puta:
   - put A: dokument, selfi i provera da je osoba živa (Didit sandbox, simulirano);
   - put B: video-poziv sa timom, bez biometrije;
   - samo dokument: oznaka „Dokument proveren“.

   Nivo 3 je licenca. Oznaka na profilu glasi „Identitet proveren · mesec godina“.
2. **Kontakt:** chat blokira telefon, email i linkove dok obe strane ne potvrde termin. Telefon se vidi od 2h pre do 24h posle susreta. Chat se zaključava 7 dana posle susreta, osim ako ga obe strane ne ostave otvorenim.
3. **Mesto:** prvi susret samo na javnom mestu sa mape, između 8 i 23h. Dužina nije ograničena, a susret se produžava jednim klikom.
4. **Safe Meet:** obostrano „Sreli smo se“, SOS (192 i osoba od poverenja), provera 30 minuta posle kraja, eskalacija posle 60 minuta.
5. **Ocene:** 4 stavke, rok 7 dana, objavljuju se istovremeno. Sigurnost ispod 3 ide na proveru.
6. **Prijave i blokiranje:** blokiranje je obostrano. Dve nezavisne prijave suspenduju profil do provere.
7. **Pouzdanost:** kasna otkazivanja i nedolasci se beleže. 3 nedolaska za 90 dana znače suspenziju na 30 dana.
8. **Pre prvih recenzija:**
   - Founding Ourbanite-i i video predstavljanje;
   - preporuke poznanika (najviše 3 po osobi);
   - Safe Spot partneri i filter po polu;
   - garancija: besplatan Weekend Pass ako Ourbanite ne dođe.

## Tehničke odluke

| Sloj | Izbor |
|---|---|
| Aplikacija | Next.js 16 (App Router, Server Components, Server Actions), TypeScript |
| Baza | SQLite + Prisma. Za PostgreSQL se menja samo `provider` |
| Stil | Tailwind CSS 4, responzivno za telefon |
| Autentifikacija | bcrypt heš + potpisan JWT u httpOnly kolačiću |
| Validacija | Zod na svakoj serverskoj akciji |
| i18n | sopstveni, tipizirani ključevi (`src/i18n`), srpska množina i crtica posle naziva („Ourbanite-a“) |
| Matchmaking | `src/lib/matching.ts`: 100 · (0,6 · kosinusna sličnost interesovanja + 0,3 · stil + 0,1 · format), posle tvrdih filtera (grad, jezik, datumi, nivo 2, blokade) |
| AI | Claude Haiku preko `fetch` (opciono) za asistenta i Lični favorit, sa ugrađenom rezervom. Pitanja o bezbednosti uvek idu čoveku |

Interni nazivi uloga u bazi (`EXPLORER`, `INSIDER`, `PRO_GUIDE`) su ostali isti. Korisnik svuda vidi Wanderer, Ourbanite i Pathmaker.

## Privatnost

- **Minimizacija:** od provere identiteta čuvamo samo status, datum, ID provere, put (A/B), 18+ i zemlju izdavanja dokumenta. Slika dokumenta se nikad ne čuva.
- **Javno je malo:** ime, avatar, jezici, oznaka verifikacije, značke, ocene. Interesovanja se vide samo kao procenat poklapanja.
- **Partneri** dobijaju isključivo zbirne podatke korisnika koji su dali saglasnost, za grupe od najmanje 20 osoba (`src/lib/insights.ts`). Pun izveštaj se prodaje tek posle 6 meseci i 1.000+ korisnika.
- **AI-ju** ne idu ime, email, telefon ni lokacija, samo pitanje, preferencije i tekst recenzija.
- **Okvir:** ZZPL (Sl. glasnik RS 87/2018) i GDPR.

## Svesna pojednostavljenja

Sve je simulirano i jasno označeno u interfejsu:

- plaćanje i isplate (Stripe test mod u produkciji);
- SMS kod;
- Didit provera i video-poziv;
- poziv na 192;
- obaveštenje osobi od poverenja.

Mapa je šematska i radi bez spoljnog servisa. Za produkciju sledi:

- pravi KYC (Didit);
- Stripe Connect;
- SMS gateway;
- push obaveštenja;
- procena uticaja na zaštitu podataka;
- ugovori sa partnerima.

## Struktura

- `prisma/`: šema i demo podaci.
- `src/lib/`: poslovna pravila (matching, rules, pass, catalog, privacy, insights...) sa testovima.
- `src/i18n/`: nazivi, rečnici i formatiranje.
- `src/app/`: stranice po ulogama i `actions/` (serverske akcije).
