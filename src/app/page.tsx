import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser, homeFor } from "@/lib/auth";
import { CITIES } from "@/lib/cities";

export default async function Home() {
  const user = await getCurrentUser();
  if (user) redirect(user.interests ? homeFor(user.role) : "/quiz");

  return (
    <div className="space-y-16">
      <section className="grid items-center gap-10 pt-6 md:grid-cols-2">
        <div className="space-y-6">
          <span className="chip">📍 {CITIES.join(" · ")}</span>
          <h1 className="text-4xl font-bold leading-tight tracking-tight md:text-5xl">
            Upoznaj grad <span className="text-brand">očima lokalca</span>.
          </h1>
          <p className="text-lg text-muted">
            Biraš kako putuješ: <b>besplatno druženje sa lokalcima</b> koji vole isto što i ti, ili ture od{" "}
            <b>agencija koje smo lično proverili</b>. Sve na jednom mestu, u svakom gradu.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href="/register?role=TOURIST" className="btn-primary">Putujem</Link>
            <Link href="/register?role=LOCAL" className="btn-ghost">Ja sam lokalac</Link>
          </div>
        </div>
        <div className="card space-y-4 bg-gradient-to-br from-brand-soft to-white">
          {[
            { e: "🎲", t: "Igra od 8 pitanja", d: "Interesovanja pretvaramo u profil, bez dugih formulara." },
            { e: "🤝", t: "Match u procentima", d: "„Zajedničko vam je: hrana i kafane · opušten tempo.“ Znaš zašto ti nekog predlažemo." },
            { e: "🏢", t: "Proverene agencije", d: "Licenca, osiguranje i recenzije provereni. Sve ponude na jednom mestu." },
            { e: "🛡️", t: "Poverenje", d: "Verifikovan identitet, ocene samo od potvrđenih tura, kontakt tek posle prihvatanja." },
          ].map((x) => (
            <div key={x.t} className="flex gap-3">
              <span className="text-2xl">{x.e}</span>
              <div>
                <div className="font-semibold">{x.t}</div>
                <div className="text-sm text-muted">{x.d}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        <div className="card">
          <h2 className="h2 mb-2">🎒 Za turiste</h2>
          <ul className="space-y-1 text-sm text-muted">
            <li>✔ Besplatno druženje sa lokalcima po meri</li>
            <li>✔ Proverene agencije, bez lutanja po sajtovima</li>
            <li>✔ Lokalni tipovi za skrivena mesta</li>
            <li>⭐ Premium: popusti na taxi, rent-a-car, smeštaj</li>
          </ul>
        </div>
        <div className="card">
          <h2 className="h2 mb-2">🧭 Za lokalce</h2>
          <ul className="space-y-1 text-sm text-muted">
            <li>✔ Upoznaj ljude iz celog sveta</li>
            <li>✔ Bodovi za svaku potvrđenu turu</li>
            <li>✔ Bodovi za ankete o gradu i lokalne tipove</li>
            <li>🎁 Bodove menjaš za vaučere za putovanja</li>
          </ul>
        </div>
        <div className="card">
          <h2 className="h2 mb-2">🤝 Za partnere</h2>
          <ul className="space-y-1 text-sm text-muted">
            <li>✔ Agencije: novi kupci, mi proveravamo i promovišemo</li>
            <li>✔ Taxi, smeštaj, rent-a-car: kupci preko Premium-a</li>
            <li>✔ Anonimni zbirni uvidi o gradovima</li>
            <li><Link href="/partners" className="text-brand underline">Pogledaj demo uvida →</Link></li>
          </ul>
        </div>
      </section>

      <section className="card border-dashed text-sm">
        <b>Demo nalozi</b> (lozinka <code>demo1234</code>): turista <code>emma@demo.com</code> (Beograd) · turista{" "}
        <code>tom@demo.com</code> (Novi Sad, prolazi upitnik) · lokalac <code>marko@demo.rs</code> (Beograd, ima anketu) ·
        lokalac <code>milica@demo.rs</code> (ima zahtev koji čeka) · lokalac <code>jovana@demo.rs</code> (Niš)
      </section>
    </div>
  );
}
