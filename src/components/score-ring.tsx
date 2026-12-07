import { VERDICT_LABELS, type Verdict } from "@/lib/inci-parser";

const TONE: Record<Verdict, string> = {
  excellent: "var(--success)",
  compatible: "var(--accent)",
  prudence: "var(--warning)",
  deconseille: "var(--danger)",
};

/** Anneau de score : la valeur est lisible en texte, la couleur n'est qu'un renfort. */
export function ScoreRing({ score, verdict, size = 112 }: { score: number; verdict: Verdict; size?: number }) {
  const stroke = Math.max(6, Math.round(size / 14));
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;

  return (
    <div
      className="relative shrink-0"
      style={{ width: size, height: size }}
      role="img"
      aria-label={`Score de compatibilité ${score} sur 100 : ${VERDICT_LABELS[verdict]}`}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--surface-2)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={TONE[verdict]}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - score / 100)}
          className="transition-[stroke-dashoffset] duration-500 ease-out"
        />
      </svg>
      <span className="absolute inset-0 grid place-items-center text-center">
        <span className="text-2xl font-semibold tabular-nums leading-none" style={{ fontSize: size / 4 }}>
          {score}
        </span>
      </span>
    </div>
  );
}
