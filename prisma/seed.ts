/**
 * Demo data: Belgrade hosts, their experiences, two tourists and a few finished
 * tours with reviews. All accounts use the password "demo1234".
 * Run with: npm run db:seed  (it wipes the database first)
 */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { quote } from "../src/lib/pricing";
import type { InterestVector } from "../src/lib/matching";

const db = new PrismaClient();
const PASSWORD = "demo1234";

type HostSeed = {
  email: string;
  name: string;
  avatar: string;
  bio: string;
  languages: string;
  verified: boolean;
  phone: string;
  interests: InterestVector;
  experiences: {
    title: string;
    description: string;
    category: keyof InterestVector;
    durationMinutes: number;
    pricePerPerson: number;
    maxGroup: number;
    area: string;
  }[];
};

const v = (p: Partial<InterestVector>): InterestVector => ({
  food: 0, nightlife: 0, history: 0, nature: 0, art: 0, active: 0, slow: 0, budget: 0, ...p,
});

const HOSTS: HostSeed[] = [
  {
    email: "marko@demo.rs", name: "Marko", avatar: "🧔", verified: true, phone: "+381 64 111 2233",
    bio: "Rođen na Dorćolu, kuvar po zanimanju. Znam gde se jede najbolja sarma i koja kafana ima pravu tamburu.",
    languages: "sr,en,de",
    interests: v({ food: 9, slow: 4, budget: 3, history: 2 }),
    experiences: [
      { title: "Kafanska tura po Skadarliji i Dorćolu", description: "Tri kafane, tri priče. Probamo rakiju, ajvar i sarmu, uz istoriju boemskog Beograda.", category: "food", durationMinutes: 180, pricePerPerson: 35, maxGroup: 4, area: "Dorćol" },
      { title: "Pijaca i burek u zoru", description: "Zeleni venac u 7h, najbolja pekara u gradu i kafa sa prodavcima.", category: "budget", durationMinutes: 120, pricePerPerson: 15, maxGroup: 3, area: "Zeleni venac" },
    ],
  },
  {
    email: "jelena@demo.rs", name: "Jelena", avatar: "👩‍🎨", verified: true, phone: "+381 63 222 3344",
    bio: "Istoričarka umetnosti. Vodim kroz murale Savamale i dvorišta koja ne piše nijedan vodič.",
    languages: "sr,en,fr",
    interests: v({ art: 9, history: 5, slow: 3, nightlife: 2 }),
    experiences: [
      { title: "Street art Savamale", description: "Murali, skrivena dvorišta i ateljei mladih umetnika. Završavamo u galeriji-kafiću.", category: "art", durationMinutes: 150, pricePerPerson: 25, maxGroup: 6, area: "Savamala" },
    ],
  },
  {
    email: "stefan@demo.rs", name: "Stefan", avatar: "🎧", verified: true, phone: "+381 65 333 4455",
    bio: "DJ i barmen. Ako želiš da vidiš Beograd posle ponoći, kao lokalac, a ne kao turista, ja sam tvoj čovek.",
    languages: "sr,en,ru",
    interests: v({ nightlife: 9, active: 4, budget: 3, food: 2 }),
    experiences: [
      { title: "Noć po beogradskim splavovima", description: "Od klupske scene u Cetinjskoj do splavova na Savi. Bez reda na ulazu.", category: "nightlife", durationMinutes: 300, pricePerPerson: 30, maxGroup: 5, area: "Cetinjska / Savski kej" },
    ],
  },
  {
    email: "ana@demo.rs", name: "Ana", avatar: "🚴‍♀️", verified: true, phone: "+381 62 444 5566",
    bio: "Biciklistkinja i ljubiteljka prirode. Pokazaću ti Beograd sa reka: Ušće, Veliko ratno ostrvo, Zemun.",
    languages: "sr,en,it",
    interests: v({ nature: 9, active: 7, slow: 2, budget: 2 }),
    experiences: [
      { title: "Biciklom od Ade do Zemuna", description: "25 km uz Savu i Dunav, kupanje na Lidu leti, riblja čorba u Zemunu.", category: "nature", durationMinutes: 240, pricePerPerson: 28, maxGroup: 6, area: "Ada Ciganlija" },
    ],
  },
  {
    email: "nikola@demo.rs", name: "Nikola", avatar: "📜", verified: false, phone: "+381 61 555 6677",
    bio: "Student istorije. Kalemegdan znam kamen po kamen, i sve legende koje idu uz njega.",
    languages: "sr,en",
    interests: v({ history: 9, slow: 3, art: 3, budget: 4 }),
    experiences: [
      { title: "Legende Kalemegdana", description: "Rimljani, Turci, Austrijanci: 2000 godina tvrđave kroz priče koje se ne uče u školi.", category: "history", durationMinutes: 120, pricePerPerson: 12, maxGroup: 8, area: "Kalemegdan" },
    ],
  },
  {
    email: "milica@demo.rs", name: "Milica", avatar: "☕", verified: true, phone: "+381 60 666 7788",
    bio: "Pišem o kafićima i knjižarama. Spora šetnja, dobra kafa i razgovor o životu u Beogradu.",
    languages: "sr,en,es",
    interests: v({ slow: 9, art: 4, food: 4, history: 2 }),
    experiences: [
      { title: "Kafe i knjižare Vračara", description: "Četiri omiljena kafića, dve antikvarnice i Hram Svetog Save za kraj.", category: "slow", durationMinutes: 150, pricePerPerson: 20, maxGroup: 4, area: "Vračar" },
    ],
  },
  {
    email: "luka@demo.rs", name: "Luka", avatar: "🏀", verified: true, phone: "+381 64 777 8899",
    bio: "Košarkaški trener. Basket na Kalemegdanu, trčanje po kejovima, posle toga ćevapi kao nagrada.",
    languages: "sr,en,tr",
    interests: v({ active: 9, food: 4, nightlife: 3, budget: 4 }),
    experiences: [
      { title: "Aktivni Beograd: basket, kej i ćevapi", description: "Pickup basket na terenima ispod tvrđave, trčanje uz Dunav, pa ručak kod Zemunca.", category: "active", durationMinutes: 180, pricePerPerson: 22, maxGroup: 6, area: "Kalemegdan" },
    ],
  },
  {
    email: "teodora@demo.rs", name: "Teodora", avatar: "🎭", verified: true, phone: "+381 63 888 9900",
    bio: "Glumica. Pozorišta, džez klubovi i noćni Beograd sa malo više kulture.",
    languages: "sr,en,de",
    interests: v({ art: 7, nightlife: 6, food: 3, history: 2 }),
    experiences: [
      { title: "Pozorište i džez veče", description: "Predstava (karte uključene, sa titlovima na engleskom), pa džez klub na Dorćolu.", category: "art", durationMinutes: 240, pricePerPerson: 40, maxGroup: 4, area: "Centar / Dorćol" },
    ],
  },
];

