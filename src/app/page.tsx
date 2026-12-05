import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser, homeFor } from "@/lib/auth";
import { PLATFORM_COMMISSION } from "@/lib/pricing";

export default async function Home() {
  const user = await getCurrentUser();
  if (user) redirect(user.interests ? homeFor(user.role) : "/quiz");

  return (
    <div className="space-y-16">
      <section className="grid items-center gap-10 pt-6 md:grid-cols-2">
        <div className="space-y-6">
          <span className="chip">📍 Beograd · beta</span>
          <h1 className="text-4xl font-bold leading-tight tracking-tight md:text-5xl">
            Upoznaj grad <span className="text-brand">očima lokalca</span>.
          </h1>
          <p className="text-lg text-muted">
            Odigraj kratku igru „ovo ili ono“, a mi ćemo ti pokazati lokalce koji vole isto što i ti, sa procentom
            poklapanja i razlogom zašto. Verifikovani domaćini, ocene samo od pravih gostiju i sigurno plaćanje.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href="/register?role=TOURIST" className="btn-primary">Putujem u Beograd</Link>
            <Link href="/register?role=LOCAL" className="btn-ghost">Ja sam lokalac</Link>
          </div>
        </div>
        <div className="card space-y-4 bg-gradient-to-br from-brand-soft to-white">
          {[
            { e: "🎲", t: "Igra od 8 pitanja", d: "Interesovanja pretvaramo u profil, bez dugih formulara." },
            { e: "🤝", t: "Match u procentima", d: "„Zajedničko vam je: hrana i kafane · opušten tempo.“ Znaš zašto ti nekog predlažemo." },
            { e: "🛡️", t: "Poverenje", d: "Verifikovan identitet, ocene samo posle plaćene ture, kontakt tek posle plaćanja." },
            { e: "💬", t: "Dogovor u aplikaciji", d: "Chat, potvrda i plaćanje na jednom mestu." },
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

      <section className="grid gap-4 md:grid-cols-2">
        <div className="card">
          <h2 className="h2 mb-2">Za turiste</h2>
          <ul className="space-y-1 text-sm text-muted">
            <li>✔ Iskustva van turističkih ruta, od ljudi koji tu žive</li>
            <li>✔ Domaćin po tvojoj meri, ne po broju reklama</li>
            <li>✔ Novac se zadržava dok se tura ne održi</li>
            <li>✔ Besplatni lokalni tipovi za skrivena mesta</li>
          </ul>
        </div>
        <div className="card">
          <h2 className="h2 mb-2">Za lokalce</h2>
          <ul className="space-y-1 text-sm text-muted">
            <li>✔ Gosti koji već vole ono što ti nudiš</li>
            <li>✔ Ti određuješ cenu; zadržavaš {Math.round((1 - PLATFORM_COMMISSION) * 100)}%</li>
            <li>✔ Bodovi za ture i tipove, popusti kod partnera</li>
            <li>✔ Verifikovan profil gradi poverenje od prvog dana</li>
          </ul>
        </div>
      </section>

      <section className="card border-dashed text-sm">
        <b>Demo nalozi</b> (lozinka <code>demo1234</code>): turista <code>emma@demo.com</code> (upitnik već popunjen) ·
        turista <code>tom@demo.com</code> (prolazi upitnik) · lokalac <code>marko@demo.rs</code> · lokalac{" "}
        <code>milica@demo.rs</code> (ima zahtev koji čeka)
      </section>
    </div>
  );
}
