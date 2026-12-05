/**
 * Extra synthetic demo data: more Ourbanites and approved hidden spots so every city
 * (Beograd, Novi Sad, Niš, Kragujevac, Subotica) has at least 7 available Ourbanites and 20 spots.
 * All people are fictional, places are plausible but partly invented.
 *
 * addExtraDemo() is idempotent and never deletes or changes existing rows except bumping the
 * points balance of a spot author when it creates a spot for them.
 * Used at the end of prisma/seed.ts and standalone via `npm run db:extra` (prisma/seed-extra.ts).
 */
import type { PrismaClient } from "@prisma/client";
import { DAY, now, at, prof, avail, ALL_DAYS, verified, type InsiderSeed } from "./seed-helpers";

export const EXTRA_INSIDERS: InsiderSeed[] = [
  // ---- Beograd (+3) ----
  {
    email: "dragana@demo.rs", name: "Dragana", avatar: "🌿", city: "Beograd", neighborhood: "Zemun", gender: "F", level: 2,
    bio: "Biološkinja iz Zemuna. Gardoš, kej i Ada su moja svakodnevica, najviše volim jutarnje šetnje uz Dunav.",
    languages: "sr,en,de", phone: "+381 64 210 4410",
    profile: prof({ nature: 3, history: 2, food: 1, hidden: 2 }, { tempo: 3, timeOfDay: 1, budget: 1, classicHidden: 4, spontaneity: 2, styles: ["walk", "coffee"], group: "pair" }),
    availability: avail([0, 2, 4, 6], ["morning"], 3), pastPoints: 25,
  },
  {
    email: "nemanja@demo.rs", name: "Nemanja", avatar: "🏢", city: "Beograd", neighborhood: "Novi Beograd", gender: "M", level: 2,
    bio: "Arhitekta, odrastao u blokovima. Pokazujem Novi Beograd kakav jeste: brutalizam, basket i najbolja kineska hrana u gradu.",
    languages: "sr,en,zh", phone: "+381 63 318 2207",
    profile: prof({ art: 3, sport: 2, food: 2, hidden: 2 }, { tempo: 4, timeOfDay: 3, budget: 1, classicHidden: 5, spontaneity: 4, styles: ["walk", "streetfood", "activity"], group: "group" }),
    availability: avail([1, 3, 5, 6], ["afternoon", "evening"], 3), pastPoints: 55,
  },
  {
    email: "katarina@demo.rs", name: "Katarina", avatar: "🧺", city: "Beograd", neighborhood: "Vračar", gender: "F", level: 2,
    bio: "Novinarka i ljubiteljka pijaca. Subotom sam na Kaleniću pre osam, nedeljom u kajaku na Adi.",
    languages: "sr,en,es", phone: "+381 65 402 9931",
    profile: prof({ shopping: 3, food: 2, sport: 2, nature: 1 }, { tempo: 3, timeOfDay: 2, budget: 2, classicHidden: 3, spontaneity: 3, styles: ["coffee", "activity", "walk"], group: "solo" }),
    availability: avail([0, 5, 6], ["morning", "afternoon"], 2), pastPoints: 15,
  },
  // ---- Novi Sad (+5) ----
  {
    email: "milan@demo.rs", name: "Milan", avatar: "🏃", city: "Novi Sad", neighborhood: "Liman", gender: "M", level: 2,
    bio: "Student elektrotehnike i rekreativni trkač. Liman, kej i studentski klubovi, sve što student zna, a vodič ne.",
    languages: "sr,en", phone: "+381 62 117 5523",
    profile: prof({ sport: 3, nightlife: 2, food: 2 }, { tempo: 5, timeOfDay: 4, budget: 1, classicHidden: 4, spontaneity: 5, styles: ["activity", "bar"], group: "group" }),
    availability: avail(ALL_DAYS, ["evening"], 3), pastPoints: 10,
  },
  {
    email: "zuzana@demo.rs", name: "Zuzana", avatar: "🥨", city: "Novi Sad", neighborhood: "Podbara", gender: "F", level: 2,
    bio: "Slovakinja iz Kisača, živim na Podbari. Pričam o starim kućama, pijacama i kolačima kakve pravi moja baka.",
    languages: "sr,en,de", phone: "+381 63 552 1180",
    profile: prof({ history: 2, food: 3, nature: 2, shopping: 1 }, { tempo: 1, timeOfDay: 2, budget: 1, classicHidden: 3, spontaneity: 2, styles: ["walk", "coffee"], group: "solo" }),
    availability: avail([1, 2, 3, 6], ["morning", "afternoon"], 2), pastPoints: 35,
  },
  {
    email: "bojan@demo.rs", name: "Bojan", avatar: "🏰", city: "Novi Sad", neighborhood: "Petrovaradin", gender: "M", level: 2,
    bio: "Slikar sa ateljeom u tvrđavi. Znam stepenice, terase i podgrađe koje turisti preskoče na putu do sata.",
    languages: "sr,en,fr", phone: "+381 64 733 0412",
    profile: prof({ art: 3, history: 3, hidden: 2 }, { tempo: 2, timeOfDay: 3, budget: 2, classicHidden: 4, spontaneity: 3, styles: ["walk", "coffee"], group: "pair" }),
    availability: avail([2, 4, 6, 0], ["afternoon"], 3), pastPoints: 60,
  },
  {
    email: "nina@demo.rs", name: "Nina", avatar: "🛍️", city: "Novi Sad", neighborhood: "Stari grad", gender: "F", level: 2,
    bio: "Dizajnerka odeće. Vodim kroz pasaže, vintage radnje i poslastičarnice starog grada, uz dosta kafe.",
    languages: "sr,en,it", phone: "+381 60 281 6645",
    profile: prof({ shopping: 3, art: 2, food: 2 }, { tempo: 2, timeOfDay: 3, budget: 3, classicHidden: 3, spontaneity: 3, styles: ["coffee", "walk"], group: "pair" }),
    availability: avail([1, 3, 4, 5], ["afternoon"], 2), pastPoints: 20,
  },
  {
    email: "relja@demo.rs", name: "Relja", avatar: "🏐", city: "Novi Sad", neighborhood: "Štrand", gender: "M", level: 2,
    bio: "Spasilac na Štrandu leti, odbojkaš cele godine. Zalasci na sprudu i splavovi posle plaže su moja specijalnost.",
    languages: "sr,en,ru", phone: "+381 65 919 3307",
    profile: prof({ sport: 3, nature: 2, nightlife: 3 }, { tempo: 4, timeOfDay: 5, budget: 2, classicHidden: 3, spontaneity: 5, styles: ["activity", "bar"], group: "group" }),
    availability: avail([4, 5, 6, 0], ["afternoon", "evening"], 3), pastPoints: 5,
  },
  // ---- Niš (+4) ----
  {
    email: "marija@demo.rs", name: "Marija", avatar: "📖", city: "Niš", neighborhood: "Ćele kula", gender: "F", level: 2,
    bio: "Profesorka istorije. Ćele kulu i okolinu pokazujem polako, sa pričama koje se ne nalaze na tablama.",
    languages: "sr,en,fr", phone: "+381 61 340 7718",
    profile: prof({ history: 3, nature: 1, food: 2 }, { tempo: 1, timeOfDay: 2, budget: 1, classicHidden: 2, spontaneity: 1, styles: ["walk", "coffee"], group: "solo" }),
    availability: avail([1, 2, 3, 4, 5], ["morning"], 3), pastPoints: 45,
  },
  {
    email: "aleksandra@demo.rs", name: "Aleksandra", avatar: "🎻", city: "Niš", neighborhood: "Centar", gender: "F", level: 2,
    bio: "Muzičarka i vlasnica male galerije. Niš noću: kafane sa živom svirkom, otvaranja izložbi i pijaca sutradan ujutru.",
    languages: "sr,en,it", phone: "+381 64 605 2291",
    profile: prof({ nightlife: 3, art: 3, shopping: 1, food: 1 }, { tempo: 3, timeOfDay: 5, budget: 2, classicHidden: 3, spontaneity: 4, styles: ["bar", "walk"], group: "pair" }),
    availability: avail([3, 4, 5, 6], ["evening"], 2), pastPoints: 30,
  },
  {
    email: "filip@demo.rs", name: "Filip", avatar: "🛹", city: "Niš", neighborhood: "Kopitareva", gender: "M", level: 2,
    bio: "Skejter i kuvar u roštiljnici. Kopitareva, tvrđava i niški roštilj bez ulepšavanja.",
    languages: "sr,en", phone: "+381 63 488 1036",
    profile: prof({ food: 3, sport: 2, nightlife: 2 }, { tempo: 4, timeOfDay: 4, budget: 1, classicHidden: 4, spontaneity: 4, styles: ["streetfood", "activity", "bar"], group: "group" }),
    availability: avail([0, 1, 5, 6], ["afternoon", "evening"], 4), pastPoints: 15,
  },
  {
    email: "tamara@demo.rs", name: "Tamara", avatar: "🏛️", city: "Niš", neighborhood: "Medijana", gender: "F", level: 2,
    bio: "Arheološkinja na Medijani. Volim duge šetnje uz Nišavu i vinograde iznad grada.",
    languages: "sr,en,de,ru", phone: "+381 65 220 8814",
    profile: prof({ history: 3, nature: 3, hidden: 2 }, { tempo: 3, timeOfDay: 2, budget: 1, classicHidden: 5, spontaneity: 3, styles: ["walk", "activity"], group: "pair" }),
    availability: avail([0, 3, 6], ["morning", "afternoon"], 2), pastPoints: 70,
  },
  // ---- Kragujevac (+7) ----
  {
    email: "milos@demo.rs", name: "Miloš", avatar: "🦆", city: "Kragujevac", neighborhood: "Šumarice", gender: "M", level: 2,
    bio: "Šumar i rekreativac. Šumarice znam stazu po stazu, od spomen-parka do jezera.",
    languages: "sr,en", phone: "+381 64 377 1902",
    profile: prof({ nature: 3, history: 2, sport: 2 }, { tempo: 4, timeOfDay: 1, budget: 1, classicHidden: 3, spontaneity: 2, styles: ["walk", "activity"], group: "group" }),
    availability: avail(ALL_DAYS, ["morning"], 4), pastPoints: 40,
  },
  {
    email: "sanja@demo.rs", name: "Sanja", avatar: "🏭", city: "Kragujevac", neighborhood: "Centar", gender: "F", level: 2,
    bio: "Kustoskinja. Knežev arsenal, Stara livnica i priča o prvoj srpskoj prestonici, a posle ručak u kafani.",
    languages: "sr,en,de", phone: "+381 63 145 6670",
    profile: prof({ history: 3, art: 3, food: 2 }, { tempo: 2, timeOfDay: 3, budget: 2, classicHidden: 3, spontaneity: 2, styles: ["walk", "coffee"], group: "solo" }),
    availability: avail([1, 2, 3, 4, 5], ["afternoon"], 3), pastPoints: 50,
  },
  {
    email: "uros@demo.rs", name: "Uroš", avatar: "🎸", city: "Kragujevac", neighborhood: "Centar", gender: "M", level: 2,
    bio: "Gitarista u studentskom bendu. Kragujevac je studentski grad, i noću se to najbolje vidi.",
    languages: "sr,en,es", phone: "+381 62 804 3315",
    profile: prof({ nightlife: 3, sport: 2, food: 1 }, { tempo: 4, timeOfDay: 5, budget: 1, classicHidden: 4, spontaneity: 5, styles: ["bar", "activity"], group: "group" }),
    availability: avail([3, 4, 5, 6], ["evening"], 3), pastPoints: 10,
  },
  {
    email: "maja@demo.rs", name: "Maja", avatar: "🧺", city: "Kragujevac", neighborhood: "Stanovo", gender: "F", level: 2,
    bio: "Učiteljica sa Stanova. Buvljak, pekare i vidikovac iznad kraja, Kragujevac kakav lokalci žive.",
    languages: "sr,en", phone: "+381 60 512 7748",
    profile: prof({ shopping: 2, food: 2, hidden: 3 }, { tempo: 2, timeOfDay: 2, budget: 1, classicHidden: 5, spontaneity: 3, styles: ["walk", "streetfood"], group: "pair" }),
    availability: avail([0, 6], ["morning", "afternoon"], 2), pastPoints: 20,
  },
  {
    email: "djordje@demo.rs", name: "Đorđe", avatar: "🏺", city: "Kragujevac", neighborhood: "Centar", gender: "M", level: 2,
    bio: "Keramičar i zaljubljenik u istoriju. Amidžin konak, Stara crkva i radionice u centru grada.",
    languages: "sr,en,ru", phone: "+381 65 663 2094",
    profile: prof({ history: 2, shopping: 2, art: 2, hidden: 2 }, { tempo: 2, timeOfDay: 3, budget: 2, classicHidden: 4, spontaneity: 3, styles: ["walk", "coffee"], group: "solo" }),
    availability: avail([2, 4, 6], ["afternoon"], 2), pastPoints: 35,
  },
  {
    email: "kristina@demo.rs", name: "Kristina", avatar: "🖌️", city: "Kragujevac", neighborhood: "Centar", gender: "F", level: 2,
    bio: "Ilustratorka. Grafiti oko Doma omladine i klupe u Velikom parku su moj atelje na otvorenom.",
    languages: "sr,en,it", phone: "+381 64 990 1123",
    profile: prof({ art: 3, nature: 2, nightlife: 1 }, { tempo: 2, timeOfDay: 3, budget: 1, classicHidden: 4, spontaneity: 4, styles: ["walk", "coffee"], group: "pair" }),
    availability: avail([1, 3, 5], ["afternoon", "evening"], 3), pastPoints: 15,
  },
  {
    email: "natasa@demo.rs", name: "Nataša", avatar: "🍯", city: "Kragujevac", neighborhood: "Stanovo", gender: "F", level: 2,
    bio: "Poslastičarka. Boza, tulumbe i šetnje uz potok na Stanovu, slatko i bez žurbe.",
    languages: "sr,en,de", phone: "+381 63 707 4456",
    profile: prof({ food: 3, nature: 2, art: 1 }, { tempo: 1, timeOfDay: 2, budget: 2, classicHidden: 3, spontaneity: 2, styles: ["coffee", "streetfood", "walk"], group: "pair" }),
    availability: avail([0, 1, 6], ["morning", "afternoon"], 2), pastPoints: 25,
  },
  // ---- Subotica (+7) ----
  {
    email: "reka@demo.rs", name: "Réka", avatar: "🏛️", city: "Subotica", neighborhood: "Centar", gender: "F", level: 2,
    bio: "Istoričarka umetnosti, govorim i mađarski. Gradska kuća i Rajhl palata su mi kao druga kuća, secesiju mogu da pričam satima.",
    languages: "sr,en,de", phone: "+381 64 128 3390",
    profile: prof({ art: 3, history: 3, food: 1 }, { tempo: 2, timeOfDay: 2, budget: 2, classicHidden: 2, spontaneity: 2, styles: ["walk", "coffee"], group: "solo" }),
    availability: avail([1, 2, 3, 4, 6], ["morning", "afternoon"], 3), pastPoints: 45,
  },
  {
    email: "adam@demo.rs", name: "Ádám", avatar: "🚴", city: "Subotica", neighborhood: "Palić", gender: "M", level: 2,
    bio: "Odrastao na Paliću. Biciklom oko jezera, riblja čorba u čardi i jezero u zoru.",
    languages: "sr,en,de", phone: "+381 63 870 2215",
    profile: prof({ nature: 3, sport: 3, food: 2 }, { tempo: 4, timeOfDay: 1, budget: 1, classicHidden: 3, spontaneity: 3, styles: ["activity", "walk"], group: "group" }),
    availability: avail(ALL_DAYS, ["morning", "afternoon"], 4), pastPoints: 30,
  },
  {
    email: "lazar@demo.rs", name: "Lazar", avatar: "⚽", city: "Subotica", neighborhood: "Prozivka", gender: "M", level: 2,
    bio: "Fudbaler iz kraja i ljubitelj salaša. Pokazujem gde se grad završava, a ravnica počinje.",
    languages: "sr,en", phone: "+381 62 455 6603",
    profile: prof({ sport: 3, hidden: 3, nightlife: 1 }, { tempo: 4, timeOfDay: 4, budget: 1, classicHidden: 5, spontaneity: 4, styles: ["activity", "bar"], group: "group" }),
    availability: avail([4, 5, 6], ["evening"], 2), pastPoints: 5,
  },
  {
    email: "dunja@demo.rs", name: "Dunja", avatar: "🧵", city: "Subotica", neighborhood: "Centar", gender: "F", level: 2,
    bio: "Bunjevka, vezem od malena. Sinagoga, radnje sa čipkom i priče o starim subotičkim porodicama.",
    languages: "sr,en,es", phone: "+381 65 304 1179",
    profile: prof({ shopping: 3, history: 2, art: 2 }, { tempo: 1, timeOfDay: 3, budget: 2, classicHidden: 3, spontaneity: 2, styles: ["walk", "coffee"], group: "pair" }),
    availability: avail([2, 3, 5, 6], ["afternoon"], 2), pastPoints: 20,
  },
  {
    email: "gabor@demo.rs", name: "Gábor", avatar: "🥯", city: "Subotica", neighborhood: "Centar", gender: "M", level: 2,
    bio: "Pekar u trećoj generaciji. Kifle sa makom, pijace i letnje terase na Paliću.",
    languages: "sr,en,de", phone: "+381 64 561 7782",
    profile: prof({ food: 3, nightlife: 2, shopping: 2 }, { tempo: 3, timeOfDay: 4, budget: 2, classicHidden: 3, spontaneity: 3, styles: ["streetfood", "bar"], group: "pair" }),
    availability: avail([0, 1, 5, 6], ["afternoon", "evening"], 3), pastPoints: 60,
  },
  {
    email: "mina@demo.rs", name: "Mina", avatar: "🖼️", city: "Subotica", neighborhood: "Palić", gender: "F", level: 2,
    bio: "Ilustratorka, crtam Suboticu i Palić. Tihi kraj jezera i Dudova šuma su moja omiljena mesta za skicu.",
    languages: "sr,en,fr", phone: "+381 60 733 9024",
    profile: prof({ art: 3, nature: 3, hidden: 2 }, { tempo: 1, timeOfDay: 2, budget: 1, classicHidden: 5, spontaneity: 3, styles: ["walk", "coffee"], group: "solo" }),
    availability: avail([1, 3, 4, 0], ["morning", "afternoon"], 2), pastPoints: 15,
  },
  {
    email: "igor@demo.rs", name: "Igor", avatar: "🍺", city: "Subotica", neighborhood: "Prozivka", gender: "M", level: 2,
    bio: "Veslač i ljubitelj zanatskog piva. Danju čamac na Paliću, uveče pivnica i tamburaši u centru.",
    languages: "sr,en,tr", phone: "+381 63 219 5560",
    profile: prof({ nightlife: 3, sport: 2, food: 2 }, { tempo: 3, timeOfDay: 5, budget: 2, classicHidden: 3, spontaneity: 4, styles: ["bar", "activity", "streetfood"], group: "group" }),
    availability: avail([3, 4, 5, 6], ["afternoon", "evening"], 3), pastPoints: 25,
  },
];