const TOURISTS = [
  {
    email: "emma@demo.com", name: "Emma", avatar: "👩", country: "Nemačka", languages: "en,de", phone: "+49 151 1234567",
    bio: "Prvi put u Beogradu, 4 dana. Volim hranu i lagane šetnje.",
    interests: v({ food: 7, slow: 5, history: 3, art: 2 }),
  },
  {
    email: "tom@demo.com", name: "Tom", avatar: "🧑", country: "Velika Britanija", languages: "en", phone: "+44 7700 900123",
    bio: "Vikend u Beogradu sa drugom. Čuli smo za noćni život!",
    interests: null,
  },
];

const TIPS = [
  { author: "marko@demo.rs", title: "Pekara bez imena u Dobračinoj", description: "Radi od 5h, burek sa sirom je bolji nego u bilo kojoj poznatoj pekari. Nema natpis, traži red ljudi.", category: "food", area: "Dorćol" },
  { author: "jelena@demo.rs", title: "Dvorište Kosančićevog venca", description: "Kaldrma, pogled na Savu i najmirnije mesto u centru. Najlepše pred zalazak.", category: "history", area: "Kosančićev venac" },
  { author: "ana@demo.rs", title: "Lido plaža na Velikom ratnom ostrvu", description: "Leti čamac iz Zemuna. Peščana plaža usred grada, a turista skoro da nema.", category: "nature", area: "Zemun" },
  { author: "stefan@demo.rs", title: "Bašta u dvorištu Cetinjske 15", description: "Počni veče tu oko 22h, pa dalje po klubovima u istom bloku.", category: "nightlife", area: "Dorćol" },
];

