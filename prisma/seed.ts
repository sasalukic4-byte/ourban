/**
 * Demo data for all three sides (Explorer, Insider, Pro Guide) plus an admin.
 * Insiders get a history of held meetups with two-sided reviews, so levels,
 * badges, reliability stats and the monthly leaderboard have something to show.
 * All accounts use the password "demo1234". Businesses and license numbers are fictional.
 * Run with: npm run db:seed  (it wipes the database first)
 */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import type { Interests, Profile, MeetupStyle, GroupSize } from "../src/lib/matching";
import { bookingQuote } from "../src/lib/pass";

const db = new PrismaClient();
const PASSWORD = "demo1234";
const H = 3600_000;
const DAY = 24 * H;
const now = new Date();

function at(daysFromNow: number, hour: number, minute = 0) {
  const d = new Date(now.getTime() + daysFromNow * DAY);
  d.setHours(hour, minute, 0, 0);
  return d;
}

function prof(
  i: Partial<Interests>,
  s: { tempo?: number; timeOfDay?: number; budget?: number; classicHidden?: number; spontaneity?: number; styles: MeetupStyle[]; group?: GroupSize },
): string {
  const interests: Interests = { food: 0, nightlife: 0, history: 0, art: 0, nature: 0, sport: 0, shopping: 0, hidden: 0, ...i };
  const p: Profile = {
    interests,
    tempo: s.tempo ?? 3,
    timeOfDay: s.timeOfDay ?? 3,
    budget: s.budget ?? 2,
    classicHidden: s.classicHidden ?? 3,
    spontaneity: s.spontaneity ?? 3,
    styles: s.styles,
    group: s.group ?? "solo",
  };
  return JSON.stringify(p);
}

const avail = (days: number[], times: string[], maxPerWeek = 3) => JSON.stringify({ days, times, maxPerWeek });
const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];

type InsiderSeed = {
  email: string;
  name: string;
  avatar: string;
  city: string;
  neighborhood: string;
  gender: string;
  bio: string;
  languages: string;
  level: number;
  founding?: boolean;
  acceptsNew?: boolean;
  video?: string;
  phone: string;
  profile: string;
  availability: string;
  /** points earned before the demo history (older than 90 days) */
  pastPoints: number;
};

const INSIDERS: InsiderSeed[] = [
  // ---- Beograd ----
  {
    email: "marko@demo.rs", name: "Marko", avatar: "🧔", city: "Beograd", neighborhood: "Dorćol", gender: "M", level: 2, founding: true,
    bio: "Rođen na Dorćolu, kuvar po zanimanju. Znam gde se jede najbolja sarma i koja kafana ima pravu tamburu.",
    languages: "sr,en,de", phone: "+381 64 111 2233", video: "https://example.com/video/marko",
    profile: prof({ food: 3, nightlife: 2, history: 2, hidden: 2, shopping: 1 }, { tempo: 2, timeOfDay: 4, budget: 2, classicHidden: 4, spontaneity: 3, styles: ["streetfood", "walk", "bar"], group: "pair" }),
    availability: avail(ALL_DAYS, ["afternoon", "evening"], 4), pastPoints: 40,
  },
  {
    email: "jelena@demo.rs", name: "Jelena", avatar: "👩‍🎨", city: "Beograd", neighborhood: "Savamala", gender: "F", level: 2, founding: true,
    bio: "Istoričarka umetnosti. Vodim kroz murale Savamale i dvorišta koja ne piše nijedan vodič.",
    languages: "sr,en,fr", phone: "+381 63 222 3344", video: "https://example.com/video/jelena",
    profile: prof({ art: 3, history: 3, hidden: 2, food: 1 }, { tempo: 2, timeOfDay: 3, budget: 1, classicHidden: 4, spontaneity: 2, styles: ["walk", "coffee"], group: "solo" }),
    availability: avail(ALL_DAYS, ["morning", "afternoon"], 3), pastPoints: 130,
  },
  {
    email: "stefan@demo.rs", name: "Stefan", avatar: "🎧", city: "Beograd", neighborhood: "Savamala", gender: "M", level: 2,
    bio: "DJ i barmen. Ako želiš da vidiš Beograd posle ponoći kao lokalac, a ne kao turista, ja sam tvoj čovek.",
    languages: "sr,en,ru", phone: "+381 65 333 4455",
    profile: prof({ nightlife: 3, food: 2, hidden: 2, sport: 1 }, { tempo: 4, timeOfDay: 5, budget: 2, classicHidden: 5, spontaneity: 5, styles: ["bar", "streetfood"], group: "group" }),
    availability: avail([4, 5, 6], ["evening"], 2), pastPoints: 10,
  },
  {
    email: "milica@demo.rs", name: "Milica", avatar: "☕", city: "Beograd", neighborhood: "Vračar", gender: "F", level: 2, acceptsNew: false,
    bio: "Pišem o kafićima i knjižarama. Spora šetnja, dobra kafa i razgovor o životu u Beogradu.",
    languages: "sr,en,es", phone: "+381 60 666 7788",
    profile: prof({ art: 2, food: 2, shopping: 2, history: 1 }, { tempo: 1, timeOfDay: 2, budget: 2, classicHidden: 3, spontaneity: 2, styles: ["coffee", "walk"], group: "solo" }),
    availability: avail([1, 2, 3, 6], ["morning", "afternoon"], 2), pastPoints: 0,
  },
  {
    email: "petar@demo.rs", name: "Petar", avatar: "🚣", city: "Beograd", neighborhood: "Ada Ciganlija", gender: "M", level: 1,
    bio: "Veslač sa Ade. Kajak, bicikl i najbolji roštilj na Savi. (Još nije prošao proveru identiteta.)",
    languages: "sr,en", phone: "+381 64 999 0000",
    profile: prof({ sport: 3, nature: 3, food: 1 }, { tempo: 5, timeOfDay: 2, budget: 1, styles: ["activity"], group: "group" }),
    availability: avail(ALL_DAYS, ["morning"], 3), pastPoints: 0,
  },
  // ---- Novi Sad ----
  {
    email: "ana@demo.rs", name: "Ana", avatar: "🚴‍♀️", city: "Novi Sad", neighborhood: "Štrand", gender: "F", level: 2, founding: true,
    bio: "Biciklistkinja. Pokazaću ti Novi Sad sa Dunava: Štrand, Ribarac i put do Sremskih Karlovaca.",
    languages: "sr,en,it", phone: "+381 62 444 5566",
    profile: prof({ nature: 3, sport: 3, food: 1, hidden: 2 }, { tempo: 5, timeOfDay: 2, budget: 1, classicHidden: 4, spontaneity: 4, styles: ["activity", "walk"], group: "group" }),
    availability: avail(ALL_DAYS, ["morning", "afternoon"], 4), pastPoints: 30,
  },
  {
    email: "teodora@demo.rs", name: "Teodora", avatar: "🎭", city: "Novi Sad", neighborhood: "Stari grad", gender: "F", level: 2,
    bio: "Glumica u Srpskom narodnom pozorištu. Pozorišta, džez i noćni Novi Sad sa malo više kulture.",
    languages: "sr,en,de", phone: "+381 63 888 9900",
    profile: prof({ art: 3, nightlife: 3, food: 1, history: 1 }, { tempo: 3, timeOfDay: 5, budget: 2, classicHidden: 3, spontaneity: 3, styles: ["bar", "walk"], group: "pair" }),
    availability: avail([3, 4, 5, 6], ["evening"], 2), pastPoints: 0,
  },
  {
    email: "vuk@demo.rs", name: "Vuk", avatar: "🏰", city: "Novi Sad", neighborhood: "Petrovaradin", gender: "M", level: 1,
    bio: "Student arhitekture. Petrovaradinska tvrđava i podzemni hodnici su moj drugi dom.",
    languages: "sr,en", phone: "+381 64 121 3434",
    profile: prof({ history: 3, art: 2, hidden: 3 }, { tempo: 3, timeOfDay: 3, budget: 1, classicHidden: 5, spontaneity: 4, styles: ["walk"], group: "group" }),
    availability: avail(ALL_DAYS, ["afternoon"], 3), pastPoints: 0,
  },
  // ---- Niš ----
  {
    email: "nikola@demo.rs", name: "Nikola", avatar: "📜", city: "Niš", neighborhood: "Tvrđava", gender: "M", level: 2, founding: true,
    bio: "Istoričar. Niš je grad Konstantina Velikog. Pokazaću ti Medijanu, Ćele kulu i tvrđavu.",
    languages: "sr,en", phone: "+381 61 555 6677",
    profile: prof({ history: 3, art: 1, food: 1, hidden: 1 }, { tempo: 2, timeOfDay: 2, budget: 1, classicHidden: 2, spontaneity: 2, styles: ["walk", "coffee"], group: "group" }),
    availability: avail(ALL_DAYS, ["morning", "afternoon"], 4), pastPoints: 30,
  },
  {
    email: "luka@demo.rs", name: "Luka", avatar: "🏀", city: "Niš", neighborhood: "Medijana", gender: "M", level: 2,
    bio: "Košarkaški trener. Basket, šetnja uz Nišavu, a posle toga pravi niški burek i pljeskavica.",
    languages: "sr,en,tr", phone: "+381 64 777 8899",
    profile: prof({ sport: 3, food: 2, nightlife: 1, nature: 1 }, { tempo: 5, timeOfDay: 3, budget: 1, styles: ["activity", "streetfood"], group: "group" }),
    availability: avail([1, 3, 5, 6], ["afternoon"], 2), pastPoints: 0,
  },
  {
    email: "jovana@demo.rs", name: "Jovana", avatar: "🌶️", city: "Niš", neighborhood: "Kopitareva", gender: "F", level: 2,
    bio: "Food blogerka. Južnjačka kuhinja, kafanska muzika i Kazandžijsko sokače do kasno u noć.",
    languages: "sr,en,ru", phone: "+381 65 343 5656",
    profile: prof({ food: 3, nightlife: 2, shopping: 1, hidden: 1 }, { tempo: 3, timeOfDay: 4, budget: 1, classicHidden: 3, spontaneity: 3, styles: ["streetfood", "bar"], group: "pair" }),
    availability: avail(ALL_DAYS, ["afternoon", "evening"], 3), pastPoints: 20,
  },
];

