/**
 * Demo data: locals in three cities, verified partner agencies with tours and vouchers,
 * city survey answers, demo tourists and finished meetups with reviews.
 * All accounts use the password "demo1234". Agencies and license numbers are fictional.
 * Run with: npm run db:seed  (it wipes the database first)
 */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { agencyQuote, POINTS } from "../src/lib/pricing";
import type { InterestVector } from "../src/lib/matching";

const db = new PrismaClient();
const PASSWORD = "demo1234";
const DAY = 86400000;

const v = (p: Partial<InterestVector>): InterestVector => ({
  food: 0, nightlife: 0, history: 0, nature: 0, art: 0, active: 0, slow: 0, budget: 0, ...p,
});

type Exp = { title: string; description: string; category: keyof InterestVector; durationMinutes: number; maxGroup: number; area: string };
type HostSeed = {
  email: string; name: string; avatar: string; city: string; bio: string; languages: string;
  verified: boolean; phone: string; interests: InterestVector; experiences: Exp[];
};

const HOSTS: HostSeed[] = [
  // ---- Beograd ----
  {
    email: "marko@demo.rs", name: "Marko", avatar: "🧔", city: "Beograd", verified: true, phone: "+381 64 111 2233",
    bio: "Rođen na Dorćolu, kuvar po zanimanju. Znam gde se jede najbolja sarma i koja kafana ima pravu tamburu.",
    languages: "sr,en,de", interests: v({ food: 9, slow: 4, budget: 3, history: 2 }),
    experiences: [
      { title: "Kafanska tura po Skadarliji i Dorćolu", description: "Tri kafane, tri priče: rakija, ajvar i sarma, uz istoriju boemskog Beograda.", category: "food", durationMinutes: 180, maxGroup: 4, area: "Dorćol" },
      { title: "Pijaca i burek u zoru", description: "Zeleni venac u 7h, najbolja pekara u gradu i kafa sa prodavcima.", category: "budget", durationMinutes: 120, maxGroup: 3, area: "Zeleni venac" },
    ],
  },
  {
    email: "jelena@demo.rs", name: "Jelena", avatar: "👩‍🎨", city: "Beograd", verified: true, phone: "+381 63 222 3344",
    bio: "Istoričarka umetnosti. Vodim kroz murale Savamale i dvorišta koja ne piše nijedan vodič.",
    languages: "sr,en,fr", interests: v({ art: 9, history: 5, slow: 3, nightlife: 2 }),
    experiences: [
      { title: "Street art Savamale", description: "Murali, skrivena dvorišta i ateljei mladih umetnika. Završavamo u galeriji-kafiću.", category: "art", durationMinutes: 150, maxGroup: 6, area: "Savamala" },
    ],
  },
  {
    email: "stefan@demo.rs", name: "Stefan", avatar: "🎧", city: "Beograd", verified: true, phone: "+381 65 333 4455",
    bio: "DJ i barmen. Ako želiš da vidiš Beograd posle ponoći kao lokalac, a ne kao turista, ja sam tvoj čovek.",
    languages: "sr,en,ru", interests: v({ nightlife: 9, active: 4, budget: 3, food: 2 }),
    experiences: [
      { title: "Noć po beogradskim splavovima", description: "Od klupske scene u Cetinjskoj do splavova na Savi.", category: "nightlife", durationMinutes: 300, maxGroup: 5, area: "Cetinjska / Savski kej" },
    ],
  },
  {
    email: "milica@demo.rs", name: "Milica", avatar: "☕", city: "Beograd", verified: true, phone: "+381 60 666 7788",
    bio: "Pišem o kafićima i knjižarama. Spora šetnja, dobra kafa i razgovor o životu u Beogradu.",
    languages: "sr,en,es", interests: v({ slow: 9, art: 4, food: 4, history: 2 }),
    experiences: [
      { title: "Kafe i knjižare Vračara", description: "Četiri omiljena kafića, dve antikvarnice i Hram Svetog Save za kraj.", category: "slow", durationMinutes: 150, maxGroup: 4, area: "Vračar" },
    ],
  },
  // ---- Novi Sad ----
  {
    email: "ana@demo.rs", name: "Ana", avatar: "🚴‍♀️", city: "Novi Sad", verified: true, phone: "+381 62 444 5566",
    bio: "Biciklistkinja. Pokazaću ti Novi Sad sa Dunava: Štrand, Ribarac i put do Sremskih Karlovaca.",
    languages: "sr,en,it", interests: v({ nature: 9, active: 7, slow: 2, budget: 2 }),
    experiences: [
      { title: "Biciklom od Štranda do Karlovaca", description: "25 km uz Dunav, vinarija u Karlovcima i riblja čorba na povratku.", category: "nature", durationMinutes: 240, maxGroup: 6, area: "Štrand" },
    ],
  },
  {
    email: "teodora@demo.rs", name: "Teodora", avatar: "🎭", city: "Novi Sad", verified: true, phone: "+381 63 888 9900",
    bio: "Glumica u Srpskom narodnom pozorištu. Pozorišta, džez i noćni Novi Sad sa malo više kulture.",
    languages: "sr,en,de", interests: v({ art: 7, nightlife: 6, food: 3, history: 2 }),
    experiences: [
      { title: "Pozorište i džez veče", description: "Predstava sa titlovima na engleskom, pa džez klub u Laze Telečkog.", category: "art", durationMinutes: 240, maxGroup: 4, area: "Centar" },
    ],
  },
  {
    email: "vuk@demo.rs", name: "Vuk", avatar: "🏰", city: "Novi Sad", verified: false, phone: "+381 64 121 3434",
    bio: "Student arhitekture. Petrovaradinska tvrđava i podzemni hodnici su moj drugi dom.",
    languages: "sr,en", interests: v({ history: 8, art: 4, active: 3, budget: 4 }),
    experiences: [
      { title: "Podzemni hodnici Petrovaradina", description: "Sat na kuli, lavirinti ispod tvrđave i najlepši pogled na Dunav.", category: "history", durationMinutes: 150, maxGroup: 6, area: "Petrovaradin" },
    ],
  },
  // ---- Niš ----
  {
    email: "nikola@demo.rs", name: "Nikola", avatar: "📜", city: "Niš", verified: true, phone: "+381 61 555 6677",
    bio: "Istoričar. Niš je grad Konstantina Velikog. Pokazaću ti Medijanu, Ćele kulu i tvrđavu.",
    languages: "sr,en", interests: v({ history: 9, slow: 3, art: 3, budget: 4 }),
    experiences: [
      { title: "Od Medijane do Ćele kule", description: "2000 godina Niša kroz priče koje se ne uče u školi.", category: "history", durationMinutes: 180, maxGroup: 8, area: "Tvrđava" },
    ],
  },
  {
    email: "luka@demo.rs", name: "Luka", avatar: "🏀", city: "Niš", verified: true, phone: "+381 64 777 8899",
    bio: "Košarkaški trener. Basket, šetnja uz Nišavu, a posle toga pravi niški burek i pljeskavica.",
    languages: "sr,en,tr", interests: v({ active: 9, food: 4, nightlife: 3, budget: 4 }),
    experiences: [
      { title: "Aktivni Niš: basket, Nišava i pljeskavica", description: "Pickup basket, trčanje uz reku i ručak u Kazandžijskom sokačetu.", category: "active", durationMinutes: 180, maxGroup: 6, area: "Kej Nišave" },
    ],
  },
  {
    email: "jovana@demo.rs", name: "Jovana", avatar: "🌶️", city: "Niš", verified: true, phone: "+381 65 343 5656",
    bio: "Food blogerka. Južnjačka kuhinja, kafanska muzika i Kazandžijsko sokače do kasno u noć.",
    languages: "sr,en,ru", interests: v({ food: 8, nightlife: 5, budget: 4, slow: 2 }),
    experiences: [
      { title: "Ukusi juga: Kazandžijsko sokače", description: "Burek, ajvar, pečenje i rakija uz priče o niškoj kafanskoj tradiciji.", category: "food", durationMinutes: 180, maxGroup: 5, area: "Kazandžijsko sokače" },
    ],
  },
];