async function main() {
  console.log("Wiping database…");
  await db.review.deleteMany();
  await db.message.deleteMany();
  await db.tourRequest.deleteMany();
  await db.tip.deleteMany();
  await db.experience.deleteMany();
  await db.user.deleteMany();

  const passwordHash = await bcrypt.hash(PASSWORD, 10);

  const hosts: Record<string, { id: string; experienceIds: string[]; price: number[] }> = {};
  for (const h of HOSTS) {
    const user = await db.user.create({
      data: {
        email: h.email, name: h.name, avatar: h.avatar, bio: h.bio, languages: h.languages,
        verified: h.verified, phone: h.phone, role: "LOCAL", passwordHash,
        interests: JSON.stringify(h.interests),
        experiences: { create: h.experiences },
      },
      include: { experiences: true },
    });
    hosts[h.email] = {
      id: user.id,
      experienceIds: user.experiences.map((e) => e.id),
      price: user.experiences.map((e) => e.pricePerPerson),
    };
  }

  const tourists: Record<string, string> = {};
  for (const t of TOURISTS) {
    const user = await db.user.create({
      data: {
        email: t.email, name: t.name, avatar: t.avatar, bio: t.bio, country: t.country,
        languages: t.languages, phone: t.phone, role: "TOURIST", passwordHash,
        interests: t.interests ? JSON.stringify(t.interests) : null,
      },
    });
    tourists[t.email] = user.id;
  }

  // Past guests (completed tours + verified reviews) so hosts have ratings.
  const pastGuest = await db.user.create({
    data: {
      email: "past.guest@demo.com", name: "Sofia", avatar: "👱‍♀️", country: "Italija",
      languages: "en,it", role: "TOURIST", passwordHash,
      interests: JSON.stringify(v({ food: 5, art: 5, nature: 3 })),
    },
  });

  const reviews: [string, number, string][] = [
    ["marko@demo.rs", 5, "Marko je legenda! Hrana fantastična, a priče još bolje."],
    ["jelena@demo.rs", 5, "Videla sam Beograd koji ne bih nikad sama pronašla."],
    ["ana@demo.rs", 4, "Super tura, malo naporno po vrućini, ali vredi."],
    ["stefan@demo.rs", 5, "Best night out in years."],
    ["milica@demo.rs", 5, "Opušteno, toplo, kao šetnja sa prijateljicom."],
    ["luka@demo.rs", 4, "Ćevapi na kraju su bili zaslužena nagrada."],
    ["teodora@demo.rs", 5, "Predstava sa titlovima i džez posle. Savršeno veče."],
    ["marko@demo.rs", 5, "Najbolja sarma u mom životu."],
  ];
  let day = 40;
  for (const [hostEmail, rating, comment] of reviews) {
    const host = hosts[hostEmail];
    const q = quote(host.price[0], 2);
    const req = await db.tourRequest.create({
      data: {
        touristId: pastGuest.id, localId: host.id, experienceId: host.experienceIds[0],
        date: new Date(Date.now() - day-- * 86400000), groupSize: 2, status: "COMPLETED",
        totalPrice: q.total, platformFee: q.fee, matchScore: 70,
      },
    });
    await db.review.create({
      data: { requestId: req.id, authorId: pastGuest.id, targetId: host.id, rating, comment },
    });
    await db.user.update({ where: { id: host.id }, data: { points: { increment: 50 + (rating === 5 ? 20 : 0) } } });
  }

  // One open request so the host dashboard is not empty in the demo.
  const milica = hosts["milica@demo.rs"];
  const q = quote(milica.price[0], 1);
  const pending = await db.tourRequest.create({
    data: {
      touristId: pastGuest.id, localId: milica.id, experienceId: milica.experienceIds[0],
      date: new Date(Date.now() + 3 * 86400000), groupSize: 1, status: "PENDING",
      totalPrice: q.total, platformFee: q.fee, matchScore: 64,
      note: "Ćao! Volim knjige, da li možemo da svratimo i u neku antikvarnicu?",
    },
  });
  await db.message.create({
    data: { requestId: pending.id, senderId: pastGuest.id, body: "Ćao! Volim knjige, da li možemo da svratimo i u neku antikvarnicu?" },
  });

  for (const t of TIPS) {
    await db.tip.create({
      data: { authorId: hosts[t.author].id, title: t.title, description: t.description, category: t.category, area: t.area },
    });
    await db.user.update({ where: { id: hosts[t.author].id }, data: { points: { increment: 15 } } });
  }

  console.log(`Seeded ${HOSTS.length} hosts, ${TOURISTS.length + 1} tourists. Password for all: ${PASSWORD}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