const PLACES: Record<string, { name: string; kind: string; area: string; lat: number; lng: number; safeSpot?: boolean }[]> = {
  Beograd: [
    { name: "Trg Republike (spomenik)", kind: "square", area: "Stari grad", lat: 44.8163, lng: 20.4601 },
    { name: "Kalemegdan, ulaz kod Zoo vrta", kind: "landmark", area: "Stari grad", lat: 44.8247, lng: 20.4515 },
    { name: "Kafe Supermarket Dorćol", kind: "partner", area: "Dorćol", lat: 44.8225, lng: 20.4632, safeSpot: true },
    { name: "Kafeterija Magazin 1907", kind: "partner", area: "Stari grad", lat: 44.8151, lng: 20.4579, safeSpot: true },
    { name: "Hram Svetog Save (plato)", kind: "landmark", area: "Vračar", lat: 44.7981, lng: 20.4689 },
    { name: "Zemunski kej, Gardoš", kind: "landmark", area: "Zemun", lat: 44.8464, lng: 20.4097 },
    { name: "Bistro Mikser, Savamala", kind: "cafe", area: "Savamala", lat: 44.8118, lng: 20.4508 },
  ],
  "Novi Sad": [
    { name: "Trg slobode", kind: "square", area: "Stari grad", lat: 45.2551, lng: 19.8452 },
    { name: "Sat na Petrovaradinskoj tvrđavi", kind: "landmark", area: "Petrovaradin", lat: 45.2522, lng: 19.8628 },
    { name: "Kafe Loft, Laze Telečkog", kind: "partner", area: "Stari grad", lat: 45.2569, lng: 19.8436, safeSpot: true },
    { name: "Štrand, glavni ulaz", kind: "landmark", area: "Štrand", lat: 45.2452, lng: 19.8530 },
    { name: "Dunavski park", kind: "square", area: "Stari grad", lat: 45.2554, lng: 19.8505 },
  ],
  Niš: [
    { name: "Trg kralja Milana", kind: "square", area: "Centar", lat: 43.3209, lng: 21.8954 },
    { name: "Niška tvrđava, Stambol kapija", kind: "landmark", area: "Tvrđava", lat: 43.3236, lng: 21.8955 },
    { name: "Kafe Kazandžijsko sokače", kind: "partner", area: "Centar", lat: 43.3196, lng: 21.8968, safeSpot: true },
    { name: "Kej Nišave kod mosta", kind: "landmark", area: "Centar", lat: 43.3222, lng: 21.8990 },
  ],
};

type TourSeed = {
  title: string; description: string; descriptionEn: string; category: string; tags: Partial<Interests>;
  durationMinutes: number; price: number; maxGroup: number; languages: string; photos: string;
  rating: number; reviewCount: number; views: number; opens: number; slotHours: number[];
  /** Only on these weekdays (0 = Sunday). Real receptive tours run 1-2 times a week. */
  weekdays?: number[];
  /** Reviews for "Lični favorit": from our app, or imported by the agency with proof */
  reviews?: { name: string; country: string; rating: number; text: string; source?: "APP" | "AGENCY" }[];
};

type AgencySeed = {
  owner: string; ownerName: string; name: string; city: string; logo: string; licenseNo: string; status: string;
  avgResponseMin: number; commissionRate: number; description: string; tours: TourSeed[];
  vouchers: { title: string; value: number; pointsCost: number }[];
  licenseKind?: "ORGANIZER" | "INTERMEDIARY" | "GUIDE";
  /** Days from now until the license expires (re-check 30 days before, auto-pause after) */
  licenseExpiresInDays?: number;
  phone?: string; website?: string; instagram?: string;
  /** First partner agencies: 6 months without commission */
  commissionFreeDays?: number;
};