const AGENCIES = [
  {
    name: "Beogradske priče Travel", city: "Beograd", logo: "🏛️", licenseNo: "OTP 101/2024", rating: 4.8, commissionRate: 0.12,
    checks: "licenca,osiguranje,recenzije,licencirani vodiči",
    description: "Licencirani vodiči i klasične ture po Beogradu: Kalemegdan, Zemun, Dedinje i krstarenja.",
    tours: [
      { title: "Kalemegdan i Knez Mihailova", description: "Klasična tura sa licenciranim vodičem kroz tvrđavu i centar grada.", category: "history", durationMinutes: 150, price: 15 },
      { title: "Zalazak sunca: krstarenje Savom i Dunavom", description: "Dva sata brodom uz piće dobrodošlice i pogled na ušće.", category: "nature", durationMinutes: 120, price: 25 },
    ],
    vouchers: [
      { title: "Vaučer 20 € za bilo koju turu", value: 20, pointsCost: 200 },
      { title: "Krstarenje za dvoje", value: 50, pointsCost: 450 },
    ],
  },
  {
    name: "Dunav Explorer", city: "Beograd", logo: "⛵", licenseNo: "OTP 233/2023", rating: 4.6, commissionRate: 0.1,
    checks: "licenca,osiguranje,recenzije",
    description: "Izleti iz Beograda: Đerdap, Smederevo, Fruška gora i vinarije.",
    tours: [
      { title: "Celodnevni izlet na Đerdap", description: "Lepenski vir, Golubačka tvrđava i vožnja brodom kroz klisuru.", category: "nature", durationMinutes: 720, price: 65 },
    ],
    vouchers: [{ title: "50% popusta na izlet na Đerdap", value: 32, pointsCost: 300 }],
  },
  {
    name: "Petrovaradin Tours", city: "Novi Sad", logo: "🏰", licenseNo: "OTP 054/2024", rating: 4.7, commissionRate: 0.12,
    checks: "licenca,osiguranje,recenzije",
    description: "Novi Sad, Petrovaradin, Fruškogorski manastiri i Sremski Karlovci.",
    tours: [
      { title: "Fruškogorski manastiri i vinarija", description: "Tri manastira i degustacija vina u Sremskim Karlovcima.", category: "history", durationMinutes: 420, price: 45 },
      { title: "Novi Sad u jednom danu", description: "Centar, Dunavski park, Petrovaradinska tvrđava i podzemni hodnici.", category: "art", durationMinutes: 240, price: 20 },
    ],
    vouchers: [{ title: "Vaučer 25 € za ture po Vojvodini", value: 25, pointsCost: 250 }],
  },
  {
    name: "Niš Heritage Travel", city: "Niš", logo: "⚔️", licenseNo: "OTP 078/2024", rating: 4.5, commissionRate: 0.12,
    checks: "licenca,osiguranje,recenzije",
    description: "Rimski Niš, Sićevačka klisura i Soko Banja.",
    tours: [
      { title: "Rimski Niš: Medijana i tvrđava", description: "Konstantinov grad sa licenciranim vodičem i ulaznicama.", category: "history", durationMinutes: 180, price: 18 },
      { title: "Sićevačka klisura i Soko Banja", description: "Celodnevni izlet u prirodu sa ručkom.", category: "nature", durationMinutes: 600, price: 40 },
    ],
    vouchers: [{ title: "Vaučer 15 € za ture po jugu Srbije", value: 15, pointsCost: 150 }],
  },
];