export type ExtraSpot = {
  author: string; city: string; area: string; title: string; category: string; photo: string; lat: number; lng: number; description: string;
};

export const EXTRA_SPOTS: ExtraSpot[] = [
  // ---- Beograd (+15) ----
  { author: "dragana@demo.rs", city: "Beograd", area: "Zemun", title: "Gardoš sa zadnje strane", category: "history", photo: "🗼", lat: 44.8478, lng: 20.4102,
    description: "Svi stanu kod kule Sibinjanin Janka, a pogled sa staze iza starog groblja je isti i bez gužve. Dođi pola sata pre zalaska." },
  { author: "dragana@demo.rs", city: "Beograd", area: "Zemun", title: "Đevreci iz dvorišne pekare", category: "food", photo: "🥨", lat: 44.8432, lng: 20.4108,
    description: "Mala pekara u dvorištu iza Glavne peče đevreke sa susamom od rane zore. Do devet je obično sve rasprodato." },
  { author: "dragana@demo.rs", city: "Beograd", area: "Zemun", title: "Kej ka ušću u svitanje", category: "nature", photo: "🦢", lat: 44.8395, lng: 20.4185,
    description: "Rano ujutru labudovi spavaju uz obalu, a preko puta se budi Veliko ratno ostrvo. Ponesi dvogled i kafu za poneti." },
  { author: "dragana@demo.rs", city: "Beograd", area: "Ada Ciganlija", title: "Šuma na kraju Ade", category: "nature", photo: "🌳", lat: 44.7805, lng: 20.3960,
    description: "Na zapadnom kraju Ade staze ulaze u pravu šumu gde se grad više ne čuje. Bicikl ostavi na ulazu, dalje se ide peške." },
  { author: "nemanja@demo.rs", city: "Beograd", area: "Novi Beograd", title: "Unutrašnje dvorište bloka 23", category: "art", photo: "🏢", lat: 44.8052, lng: 20.3995,
    description: "Spolja običan blok, iznutra dvorište kao set za film o socijalizmu. Najlepše svetlo za fotografije je oko pet popodne." },
  { author: "nemanja@demo.rs", city: "Beograd", area: "Novi Beograd", title: "Basket na Ušću posle posla", category: "sport", photo: "🏀", lat: 44.8168, lng: 20.4375,
    description: "Tereni kod Ušća se pune posle šest. Pitaj ko je sledeći i uskoči, niko ne gleda koliko si dobar." },
  { author: "nemanja@demo.rs", city: "Beograd", area: "Novi Beograd", title: "Kineski restorančići u bloku 70", category: "food", photo: "🥟", lat: 44.8028, lng: 20.3925,
    description: "Iza tezgi sa robom kriju se mali restorani gde jedu ljudi iz kineske zajednice. Pokaži prstom na ono što jede sto do tebe." },
  { author: "katarina@demo.rs", city: "Beograd", area: "Vračar", title: "Kalenić subotom pre devet", category: "shopping", photo: "🧺", lat: 44.7988, lng: 20.4775,
    description: "Rano ujutru stižu proizvođači sa sirom, kajmakom i sezonskim voćem iz okoline. Kasnije ostaju uglavnom preprodavci." },
  { author: "katarina@demo.rs", city: "Beograd", area: "Vračar", title: "Šah u Čuburskom parku", category: "hidden", photo: "♟️", lat: 44.7952, lng: 20.4805,
    description: "Ujutru penzioneri igraju šah na klupama i pamte stari Vračar bolje od svakog muzeja. Sedni, gledaj partiju i pitaj." },
  { author: "katarina@demo.rs", city: "Beograd", area: "Ada Ciganlija", title: "Kajak sa unutrašnje strane Ade", category: "sport", photo: "🛶", lat: 44.7872, lng: 20.4055,
    description: "Iznajmi kajak i veslaj kanalom sa unutrašnje strane ostrva, tamo nema čamaca ni gužve. Dva sata je sasvim dovoljno." },
  { author: "marko@demo.rs", city: "Beograd", area: "Dorćol", title: "Mlečni restoran na Dorćolu", category: "food", photo: "🥛", lat: 44.8216, lng: 20.4628,
    description: "Jedan od poslednjih mlečnih restorana: kiselo mleko, pita i kifle kao nekad. Doručak za dvoje košta kao jedna kafa u centru." },
  { author: "jelena@demo.rs", city: "Beograd", area: "Stari grad", title: "Galerija u pasažu", category: "art", photo: "🖼️", lat: 44.8166, lng: 20.4572,
    description: "U pasažu kod Knez Mihailove mala galerija menja izložbe na dve nedelje. Ulaz je slobodan, a autori često sede unutra." },
  { author: "stefan@demo.rs", city: "Beograd", area: "Savamala", title: "Džem sesije u podrumu", category: "nightlife", photo: "🎷", lat: 44.8132, lng: 20.4540,
    description: "Ponedeljkom muzičari dolaze posle svojih svirki i sviraju do kasno. Pre jedanaest nema nikoga, ne žuri." },
  { author: "stefan@demo.rs", city: "Beograd", area: "Dorćol", title: "Bar gde ti puštaš ploču", category: "nightlife", photo: "💿", lat: 44.8242, lng: 20.4658,
    description: "Mali bar gde svako može da donese svoju ploču i pusti jednu stranu. Utorkom je najmirnije i najlepše." },
  { author: "milica@demo.rs", city: "Beograd", area: "Stari grad", title: "Radionica ručno koričenih notesa", category: "shopping", photo: "📓", lat: 44.8128, lng: 20.4642,
    description: "Vlasnica sama koriči notese, neke i od starih mapa Beograda. Suvenir koji ne izgleda kao suvenir." },

  // ---- Novi Sad (+19) ----
  { author: "milan@demo.rs", city: "Novi Sad", area: "Liman", title: "Kej za trčanje kroz Liman", category: "sport", photo: "🏃", lat: 45.2432, lng: 19.8420,
    description: "Kej uz Dunav je ravan i osvetljen, idealan za trčanje u sumrak. Na pola puta su česma i klupe sa pogledom na tvrđavu." },
  { author: "milan@demo.rs", city: "Novi Sad", area: "Liman", title: "Noćna pekara kod domova", category: "food", photo: "🥐", lat: 45.2446, lng: 19.8378,
    description: "Pekara kod studentskih domova radi celu noć i tačno zna šta studenti traže. Probaj pitu sa višnjama ako je ostalo." },
  { author: "milan@demo.rs", city: "Novi Sad", area: "Liman", title: "Svirke u studentskom klubu", category: "nightlife", photo: "🎸", lat: 45.2421, lng: 19.8352,
    description: "Četvrtkom sviraju lokalni bendovi, a karta je simbolična. Publika je mlada, ali dobrodošao je svako." },
  { author: "milan@demo.rs", city: "Novi Sad", area: "Liman", title: "Zajednička bašta između zgrada", category: "hidden", photo: "🌻", lat: 45.2412, lng: 19.8402,
    description: "Stanari su između zgrada napravili baštu sa klupama i lejama paradajza. Ljudi su gostoljubivi, samo se javi." },
  { author: "zuzana@demo.rs", city: "Novi Sad", area: "Podbara", title: "Bočne ulice stare Podbare", category: "history", photo: "🏘️", lat: 45.2612, lng: 19.8532,
    description: "Niske kuće, kaldrma i dvorišta sa lozom, Podbara izgleda kao Novi Sad od pre sto godina. Skreni u svaku bočnu ulicu." },
  { author: "zuzana@demo.rs", city: "Novi Sad", area: "Podbara", title: "Domaće kiflice na maloj pijaci", category: "food", photo: "🥨", lat: 45.2596, lng: 19.8482,
    description: "Subotom ujutru žene iz okolnih sela donose kiflice, štrudle i tegle džema. Ja uvek uzmem i džem od šipka." },
  { author: "zuzana@demo.rs", city: "Novi Sad", area: "Podbara", title: "Šetnja uz kanal", category: "nature", photo: "🌾", lat: 45.2636, lng: 19.8578,
    description: "Mirnije od keja u centru, a pecaroši sede tu od zore. Najlepše je u oktobru, kad lišće pada na vodu." },
  { author: "bojan@demo.rs", city: "Novi Sad", area: "Petrovaradin", title: "Barokno podgrađe ispod tvrđave", category: "history", photo: "⛪", lat: 45.2532, lng: 19.8652,
    description: "Uske ulice podgrađa turisti preskoče jer idu pravo gore. Zaviri u crkvu svetog Jurja ako su vrata otvorena." },
  { author: "bojan@demo.rs", city: "Novi Sad", area: "Petrovaradin", title: "Staro stepenište sa Dunava", category: "hidden", photo: "🗝️", lat: 45.2511, lng: 19.8618,
    description: "Umesto glavnog puta, popni se starim stepeništem sa strane reke. Na pola puta je terasa sa pogledom na grad, obično prazna." },
  { author: "bojan@demo.rs", city: "Novi Sad", area: "Petrovaradin", title: "Ateljei u zidinama", category: "art", photo: "🎨", lat: 45.2524, lng: 19.8636,
    description: "U zidinama tvrđave rade slikari i vajari, a mnogi popodne drže vrata otvorena. Pozdravi i pitaj da pogledaš." },
  { author: "nina@demo.rs", city: "Novi Sad", area: "Stari grad", title: "Vintage radnja u pasažu", category: "shopping", photo: "🛍️", lat: 45.2561, lng: 19.8442,
    description: "U jednom od pasaža iz Zmaj Jovine krije se radnja sa garderobom iz osamdesetih. Cene su poštene, a vlasnica zna priču svakog komada." },
  { author: "nina@demo.rs", city: "Novi Sad", area: "Stari grad", title: "Kremšnita u staroj poslastičarnici", category: "food", photo: "🍰", lat: 45.2557, lng: 19.8478,
    description: "Kremšnita je ista kao pre trideset godina, a stolovi i stolice takođe. Dođi pre podne, kasnije zna da ponestane." },
  { author: "nina@demo.rs", city: "Novi Sad", area: "Stari grad", title: "Murali iznad kafića", category: "art", photo: "🖌️", lat: 45.2567, lng: 19.8433,
    description: "Pogledaj iznad terasa: na zabatima zgrada su murali lokalnih ilustratora. Najbolje se vide rano, pre nego što se ulica napuni." },
  { author: "relja@demo.rs", city: "Novi Sad", area: "Štrand", title: "Odbojka na pesku posle sedam", category: "sport", photo: "🏐", lat: 45.2449, lng: 19.8546,
    description: "Na terenima pored Štranda uvek fali neko za mešovitu ekipu. Posle sedam je svežije i ekipa je najbolja." },
  { author: "relja@demo.rs", city: "Novi Sad", area: "Štrand", title: "Mali splav posle plaže", category: "nightlife", photo: "🌙", lat: 45.2441, lng: 19.8572,
    description: "Leti, kad se plaža zatvori, na kraju Štranda radi mali splav sa DJ-em. Bez dress koda, papuče su sasvim u redu." },
  { author: "relja@demo.rs", city: "Novi Sad", area: "Štrand", title: "Peščani sprud u zalazak", category: "nature", photo: "🌅", lat: 45.2466, lng: 19.8588,
    description: "Kad je Dunav nizak, pored plaže izroni sprud. Pola sata pred zalazak tu je najlepše svetlo u gradu." },
  { author: "ana@demo.rs", city: "Novi Sad", area: "Liman", title: "Biciklom kroz Limanski park", category: "sport", photo: "🚴", lat: 45.2402, lng: 19.8302,
    description: "Glavne staze su ujutru pune trkača, ali one iza jezerceta su prazne. Odatle se lako nastavlja nasipom ka Ribarcu." },
  { author: "teodora@demo.rs", city: "Novi Sad", area: "Stari grad", title: "Džez podrum kod pozorišta", category: "nightlife", photo: "🎷", lat: 45.2546, lng: 19.8421,
    description: "Posle predstave glumci odu u mali podrum sa džezom iza ugla. Četvrtkom svira trio, ulaz je slobodan." },
  { author: "teodora@demo.rs", city: "Novi Sad", area: "Stari grad", title: "Antikvarnica sa pločama i plakatima", category: "shopping", photo: "📀", lat: 45.2553, lng: 19.8463,
    description: "Gramofonske ploče, stari pozorišni plakati i razglednice Novog Sada. Prekopaj kutiju sa jugoslovenskim izdanjima." },

  // ---- Niš (+18) ----
  { author: "marija@demo.rs", city: "Niš", area: "Ćele kula", title: "Ćele kula na otvaranju", category: "history", photo: "💀", lat: 43.3121, lng: 21.9128,
    description: "Dođi odmah ujutru, pre grupa iz autobusa. Čuvari umeju da ispričaju priču o Čegarskoj bici bolje od bilo koje table." },
  { author: "marija@demo.rs", city: "Niš", area: "Ćele kula", title: "Park sa lipama iza kapele", category: "nature", photo: "🌳", lat: 43.3112, lng: 21.9148,
    description: "Malo ko zna da iza kapele ima miran park sa starim lipama. Dobro mesto za predah posle teške priče." },
  { author: "marija@demo.rs", city: "Niš", area: "Ćele kula", title: "Zeljanica iz male pekare", category: "food", photo: "🥧", lat: 43.3132, lng: 21.9102,
    description: "U pekari na putu ka Ćele kuli zeljanica izlazi iz peći pre podne. Uzmi i jogurt, tako se ovde doručkuje." },
  { author: "aleksandra@demo.rs", city: "Niš", area: "Centar", title: "Ajvar i paprike na pijaci", category: "shopping", photo: "🫙", lat: 43.3196, lng: 21.8924,
    description: "Od septembra se na pijaci prodaju domaći ajvar i ljuta paprika na niske. Pitaj da probaš, skoro svi daju." },
  { author: "aleksandra@demo.rs", city: "Niš", area: "Centar", title: "Petkom na otvaranju izložbe", category: "art", photo: "🎨", lat: 43.3206, lng: 21.8966,
    description: "Mala galerija savremene umetnosti prikazuje mlade niške autore. Otvaranja su petkom uveče i obično se nastave u kafani preko puta." },
  { author: "aleksandra@demo.rs", city: "Niš", area: "Centar", title: "Kafana sa živom svirkom", category: "nightlife", photo: "🎻", lat: 43.3191, lng: 21.8981,
    description: "Južnjački melos uživo vikendom do kasno. Rezerviši sto ako dolaziš posle deset i ne stidi se da zapevaš." },
  { author: "filip@demo.rs", city: "Niš", area: "Kopitareva", title: "Kopitareva od zadnjeg kraja", category: "nightlife", photo: "🍻", lat: 43.3186, lng: 21.8951,
    description: "Kratka ulica sa kafanama jedna do druge, petkom puna već od sedam. Kreni od kraja ulice, tamo je mirnije." },
  { author: "filip@demo.rs", city: "Niš", area: "Kopitareva", title: "Roštilj bez ukrasa", category: "food", photo: "🍢", lat: 43.3181, lng: 21.8962,
    description: "Ćevapi, belo meso i urnebes salata, ništa više. Porcije su ogromne, slobodno naruči pola." },
  { author: "filip@demo.rs", city: "Niš", area: "Tvrđava", title: "Skejt i basket u tvrđavi", category: "sport", photo: "🛹", lat: 43.3241, lng: 21.8972,
    description: "Posle škole se tu skupljaju skejteri i basketaši. Leti uveče atmosfera je kao na malom festivalu." },
  { author: "tamara@demo.rs", city: "Niš", area: "Medijana", title: "Medijana bez vodiča", category: "history", photo: "🏛️", lat: 43.3108, lng: 21.9252,
    description: "Mozaici Konstantinove vile vide se sa staza ispod zaštitnog krova. Ponesi vodu i šešir, leti nema mnogo hlada." },
  { author: "tamara@demo.rs", city: "Niš", area: "Medijana", title: "Staza uz Nišavu do Medijane", category: "nature", photo: "🚶", lat: 43.3152, lng: 21.9198,
    description: "Pešačka i biciklistička staza uz reku vodi od centra do Medijane za četrdesetak minuta. Usput su bašte i pecaroši." },
  { author: "tamara@demo.rs", city: "Niš", area: "Medijana", title: "Vinograd na brdu iznad grada", category: "hidden", photo: "🍇", lat: 43.3082, lng: 21.9178,
    description: "Uskom stazom iza kuća stiže se do vinograda sa pogledom na ceo Niš. Zalazak odavde vredi uspona." },
  { author: "nikola@demo.rs", city: "Niš", area: "Tvrđava", title: "Bali-begova džamija i stari amam", category: "history", photo: "🕌", lat: 43.3233, lng: 21.8949,
    description: "Džamija u tvrđavi danas služi kao galerija, a malo ko primeti ostatke amama pored. Uđi ako je izložba, unutra je tiho i prohladno." },
  { author: "nikola@demo.rs", city: "Niš", area: "Tvrđava", title: "Rimski spomenici u travi", category: "hidden", photo: "🗿", lat: 43.3249, lng: 21.8944,
    description: "U jednom delu tvrđave leže rimski natpisi i spomenici, bez ograde i bez gužve. Pogledaj pažljivo, na nekima se vide imena vojnika." },
  { author: "jovana@demo.rs", city: "Niš", area: "Centar", title: "Burek iz prve ture", category: "food", photo: "🥐", lat: 43.3229, lng: 21.8892,
    description: "Bureklija kod autobuske radi skoro non-stop za vozače i studente. Pred zoru je najbolji, iz prve ture." },
  { author: "jovana@demo.rs", city: "Niš", area: "Kopitareva", title: "Bakalnica sa začinima i čajevima", category: "shopping", photo: "🌶️", lat: 43.3176, lng: 21.8946,
    description: "Aleva paprika, sušeni začini i planinski čajevi u maloj radnji. Najbolji poklon za kuću iz Niša." },
  { author: "luka@demo.rs", city: "Niš", area: "Medijana", title: "Sprave za vežbanje na keju", category: "sport", photo: "💪", lat: 43.3168, lng: 21.9152,
    description: "Sprave uz Nišavu su besplatne, a ujutru tu treniraju i penzioneri i košarkaši. Lako se ubaciš u krug." },
  { author: "luka@demo.rs", city: "Niš", area: "Centar", title: "Grafiti u prolazu kod keja", category: "art", photo: "🖌️", lat: 43.3218, lng: 21.8992,
    description: "Prolaz između keja i centra je pun grafita lokalnih ekipa, svake godine se nešto doda. Najlepše izgleda u kasno popodne." },

  // ---- Kragujevac (+20) ----
  { author: "milos@demo.rs", city: "Kragujevac", area: "Šumarice", title: "Spomen-park u tišini", category: "history", photo: "🕊️", lat: 44.0232, lng: 20.8982,
    description: "Najbolje je doći radnim danom ujutru, kad nema ekskurzija. Spomenik streljanim đacima ostavi za kraj šetnje." },
  { author: "milos@demo.rs", city: "Kragujevac", area: "Šumarice", title: "Jezero iza spomen-parka", category: "nature", photo: "🦆", lat: 44.0256, lng: 20.8962,
    description: "Iza spomen-parka je jezero sa stazom oko njega, za lagan krug treba oko pola sata. Klupe uz vodu su uvek u hladu." },
  { author: "milos@demo.rs", city: "Kragujevac", area: "Centar", title: "Rekreativni basket u Velikom parku", category: "sport", photo: "🏀", lat: 44.0141, lng: 20.9202,
    description: "Tereni u Velikom parku se pune posle pet. Rekreativci primaju svakog, samo pitaj ko je sledeći." },
  { author: "sanja@demo.rs", city: "Kragujevac", area: "Centar", title: "Dvorište Kneževog arsenala", category: "history", photo: "🏭", lat: 44.0166, lng: 20.9124,
    description: "Stare radionice od cigle pričaju o počecima srpske industrije. Obiđi i dvorište, zgrade su lepše uživo nego na slikama." },
  { author: "sanja@demo.rs", city: "Kragujevac", area: "Centar", title: "Stara livnica kad nema programa", category: "art", photo: "🎨", lat: 44.0161, lng: 20.9136,
    description: "U Staroj livnici se drže izložbe i koncerti, pa proveri program pre dolaska. Prostor sa starim gredama vredi videti i kad je prazan." },
  { author: "sanja@demo.rs", city: "Kragujevac", area: "Centar", title: "Podvarak u maloj kafani", category: "food", photo: "🥘", lat: 44.0131, lng: 20.9171,
    description: "Kuva se kao kod bake: podvarak, pasulj i proja. Ručak se služi od podneva dok ne nestane." },
  { author: "uros@demo.rs", city: "Kragujevac", area: "Centar", title: "Bar sa svirkama kod studentskog centra", category: "nightlife", photo: "🎸", lat: 44.0122, lng: 20.9222,
    description: "Studenti drže grad budnim, a ovde svirke ima skoro svake večeri. Petkom je najživlje, utorkom je kviz." },
  { author: "uros@demo.rs", city: "Kragujevac", area: "Centar", title: "Pešačka zona uveče", category: "nightlife", photo: "🍸", lat: 44.0151, lng: 20.9161,
    description: "Uveče se centar pretvara u jednu dugu terasu. Kreni od fontane pa vidi gde ima mesta." },
  { author: "uros@demo.rs", city: "Kragujevac", area: "Šumarice", title: "Kružna staza za trčanje", category: "sport", photo: "🏃", lat: 44.0241, lng: 20.9021,
    description: "Staza kroz šumu je meka i senovita, leti pravi spas od vrućine. Oko šest popodne tu trči pola grada." },
  { author: "maja@demo.rs", city: "Kragujevac", area: "Stanovo", title: "Subotnji buvljak", category: "shopping", photo: "🧺", lat: 44.0061, lng: 20.9302,
    description: "Subotom ujutru niče buvljak sa starim alatom, pločama i ručnim vezom. Cenkanje je obavezno i deo je zabave." },
  { author: "maja@demo.rs", city: "Kragujevac", area: "Stanovo", title: "Kiflice od čvaraka u sedam", category: "food", photo: "🥐", lat: 44.0072, lng: 20.9281,
    description: "Mala pekara gde komšije kupuju doručak pre posla. Kiflice od čvaraka su vruće oko sedam." },
  { author: "maja@demo.rs", city: "Kragujevac", area: "Stanovo", title: "Livada sa pogledom na grad", category: "hidden", photo: "🗝️", lat: 44.0042, lng: 20.9338,
    description: "Kratak uspon ulicom sa porodičnim kućama vodi do livade sa pogledom na ceo grad. Zalazak odavde je nestvaran." },
  { author: "djordje@demo.rs", city: "Kragujevac", area: "Centar", title: "Amidžin konak i Stara crkva", category: "history", photo: "🏛️", lat: 44.0176, lng: 20.9112,
    description: "Amidžin konak je jedna od retkih sačuvanih zgrada iz doba kneza Miloša. Stara crkva je odmah tu, pa ih obiđi zajedno." },
  { author: "djordje@demo.rs", city: "Kragujevac", area: "Centar", title: "Radionica keramike", category: "shopping", photo: "🏺", lat: 44.0146, lng: 20.9181,
    description: "Gledaš kako nastaje šolja i kupuješ je direktno od autora. Subotom ponekad ima radionica za početnike." },
  { author: "djordje@demo.rs", city: "Kragujevac", area: "Šumarice", title: "Šumska staza do izvora", category: "hidden", photo: "💧", lat: 44.0272, lng: 20.8952,
    description: "Sa glavne staze skreni na uži puteljak kroz šumu. Posle petnaestak minuta stigneš do izvora gde lokalci pune flaše." },
  { author: "kristina@demo.rs", city: "Kragujevac", area: "Centar", title: "Grafiti oko Doma omladine", category: "art", photo: "🖌️", lat: 44.0126, lng: 20.9151,
    description: "Bočni zidovi okolnih zgrada su prekriveni radovima lokalnih crtača. Svake godine se pojavi nešto novo, pa vredi proći opet." },
  { author: "kristina@demo.rs", city: "Kragujevac", area: "Centar", title: "Veliki park u oktobru", category: "nature", photo: "🍂", lat: 44.0136, lng: 20.9212,
    description: "Stari platani i kestenovi u jesen izgledaju kao razglednica. Uzmi kafu za poneti i sedi na klupe u dubini parka." },
  { author: "natasa@demo.rs", city: "Kragujevac", area: "Stanovo", title: "Staza uz potok", category: "nature", photo: "🌿", lat: 44.0052, lng: 20.9262,
    description: "Uska staza vodi uz potok između bašti i voćnjaka. U proleće sve miriše na bagrem." },
  { author: "natasa@demo.rs", city: "Kragujevac", area: "Centar", title: "Boza i tulumbe", category: "food", photo: "🍯", lat: 44.0156, lng: 20.9149,
    description: "Mala poslastičarnica sa baklavom, tulumbama i domaćom bozom. Boza je leti najbolje osveženje u gradu." },
  { author: "natasa@demo.rs", city: "Kragujevac", area: "Šumarice", title: "Skulpture na otvorenom", category: "art", photo: "🗿", lat: 44.0216, lng: 20.9002,
    description: "Spomen-park je i galerija skulptura pod vedrim nebom, svaki spomenik je rad drugog autora. Pogledaj ih i kao umetnost, ne samo kao istoriju." },

  // ---- Subotica (+20) ----
  { author: "reka@demo.rs", city: "Subotica", area: "Centar", title: "Pogled sa tornja Gradske kuće", category: "history", photo: "🏛️", lat: 46.1004, lng: 19.6656,
    description: "Sa tornja se vidi ceo grad i ravnica sve do Palića. Pre uspona pogledaj vitraže u Velikoj većnici." },
  { author: "reka@demo.rs", city: "Subotica", area: "Centar", title: "Stepenište Rajhl palate", category: "art", photo: "🎨", lat: 46.1011, lng: 19.6621,
    description: "Talasasti zidovi, mozaici i keramika, secesija u punom sjaju. Unutra obavezno pogledaj stepenište." },
  { author: "reka@demo.rs", city: "Subotica", area: "Centar", title: "Langoš na pijaci", category: "food", photo: "🫓", lat: 46.0986, lng: 19.6681,
    description: "Ujutru se na pijaci prži langoš sa pavlakom i sirom. Jede se stojeći i rukama, i to je cela poenta." },
  { author: "adam@demo.rs", city: "Subotica", area: "Palić", title: "Palićko jezero u zoru", category: "nature", photo: "🌅", lat: 46.1032, lng: 19.7598,
    description: "Ujutru je jezero mirno kao ogledalo, a društvo su ti samo ribari i ptice. Kreni od Ženskog štranda uz obalu." },
  { author: "adam@demo.rs", city: "Subotica", area: "Palić", title: "Biciklom oko jezera", category: "sport", photo: "🚴", lat: 46.1062, lng: 19.7648,
    description: "Staza oko jezera je ravna i delom u hladu, dobra za ceo dan na biciklu. Usput staneš na kupanje ili kafu." },
  { author: "adam@demo.rs", city: "Subotica", area: "Palić", title: "Riblja čorba u čardi", category: "food", photo: "🐟", lat: 46.1016, lng: 19.7678,
    description: "Mala čarda na kraju šetališta kuva čorbu na mađarski način, ljutu i crvenu. Traži domaće rezance uz nju." },
  { author: "lazar@demo.rs", city: "Subotica", area: "Centar", title: "Dvorišne bašte oko Korza", category: "nightlife", photo: "🍷", lat: 46.1001, lng: 19.6641,
    description: "Uveče se život seli u dvorišta oko Korza, svako ima svoju baštu. Probaj vina sa okolnih peščara." },
  { author: "lazar@demo.rs", city: "Subotica", area: "Prozivka", title: "Mali fudbal na Prozivki", category: "sport", photo: "⚽", lat: 46.0931, lng: 19.6502,
    description: "Lokalni teren gde se mali fudbal igra skoro svako veče. Ekipa iz kraja rado primi još jednog igrača." },
  { author: "lazar@demo.rs", city: "Subotica", area: "Prozivka", title: "Salaši na ivici grada", category: "hidden", photo: "🗝️", lat: 46.0916, lng: 19.6462,
    description: "Na kraju Prozivke počinju njive i stari salaši. Neki prodaju sir i med iz dvorišta, pitaj komšije koji." },
  { author: "dunja@demo.rs", city: "Subotica", area: "Centar", title: "Radnja sa vezom i čipkom", category: "shopping", photo: "🧵", lat: 46.0996, lng: 19.6661,
    description: "Ručno rađeni stolnjaci i bunjevački vez od majstorica iz okoline. Na svakom komadu piše ime autorke." },
  { author: "dunja@demo.rs", city: "Subotica", area: "Centar", title: "Kupola Sinagoge iznutra", category: "history", photo: "🕍", lat: 46.1021, lng: 19.6612,
    description: "Jedna od najlepših secesijskih sinagoga u Evropi, obnovljena posle dugo godina. Ako je otvoreno, pogledaj kupolu iznutra." },
  { author: "dunja@demo.rs", city: "Subotica", area: "Palić", title: "Vile uz šetalište", category: "art", photo: "🏡", lat: 46.1001, lng: 19.7621,
    description: "Prošetaj od Vodotornja do Velike terase i gledaj drvene tremove i šarene krovove. Svaka vila izgleda kao iz bajke." },
  { author: "gabor@demo.rs", city: "Subotica", area: "Centar", title: "Kifle sa makom iz stare pekare", category: "food", photo: "🥯", lat: 46.0976, lng: 19.6631,
    description: "Pekara u bočnoj ulici peče kifle sa makom i orasima po porodičnom receptu. Uzmi ih toplije, oko osam." },
  { author: "gabor@demo.rs", city: "Subotica", area: "Palić", title: "Letnja terasa uz jezero", category: "nightlife", photo: "🌙", lat: 46.1041, lng: 19.7582,
    description: "Leti se uveče okuplja na terasi uz vodu, ponekad uz svirku uživo. Tokom filmskog festivala je najživlje." },
  { author: "gabor@demo.rs", city: "Subotica", area: "Prozivka", title: "Nedeljna pijaca u kraju", category: "shopping", photo: "🥚", lat: 46.0946, lng: 19.6551,
    description: "Jaja, sir i paprika direktno od proizvođača, nedeljom rano ujutru. Jeftinije nego u centru i bez gužve." },
  { author: "mina@demo.rs", city: "Subotica", area: "Centar", title: "Studio ilustratorke u dvorištu", category: "art", photo: "🖼️", lat: 46.1006, lng: 19.6676,
    description: "U dvorištu nedaleko od Gradske kuće krije se mali studio sa grafikama Subotice. Pokucaj, otvoriće ako je tu." },
  { author: "mina@demo.rs", city: "Subotica", area: "Palić", title: "Tihi kraj jezera", category: "hidden", photo: "🪶", lat: 46.1081, lng: 19.7718,
    description: "Severni deo obale je divlji, bez kafića, samo trska i ptice. Ponesi ćebe i knjigu." },
  { author: "mina@demo.rs", city: "Subotica", area: "Centar", title: "Jutro u Dudovoj šumi", category: "nature", photo: "🌳", lat: 46.1148, lng: 19.6702,
    description: "Zelena pluća grada sa stazama i starim stablima. Ujutru su tu uglavnom šetači sa psima i trkači." },
  { author: "igor@demo.rs", city: "Subotica", area: "Palić", title: "Čamac na vesla kasno popodne", category: "sport", photo: "🚣", lat: 46.1051, lng: 19.7552,
    description: "Iznajmi čamac i obiđi jezero sa vode. Najlepše je kasno popodne, kad vetar stane." },
  { author: "igor@demo.rs", city: "Subotica", area: "Centar", title: "Pivnica sa vojvođanskim pivom", category: "nightlife", photo: "🍺", lat: 46.0991, lng: 19.6651,
    description: "Zanatska piva iz Vojvodine i dobre kobasice. Petkom ponekad svira tamburaški sastav." },
];