const AGENCIES: AgencySeed[] = [
  {
    owner: "beogradske@demo.rs", ownerName: "Beogradske priče", name: "Beogradske priče Travel", city: "Beograd", logo: "🏛️",
    licenseNo: "OTP 101/2024", status: "APPROVED", avgResponseMin: 35, commissionRate: 0.13, licenseKind: "ORGANIZER", licenseExpiresInDays: 400,
    phone: "+381 11 000 1010", website: "beogradskeprice.example", instagram: "@beogradskeprice.demo",
    description: "Licencirani vodiči i klasične ture po Beogradu: Kalemegdan, Zemun, Dedinje i krstarenja.",
    tours: [
      {
        title: "Kalemegdan i Knez Mihailova", category: "history", tags: { history: 3, art: 1 }, durationMinutes: 150, price: 15, maxGroup: 15,
        description: "Klasična tura sa licenciranim vodičem kroz Beogradsku tvrđavu, Pobednika i Knez Mihailovu. Saznaćeš zašto je grad rušen 44 puta i gde se kriju rimski bunari. Ulaznice za Rimski bunar su uključene.",
        descriptionEn: "Classic walk with a licensed guide through Belgrade Fortress and Knez Mihailova street. Includes the Roman Well entrance.",
        languages: "sr,en,de", photos: "🏰,🗿,🌇,🚶", rating: 4.8, reviewCount: 214, views: 820, opens: 240, slotHours: [10, 16],
        reviews: [
          { name: "Lena", country: "Nemačka", rating: 5, text: "Great guide, lots of stories and a calm pace. The group was big (15 people) but we could always hear her." },
          { name: "Kerem", country: "Turska", rating: 4, text: "Good classic overview. A bit crowded at the fortress and the start was 15 minutes late." },
          { name: "James", country: "Velika Britanija", rating: 5, text: "Perfect first-day tour. Relaxed walking, history explained simply, Roman Well was a highlight." },
          { name: "Wei", country: "Kina", rating: 4, text: "Interesting history. Departure was late again, otherwise very good.", source: "AGENCY" },
        ],
      },
      {
        title: "Zalazak sunca: krstarenje Savom i Dunavom", category: "nature", tags: { nature: 3, nightlife: 1 }, durationMinutes: 120, price: 25, maxGroup: 30,
        description: "Dva sata brodom uz piće dobrodošlice i pogled na ušće, Kalemegdan i Zemun.",
        descriptionEn: "",
        languages: "sr,en", photos: "⛴️,🌅", rating: 4.6, reviewCount: 98, views: 640, opens: 150, slotHours: [18],
        reviews: [
          { name: "Sofia", country: "Španija", rating: 5, text: "Beautiful sunset and a relaxed evening, very calm and romantic." },
          { name: "Luca", country: "Italija", rating: 4, text: "Nice views but the boat was full and loud music made it hard to talk." },
        ],
      },
      {
        title: "Gastro šetnja: od pijace do kafane", category: "food", tags: { food: 3, history: 1, shopping: 2 }, durationMinutes: 210, price: 39, maxGroup: 10,
        description: "Kalenić pijaca, degustacija sireva i kajmaka, burek u pravoj pekari i ručak u kafani starijoj od sto godina. Vodič je licencirani sommelier i zna priču iza svakog jela. Uključeno šest degustacija i jedno piće.",
        descriptionEn: "Kalenić market, cheese and kajmak tasting, real burek and lunch in a century-old kafana. Six tastings and a drink included.",
        languages: "sr,en,de,fr", photos: "🧀,🥐,🍷,🥘", rating: 4.9, reviewCount: 156, views: 590, opens: 230, slotHours: [11],
        reviews: [
          { name: "Sofia", country: "Španija", rating: 5, text: "Small group of six, we tasted everything and the guide knew every vendor at the market. Come hungry!" },
          { name: "Lena", country: "Nemačka", rating: 5, text: "Best food tour I have done. Slow pace, lots of local stories, the kafana lunch was huge." },
          { name: "James", country: "Velika Britanija", rating: 4, text: "Delicious and fun, but 3.5 hours of eating is a lot. Small group, very personal." },
        ],
      },
    ],
    vouchers: [
      { title: "Vaučer 20 € za bilo koju turu", value: 20, pointsCost: 30 },
      { title: "Krstarenje za dvoje", value: 50, pointsCost: 70 },
    ],
  },
  {
    owner: "bwt@demo.rs", ownerName: "Belgrade Walking Tours", name: "Belgrade Walking Tours", city: "Beograd", logo: "🚶",
    licenseNo: "APR: organizator putovanja (demo)", status: "APPROVED", avgResponseMin: 45, commissionRate: 0.13, licenseKind: "ORGANIZER",
    licenseExpiresInDays: 300, commissionFreeDays: 150,
    description: "Receptivna agencija: tematske ture po Beogradu i izleti po Vojvodini. Cene po odrasloj osobi, deca besplatno, bez grupnih popusta.",
    tours: [
      {
        title: "Communist Tour", category: "history", tags: { history: 3, hidden: 1, art: 1 }, durationMinutes: 165, price: 20, maxGroup: 15,
        description: "Socijalistički Beograd: Kuća cveća, blokovi Novog Beograda i priče iz Jugoslavije. Termin samo četvrtkom u 15h.",
        descriptionEn: "Socialist Belgrade: House of Flowers, New Belgrade blocks and stories from Yugoslavia. Thursdays at 15:00 only.",
        languages: "en", photos: "☭,🏢,🚋", rating: 4.8, reviewCount: 3, views: 360, opens: 110, slotHours: [15], weekdays: [4],
        reviews: [
          { name: "Tom", country: "Velika Britanija", rating: 5, text: "Fascinating, the guide grew up in New Belgrade and told personal stories. Small group, relaxed pace." },
          { name: "Anna", country: "Nemačka", rating: 5, text: "Brutalism lovers, this is it. Calm walking, lots of time for photos." },
          { name: "Mark", country: "SAD", rating: 4, text: "Great content, but we waited 20 minutes for a late start.", source: "AGENCY" },
        ],
      },
      {
        title: "Underground Secrets of Belgrade", category: "hidden", tags: { hidden: 3, history: 2 }, durationMinutes: 165, price: 20, maxGroup: 15,
        description: "Rimski bunari, barutana i tuneli ispod Kalemegdana. Sredom i nedeljom u 15h.",
        descriptionEn: "Roman wells, a powder magazine and tunnels below Kalemegdan. Wednesdays and Sundays at 15:00.",
        languages: "en", photos: "🕳️,🕯️,🏰", rating: 4.7, reviewCount: 2, views: 300, opens: 95, slotHours: [15], weekdays: [3, 0],
        reviews: [
          { name: "Kerem", country: "Turska", rating: 5, text: "Spooky and fun, the bunker part was amazing. Bring a jacket, it is cold underground." },
          { name: "Sofia", country: "Španija", rating: 4, text: "Interesting, but the group was large and some tunnels felt crowded." },
        ],
      },
      {
        title: "Pannonian Fairy Tale (Novi Sad i Fruška gora)", category: "nature", tags: { nature: 2, food: 2, history: 2 }, durationMinutes: 480, price: 69, maxGroup: 8,
        description: "Ceo dan: Novi Sad, Petrovaradin, Sremski Karlovci i degustacija vina. Uključeni prevoz od smeštaja, ulaznice i degustacija.",
        descriptionEn: "Full day: Novi Sad, Petrovaradin, Sremski Karlovci and a wine tasting. Pick-up, tickets and tasting included.",
        languages: "en", photos: "🍷,🏰,🌾", rating: 4.9, reviewCount: 2, views: 240, opens: 80, slotHours: [9],
        reviews: [
          { name: "Lena", country: "Nemačka", rating: 5, text: "Small group in a minivan, calm and well organised. Wine tasting was the highlight." },
          { name: "James", country: "Velika Britanija", rating: 5, text: "Long day but relaxed pace, pick-up from the hotel made it easy." },
        ],
      },
    ],
    vouchers: [],
  },
  {
    owner: "yugotour@demo.rs", ownerName: "Yugotour", name: "Yugotour", city: "Beograd", logo: "🚗",
    licenseNo: "APR: organizator putovanja (demo)", status: "APPROVED", avgResponseMin: 70, commissionRate: 0.15, licenseKind: "ORGANIZER",
    licenseExpiresInDays: 25, commissionFreeDays: 150,
    description: "Privatne ture u starom Yugu. Kod agencije se plaća gotovinom vozaču ili karticom u kancelariji; preko nas karticom unapred. Jedan gost plaća višu cenu.",
    tours: [
      {
        title: "Rise & Fall of a Nation", category: "history", tags: { history: 3, hidden: 1 }, durationMinutes: 240, price: 65, maxGroup: 3,
        description: "Četiri sata vožnje u Yugu kroz istoriju Jugoslavije: Kuća cveća, Novi Beograd i Generalštab. Cena za jednog gosta je 95 €.",
        descriptionEn: "Four hours in a Yugo through Yugoslav history. A single guest pays 95 €.",
        languages: "en", photos: "🚗,☭,🏢", rating: 4.9, reviewCount: 2, views: 280, opens: 90, slotHours: [10],
        reviews: [
          { name: "Mark", country: "SAD", rating: 5, text: "Driving around in a Yugo with a guide who lived through it all. Personal, private, unforgettable." },
          { name: "Anna", country: "Nemačka", rating: 5, text: "Private tour, so the pace was exactly what we wanted. Pricey for one person but worth it." },
        ],
      },
      {
        title: "Grand Yugotour", category: "history", tags: { history: 3, food: 1, hidden: 2 }, durationMinutes: 390, price: 100, maxGroup: 3,
        description: "Šest do sedam sati: sve iz kraće ture plus ručak, Avala i skrivena mesta. Cena za jednog gosta je 150 €.",
        descriptionEn: "Six to seven hours: everything from the short tour plus lunch, Avala and hidden spots. A single guest pays 150 €.",
        languages: "en", photos: "🚗,🗼,🍽️", rating: 4.8, reviewCount: 1, views: 150, opens: 60, slotHours: [9],
        reviews: [
          { name: "Tom", country: "Velika Britanija", rating: 5, text: "Long but never boring. Lunch stop was great; the car is cramped for three adults." },
        ],
      },
    ],
    vouchers: [],
  },
  {
    owner: "dunav@demo.rs", ownerName: "Dunav Explorer", name: "Dunav Explorer", city: "Beograd", logo: "⛵",
    licenseNo: "OTP 233/2023", status: "APPROVED", avgResponseMin: 180, commissionRate: 0.12, licenseKind: "INTERMEDIARY", licenseExpiresInDays: 200,
    phone: "+381 11 000 2020", website: "dunavexplorer.example",
    description: "Izleti iz Beograda: Đerdap, Smederevo, Fruška gora i vinarije.",
    tours: [
      {
        title: "Celodnevni izlet na Đerdap", category: "nature", tags: { nature: 3, history: 2 }, durationMinutes: 720, price: 65, maxGroup: 20,
        description: "Lepenski vir, Golubačka tvrđava i vožnja brodom kroz najveću klisuru u Evropi. Polazak iz centra Beograda u 7h, povratak oko 19h. Uključen prevoz, vodič i ulaznice.",
        descriptionEn: "Lepenski Vir, Golubac fortress and a boat ride through Europe's largest gorge. Transport, guide and tickets included.",
        languages: "sr,en", photos: "🏞️,🏰,🚤", rating: 4.7, reviewCount: 61, views: 410, opens: 120, slotHours: [7],
      },
      {
        title: "Fruška gora: vino i manastiri (2 dana)", category: "nature", tags: { nature: 2, food: 2, history: 2 }, durationMinutes: 2 * 1440, price: 149, maxGroup: 12,
        description: "Dva dana po Fruškoj gori: tri manastira, dve vinarije sa degustacijom, noćenje u etno kući i šetnja do Stražilova.",
        descriptionEn: "Two days on Fruška Gora: monasteries, wineries with tastings, a night in an ethno house.",
        languages: "sr,en", photos: "🍇,⛪,🌲", rating: 4.5, reviewCount: 22, views: 210, opens: 70, slotHours: [8],
      },
    ],
    vouchers: [{ title: "50% popusta na izlet na Đerdap", value: 32, pointsCost: 45 }],
  },
  {
    owner: "petrovaradin@demo.rs", ownerName: "Petrovaradin Tours", name: "Petrovaradin Tours", city: "Novi Sad", logo: "🏰",
    licenseNo: "OTP 054/2024", status: "APPROVED", avgResponseMin: 50, commissionRate: 0.12, licenseKind: "ORGANIZER", licenseExpiresInDays: 500,
    phone: "+381 21 000 3030", website: "petrovaradintours.example",
    description: "Novi Sad, Petrovaradin, fruškogorski manastiri i Sremski Karlovci.",
    tours: [
      {
        title: "Novi Sad u jednom danu", category: "history", tags: { history: 3, art: 2, hidden: 1 }, durationMinutes: 240, price: 20, maxGroup: 15,
        description: "Centar, Dunavski park, Petrovaradinska tvrđava i podzemni hodnici sa licenciranim vodičem. Završetak uz pogled na Dunav sa sata koji ide unazad.",
        descriptionEn: "Old town, Danube park, Petrovaradin fortress and its underground tunnels with a licensed guide.",
        languages: "sr,en,de", photos: "🏰,🕰️,🌉", rating: 4.7, reviewCount: 88, views: 380, opens: 130, slotHours: [10],
      },
      {
        title: "Sremski Karlovci i degustacija bermeta", category: "food", tags: { food: 3, history: 2 }, durationMinutes: 300, price: 35, maxGroup: 12,
        description: "Barokni Karlovci, Stražilovo i degustacija bermeta u porodičnoj vinariji.",
        descriptionEn: "Baroque Sremski Karlovci and a bermet wine tasting at a family winery.",
        languages: "sr,en", photos: "🍷,⛪", rating: 4.6, reviewCount: 40, views: 260, opens: 90, slotHours: [13],
      },
    ],
    vouchers: [{ title: "Vaučer 25 € za ture po Vojvodini", value: 25, pointsCost: 40 }],
  },
  {
    owner: "nisheritage@demo.rs", ownerName: "Niš Heritage", name: "Niš Heritage Travel", city: "Niš", logo: "⚔️",
    licenseNo: "OTP 078/2024", status: "APPROVED", avgResponseMin: 90, commissionRate: 0.12, licenseKind: "ORGANIZER", licenseExpiresInDays: 365,
    phone: "+381 18 000 4040", website: "nisheritage.example",
    description: "Rimski Niš, Sićevačka klisura i Soko Banja.",
    tours: [
      {
        title: "Rimski Niš: Medijana i tvrđava", category: "history", tags: { history: 3, art: 1 }, durationMinutes: 180, price: 18, maxGroup: 15,
        description: "Konstantinov grad sa licenciranim vodičem: Medijana, tvrđava i Ćele kula, sa ulaznicama.",
        descriptionEn: "Constantine's city with a licensed guide: Mediana, the fortress and Skull Tower, tickets included.",
        languages: "sr,en", photos: "🏛️,💀", rating: 4.5, reviewCount: 35, views: 190, opens: 60, slotHours: [10],
      },
    ],
    vouchers: [{ title: "Vaučer 15 € za ture po jugu Srbije", value: 15, pointsCost: 25 }],
  },
  {
    owner: "savawalks@demo.rs", ownerName: "Sava Walks", name: "Sava Walks (licencirani vodič)", city: "Beograd", logo: "🚶",
    licenseNo: "LV 3312/2025", status: "PENDING", avgResponseMin: 120, commissionRate: 0.12, licenseKind: "GUIDE", licenseExpiresInDays: 700,
    instagram: "@savawalks.demo",
    description: "Samostalna licencirana vodičica: Zemun i Gardoš na tri jezika. Čeka odobrenje licence.",
    tours: [
      {
        title: "Zemun i Gardoš", category: "history", tags: { history: 2, nature: 1, food: 1 }, durationMinutes: 150, price: 12, maxGroup: 10,
        description: "Šetnja kroz stari Zemun, kula Sibinjanin Janka i riba na keju.",
        descriptionEn: "", languages: "sr,en,it", photos: "🗼", rating: 0, reviewCount: 0, views: 0, opens: 0, slotHours: [15],
      },
    ],
    vouchers: [],
  },
];