const TIPS = [
  { author: "marko@demo.rs", city: "Beograd", title: "Pekara bez imena u Dobračinoj", description: "Radi od 5h, burek sa sirom je bolji nego u bilo kojoj poznatoj pekari. Nema natpis, traži red ljudi.", category: "food", area: "Dorćol" },
  { author: "jelena@demo.rs", city: "Beograd", title: "Kosančićev venac pred zalazak", description: "Kaldrma, pogled na Savu i najmirnije mesto u centru.", category: "history", area: "Kosančićev venac" },
  { author: "ana@demo.rs", city: "Novi Sad", title: "Ribarac umesto Štranda", description: "Leti je Štrand pun, a Ribarac ima mir, senku i riblje restorane na vodi.", category: "nature", area: "Ribarsko ostrvo" },
  { author: "vuk@demo.rs", city: "Novi Sad", title: "Pogled sa Ludvigovog bastiona", description: "Malo ko zna za ovaj deo tvrđave. Najbolji pogled na grad, bez gužve.", category: "history", area: "Petrovaradin" },
  { author: "jovana@demo.rs", city: "Niš", title: "Pljeskavica kod Kalče", description: "Mala radnja iza tržnog centra, radi do 2h. Lokalci tvrde da je to najbolja u gradu.", category: "food", area: "Centar" },
];

