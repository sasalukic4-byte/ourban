import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { Languages, VerifiedBadge } from "@/components/ui";
import { simulateVerification } from "../actions/host";
import { ProfileForm } from "./profile-form";

export default async function ProfilePage() {
  const user = await requireUser();
  return (
    <div className="mx-auto max-w-xl space-y-6">
      <div className="card flex items-center gap-4">
        <span className="text-5xl">{user.avatar}</span>
        <div className="flex-1">
          <h1 className="h2">{user.name}</h1>
          <div className="text-sm text-muted">{user.role === "LOCAL" ? "Lokalac" : "Turista"} · 📍 {user.city} · {user.email}</div>
          <VerifiedBadge verified={user.verified} /> <Languages value={user.languages} />
        </div>
        {user.role === "LOCAL" && <div className="text-right"><div className="text-xs text-muted">bodovi</div><div className="text-2xl font-bold text-brand">{user.points}</div></div>}
      </div>

      <ProfileForm bio={user.bio} phone={user.phone ?? ""} dataConsent={user.dataConsent} />

      <div className="card flex flex-wrap gap-3">
        <Link href="/quiz" className="btn-ghost">🎲 Ponovi igru interesovanja</Link>
        {!user.verified && (
          <form action={simulateVerification}><button className="btn-ok">Verifikuj identitet (demo)</button></form>
        )}
      </div>

      <div className="card space-y-1 text-xs text-muted">
        <p className="font-semibold text-ink">Tvoji podaci</p>
        <p>Javno: ime, avatar, opis, jezici, interesovanja (samo kao % poklapanja), ocene.</p>
        <p>Privatno: email i telefon. Vidi ih samo lokalac/gost sa kojim imaš prihvaćen zahtev.</p>
        <p>Zbirna analitika za partnere: samo uz tvoju saglasnost, anonimno, u grupama od najmanje 3 osobe.</p>
        <p>Ne prikupljamo: adresu, datum rođenja, dokumenta. Lozinka se čuva samo kao bcrypt heš.</p>
      </div>
    </div>
  );
}
