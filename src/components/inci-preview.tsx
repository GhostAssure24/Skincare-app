import { analyzeInci } from "@/lib/inci-parser";
import { SeverityIcon, SeverityLabel } from "./severity";
import { ScoreRing } from "./score-ring";

const SAMPLE =
  "Aqua, Glycolic Acid, Glycerin, Niacinamide, Retinol, Sodium Hyaluronate, Panthenol, Phenoxyethanol, Parfum";

/** Aperçu réel (pas une maquette) : le parser tourne sur un exemple au rendu serveur. */
export function InciPreview() {
  const analysis = analyzeInci(SAMPLE, {
    skinType: "COMBINATION",
    isSensitive: true,
    concerns: ["texture", "eclat"],
    sensitivities: ["parfum"],
  });
  const conflict = analysis.conflicts[0];

  return (
    <figure className="rounded-2xl border border-border bg-surface p-5 shadow-soft sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm text-muted">Exemple d&apos;analyse</p>
          <p className="mt-1 font-semibold">Lotion exfoliante de nuit</p>
          <p className="text-sm text-muted">Peau mixte et sensible</p>
        </div>
        <ScoreRing score={analysis.compatibility!.score} verdict={analysis.compatibility!.verdict} size={84} />
      </div>

      <ol className="mt-5 flex flex-wrap gap-2" aria-label="Top 5 de la formule">
        {analysis.top5.map((e) => (
          <li
            key={e.position}
            className={
              e.ingredient
                ? "rounded-full bg-accent-soft px-3 py-1 text-xs font-medium text-accent-soft-text"
                : "rounded-full bg-surface-2 px-3 py-1 text-xs text-muted"
            }
          >
            {e.ingredient?.commonName ?? e.raw}
          </li>
        ))}
      </ol>

      {conflict && (
        <div className="mt-5 flex gap-3 rounded-xl border border-danger/30 bg-danger-soft p-3">
          <SeverityIcon severity={conflict.severity} />
          <div className="text-sm">
            <SeverityLabel severity={conflict.severity} />
            <p className="mt-0.5">
              {conflict.ingredientA.commonName} + {conflict.ingredientB.commonName}
            </p>
          </div>
        </div>
      )}
      <figcaption className="sr-only">Aperçu du résultat de l&apos;analyseur INCI</figcaption>
    </figure>
  );
}
