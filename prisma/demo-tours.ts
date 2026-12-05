/**
 * Extra Guided tours so every city has at least 7, and real city photos instead of emoji.
 * Photos are freely licensed pictures from Wikimedia Commons in public/tours (credits: public/tours/credits.json,
 * shown on each tour page). Agencies and tours are fictional; landmarks are real.
 *
 * addExtraTours() is idempotent: it skips agencies whose owner email exists and tours whose (city, title) exists,
 * and gives seeded tours that still show emoji their city photos. Nothing is deleted.
 */
import type { PrismaClient } from "@prisma/client";
import type { Interests } from "../src/lib/matching";
import { at } from "./seed-helpers";

/** "/tours/<city>-<n>.jpg" for each index. */
const img = (city: string, ...n: number[]) => n.map((i) => `/tours/${city}-${i}.jpg`).join(",");

// Photo index per city (see public/tours/credits.json for what each shows):
// beograd 1 Kalemegdan, 2 Skadarlija, 3 Gardoš, 4 Hram Svetog Save, 5 Knez Mihailova, 6 Ada, 7 Avala, 8 Golubac, 9 Geneks, 10 Sava i Dunav
// novi-sad 1 sat na Petrovaradinu, 2 Trg slobode, 3 Zmaj Jovina, 4 Sremski Karlovci, 5 fruškogorski manastir, 6 most na Dunavu, 7 Dunavski park, 8 Štrand
// nis 1 tvrđava, 2 Ćele kula, 3 Medijana, 4 Sićevačka klisura, 5 Kazandžijsko sokače, 6 Trg kralja Milana, 7 Soko Banja
// kragujevac 1 pejzaž Šumadije, 2 Šumarice (Prekinuti let), 3 Saborna crkva, 5 Oplenac, 7 Gružansko jezero (no free photos of 4 and 6)
// subotica 1 Gradska kuća, 2 Rajhlova palata, 3 Sinagoga, 4 Palićko jezero, 5 Vodotoranj na Paliću, 6 Korzo, 7 Franjevačka crkva

/** Seeded tours (prisma/seed.ts) get photos of their city in place of emoji. */
export const SEEDED_TOUR_PHOTOS: Record<string, string> = {
  "Kalemegdan i Knez Mihailova": img("beograd", 1, 5, 10),
  "Communist Tour": img("beograd", 9, 10),
  "Underground Secrets of Belgrade": img("beograd", 1, 3),
  "Pannonian Fairy Tale (Novi Sad i Fruška gora)": img("novi-sad", 1, 4, 5),
  "Rise & Fall of a Nation": img("beograd", 9, 4),
  "Grand Yugotour": img("beograd", 7, 9, 1),
  "Celodnevni izlet na Đerdap": img("beograd", 8, 10),
  "Fruška gora: vino i manastiri (2 dana)": img("novi-sad", 5, 4),
  "Novi Sad u jednom danu": img("novi-sad", 1, 2, 3),
  "Sremski Karlovci i degustacija bermeta": img("novi-sad", 4, 5),
  "Rimski Niš: Medijana i tvrđava": img("nis", 3, 1, 2),
  "Zemun i Gardoš": img("beograd", 3, 10),
};

/** Fallback for any other seeded tour still showing emoji: two photos of its city. */
const CITY_FALLBACK: Record<string, string> = {
  Beograd: img("beograd", 5, 1),
  "Novi Sad": img("novi-sad", 2, 1),
  Niš: img("nis", 6, 1),
  Kragujevac: img("kragujevac", 1, 3),
  Subotica: img("subotica", 1, 6),
};

type TourSeed = {
  title: string;
  description: string;
  descriptionEn: string;
  category: string;
  tags: Partial<Interests>;
  durationMinutes: number;
  price: number;
  maxGroup: number;
  languages: string;
  photos: string;
  rating: number;
  reviewCount: number;
  slotHours: number[];
  /** Only on these weekdays (0 = Sunday) */
  weekdays?: number[];
};

type AgencySeed = {
  owner: string;
  ownerName: string;
  name: string;
  city: string;
  logo: string;
  licenseNo: string;
  licenseKind: "ORGANIZER" | "INTERMEDIARY" | "GUIDE";
  avgResponseMin: number;
  description: string;
  phone?: string;
  website?: string;
  instagram?: string;
  tours: TourSeed[];
};