const SPOTS = [
  { author: "marko@demo.rs", city: "Beograd", area: "Dorćol", title: "Pekara bez imena u Dobračinoj", category: "food", photo: "🥐", lat: 44.8234, lng: 20.4640, saves: 7,
    description: "Radi od pet ujutru i nema natpis, samo red ljudi ispred. Burek sa sirom je bolji nego u bilo kojoj poznatoj pekari." },
  { author: "jelena@demo.rs", city: "Beograd", area: "Stari grad", title: "Kosančićev venac pred zalazak", category: "history", photo: "🌇", lat: 44.8172, lng: 20.4522, saves: 4,
    description: "Kaldrma, pogled na Savu i najmirnije mesto u centru. Dođi pola sata pre zalaska i sedi na zidić kod Narodne biblioteke." },
  { author: "jelena@demo.rs", city: "Beograd", area: "Savamala", title: "Dvorište sa muralima u Karađorđevoj", category: "art", photo: "🎨", lat: 44.8109, lng: 20.4502, saves: 3,
    description: "Iza neupadljive kapije krije se dvorište oslikano od zemlje do krova. Kapija je otvorena radnim danima do 18h." },
  { author: "stefan@demo.rs", city: "Beograd", area: "Savamala", title: "Splav bez reklame na Savi", category: "nightlife", photo: "🎶", lat: 44.8075, lng: 20.4440, saves: 5,
    description: "Mali splav gde dolaze lokalni DJ-evi utorkom. Nema ga na mapama, traži zeleno svetlo na keju posle Brankovog mosta." },
  { author: "marko@demo.rs", city: "Beograd", area: "Zemun", title: "Riblja čorba kod ribara na keju", category: "food", photo: "🐟", lat: 44.8440, lng: 20.4120, saves: 2,
    description: "Ribari kuvaju čorbu u kotliću vikendom od podneva. Plati koliko misliš da vredi, a priča o Dunavu je besplatna." },
  { author: "ana@demo.rs", city: "Novi Sad", area: "Štrand", title: "Ribarac umesto Štranda", category: "nature", photo: "🌿", lat: 45.2390, lng: 19.8600, saves: 3,
    description: "Leti je Štrand pun, a Ribarac ima mir, senku i riblje restorane na vodi. Do njega se stiže biciklom za deset minuta." },
  { author: "jovana@demo.rs", city: "Niš", area: "Centar", title: "Pljeskavica kod Kalče", category: "food", photo: "🍔", lat: 43.3180, lng: 21.8930, saves: 6,
    description: "Mala radnja iza tržnog centra radi do dva posle ponoći. Lokalci tvrde da je to najbolja pljeskavica u gradu." },
  { author: "nikola@demo.rs", city: "Niš", area: "Tvrđava", title: "Tajni ulaz u tvrđavu sa Nišave", category: "history", photo: "🏰", lat: 43.3245, lng: 21.8940, saves: 2,
    description: "Uska kapija sa strane reke vodi direktno do hamama. Turisti uvek ulaze na Stambol kapiju i propuste ovaj deo." },
];

