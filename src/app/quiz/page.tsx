import { requireUser } from "@/lib/auth";
import { parseLanguages } from "@/lib/matching";
import { QuizGame } from "./quiz-game";

export default async function QuizPage() {
  const user = await requireUser();
  return (
    <QuizGame
      role={user.role as "TOURIST" | "LOCAL"}
      name={user.name}
      initialLanguages={parseLanguages(user.languages)}
      initialBio={user.bio}
    />
  );
}