export const EXTRA_AGENCIES: AgencySeed[] = [
  // ---- Novi Sad (+5, total 7) ----
  {
    owner: "dunavskitalas@demo.rs", ownerName: "Dunavski talas", name: "Dunavski talas", city: "Novi Sad", logo: "🌊",
    licenseNo: "OTP 112/2025", licenseKind: "ORGANIZER", avgResponseMin: 40, phone: "+381 21 000 5151", website: "dunavskitalas.example",
    description: "Mala novosadska agencija: šetnje kroz staro jezgro, Dunav i izleti na Frušku goru.",
    tours: [
      {
        title: "Stari Novi Sad: od Zmaj Jovine do Dunavskog parka", category: "history", tags: { history: 3, art: 2, food: 1 },
        durationMinutes: 120, price: 12, maxGroup: 15, languages: "sr,en,de", photos: img("novi-sad", 3, 2, 7), rating: 4.7, reviewCount: 64, slotHours: [10, 17],
        description: "Šetnja sa licenciranim vodičem kroz najstariji deo grada: Zmaj Jovina, Katolička porta, Trg slobode i Dunavski park. Priče o Matici srpskoj i gradu koji je nastao preko puta tvrđave.",
        descriptionEn: "A licensed guide takes you through the oldest part of town: Zmaj Jovina, the Catholic churchyard, Liberty Square and Danube Park.",
      },
      {
        title: "Petrovaradin noću: podzemni hodnici i pogled sa sata", category: "hidden", tags: { hidden: 3, history: 2, nightlife: 1 },
        durationMinutes: 150, price: 22, maxGroup: 12, languages: "sr,en", photos: img("novi-sad", 1, 6), rating: 4.8, reviewCount: 41, slotHours: [19], weekdays: [4, 5, 6],
        description: "Večernji obilazak tvrđave sa lampama: deo podzemnih vojnih galerija, priča o satu koji ide unazad i pogled na osvetljen grad sa bedema.",
        descriptionEn: "Evening fortress tour with lamps: part of the underground military galleries, the 'backwards' clock and the city lights from the walls.",
      },
      {
        title: "Biciklom uz Dunav do Ribarca", category: "nature", tags: { nature: 3, sport: 2, food: 1 },
        durationMinutes: 180, price: 25, maxGroup: 10, languages: "sr,en", photos: img("novi-sad", 8, 6, 7), rating: 4.6, reviewCount: 23, slotHours: [9],
        description: "Laka vožnja kejom, preko mosta do Štranda i dalje do Ribarca, sa pauzom za riblju čorbu na vodi. Bicikl i kaciga su uključeni.",
        descriptionEn: "Easy ride along the quay to Štrand and on to Ribarac, with a fish soup stop on the water. Bike and helmet included.",
      },
      {
        title: "Fruškogorski manastiri za pola dana", category: "history", tags: { history: 3, nature: 2, art: 1 },
        durationMinutes: 270, price: 39, maxGroup: 8, languages: "sr,en,ru", photos: img("novi-sad", 5, 4), rating: 4.9, reviewCount: 37, slotHours: [9], weekdays: [0, 3, 6],
        description: "Kombijem do tri manastira Fruške gore, sa vodičem koji objašnjava freske i istoriju Srema. Prevoz od centra Novog Sada je uključen.",
        descriptionEn: "By minivan to three Fruška Gora monasteries with a guide explaining the frescoes and the history of Srem. Pick-up in the centre included.",
      },
      {
        title: "Ukusi Vojvodine: pijaca, salaš i vino", category: "food", tags: { food: 3, shopping: 1, nature: 1 },
        durationMinutes: 300, price: 49, maxGroup: 10, languages: "sr,en,de", photos: img("novi-sad", 2, 4, 5), rating: 4.7, reviewCount: 52, slotHours: [11], weekdays: [5, 6],
        description: "Jutro na Ribljoj pijaci, ručak na salašu (perkelt, štrudla sa makom) i degustacija fruškogorskih vina. Sve degustacije su uključene.",
        descriptionEn: "Morning at the market, lunch on a farmstead and a Fruška Gora wine tasting. All tastings included.",
      },
    ],
  },
  // ---- Niš (+6, total 7) ----
  {
    owner: "juznivetar@demo.rs", ownerName: "Južni vetar", name: "Južni vetar Travel", city: "Niš", logo: "🌶️",
    licenseNo: "OTP 091/2025", licenseKind: "ORGANIZER", avgResponseMin: 60, phone: "+381 18 000 6161", website: "juznivetar.example",
    description: "Niš i jug Srbije: hrana, istorija i priroda, uvek sa licenciranim vodičem iz Niša.",
    tours: [
      {
        title: "Niš za početnike: tvrđava, Kazandžijsko i Trg kralja Milana", category: "history", tags: { history: 3, food: 1, shopping: 1 },
        durationMinutes: 120, price: 10, maxGroup: 15, languages: "sr,en", photos: img("nis", 1, 5, 6), rating: 4.6, reviewCount: 48, slotHours: [10, 17],
        description: "Kratka šetnja za prvi dan: Stambol kapija, hamam u tvrđavi, Kazandžijsko sokače i glavni trg. Završava se kafom na Nišavi.",
        descriptionEn: "A short first-day walk: Stambol gate, the fortress hamam, the old craftsmen's street and the main square.",
      },
      {
        title: "Ćele kula i Čegar: priča o 1809.", category: "history", tags: { history: 3, hidden: 1 },
        durationMinutes: 150, price: 15, maxGroup: 15, languages: "sr,en,tr", photos: img("nis", 2, 1), rating: 4.5, reviewCount: 29, slotHours: [11], weekdays: [1, 3, 5, 0],
        description: "Ozbiljna tura o Prvom srpskom ustanku: Ćele kula, spomenik na Čegru i priča o Stevanu Sinđeliću. Ulaznice uključene.",
        descriptionEn: "A serious tour about the First Serbian Uprising: Skull Tower, the Čegar memorial and the story of Stevan Sinđelić. Tickets included.",
      },
      {
        title: "Burek, pljeskavica i kafana: Niš kroz hranu", category: "food", tags: { food: 3, nightlife: 1 },
        durationMinutes: 180, price: 28, maxGroup: 10, languages: "sr,en", photos: img("nis", 5, 6), rating: 4.9, reviewCount: 71, slotHours: [12, 18],
        description: "Pet degustacija u lokalima koje biraju Nišlije: jutarnji burek, pljeskavica, ajvar, rakija i kafana sa živom muzikom za kraj.",
        descriptionEn: "Five tastings at places locals choose: morning burek, pljeskavica, ajvar, rakija and a live-music kafana to finish.",
      },
      {
        title: "Sićevačka klisura: pešačenje i vidikovci", category: "nature", tags: { nature: 3, sport: 2 },
        durationMinutes: 300, price: 35, maxGroup: 12, languages: "sr,en", photos: img("nis", 4), rating: 4.8, reviewCount: 33, slotHours: [8], weekdays: [6, 0],
        description: "Srednje lako pešačenje do vidikovca nad Nišavom, sa pauzom u selu Ostrovica. Prevoz iz Niša i lokalni vodič uključeni.",
        descriptionEn: "A moderate hike to a viewpoint above the Nišava gorge, with a break in a village. Transport from Niš and a local guide included.",
      },
      {
        title: "Medijana: Konstantinova vila", category: "art", tags: { history: 3, art: 2 },
        durationMinutes: 90, price: 9, maxGroup: 20, languages: "sr,en,it", photos: img("nis", 3), rating: 4.4, reviewCount: 19, slotHours: [10, 15],
        description: "Arheološki park sa mozaicima carske vile i pričom o rođenju cara Konstantina. Dobra tura i za porodice.",
        descriptionEn: "Archaeological park with the imperial villa mosaics and the story of Emperor Constantine. Good for families.",
      },
      {
        title: "Soko Banja i Sokograd (ceo dan)", category: "nature", tags: { nature: 3, history: 1, food: 1 },
        durationMinutes: 600, price: 45, maxGroup: 16, languages: "sr,en", photos: img("nis", 7), rating: 4.6, reviewCount: 26, slotHours: [8], weekdays: [6],
        description: "Izlet u banju: šetnja do tvrđave Sokograd, Moravica i ručak sa jagnjetinom. Polazak iz centra Niša.",
        descriptionEn: "Day trip to the spa town: walk to Sokograd fortress, the Moravica river and a lamb lunch. Departure from central Niš.",
      },
    ],
  },
  // ---- Kragujevac (+7) ----
  {
    owner: "sumadijatrails@demo.rs", ownerName: "Šumadija Trails", name: "Šumadija Trails", city: "Kragujevac", logo: "🌳",
    licenseNo: "OTP 140/2025", licenseKind: "ORGANIZER", avgResponseMin: 55, phone: "+381 34 000 7171", website: "sumadijatrails.example",
    description: "Kragujevac, prva prestonica moderne Srbije, i izleti po Šumadiji.",
    tours: [
      {
        title: "Prva prestonica: Miloševa rezidencija i Saborna crkva", category: "history", tags: { history: 3, art: 1 },
        durationMinutes: 120, price: 10, maxGroup: 15, languages: "sr,en,de", photos: img("kragujevac", 3, 1), rating: 4.6, reviewCount: 31, slotHours: [10, 16],
        description: "Kneževa rezidencija, Amidžin konak, Saborna crkva i prvi gimnazijski i pozorišni dani Srbije, sve u krugu od pola kilometra.",
        descriptionEn: "Prince Miloš's residence, Amidža's lodge and the Cathedral church: where modern Serbia began.",
      },
      {
        title: "Šumarice: spomen-park i muzej 21. oktobar", category: "history", tags: { history: 3, nature: 1 },
        durationMinutes: 150, price: 12, maxGroup: 20, languages: "sr,en,it", photos: img("kragujevac", 2), rating: 4.8, reviewCount: 44, slotHours: [11], weekdays: [1, 3, 5, 6],
        description: "Mirna tura kroz spomen-park sa licenciranim vodičem: spomenici, priča o oktobru 1941. i muzej. Ulaznica uključena.",
        descriptionEn: "A quiet walk through the memorial park with a licensed guide: monuments, the story of October 1941 and the museum. Ticket included.",
      },
      {
        title: "Oplenac i Topola (pola dana)", category: "art", tags: { history: 2, art: 3, nature: 1 },
        durationMinutes: 270, price: 32, maxGroup: 12, languages: "sr,en", photos: img("kragujevac", 5), rating: 4.9, reviewCount: 38, slotHours: [9], weekdays: [0, 2, 6],
        description: "Crkva Svetog Đorđa na Oplencu sa mozaicima od 40 miliona kockica, Karađorđev grad i degustacija vina u Topoli. Prevoz uključen.",
        descriptionEn: "St George's church at Oplenac with its huge mosaics, Karađorđe's town and a wine tasting in Topola. Transport included.",
      },
      {
        title: "Gružansko jezero: kajak i piknik", category: "sport", tags: { sport: 3, nature: 3 },
        durationMinutes: 300, price: 38, maxGroup: 10, languages: "sr,en", photos: img("kragujevac", 7), rating: 4.5, reviewCount: 14, slotHours: [9], weekdays: [6, 0],
        description: "Veslanje po mirnom jezeru za početnike, piknik sa domaćim proizvodima i povratak pred zalazak. Oprema i prevoz uključeni.",
        descriptionEn: "Beginner kayaking on a calm lake, a picnic with local produce and back before sunset. Gear and transport included.",
      },
    ],
  },
  {
    owner: "arsenalwalks@demo.rs", ownerName: "Arsenal Walks", name: "Arsenal Walks (licencirani vodič)", city: "Kragujevac", logo: "⚙️",
    licenseNo: "LV 4120/2025", licenseKind: "GUIDE", avgResponseMin: 90, instagram: "@arsenalwalks.demo",
    description: "Samostalni licencirani vodič: industrijsko nasleđe, umetnost i noćni Kragujevac.",
    tours: [
      {
        title: "Knežev arsenal i Stara livnica", category: "hidden", tags: { hidden: 3, history: 2, art: 1 },
        durationMinutes: 120, price: 14, maxGroup: 12, languages: "sr,en", photos: img("kragujevac", 1, 3), rating: 4.7, reviewCount: 22, slotHours: [15], weekdays: [2, 4, 6],
        description: "Kroz kompleks gde je Srbija livila prve topove: zgrade arsenala, Stara livnica i priča o fabrici koja je oblikovala grad.",
        descriptionEn: "Through the complex where Serbia cast its first cannons: the arsenal buildings, the Old Foundry and the factory that shaped the city.",
      },
      {
        title: "Studentski Kragujevac posle mraka", category: "nightlife", tags: { nightlife: 3, food: 1 },
        durationMinutes: 180, price: 18, maxGroup: 10, languages: "sr,en", photos: img("kragujevac", 1), rating: 4.4, reviewCount: 12, slotHours: [21], weekdays: [4, 5, 6],
        description: "Tri mesta koja biraju studenti: craft pivo, bar sa živom svirkom i kasna pljeskavica. Prvo piće je uključeno.",
        descriptionEn: "Three places students pick: craft beer, a live-music bar and a late pljeskavica. First drink included.",
      },
      {
        title: "Kragujevac kroz murale i galerije", category: "art", tags: { art: 3, hidden: 1, shopping: 1 },
        durationMinutes: 120, price: 12, maxGroup: 12, languages: "sr,en,fr", photos: img("kragujevac", 3, 1), rating: 4.5, reviewCount: 9, slotHours: [11],
        description: "Murali u centru, Narodni muzej i mala galerija lokalnih umetnika. Kraća šetnja, dobra za kišne dane.",
        descriptionEn: "Murals in the centre, the National Museum and a small gallery of local artists. A short walk, good for rainy days.",
      },
    ],
  },
  // ---- Subotica (+7) ----
  {
    owner: "secesija@demo.rs", ownerName: "Secesija Tours", name: "Secesija Tours", city: "Subotica", logo: "🏛️",
    licenseNo: "OTP 133/2025", licenseKind: "ORGANIZER", avgResponseMin: 45, phone: "+381 24 000 8181", website: "secesijatours.example",
    description: "Subotica i Palić: secesija, multikulturalna istorija i vojvođanska kuhinja, na srpskom, engleskom i mađarskom.",
    tours: [
      {
        title: "Secesija Subotice: Gradska kuća i Rajhlova palata", category: "art", tags: { art: 3, history: 2 },
        durationMinutes: 120, price: 12, maxGroup: 15, languages: "sr,en,de", photos: img("subotica", 1, 2, 6), rating: 4.8, reviewCount: 57, slotHours: [10, 15],
        description: "Najlepša secesija u regionu: Gradska kuća sa vitražima, Rajhlova palata i Korzo. Uključen uspon na kulu Gradske kuće kad je otvorena.",
        descriptionEn: "The finest Art Nouveau in the region: the City Hall with its stained glass, Raichle Palace and the Korzo.",
      },
      {
        title: "Sinagoga i multikulturna Subotica", category: "history", tags: { history: 3, art: 2 },
        durationMinutes: 120, price: 14, maxGroup: 15, languages: "sr,en,it", photos: img("subotica", 3, 7), rating: 4.7, reviewCount: 28, slotHours: [11], weekdays: [2, 4, 0],
        description: "Obnovljena sinagoga, Franjevačka crkva i priča o gradu u kom se vekovima govorilo više jezika. Ulaznica za sinagogu uključena.",
        descriptionEn: "The restored synagogue, the Franciscan church and a city where many languages have lived together. Synagogue ticket included.",
      },
      {
        title: "Ukusi Subotice: od pijace do salaša", category: "food", tags: { food: 3, shopping: 1 },
        durationMinutes: 240, price: 39, maxGroup: 10, languages: "sr,en,de", photos: img("subotica", 6, 4), rating: 4.9, reviewCount: 35, slotHours: [10], weekdays: [5, 6],
        description: "Buvlja i zelena pijaca, kafana sa mađarskom kuhinjom (riblji paprikaš) i desert na salašu kod Palića.",
        descriptionEn: "The markets, a kafana with Hungarian dishes (fish paprikash) and dessert on a farmstead near Palić.",
      },
      {
        title: "Subotica u sumrak: Korzo i vinski bar", category: "nightlife", tags: { nightlife: 2, art: 1, food: 2 },
        durationMinutes: 150, price: 20, maxGroup: 12, languages: "sr,en", photos: img("subotica", 6, 1), rating: 4.5, reviewCount: 11, slotHours: [19], weekdays: [4, 5, 6],
        description: "Osvetljena secesija, šetnja Korzom i degustacija vina sa Peščare u malom vinskom baru.",
        descriptionEn: "Art Nouveau under the evening lights, a Korzo stroll and a sandy-soil wine tasting in a small wine bar.",
      },
    ],
  },
  {
    owner: "palicbike@demo.rs", ownerName: "Palić Bike & Boat", name: "Palić Bike & Boat", city: "Subotica", logo: "🚲",
    licenseNo: "OTP 150/2025", licenseKind: "INTERMEDIARY", avgResponseMin: 75, phone: "+381 24 000 9191",
    description: "Biciklističke i vodene ture oko Palića i Ludaškog jezera.",
    tours: [
      {
        title: "Biciklom od Subotice do Palića", category: "sport", tags: { sport: 3, nature: 2, art: 1 },
        durationMinutes: 180, price: 22, maxGroup: 12, languages: "sr,en,de", photos: img("subotica", 4, 5), rating: 4.7, reviewCount: 30, slotHours: [9, 15],
        description: "Ravna staza od centra do Palića (8 km), Vodotoranj, Velika terasa i secesijske vile uz jezero. Bicikl uključen.",
        descriptionEn: "Flat route from the centre to Palić (8 km), the Water Tower, the Grand Terrace and lakeside villas. Bike included.",
      },
      {
        title: "Palić: šetnja i vožnja čamcem", category: "nature", tags: { nature: 3, art: 1 },
        durationMinutes: 120, price: 16, maxGroup: 14, languages: "sr,en", photos: img("subotica", 5, 4), rating: 4.6, reviewCount: 21, slotHours: [11, 16],
        description: "Laka šetnja parkom, Ženski štrand i vožnja čamcem po jezeru. Dobra tura za porodice.",
        descriptionEn: "An easy park walk, the old women's beach and a boat ride on the lake. Good for families.",
      },
      {
        title: "Ludaško jezero: ptice u zoru", category: "nature", tags: { nature: 3, hidden: 2 },
        durationMinutes: 210, price: 28, maxGroup: 8, languages: "sr,en", photos: img("subotica", 4), rating: 4.9, reviewCount: 8, slotHours: [6], weekdays: [6, 0],
        description: "Rani polazak do specijalnog rezervata prirode, dvogled i vodič ornitolog. Topao čaj i doručak na kraju.",
        descriptionEn: "Early start to the nature reserve with binoculars and a birdwatching guide. Hot tea and breakfast to finish.",
      },
    ],
  },
];