type Db = PrismaClient;

/** Adds a ledger entry and bumps the balance the same way seed.ts computes it (points = lifetime - spent). */
async function award(db: Db, userId: string, amount: number, reason: string, createdAt: Date, refId?: string) {
  await db.pointsEntry.create({ data: { userId, amount, reason, refId: refId ?? null, createdAt } });
  await db.user.update({ where: { id: userId }, data: { points: { increment: amount }, lifetimePoints: { increment: amount } } });
}

/**
 * Idempotent: an insider whose email exists is skipped, a spot whose (city, title) exists is skipped.
 * Returns how many rows were added.
 */
export async function addExtraDemo(db: Db, passwordHash: string) {
  let insidersAdded = 0;
  let spotsAdded = 0;

  for (const [i, s] of EXTRA_INSIDERS.entries()) {
    const exists = await db.user.findUnique({ where: { email: s.email }, select: { id: true } });
    if (exists) continue;
    const joinedDaysAgo = 60 + ((i * 17) % 130);
    const u = await db.user.create({
      data: {
        email: s.email, name: s.name, role: "INSIDER", city: s.city, passwordHash, neighborhood: s.neighborhood, gender: s.gender,
        bio: s.bio, languages: s.languages, profile: s.profile, availability: s.availability, phone: s.phone,
        avatar: `/avatars/${s.email.split("@")[0]}.jpg`, // AI-generated faces of people who do not exist (demo)
        verificationLevel: s.level, identityConsentAt: new Date(now.getTime() - (joinedDaysAgo - 2) * DAY),
        ...verified(i % 4 === 0 ? "B" : "A", -(joinedDaysAgo - 3), "RS"),
        foundingInsider: !!s.founding, acceptsNewExplorers: s.acceptsNew ?? true, videoIntroUrl: s.video ?? null,
        acceptsDocOnly: i % 5 === 0, freeThisWeekend: i % 3 === 0,
        trustedContact: "Brat, +381 6x xxx xxxx", dataConsent: true, createdAt: new Date(now.getTime() - joinedDaysAgo * DAY),
      },
    });
    insidersAdded++;
    if (s.pastPoints > 0) await award(db, u.id, s.pastPoints, "HISTORY", new Date(now.getTime() - (joinedDaysAgo - 10) * DAY));
  }

  // Authors may be new or existing insiders: look them up by email.
  const authorEmails = [...new Set(EXTRA_SPOTS.map((s) => s.author))];
  const authors = await db.user.findMany({ where: { email: { in: authorEmails } }, select: { id: true, email: true } });
  const authorId = new Map(authors.map((a) => [a.email, a.id]));

  for (const [i, s] of EXTRA_SPOTS.entries()) {
    const id = authorId.get(s.author);
    if (!id) {
      console.warn(`addExtraDemo: author ${s.author} not found, skipping spot "${s.title}"`);
      continue;
    }
    const exists = await db.hiddenSpot.findFirst({ where: { city: s.city, title: s.title }, select: { id: true } });
    if (exists) continue;
    const reviewedDaysAgo = 2 + ((i * 7) % 55);
    const reviewedAt = at(-reviewedDaysAgo, 12);
    const spot = await db.hiddenSpot.create({
      data: {
        authorId: id, city: s.city, area: s.area, title: s.title, description: s.description, category: s.category,
        lat: s.lat, lng: s.lng, photo: s.photo, status: "APPROVED", reviewedAt, createdAt: at(-reviewedDaysAgo - 2, 15),
      },
    });
    spotsAdded++;
    await award(db, id, 3, "SPOT", reviewedAt, spot.id);
  }

  // One dual account to show "Wanderer + Ourbanite": Nina is an Ourbanite in Novi Sad and travels to Beograd as a Wanderer.
  // Only set once (roles still empty), so a later switch by the user is never undone.
  await db.user.updateMany({
    where: { email: "nina@demo.rs", roles: "" },
    data: { roles: "EXPLORER,INSIDER", tripCity: "Beograd", tripStart: at(1, 9), tripEnd: at(4, 22), conductAcceptedAt: at(-30, 12) },
  });

  return { insidersAdded, spotsAdded };
}
