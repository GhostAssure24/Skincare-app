"use client";

import { useActionState, useDeferredValue, useMemo, useState } from "react";
import Link from "next/link";
import { CheckCircleIcon, FlaskIcon, WarningCircleIcon, ArrowRightIcon } from "@phosphor-icons/react";
import { analyzeInci, VERDICT_LABELS, type SkinProfileInput, type ConcentrationLevel } from "@/lib/inci-parser";
import { saveAnalyzedProduct, type SaveProductState } from "@/app/actions/products";
import { CATEGORY_LABELS } from "@/lib/labels";
import { ScoreRing } from "@/components/score-ring";
import { SeverityIcon, SeverityLabel, severityStyles } from "@/components/severity";
import { buttonStyles, cx } from "@/components/ui";

const EXAMPLE =
  "Aqua, Glycerin, Niacinamide, Butylene Glycol, Glycolic Acid, Sodium Hyaluronate, Panthenol, Retinol, Phenoxyethanol, Parfum, Linalool";

const LEVEL_LABEL: Record<ConcentrationLevel, string> = {
  high: "Concentration élevée",
  medium: "Concentration moyenne",
  low: "Moins de 1 % probable",
};

const fieldClass =
  "min-h-11 w-full rounded-xl border border-border-strong bg-surface px-3 text-text placeholder:text-muted";