type Db = PrismaClient;

export async function addExtraTours(db: Db, passwordHash: string) {
  let agenciesAdded = 0;
  let toursAdded = 0;

  for (const a of EXTRA_AGENCIES) {
    let agency = await db.agency.findFirst({ where: { owner: { email: a.owner } }, select: { id: true } });
    if (!agency) {
      const owner = await db.user.create({
        data: { email: a.owner, name: a.ownerName, role: "PRO_GUIDE", city: a.city, passwordHash, verificationLevel: 3, avatar: a.logo, languages: "sr,en" },
      });
      agency = await db.agency.create({
        data: {
          ownerId: owner.id, name: a.name, city: a.city, logo: a.logo, licenseNo: a.licenseNo, licenseKind: a.licenseKind, status: "APPROVED",
          description: a.description, avgResponseMin: a.avgResponseMin, commissionRate: 0.12, approvedAt: at(-90, 12),
          licenseExpiresAt: at(400, 0), phone: a.phone ?? null, website: a.website ?? null, instagram: a.instagram ?? null,
        },
        select: { id: true },
      });
      agenciesAdded++;
    }
    for (const t of a.tours) {
      const exists = await db.tour.findFirst({ where: { city: a.city, title: t.title }, select: { id: true } });
      if (exists) continue;
      const { slotHours, weekdays, tags, ...rest } = t;
      const tour = await db.tour.create({
        data: { ...rest, agencyId: agency.id, city: a.city, tags: JSON.stringify(tags), views: 40 + t.reviewCount * 3, opens: 10 + t.reviewCount, createdAt: at(-60, 12) },
      });
      toursAdded++;
      // Two weeks of departures from today (multi-day tours every third day)
      for (let d = 0; d <= 14; d++) {
        for (const h of slotHours) {
          if (t.durationMinutes >= 1440 && d % 3 !== 1) continue;
          if (weekdays && !weekdays.includes(at(d, h).getDay())) continue;
          if (at(d, h).getTime() < Date.now()) continue;
          await db.tourSlot.create({ data: { tourId: tour.id, startsAt: at(d, h), capacity: t.maxGroup } });
        }
      }
    }
  }

  // Seeded tours still showing emoji get their city's photos (Pathmakers' own emoji tours are left alone).
  let photosUpdated = 0;
  const emojiTours = await db.tour.findMany({ where: { NOT: { photos: { startsWith: "/" } } }, select: { id: true, title: true, city: true } });
  for (const t of emojiTours) {
    const photos = SEEDED_TOUR_PHOTOS[t.title] ?? null;
    if (!photos && !CITY_FALLBACK[t.city]) continue;
    // Only known seed titles, or any tour in a seeded agency, get the fallback; others keep their emoji.
    if (!photos) {
      const seededAgency = await db.tour.findFirst({ where: { id: t.id, agency: { owner: { email: { endsWith: "@demo.rs" } } } }, select: { id: true } });
      if (!seededAgency) continue;
    }
    await db.tour.update({ where: { id: t.id }, data: { photos: photos ?? CITY_FALLBACK[t.city] } });
    photosUpdated++;
  }

  return { agenciesAdded, toursAdded, photosUpdated };
}
