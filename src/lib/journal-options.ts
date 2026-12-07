export const LIFESTYLE_TAGS = [
  { key: "sommeil-court", label: "Peu dormi" },
  { key: "stress", label: "Stress" },
  { key: "sport", label: "Sport" },
  { key: "eau", label: "Bien hydraté·e" },
  { key: "sucre", label: "Alimentation sucrée" },
  { key: "alcool", label: "Alcool" },
  { key: "soleil", label: "Exposition au soleil" },
  { key: "cycle", label: "Cycle menstruel" },
  { key: "voyage", label: "Voyage" },
  { key: "maquillage", label: "Maquillage longue durée" },
] as const;

export const TAG_LABELS: Record<string, string> = Object.fromEntries(LIFESTYLE_TAGS.map((t) => [t.key, t.label]));

export const METRICS = [
  { key: "overall", label: "État général", low: "Difficile", high: "Excellent" },
  { key: "hydration", label: "Hydratation", low: "Tiraille", high: "Confortable" },
  { key: "redness", label: "Rougeurs", low: "Très marquées", high: "Aucune" },
  { key: "breakouts", label: "Imperfections", low: "Nombreuses", high: "Aucune" },
] as const;