export function InciAnalyzer({ profile, canSave }: { profile: SkinProfileInput | null; canSave: boolean }) {
  const [inci, setInci] = useState("");
  // La saisie reste instantanée, l'analyse suit en priorité basse.
  const deferred = useDeferredValue(inci);
  const analysis = useMemo(() => (deferred.trim() ? analyzeInci(deferred, profile) : null), [deferred, profile]);
  const [saveState, saveAction, saving] = useActionState<SaveProductState, FormData>(saveAnalyzedProduct, {
    status: "idle",
  });

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      {/* Saisie */}
      <div className="flex flex-col gap-2 lg:sticky lg:top-12 lg:self-start">
        <label htmlFor="inci" className="text-sm font-medium">
          Liste des ingrédients
        </label>
        <textarea
          id="inci"
          value={inci}
          onChange={(e) => setInci(e.target.value)}
          rows={10}
          spellCheck={false}
          aria-describedby="inci-help"
          className="w-full resize-y rounded-2xl border border-border-strong bg-surface p-4 font-mono text-sm leading-relaxed text-text"
        />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p id="inci-help" className="text-sm text-muted">
            Séparez les ingrédients par des virgules, comme sur l&apos;emballage.
          </p>
          <button type="button" onClick={() => setInci(EXAMPLE)} className={cx(buttonStyles.ghost, "min-h-9 px-3")}>
            Essayer un exemple
          </button>
        </div>
        {!profile && (
          <p className="mt-2 rounded-xl bg-surface-2 p-3 text-sm text-muted">
            Sans profil, l&apos;analyse ne calcule pas de score personnalisé.{" "}
            <Link href="/diagnostic" className="font-medium text-accent underline underline-offset-2">
              Faire le diagnostic
            </Link>
          </p>
        )}
      </div>

      {/* Résultats */}
      <div className="flex flex-col gap-6" aria-live="polite">
        {!analysis ? (
          <div className="flex flex-col items-start gap-3 rounded-2xl border border-dashed border-border-strong/60 p-6">
            <span className="grid size-11 place-items-center rounded-xl bg-accent-soft text-accent-soft-text" aria-hidden>
              <FlaskIcon size={22} />
            </span>
            <p className="font-semibold">En attente d&apos;une liste</p>
            <p className="max-w-[45ch] text-sm text-muted">
              Vous verrez les actifs reconnus, leur concentration relative, les associations à éviter et un score adapté
              à votre peau.
            </p>
          </div>
        ) : (
          <>
            {analysis.compatibility && (
              <section className="flex items-center gap-5 rounded-2xl border border-border bg-surface p-5 shadow-soft">
                <ScoreRing score={analysis.compatibility.score} verdict={analysis.compatibility.verdict} size={96} />
                <div>
                  <h2 className="text-lg font-semibold tracking-tight">{VERDICT_LABELS[analysis.compatibility.verdict]}</h2>
                  <p className="text-sm text-muted">Score de compatibilité avec votre profil, sur 100.</p>
                </div>
              </section>
            )}

            <section>
              <h2 className="text-lg font-semibold tracking-tight">Top 5 de la formule</h2>
              <p className="mb-3 text-sm text-muted">Les cinq premiers ingrédients forment l&apos;essentiel du produit.</p>
              <ol className="flex flex-col gap-2">
                {analysis.top5.map((e) => (
                  <li key={e.position} className="flex items-center gap-3 rounded-xl bg-surface p-3 ring-1 ring-border">
                    <span className="grid size-7 shrink-0 place-items-center rounded-full bg-surface-2 text-xs font-semibold tabular-nums">
                      {e.position}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{e.ingredient?.commonName ?? e.raw}</span>
                      {e.ingredient && <span className="block truncate text-xs text-muted">{e.raw}</span>}
                    </span>
                    {e.ingredient && (
                      <span className="rounded-full bg-accent-soft px-2.5 py-0.5 text-xs font-medium text-accent-soft-text">
                        Actif
                      </span>
                    )}
                  </li>
                ))}
              </ol>
            </section>

            {analysis.conflicts.length > 0 ? (
              <section>
                <h2 className="mb-3 text-lg font-semibold tracking-tight">
                  {analysis.conflicts.length} association{analysis.conflicts.length > 1 ? "s" : ""} à surveiller
                </h2>
                <ul className="flex flex-col gap-3">
                  {analysis.conflicts.map((c) => (
                    <li key={`${c.a}-${c.b}`} className={cx("flex gap-3 rounded-xl border p-4", severityStyles[c.severity].box)}>
                      <SeverityIcon severity={c.severity} />
                      <div className="text-sm">
                        <SeverityLabel severity={c.severity} />
                        <p className="mt-0.5 font-medium">
                          {c.ingredientA.commonName} + {c.ingredientB.commonName}
                        </p>
                        <p className="mt-1 text-muted">{c.reason}</p>
                        <p className="mt-1">{c.recommendation}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            ) : (
              analysis.actives.length > 0 && (
                <p className="flex items-center gap-2 rounded-xl bg-success-soft p-4 text-sm font-medium text-success">
                  <CheckCircleIcon size={20} weight="fill" aria-hidden />
                  Aucune association d&apos;actifs incompatible dans cette formule.
                </p>
              )
            )}

            <section>
              <h2 className="text-lg font-semibold tracking-tight">Actifs reconnus</h2>
              <p className="mb-3 text-sm text-muted">
                {analysis.actives.length} sur {analysis.entries.length} ingrédients
                {analysis.onePercentIndex !== null && `, repère des 1 % au rang ${analysis.onePercentIndex + 1}`}.
              </p>
              {analysis.actives.length === 0 ? (
                <p className="text-sm text-muted">Aucun actif du référentiel dans cette liste.</p>
              ) : (
                <ul className="grid gap-2 sm:grid-cols-2">
                  {analysis.actives.map((e) => (
                    <li key={e.position} className="rounded-xl bg-surface p-3 ring-1 ring-border">
                      <p className="font-medium">{e.ingredient!.commonName}</p>
                      <p className="text-xs text-muted">
                        Rang {e.position}. {LEVEL_LABEL[e.level]}
                      </p>
                      <p className="mt-1.5 text-sm text-muted">{e.ingredient!.description}</p>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {analysis.compatibility && analysis.compatibility.factors.length > 0 && (
              <section>
                <h2 className="mb-3 text-lg font-semibold tracking-tight">Détail du score</h2>
                <ul className="flex flex-col divide-y divide-border rounded-xl bg-surface ring-1 ring-border">
                  {analysis.compatibility.factors.map((f, i) => (
                    <li key={i} className="flex items-center justify-between gap-4 px-4 py-2.5 text-sm">
                      <span>{f.label}</span>
                      <span className={cx("font-semibold tabular-nums", f.impact < 0 ? "text-danger" : "text-success")}>
                        {f.impact > 0 ? `+${f.impact}` : f.impact}
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {canSave && (
              <section className="rounded-2xl border border-border bg-surface p-5">
                <h2 className="text-lg font-semibold tracking-tight">Ajouter à mes produits</h2>
                <p className="mb-4 text-sm text-muted">Pour l&apos;utiliser ensuite dans vos routines.</p>
                <form action={saveAction} className="grid gap-4 sm:grid-cols-2">
                  <input type="hidden" name="inci" value={inci} />
                  <div className="flex flex-col gap-2">
                    <label htmlFor="p-name" className="text-sm font-medium">Nom du produit</label>
                    <input id="p-name" name="name" required maxLength={160} className={fieldClass} />
                  </div>
                  <div className="flex flex-col gap-2">
                    <label htmlFor="p-brand" className="text-sm font-medium">Marque</label>
                    <input id="p-brand" name="brand" maxLength={120} className={fieldClass} />
                  </div>
                  <div className="flex flex-col gap-2">
                    <label htmlFor="p-cat" className="text-sm font-medium">Catégorie</label>
                    <select id="p-cat" name="category" required defaultValue="SERUM" className={fieldClass}>
                      {Object.entries(CATEGORY_LABELS).map(([value, label]) => (
                        <option key={value} value={value}>{label}</option>
                      ))}
                    </select>
                  </div>
                  <div className="flex items-end">
                    <button type="submit" disabled={saving} className={cx(buttonStyles.primary, "w-full")}>
                      {saving ? "Enregistrement..." : "Enregistrer le produit"}
                    </button>
                  </div>
                  {saveState.status !== "idle" && (
                    <p
                      role={saveState.status === "error" ? "alert" : "status"}
                      className={cx(
                        "flex items-center gap-2 text-sm font-medium sm:col-span-2",
                        saveState.status === "error" ? "text-danger" : "text-success",
                      )}
                    >
                      {saveState.status === "error" ? (
                        <WarningCircleIcon size={18} weight="fill" aria-hidden />
                      ) : (
                        <CheckCircleIcon size={18} weight="fill" aria-hidden />
                      )}
                      {saveState.message}
                      {saveState.status === "saved" && (
                        <Link href="/routines" className="inline-flex items-center gap-1 text-accent underline underline-offset-2">
                          Mes routines <ArrowRightIcon size={14} aria-hidden />
                        </Link>
                      )}
                    </p>
                  )}
                </form>
              </section>
            )}
          </>
        )}
      </div>
    </div>
  );
}