// Structured survey answers (all hosts consented). Enough per city to pass the k-anonymity threshold.
const SURVEY_ANSWERS: Record<string, { visitors: Record<string, string | number>; season: Record<string, string | number> }[]> = {
  Beograd: [
    { visitors: { safety: 4, transport: 3, dinner: "20–40 €", missed: "lokalnu hranu" }, season: { bestSeason: "proleće", welcome: 5, problem: "prevoz", events: "muzički festivali" } },
    { visitors: { safety: 4, transport: 2, dinner: "20–40 €", missed: "umetnost i kulturu" }, season: { bestSeason: "jesen", welcome: 4, problem: "manjak informacija", events: "kulturni događaji" } },
    { visitors: { safety: 5, transport: 3, dinner: "do 20 €", missed: "noćni život" }, season: { bestSeason: "leto", welcome: 5, problem: "prevoz", events: "muzički festivali" } },
    { visitors: { safety: 4, transport: 3, dinner: "20–40 €", missed: "lokalnu hranu" }, season: { bestSeason: "proleće", welcome: 4, problem: "jezička barijera", events: "gastro događaji" } },
  ],
  "Novi Sad": [
    { visitors: { safety: 5, transport: 4, dinner: "20–40 €", missed: "prirodu" }, season: { bestSeason: "leto", welcome: 5, problem: "manjak informacija", events: "muzički festivali" } },
    { visitors: { safety: 5, transport: 4, dinner: "do 20 €", missed: "istoriju" }, season: { bestSeason: "leto", welcome: 4, problem: "prevoz", events: "muzički festivali" } },
    { visitors: { safety: 4, transport: 3, dinner: "20–40 €", missed: "umetnost i kulturu" }, season: { bestSeason: "proleće", welcome: 5, problem: "manjak informacija", events: "kulturni događaji" } },
  ],
  Niš: [
    { visitors: { safety: 4, transport: 3, dinner: "do 20 €", missed: "istoriju" }, season: { bestSeason: "jesen", welcome: 5, problem: "manjak informacija", events: "gastro događaji" } },
    { visitors: { safety: 4, transport: 3, dinner: "do 20 €", missed: "lokalnu hranu" }, season: { bestSeason: "leto", welcome: 5, problem: "jezička barijera", events: "muzički festivali" } },
    { visitors: { safety: 5, transport: 4, dinner: "do 20 €", missed: "lokalnu hranu" }, season: { bestSeason: "jesen", welcome: 5, problem: "manjak informacija", events: "gastro događaji" } },
  ],
};

