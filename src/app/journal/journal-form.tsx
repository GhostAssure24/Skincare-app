"use client";

import { useActionState } from "react";
import { CheckCircleIcon, WarningCircleIcon } from "@phosphor-icons/react";
import { saveJournalEntry, type JournalState } from "@/app/actions/journal";
import { LIFESTYLE_TAGS, METRICS } from "@/lib/journal-options";
import { buttonStyles, cx } from "@/components/ui";

export type JournalDefaults = {
  overall: number;
  hydration: number;
  redness: number;
  breakouts: number;
  tags: string[];
  notes: string;
} | null;

/** Échelle 1 à 5 en boutons radio natifs : clavier (flèches) et lecteurs d'écran gratuits. */
function Scale({ name, label, low, high, defaultValue }: { name: string; label: string; low: string; high: string; defaultValue?: number }) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 text-sm font-medium">{label}</legend>
      <div className="grid grid-cols-5 gap-1.5">
        {[1, 2, 3, 4, 5].map((n) => (
          <label key={n} className="relative">
            <input type="radio" name={name} value={n} defaultChecked={defaultValue === n} required className="peer sr-only" />
            <span
              className="grid min-h-11 cursor-pointer place-items-center rounded-xl border border-border bg-surface text-sm font-medium tabular-nums transition-[background-color,border-color,color,transform] duration-100 hover:border-border-strong active:scale-[0.95] peer-checked:border-accent peer-checked:bg-accent peer-checked:text-on-accent peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent"
            >
              {n}
            </span>
          </label>
        ))}
      </div>
      <div className="flex justify-between text-xs text-muted">
        <span>{low}</span>
        <span>{high}</span>
      </div>
    </fieldset>
  );
}

export function JournalForm({ dateKey, defaults }: { dateKey: string; defaults: JournalDefaults }) {
  const [state, action, pending] = useActionState<JournalState, FormData>(saveJournalEntry, { status: "idle" });

  return (
    <form action={action} className="flex flex-col gap-6">
      <input type="hidden" name="date" value={dateKey} />

      <div className="grid gap-6 sm:grid-cols-2">
        {METRICS.map((m) => (
          <Scale key={m.key} name={m.key} label={m.label} low={m.low} high={m.high} defaultValue={defaults?.[m.key]} />
        ))}
      </div>

      <fieldset>
        <legend className="mb-1 text-sm font-medium">Votre journée</legend>
        <p className="mb-3 text-sm text-muted">Facultatif. Sert à repérer ce qui influence votre peau.</p>
        <div className="flex flex-wrap gap-2">
          {LIFESTYLE_TAGS.map((t) => (
            <label key={t.key}>
              <input type="checkbox" name="tags" value={t.key} defaultChecked={defaults?.tags.includes(t.key)} className="peer sr-only" />
              <span className="inline-flex min-h-10 cursor-pointer items-center rounded-full border border-border bg-surface px-4 text-sm transition-[background-color,border-color,color,transform] duration-100 hover:border-border-strong active:scale-[0.96] peer-checked:border-accent peer-checked:bg-accent-soft peer-checked:text-accent-soft-text peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent">
                {t.label}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="flex flex-col gap-2">
        <label htmlFor="notes" className="text-sm font-medium">
          Notes
        </label>
        <textarea
          id="notes"
          name="notes"
          rows={3}
          maxLength={2000}
          defaultValue={defaults?.notes}
          aria-describedby="notes-help"
          className="rounded-xl border border-border-strong bg-surface p-3 text-text"
        />
        <p id="notes-help" className="text-sm text-muted">
          Nouveau produit, réaction, météo : ce qui vous semble utile.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" disabled={pending} className={buttonStyles.primary}>
          {pending ? "Enregistrement..." : defaults ? "Mettre à jour" : "Enregistrer"}
        </button>
        {state.status !== "idle" && (
          <p
            role={state.status === "error" ? "alert" : "status"}
            className={cx("flex items-center gap-2 text-sm font-medium", state.status === "error" ? "text-danger" : "text-success")}
          >
            {state.status === "error" ? (
              <WarningCircleIcon size={18} weight="fill" aria-hidden />
            ) : (
              <CheckCircleIcon size={18} weight="fill" aria-hidden />
            )}
            {state.message}
          </p>
        )}
      </div>
    </form>
  );
}
