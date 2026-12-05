"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { askAssistant, type AssistantSource } from "../actions/assistant";
import { useT } from "@/i18n/client";
import type { TKey } from "@/i18n/dictionaries";
import { StatusIcon } from "@/components/ui";

type Turn = { role: "user" | "assistant"; text: string; source?: AssistantSource };

const SOURCE_KEY: Record<AssistantSource, TKey | null> = {
  ai: "assistant.sourceAi",
  faq: "assistant.sourceFaq",
  human: "assistant.sourceHuman",
  error: null,
};

/** Chat with the assistant. History lives only in this component's state (never stored). */
export function AssistantChat({ context }: { context?: string }) {
  const { t } = useT();
  const [turns, setTurns] = useState<Turn[]>([]);
  const [draft, setDraft] = useState("");
  const [pending, startTransition] = useTransition();
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [turns, pending]);

  function send(text: string) {
    const question = text.trim();
    if (!question || pending) return;
    // Only real exchanges go back as history (not errors or human hand-offs).
    const history = turns.filter((x) => x.role === "user" || x.source === "ai" || x.source === "faq").map((x) => ({ role: x.role, text: x.text }));
    setTurns((prev) => [...prev, { role: "user", text: question }]);
    setDraft("");
    startTransition(async () => {
      try {
        const reply = await askAssistant({ question, history, context });
        setTurns((prev) => [...prev, { role: "assistant", text: reply.text, source: reply.source }]);
      } catch {
        setTurns((prev) => [...prev, { role: "assistant", text: t("assistant.noAnswer"), source: "error" }]);
      }
    });
  }

  const suggestions: TKey[] = ["assistant.suggestions.s1", "assistant.suggestions.s2", "assistant.suggestions.s3", "assistant.suggestions.s4"];

  return (
    <div className="card flex flex-col gap-3 p-0">
      <div className="max-h-[55vh] min-h-64 space-y-3 overflow-y-auto p-5" aria-live="polite">
        <Bubble role="assistant" text={t("assistant.hello")} />
        {turns.map((x, i) => (
          <Bubble key={i} role={x.role} text={x.text} source={x.source} label={x.source && SOURCE_KEY[x.source] ? t(SOURCE_KEY[x.source]!) : undefined} />
        ))}
        {pending && <p className="text-sm text-muted">{t("assistant.thinking")}</p>}
        <div ref={endRef} />
      </div>
      {turns.length === 0 && (
        <div className="flex flex-wrap gap-1.5 px-5">
          {suggestions.map((k) => (
            <button key={k} type="button" onClick={() => send(t(k))} className="min-h-11 rounded-pill border border-line bg-raised px-3 py-1 text-sm text-ink hover:border-brand">
              {t(k)}
            </button>
          ))}
        </div>
      )}
      <form
        className="flex gap-2 border-t border-line p-4"
        onSubmit={(e) => {
          e.preventDefault();
          send(draft);
        }}
      >
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          maxLength={500}
          placeholder={t("assistant.placeholder")}
          aria-label={t("assistant.placeholder")}
          className="input flex-1"
        />
        <button className="btn-primary" disabled={pending || !draft.trim()}>
          {t("assistant.send")}
        </button>
      </form>
    </div>
  );
}

function Bubble({ role, text, source, label }: { role: "user" | "assistant"; text: string; source?: AssistantSource; label?: string }) {
  const mine = role === "user";
  const human = !mine && source === "human";
  const tone = mine ? "bg-brand text-on-brand" : human ? "border border-line bg-surface text-ink" : "bg-brand-tint text-ink";
  return (
    <div className={`flex ${mine ? "justify-end" : "justify-start"}`}>
      <div className={`max-w-[85%] space-y-1 rounded-lg px-4 py-2.5 text-sm whitespace-pre-line ${tone}`}>
        <p>{text}</p>
        {label && (
          <p className="flex items-center gap-1.5 text-xs opacity-80">
            {human && (
              <span className="flex h-5 w-5 items-center justify-center rounded-pill bg-error text-white">
                <StatusIcon name="alert" size={12} />
              </span>
            )}
            {label}
          </p>
        )}
      </div>
    </div>
  );
}