async function main() {
  console.log("Wiping database…");
  await db.redemption.deleteMany();
  await db.voucher.deleteMany();
  await db.agencyBooking.deleteMany();
  await db.agencyTour.deleteMany();
  await db.agency.deleteMany();
  await db.surveyResponse.deleteMany();
  await db.review.deleteMany();
  await db.message.deleteMany();
  await db.tourRequest.deleteMany();
  await db.tip.deleteMany();
  await db.experience.deleteMany();
  await db.user.deleteMany();

  const passwordHash = await bcrypt.hash(PASSWORD, 10);

  // ---- Locals ----
  const hosts: Record<string, { id: string; city: string; experienceIds: string[] }> = {};
  for (const h of HOSTS) {
    const user = await db.user.create({
      data: {
        email: h.email, name: h.name, avatar: h.avatar, city: h.city, bio: h.bio, languages: h.languages,
        verified: h.verified, phone: h.phone, role: "LOCAL", passwordHash, dataConsent: true,
        interests: JSON.stringify(h.interests),
        experiences: { create: h.experiences },
      },
      include: { experiences: true },
    });
    hosts[h.email] = { id: user.id, city: h.city, experienceIds: user.experiences.map((e) => e.id) };
  }

  // ---- Agencies ----
  const agencyTours: Record<string, { id: string; price: number; rate: number }[]> = {};
  for (const a of AGENCIES) {
    const agency = await db.agency.create({
      data: {
        name: a.name, city: a.city, logo: a.logo, licenseNo: a.licenseNo, rating: a.rating, checks: a.checks,
        commissionRate: a.commissionRate, description: a.description,
        verifiedAt: new Date(Date.now() - 60 * DAY),
        tours: { create: a.tours },
        vouchers: { create: a.vouchers },
      },
      include: { tours: true },
    });
    agencyTours[a.city] = [
      ...(agencyTours[a.city] ?? []),
      ...agency.tours.map((t) => ({ id: t.id, price: t.price, rate: a.commissionRate })),
    ];
  }

  // ---- Tourists ----
  const emma = await db.user.create({
    data: {
      email: "emma@demo.com", name: "Emma", avatar: "👩", country: "Nemačka", city: "Beograd", languages: "en,de",
      phone: "+49 151 1234567", role: "TOURIST", passwordHash, dataConsent: true,
      bio: "Prvi put u Srbiji, 4 dana. Volim hranu i lagane šetnje.",
      interests: JSON.stringify(v({ food: 7, slow: 5, history: 3, art: 2 })),
    },
  });
  await db.user.create({
    data: {
      email: "tom@demo.com", name: "Tom", avatar: "🧑", country: "Velika Britanija", city: "Novi Sad", languages: "en",
      phone: "+44 7700 900123", role: "TOURIST", passwordHash,
      bio: "Dolazim na festival u Novi Sad sa drugom.",
    },
  });

  // Past guests (consented): completed meetups + verified reviews, and agency bookings for demand stats.
  const pastGuests = [
    { name: "Sofia", avatar: "👱‍♀️", country: "Italija", languages: "en,it" },
    { name: "Lukas", avatar: "🧔‍♂️", country: "Nemačka", languages: "en,de" },
    { name: "Giulia", avatar: "👩‍🦱", country: "Italija", languages: "en,it" },
    { name: "Hannah", avatar: "👩‍🦰", country: "Nemačka", languages: "en,de" },
    { name: "Marco", avatar: "🧑‍🦱", country: "Italija", languages: "en,it" },
    { name: "Eva", avatar: "👧", country: "Austrija", languages: "en,de" },
  ];
  const guestIds: string[] = [];
  for (const [i, g] of pastGuests.entries()) {
    const u = await db.user.create({
      data: {
        email: `guest${i + 1}@demo.com`, ...g, role: "TOURIST", passwordHash, dataConsent: true,
        interests: JSON.stringify(v({ food: 5, art: 4, nature: 3, history: 2 })),
      },
    });
    guestIds.push(u.id);
  }

  const reviews: [string, number, string][] = [
    ["marko@demo.rs", 5, "Marko je legenda! Hrana fantastična, a priče još bolje."],
    ["jelena@demo.rs", 5, "Videla sam Beograd koji ne bih nikad sama pronašla."],
    ["stefan@demo.rs", 5, "Best night out in years."],
    ["milica@demo.rs", 5, "Opušteno, toplo, kao šetnja sa prijateljicom."],
    ["ana@demo.rs", 4, "Super tura, malo naporno po vrućini, ali vredi."],
    ["teodora@demo.rs", 5, "Predstava sa titlovima i džez posle. Savršeno veče."],
    ["nikola@demo.rs", 5, "Nikola zna svaki kamen u Nišu."],
    ["luka@demo.rs", 4, "Pljeskavica na kraju je bila zaslužena nagrada."],
    ["jovana@demo.rs", 5, "Najbolja hrana na celom putovanju po Srbiji."],
    ["marko@demo.rs", 5, "Najbolja sarma u mom životu."],
  ];
  let day = 40;
  for (const [i, [hostEmail, rating, comment]] of reviews.entries()) {
    const host = hosts[hostEmail];
    const guestId = guestIds[i % guestIds.length];
    const points = POINTS.confirmedTour + (rating === 5 ? POINTS.fiveStarBonus : 0);
    const req = await db.tourRequest.create({
      data: {
        touristId: guestId, localId: host.id, experienceId: host.experienceIds[0],
        date: new Date(Date.now() - day-- * DAY), groupSize: 2, status: "COMPLETED", matchScore: 60 + (i % 4) * 8,
        pointsAwarded: points,
      },
    });
    await db.review.create({ data: { requestId: req.id, authorId: guestId, targetId: host.id, rating, comment } });
    await db.user.update({ where: { id: host.id }, data: { points: { increment: points } } });
  }

  for (const [i, guestId] of guestIds.entries()) {
    const city = ["Beograd", "Novi Sad", "Niš"][i % 3];
    const tour = agencyTours[city][i % agencyTours[city].length];
    const q = agencyQuote(tour.price, 2, tour.rate);
    await db.agencyBooking.create({
      data: { tourId: tour.id, touristId: guestId, date: new Date(Date.now() - (20 + i) * DAY), groupSize: 2, totalPrice: q.total, commission: q.commission },
    });
  }

  // One open request so a host dashboard is not empty in the demo.
  const milica = hosts["milica@demo.rs"];
  const pending = await db.tourRequest.create({
    data: {
      touristId: guestIds[0], localId: milica.id, experienceId: milica.experienceIds[0],
      date: new Date(Date.now() + 3 * DAY), groupSize: 1, status: "PENDING", matchScore: 64,
      note: "Ćao! Volim knjige, da li možemo da svratimo i u neku antikvarnicu?",
    },
  });
  await db.message.create({ data: { requestId: pending.id, senderId: guestIds[0], body: pending.note } });

  // ---- Tips ----
  for (const t of TIPS) {
    const { author, ...rest } = t;
    await db.tip.create({ data: { ...rest, authorId: hosts[author].id } });
    await db.user.update({ where: { id: hosts[author].id }, data: { points: { increment: POINTS.localTip } } });
  }

  // ---- City surveys ----
  for (const [city, answers] of Object.entries(SURVEY_ANSWERS)) {
    const cityHosts = HOSTS.filter((h) => h.city === city);
    for (const [i, a] of answers.entries()) {
      const host = hosts[cityHosts[i].email];
      for (const surveyId of ["visitors", "season"] as const) {
        await db.surveyResponse.create({ data: { userId: host.id, surveyId, city, answers: JSON.stringify(a[surveyId]) } });
      }
      await db.user.update({ where: { id: host.id }, data: { points: { increment: POINTS.survey * 2 } } });
    }
  }

  // Marko leaves his 2nd survey for the live demo
  const marko = hosts["marko@demo.rs"];
  await db.surveyResponse.deleteMany({ where: { userId: marko.id, surveyId: "season" } });
  await db.user.update({ where: { id: marko.id }, data: { points: { decrement: POINTS.survey } } });

  console.log(`Seeded ${HOSTS.length} locals, ${AGENCIES.length} agencies, demo tourist ${emma.email}. Password for all: ${PASSWORD}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
