import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { POINTS } from "@/lib/pricing";
import { SURVEYS } from "@/lib/surveys";
import { SurveyForm } from "./survey-form";

export default async function SurveysPage() {
  const user = await requireUser("LOCAL");
  const done = await db.surveyResponse.findMany({
    where: { userId: user.id, city: user.city },
    select: { surveyId: true },
  });
  const doneIds = new Set(done.map((d) => d.surveyId));

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="h1">Ankete o gradu: {user.city}</h1>
        <p className="text-muted">
          Tvoje znanje o gradu vredi. Za svaku popunjenu anketu dobijaš <b>+{POINTS.survey} bodova</b>.
        </p>
      </div>
      <div className="card space-y-1 bg-cream text-xs text-muted">
        <p className="font-semibold text-ink">🔒 Šta se dešava sa odgovorima?</p>
        <p>Odgovori se koriste <b>samo zbirno</b> (npr. „70% lokalaca kaže da je grad bezbedan noću“) za preporuke turistima i za izveštaje partnerima.</p>
        <p>Grupa manja od 3 osobe se nikad ne prikazuje. Slobodan tekst se nikad ne deli. Tvoje ime nije povezano sa odgovorima u izveštajima.</p>
      </div>
      {SURVEYS.map((s) =>
        doneIds.has(s.id) ? (
          <div key={s.id} className="card flex items-center gap-3 opacity-70">
            <span className="text-3xl">{s.emoji}</span>
            <div className="flex-1">
              <div className="font-semibold">{s.title}</div>
              <div className="text-sm text-muted">Popunjeno, hvala! +{POINTS.survey} bodova</div>
            </div>
            <span className="text-2xl text-ok">✔</span>
          </div>
        ) : (
          <SurveyForm key={s.id} survey={s} />
        ),
      )}
    </div>
  );
}
