import { requireUser } from "@/lib/auth";
import { areasFor } from "@/lib/cities";
import { parseLanguages, parseProfile } from "@/lib/matching";
import { QuizGame } from "./quiz-game";

function isoDay(d: Date | null) {
  return d ? d.toISOString().slice(0, 10) : "";
}

export default async function QuizPage() {
  const user = await requireUser("EXPLORER", "INSIDER");
  return (
    <QuizGame
      role={user.role as "EXPLORER" | "INSIDER"}
      areas={areasFor(user.city)}
      initial={{
        profile: parseProfile(user.profile),
        languages: parseLanguages(user.languages),
        tripStart: isoDay(user.tripStart),
        tripEnd: isoDay(user.tripEnd),
        neighborhood: user.neighborhood ?? "",
      }}
    />
  );
}