const PENDING_SPOTS = [
  { author: "milica@demo.rs", city: "Beograd", area: "Vračar", title: "Antikvarnica sa kafom u Njegoševoj", category: "shopping", photo: "📚", lat: 44.8030, lng: 20.4720, autoFlags: "",
    description: "Antikvarnica u kojoj možeš da popiješ kafu između polica. Vlasnik preporučuje knjige o Beogradu na pet jezika." },
  { author: "stefan@demo.rs", city: "Beograd", area: "Savamala", title: "Klub sa najjeftinijim pićem", category: "nightlife", photo: "🍹", lat: 44.8090, lng: 20.4470, autoFlags: "advertising,contact",
    description: "Najbolja akcija u gradu, kupi dva pića a treće dobijaš. Piši mi na instagram @stefan.bg za listu. Radi do jutra." },
];

/** Level 2 facts we keep (never the document): path, date, check ID, 18+, issuing country. */
function verified(path: "A" | "B" | "DOC", daysAgo: number, docCountry: string) {
  const when = at(daysAgo, 10);
  return {
    verificationPath: path,
    verifiedAt: when,
    verificationCheckId: path === "B" ? "team:admin@demo.rs" : `didit-sandbox-${Math.abs(daysAgo)}${docCountry}`,
    ageOver18: true,
    docCountry,
  };
}

const COUNTRIES = ["Turska", "Nemačka", "Kina", "Velika Britanija", "SAD", "BiH", "Italija", "Francuska"];

async function wipe() {
  // Order matters only for readability; relations cascade.
  await db.vouch.deleteMany();
  await db.savedTour.deleteMany();
  await db.tourReview.deleteMany();
  await db.supportTicket.deleteMany();
  await db.redemption.deleteMany();
  await db.voucher.deleteMany();
  await db.tourRecommendation.deleteMany();
  await db.booking.deleteMany();
  await db.tourSlot.deleteMany();
  await db.tour.deleteMany();
  await db.agency.deleteMany();
  await db.pointsEntry.deleteMany();
  await db.questionnaireResponse.deleteMany();
  await db.savedSpot.deleteMany();
  await db.hiddenSpot.deleteMany();
  await db.safetyIncident.deleteMany();
  await db.reliabilityEvent.deleteMany();
  await db.block.deleteMany();
  await db.report.deleteMany();
  await db.review.deleteMany();
  await db.message.deleteMany();
  await db.meetup.deleteMany();
  await db.publicPlace.deleteMany();
  await db.user.deleteMany();
}

async function main() {
  console.log("Wiping database…");
  await wipe();
  const passwordHash = await bcrypt.hash(PASSWORD, 10);

  // ---- Admin ----
  await db.user.create({
    data: { email: "admin@demo.rs", name: "Tim moderacije", role: "ADMIN", city: "Beograd", passwordHash, verificationLevel: 2, avatar: "🛡️" },
  });

  // ---- Public places ----
  const places: Record<string, { id: string; name: string }[]> = {};
  for (const [city, list] of Object.entries(PLACES)) {
    places[city] = [];
    for (const p of list) places[city].push(await db.publicPlace.create({ data: { city, ...p, safeSpot: !!p.safeSpot } }));
  }

  // ---- Insiders ----
  const insiders: Record<string, { id: string; city: string }> = {};
  for (const s of INSIDERS) {
    const u = await db.user.create({
      data: {
        email: s.email, name: s.name, role: "INSIDER", city: s.city, passwordHash, neighborhood: s.neighborhood, gender: s.gender,
        bio: s.bio, languages: s.languages, profile: s.profile, availability: s.availability, phone: s.phone, avatar: `/avatars/${s.email.split("@")[0]}.jpg`, // AI-generated faces of people who do not exist (demo)
        verificationLevel: s.level, identityConsentAt: s.level >= 2 ? new Date(now.getTime() - 120 * DAY) : null,
        ...(s.level >= 2 ? verified(s.founding ? "B" : "A", -120, "RS") : {}),
        foundingInsider: !!s.founding, acceptsNewExplorers: s.acceptsNew ?? true, videoIntroUrl: s.video ?? null,
        acceptsDocOnly: s.email === "marko@demo.rs", freeThisWeekend: ["stefan@demo.rs", "jelena@demo.rs", "teodora@demo.rs"].includes(s.email),
        trustedContact: "Sestra, +381 6x xxx xxxx", dataConsent: true, createdAt: new Date(now.getTime() - 200 * DAY),
      },
    });
    insiders[s.email] = { id: u.id, city: s.city };
    if (s.pastPoints > 0) {
      await db.pointsEntry.create({ data: { userId: u.id, amount: s.pastPoints, reason: "HISTORY", createdAt: new Date(now.getTime() - 150 * DAY) } });
    }
  }

  // ---- Past guests (history for reviews, badges, reliability) ----
  const guests: string[] = [];
  for (let i = 1; i <= 6; i++) {
    const g = await db.user.create({
      data: {
        email: `guest${i}@demo.com`, name: ["Lena", "Kerem", "Wei", "James", "Sofia", "Luca"][i - 1], role: "EXPLORER", city: "Beograd",
        country: ["Nemačka", "Turska", "Kina", "Velika Britanija", "Španija", "Italija"][i - 1], passwordHash,
        languages: ["de,en", "tr,en", "zh,en", "en", "es,en", "it,en,fr"][i - 1],
        profile: prof({ food: 2, history: 2, art: 1, nightlife: 1 }, { styles: ["walk", "coffee"] }),
        verificationLevel: 2, identityConsentAt: new Date(now.getTime() - 90 * DAY), conductAcceptedAt: new Date(now.getTime() - 90 * DAY),
        // Luca chose "document only": he may request only Ourbanites who accept that (Marko does)
        ...verified(i === 6 ? "DOC" : "A", -90, ["DE", "TR", "CN", "GB", "ES", "IT"][i - 1]),
        avatar: ["👩", "🧑", "👨", "🧑‍🦰", "👩‍🦱", "🧔‍♂️"][i - 1], dataConsent: true,
      },
    });
    guests.push(g.id);
  }

  /** Completed meetup with two published reviews, ledger entries for the Insider. */
  async function heldMeetup(insiderEmail: string, guestIdx: number, daysAgo: number, hour: number, topic: string, language: string, ratingE: number[], ratingI: number[], responseMin: number) {
    const ins = insiders[insiderEmail];
    const startsAt = at(-daysAgo, hour);
    const endsAt = new Date(startsAt.getTime() + 2.5 * H);
    const createdAt = new Date(startsAt.getTime() - 3 * DAY);
    const place = places[ins.city][guestIdx % places[ins.city].length];
    const avgE = ratingE.reduce((a, b) => a + b, 0) / 4;
    const points = 10 + (avgE >= 4.5 ? 2 : 0) + (responseMin < 120 ? 1 : 0);
    const m = await db.meetup.create({
      data: {
        explorerId: guests[guestIdx], insiderId: ins.id, requestedDate: startsAt, style: "walk", topic, language, groupSize: 1,
        message: "Zdravo! Prvi put sam u gradu i volim da upoznam lokalnu kuhinju i priče. Biće mi drago da se vidimo.",
        status: "COMPLETED", matchScore: 70 + ((guestIdx * 7) % 25), placeId: place.id, startsAt, endsAt,
        respondedAt: new Date(createdAt.getTime() + responseMin * 60_000), confirmedAt: new Date(createdAt.getTime() + DAY),
        explorerCheckIn: startsAt, insiderCheckIn: startsAt, endCheckOkAt: endsAt, pointsAwarded: points, createdAt,
      },
    });
    const [p1, c1, s1, m1] = ratingE;
    const [p2, c2, s2, m2] = ratingI;
    await db.review.create({ data: { meetupId: m.id, authorId: guests[guestIdx], targetId: ins.id, punctuality: p1, communication: c1, safety: s1, profileMatch: m1, flagged: s1 < 3, comment: s1 < 3 ? "He kept pushing to go somewhere else after dinner. I felt uneasy." : "Odlično iskustvo, preporuka!", createdAt: new Date(endsAt.getTime() + H) } });
    await db.review.create({ data: { meetupId: m.id, authorId: ins.id, targetId: guests[guestIdx], punctuality: p2, communication: c2, safety: s2, profileMatch: m2, comment: "Prijatna osoba, tačna i zainteresovana.", createdAt: new Date(endsAt.getTime() + 2 * H) } });
    const reviewedAt = new Date(endsAt.getTime() + 2 * H);
    await db.pointsEntry.create({ data: { userId: ins.id, amount: 10, reason: "MEETUP", refId: m.id, createdAt: reviewedAt } });
    if (avgE >= 4.5) await db.pointsEntry.create({ data: { userId: ins.id, amount: 2, reason: "HIGH_RATING", refId: m.id, createdAt: reviewedAt } });
    if (responseMin < 120) await db.pointsEntry.create({ data: { userId: ins.id, amount: 1, reason: "FAST_REPLY", refId: m.id, createdAt: m.respondedAt! } });
    return m;
  }

  const great = [5, 5, 5, 5];
  const good = [5, 4, 5, 4];
  // Marko: 6 food meetups, avg >= 4.5 -> Gurman; this month too -> leaderboard
  for (let g = 0; g < 6; g++) await heldMeetup("marko@demo.rs", g, [2, 4, 12, 25, 40, 60][g], 18, "food", g % 2 ? "en" : "de", g === 3 ? good : great, great, 90);
  // Jelena: 5 meetups in en/fr/sr -> Poliglota
  for (let g = 0; g < 5; g++) await heldMeetup("jelena@demo.rs", g, [3, 9, 20, 33, 50][g], 11, g < 3 ? "art" : "history", ["en", "fr", "sr", "en", "fr"][g], great, great, 150);
  // Stefan: 5 evening meetups, fast replies -> Noćna ptica + Munjevit
  for (let g = 0; g < 5; g++) await heldMeetup("stefan@demo.rs", g, [1, 6, 15, 28, 45][g], 22, "nightlife", "en", good, good, 20);
  // Milica: 1 meetup
  await heldMeetup("milica@demo.rs", 0, 18, 10, "art", "es", great, great, 300);
  // Nikola: 5 history meetups -> Istoričar
  for (let g = 0; g < 5; g++) await heldMeetup("nikola@demo.rs", g, [4, 11, 22, 35, 55][g], 10, "history", "en", great, great, 100);
  // Jovana: 4 food meetups
  for (let g = 0; g < 4; g++) await heldMeetup("jovana@demo.rs", g, [3, 14, 30, 47][g], 19, "food", g === 2 ? "ru" : "en", great, great, 60);
  // Ana: 3 meetups
  for (let g = 0; g < 3; g++) await heldMeetup("ana@demo.rs", g, [5, 19, 38][g], 9, "nature", g === 1 ? "it" : "en", great, good, 80);
  // Teodora: 2 meetups
  for (let g = 0; g < 2; g++) await heldMeetup("teodora@demo.rs", g, [8, 26][g], 20, "art", "de", good, great, 200);
  // Luka: 2 meetups, one with an unsafe rating (flagged for the admin)
  await heldMeetup("luka@demo.rs", 0, 10, 17, "sport", "tr", good, great, 140);
  await heldMeetup("luka@demo.rs", 1, 2, 17, "sport", "en", [3, 3, 2, 3], good, 140);
  // Reliability: one late cancellation for Teodora
  await db.reliabilityEvent.create({ data: { userId: insiders["teodora@demo.rs"].id, kind: "LATE_CANCEL", createdAt: at(-12, 12) } });

  // ---- Hidden spots ----
  const spotIds: string[] = [];
  for (const s of SPOTS) {
    const spot = await db.hiddenSpot.create({
      data: {
        authorId: insiders[s.author].id, city: s.city, area: s.area, title: s.title, description: s.description, category: s.category,
        lat: s.lat, lng: s.lng, photo: s.photo, status: "APPROVED", reviewedAt: at(-20, 12), saveBonusPaid: s.saves >= 5, createdAt: at(-25, 12),
      },
    });
    spotIds.push(spot.id);
    await db.pointsEntry.create({ data: { userId: insiders[s.author].id, amount: 3, reason: "SPOT", refId: spot.id, createdAt: at(-20, 12) } });
    if (s.saves >= 5) await db.pointsEntry.create({ data: { userId: insiders[s.author].id, amount: 2, reason: "SPOT_SAVES", refId: spot.id, createdAt: at(-3, 12) } });
  }
  for (const s of PENDING_SPOTS) {
    await db.hiddenSpot.create({
      data: { authorId: insiders[s.author].id, city: s.city, area: s.area, title: s.title, description: s.description, category: s.category, lat: s.lat, lng: s.lng, photo: s.photo, autoFlags: s.autoFlags, createdAt: at(-1, 15) },
    });
  }

  // ---- Questionnaires: approved (with points) and one pending for the moderator ----
  const qa = [
    { email: "marko@demo.rs", id: "food", points: 3, answers: { burek: "Pekara u Dobračinoj 2, radi od 5h, burek sa sirom i jogurt za 250 dinara.", price: "20to40", touristTrap: 4 } },
    { email: "jelena@demo.rs", id: "visitors", points: 2, answers: { safety: 4, transport: 3, missed: "art" } },
    { email: "stefan@demo.rs", id: "visitors", points: 2, answers: { safety: 4, transport: 2, missed: "nightlife" } },
    { email: "nikola@demo.rs", id: "visitors", points: 2, answers: { safety: 5, transport: 3, missed: "history" } },
    { email: "jovana@demo.rs", id: "food", points: 3, answers: { burek: "Burek kod Bate u Obrenovićevoj, sa mesom, posle 10h ga nema.", price: "lt20", touristTrap: 2 } },
  ];
  for (const q of qa) {
    await db.questionnaireResponse.create({
      data: { userId: insiders[q.email].id, questionnaireId: q.id, city: insiders[q.email].city, answers: JSON.stringify(q.answers), status: "APPROVED", points: q.points, createdAt: at(-15, 10), reviewedAt: at(-14, 10) },
    });
    await db.pointsEntry.create({ data: { userId: insiders[q.email].id, amount: q.points, reason: "QUESTIONNAIRE", createdAt: at(-14, 10) } });
  }
  await db.questionnaireResponse.create({
    data: {
      userId: insiders["jelena@demo.rs"].id, questionnaireId: "events", city: "Beograd", status: "PENDING", points: 5, createdAt: at(0, 9),
      answers: JSON.stringify({ event: "U subotu od 19h otvaranje izložbe mladih ilustratora u dvorištu Kvake 22, ulaz slobodan, dolaze uglavnom studenti.", kind: "culture" }),
    },
  });

  // ---- Pro Guides, tours, slots, vouchers ----
  const tourIds: Record<string, string> = {};
  const slotIds: Record<string, string[]> = {};
  for (const a of AGENCIES) {
    const owner = await db.user.create({
      data: { email: a.owner, name: a.ownerName, role: "PRO_GUIDE", city: a.city, passwordHash, verificationLevel: a.status === "APPROVED" ? 3 : 1, avatar: a.logo, languages: "sr,en" },
    });
    const agency = await db.agency.create({
      data: {
        ownerId: owner.id, name: a.name, city: a.city, logo: a.logo, licenseNo: a.licenseNo, status: a.status, description: a.description,
        avgResponseMin: a.avgResponseMin, commissionRate: a.commissionRate, approvedAt: a.status === "APPROVED" ? at(-180, 12) : null,
        licenseKind: a.licenseKind ?? "ORGANIZER", licenseExpiresAt: a.licenseExpiresInDays ? at(a.licenseExpiresInDays, 0) : null,
        phone: a.phone ?? null, website: a.website ?? null, instagram: a.instagram ?? null,
        commissionFreeUntil: a.commissionFreeDays ? at(a.commissionFreeDays, 0) : null,
        vouchers: { create: a.vouchers },
      },
    });
    for (const t of a.tours) {
      const { slotHours, tags, weekdays, reviews, ...rest } = t;
      const tour = await db.tour.create({ data: { ...rest, agencyId: agency.id, city: a.city, tags: JSON.stringify(tags) } });
      for (const [i, r] of (reviews ?? []).entries()) {
        await db.tourReview.create({ data: { tourId: tour.id, authorName: r.name, country: r.country, rating: r.rating, text: r.text, source: r.source ?? "APP", createdAt: at(-5 - i * 6, 12) } });
      }
      tourIds[t.title] = tour.id;
      slotIds[t.title] = [];
      for (let d = 0; d <= 9; d++) {
        for (const h of slotHours) {
          if (t.durationMinutes >= 1440 && d % 3 !== 1) continue;
          if (weekdays && !weekdays.includes(at(d, h).getDay())) continue;
          const slot = await db.tourSlot.create({ data: { tourId: tour.id, startsAt: at(d, h), capacity: t.maxGroup } });
          slotIds[t.title].push(slot.id);
        }
      }
    }
  }

  // Insiders recommend a tour (5+ -> "Insiders' pick")
  for (const email of ["marko@demo.rs", "jelena@demo.rs", "stefan@demo.rs", "milica@demo.rs", "jovana@demo.rs"]) {
    await db.tourRecommendation.create({ data: { insiderId: insiders[email].id, tourId: tourIds["Gastro šetnja: od pijace do kafane"] } });
  }

  // ---- Demo Explorers ----
  const emma = await db.user.create({
    data: {
      email: "emma@demo.com", name: "Emma", role: "EXPLORER", city: "Beograd", country: "Nemačka", gender: "F", passwordHash, avatar: "🎒",
      languages: "en,de", tripStart: at(0, 0), tripEnd: at(4, 23), verificationLevel: 2, identityConsentAt: at(-1, 10), ...verified("A", -1, "DE"),
      phone: "+49 151 0000 1111", trustedContact: "Anna (sestra), +49 151 0000 2222", dataConsent: true,
      profile: prof({ food: 3, nightlife: 2, history: 2, hidden: 2, art: 1 }, { tempo: 3, timeOfDay: 4, budget: 2, classicHidden: 4, spontaneity: 3, styles: ["streetfood", "walk", "bar"], group: "solo" }),
    },
  });
  await db.user.create({
    data: {
      email: "tom@demo.com", name: "Tom", role: "EXPLORER", city: "Novi Sad", country: "Velika Britanija", gender: "M", passwordHash, avatar: "🧳",
      languages: "en", verificationLevel: 1, phone: "+44 7700 900000",
    },
  });
  const sara = await db.user.create({
    data: {
      email: "sara@demo.com", name: "Sara", role: "EXPLORER", city: "Beograd", country: "SAD", gender: "F", passwordHash, avatar: "📸",
      languages: "en,fr", tripStart: at(-3, 0), tripEnd: at(3, 23), verificationLevel: 2, identityConsentAt: at(-4, 10), conductAcceptedAt: at(-4, 10),
      ...verified("A", -4, "US"),
      phone: "+1 202 555 0147", trustedContact: "Mia (cimerka), +1 202 555 0199", passPlan: "week", passUntil: at(4, 23), passPurchasedAt: at(-3, 9), dataConsent: true, linkedProfile: true,
      profile: prof({ art: 3, history: 2, food: 2, hidden: 3 }, { tempo: 2, timeOfDay: 3, budget: 2, classicHidden: 5, spontaneity: 3, styles: ["walk", "coffee"], group: "solo" }),
    },
  });

  // Saved tours: Sara (City Pass) can run "Lični favorit" on 3 of them; Emma saved 2 (free: short review summary only)
  for (const title of ["Gastro šetnja: od pijace do kafane", "Communist Tour", "Kalemegdan i Knez Mihailova", "Rise & Fall of a Nation"]) {
    await db.savedTour.create({ data: { userId: sara.id, tourId: tourIds[title] } });
  }
  for (const title of ["Underground Secrets of Belgrade", "Gastro šetnja: od pijace do kafane"]) {
    await db.savedTour.create({ data: { userId: emma.id, tourId: tourIds[title] } });
  }

  // Vouches ("poznajem ovu osobu") for new Ourbanites without reviews yet: from verified users with held meetups
  await db.vouch.create({ data: { fromId: insiders["ana@demo.rs"].id, toId: insiders["vuk@demo.rs"].id, createdAt: at(-6, 12) } });
  await db.vouch.create({ data: { fromId: insiders["marko@demo.rs"].id, toId: insiders["petar@demo.rs"].id, createdAt: at(-8, 12) } });
  await db.vouch.create({ data: { fromId: insiders["jelena@demo.rs"].id, toId: insiders["petar@demo.rs"].id, createdAt: at(-7, 12) } });

  // Sara + Jelena: agreed meetup happening right now (Safe Meet: check-in, phone visible, SOS)
  const startNow = new Date(now.getTime() - 20 * 60_000);
  startNow.setSeconds(0, 0);
  await db.meetup.create({
    data: {
      explorerId: sara.id, insiderId: insiders["jelena@demo.rs"].id, requestedDate: startNow, style: "walk", topic: "art", language: "en", groupSize: 1,
      message: "Hi Jelena! I'm a photographer from Washington and I love street art. I'd love to see the Savamala murals with someone who knows the stories behind them.",
      status: "CONFIRMED", matchScore: 91, placeId: places.Beograd[6].id, startsAt: startNow, endsAt: new Date(startNow.getTime() + 2 * H),
      respondedAt: at(-2, 13), confirmedAt: at(-2, 15), insiderCheckIn: new Date(now.getTime() - 15 * 60_000), createdAt: at(-2, 11),
      messages: {
        create: [
          { senderId: sara.id, body: "Hi Jelena! I'm a photographer from Washington and I love street art. I'd love to see the Savamala murals with someone who knows the stories behind them.", createdAt: at(-2, 11) },
          { senderId: insiders["jelena@demo.rs"].id, body: "Hi Sara! Happy to show you around. I proposed Mikser, it's a public café right next to the first mural.", createdAt: at(-2, 13) },
          { senderId: sara.id, body: "Perfect, see you there!", createdAt: at(-2, 15) },
        ],
      },
    },
  });
  // Sara + Stefan: held yesterday. Stefan already reviewed, Sara not yet -> reviews stay hidden until she does.
  const yStart = at(-1, 21);
  const yEnd = new Date(yStart.getTime() + 3 * H);
  const sm = await db.meetup.create({
    data: {
      explorerId: sara.id, insiderId: insiders["stefan@demo.rs"].id, requestedDate: yStart, style: "bar", topic: "nightlife", language: "en", groupSize: 1,
      message: "Hey Stefan! I want to see real Belgrade nightlife, not the tourist version. I'm fine with late nights and small places.",
      status: "CONFIRMED", matchScore: 74, placeId: places.Beograd[0].id, startsAt: yStart, endsAt: yEnd,
      respondedAt: at(-3, 12), confirmedAt: at(-3, 14), explorerCheckIn: yStart, insiderCheckIn: yStart, endCheckOkAt: yEnd, createdAt: at(-3, 11),
    },
  });
  await db.review.create({ data: { meetupId: sm.id, authorId: insiders["stefan@demo.rs"].id, targetId: sara.id, punctuality: 5, communication: 5, safety: 5, profileMatch: 5, comment: "Great company, on time, lots of fun." } });

  // Emma + Milica? No: Emma starts fresh. A pending request for Marko comes from guest Lena (Insider inbox demo).
  await db.meetup.create({
    data: {
      explorerId: guests[5], insiderId: insiders["marko@demo.rs"].id, requestedDate: at(2, 18), style: "streetfood", topic: "food", language: "en", groupSize: 2,
      message: "Ciao Marko! My partner and I are food lovers from Milan. We want to try real Serbian food, not the tourist menus. Burek, kajmak, everything!",
      status: "PENDING", matchScore: 83, createdAt: new Date(now.getTime() - 40 * 60_000),
      messages: { create: [{ senderId: guests[5], body: "Ciao Marko! My partner and I are food lovers from Milan. We want to try real Serbian food, not the tourist menus. Burek, kajmak, everything!", createdAt: new Date(now.getTime() - 40 * 60_000) }] },
    },
  });

  // Guided bookings: past confirmed ones and one pending for the Pro Guide to confirm
  let codeN = 1000;
  async function book(explorerId: string, title: string, slotIdx: number, groupSize: number, status: string, withPass = false) {
    const tour = await db.tour.findUniqueOrThrow({ where: { id: tourIds[title] }, include: { agency: true } });
    const q = bookingQuote(tour.price, groupSize, tour.agency.commissionRate, withPass);
    await db.booking.create({
      data: {
        tourId: tour.id, slotId: slotIds[title][slotIdx], explorerId, groupSize, totalPrice: q.total, commission: q.commission, discount: q.discount,
        status, code: `BK-${codeN++}`, respondedAt: status === "PENDING" ? null : now, createdAt: new Date(now.getTime() - (slotIdx + 1) * H),
      },
    });
  }
  await book(sara.id, "Gastro šetnja: od pijace do kafane", 1, 1, "PENDING", true);
  for (let g = 0; g < 4; g++) await book(guests[g], "Kalemegdan i Knez Mihailova", g, 2, "CONFIRMED");
  await book(guests[4], "Gastro šetnja: od pijace do kafane", 2, 2, "CONFIRMED");
  await book(guests[1], "Celodnevni izlet na Đerdap", 1, 1, "CONFIRMED");

  // ---- Reports: one open report (a second one would auto-suspend) ----
  await db.report.create({ data: { reporterId: guests[3], targetId: insiders["luka@demo.rs"].id, reason: "unsafe", details: "Insisted on changing the meeting place to his flat. I said no and we stayed at the café." } });

  // ---- Anonymous Explorers with consent, for partner aggregates (k >= 20 in Beograd only) ----
  const CITY_SPLIT = [...Array(26).fill("Beograd"), ...Array(12).fill("Novi Sad"), ...Array(8).fill("Niš")];
  const P = [
    { food: 3, nightlife: 2, history: 1 },
    { history: 3, art: 2, food: 1 },
    { nightlife: 3, food: 2, hidden: 1 },
    { nature: 3, sport: 2, food: 1 },
    { art: 3, hidden: 2, history: 1 },
    { food: 3, shopping: 2, history: 2 },
  ];
  for (let i = 0; i < CITY_SPLIT.length; i++) {
    const month = (now.getMonth() + (i % 4)) % 12;
    await db.user.create({
      data: {
        email: `anon${i + 1}@demo.com`, name: `Guest ${i + 1}`, role: "EXPLORER", city: CITY_SPLIT[i], country: COUNTRIES[i % COUNTRIES.length], passwordHash,
        languages: "en", dataConsent: i % 9 !== 0, verificationLevel: 1,
        tripStart: new Date(now.getFullYear(), month, 5 + (i % 20)), tripEnd: new Date(now.getFullYear(), month, 8 + (i % 20)),
        profile: prof(P[i % P.length], { styles: ["walk"], tempo: 1 + (i % 5), timeOfDay: 1 + ((i * 3) % 5) }),
      },
    });
  }

  // ---- Balances: points = lifetime - spent ----
  const sums = await db.pointsEntry.groupBy({ by: ["userId"], _sum: { amount: true } });
  for (const s of sums) {
    const total = s._sum.amount ?? 0;
    await db.user.update({ where: { id: s.userId }, data: { lifetimePoints: total, points: total } });
  }
  // Jelena already redeemed a voucher
  const v = await db.voucher.findFirstOrThrow({ where: { pointsCost: 30 } });
  await db.redemption.create({ data: { voucherId: v.id, userId: insiders["jelena@demo.rs"].id, code: "LOK-DEMO0001", pointsSpent: 30 } });
  await db.user.update({ where: { id: insiders["jelena@demo.rs"].id }, data: { points: { decrement: 30 } } });
  await db.pointsEntry.create({ data: { userId: insiders["jelena@demo.rs"].id, amount: -30, reason: "VOUCHER", refId: v.id, createdAt: at(-5, 12) } });

  const counts = {
    users: await db.user.count(),
    meetups: await db.meetup.count(),
    tours: await db.tour.count(),
    spots: await db.hiddenSpot.count(),
  };
  console.log("Seed done:", counts, "· password for all accounts:", PASSWORD, "· emma:", emma.email);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
