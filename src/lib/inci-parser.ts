/**
 * Analyse d'une liste INCI collée par l'utilisateur.
 *
 * 1. Découpe et normalise la liste (préfixes "Ingredients:", parenthèses, "May contain"...).
 * 2. Reconnaît les actifs du référentiel et estime leur concentration relative :
 *    l'INCI est classé par ordre décroissant de concentration (au-dessus de 1 %),
 *    donc le top 5 concentre l'essentiel de la formule.
 * 3. Signale les actifs incompatibles présents ensemble.
 * 4. Calcule un score de compatibilité avec le profil de peau, avec ses justifications.
 *
 * Fonctions pures : utilisables côté serveur, côté client et dans les tests.
 */

import {
  CONFLICTS,
  INGREDIENTS,
  SENSITIVITY_GROUPS,
  type CatalogConflict,
  type CatalogIngredient,
  type ConcernKey,
  type ConflictSeverity,
} from "./ingredients-data";

// ─── Types publics ────────────────────────────────────────────────────────

export type ConcentrationLevel = "high" | "medium" | "low";

export type InciEntry = {
  /** Texte tel que saisi, nettoyé */
  raw: string;
  /** Rang dans la liste, à partir de 1 */
  position: number;
  ingredient: CatalogIngredient | null;
  level: ConcentrationLevel;
};

export type DetectedConflict = CatalogConflict & {
  ingredientA: CatalogIngredient;
  ingredientB: CatalogIngredient;
};

export type SkinProfileInput = {
  skinType: "DRY" | "OILY" | "COMBINATION" | "NORMAL";
  isSensitive: boolean;
  concerns: string[];
  sensitivities: string[];
  isPregnant?: boolean;
};

export type ScoreFactor = {
  label: string;
  impact: number;
};

export type Verdict = "excellent" | "compatible" | "prudence" | "deconseille";

export type CompatibilityResult = {
  score: number;
  verdict: Verdict;
  factors: ScoreFactor[];
};

export type InciAnalysis = {
  entries: InciEntry[];
  top5: InciEntry[];
  /** Index (0-based) du premier ingrédient typiquement dosé à 1 % ou moins, sinon null */
  onePercentIndex: number | null;
  actives: InciEntry[];
  conflicts: DetectedConflict[];
  compatibility: CompatibilityResult | null;
};

export const VERDICT_LABELS: Record<Verdict, string> = {
  excellent: "Très compatible",
  compatible: "Compatible",
  prudence: "À utiliser avec prudence",
  deconseille: "Déconseillé pour votre peau",
};

export const SEVERITY_LABELS: Record<ConflictSeverity, string> = {
  HIGH: "Incompatibilité forte",
  MODERATE: "Association à surveiller",
  LOW: "Point d'attention",
};

// ─── Normalisation & découpage ────────────────────────────────────────────

export function normalizeName(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[*†°]+/g, "")
    .replace(/\s+/g, " ")
    .replace(/^[\s.,;:-]+|[\s.,;:]+$/g, "")
    .trim();
}

/** Sépare sur virgules, points-virgules, puces et retours à la ligne, hors parenthèses. */
export function splitInci(input: string): string[] {
  let text = input
    // Retire un éventuel préfixe "Ingredients :" / "Ingrédients :" / "INCI :"
    .replace(/^\s*(ingr[eé]dients?|inci|composition)\s*[:\-]\s*/i, "")
    // Coupe la mention "May contain / Peut contenir / [+/-" (colorants optionnels)
    .split(/\b(may contain|peut contenir)\b|\[\s*\+\s*\/\s*-/i)[0];

  text = text.replace(/\r/g, "");

  const parts: string[] = [];
  let depth = 0;
  let current = "";
  for (const char of text) {
    if (char === "(" || char === "[") depth++;
    if (char === ")" || char === "]") depth = Math.max(0, depth - 1);
    const isSeparator = depth === 0 && (char === "," || char === ";" || char === "•" || char === "\n" || char === "·");
    if (isSeparator) {
      parts.push(current);
      current = "";
    } else {
      current += char;
    }
  }
  parts.push(current);

  return parts
    .map((p) => p.replace(/\s+/g, " ").replace(/^[\s.]+|[\s.]+$/g, "").trim())
    .filter((p) => p.length > 1);
}

// ─── Reconnaissance ───────────────────────────────────────────────────────

type Matcher = { exact: Map<string, CatalogIngredient>; prefixes: [string, CatalogIngredient][] };

function buildMatcher(catalog: CatalogIngredient[]): Matcher {
  const exact = new Map<string, CatalogIngredient>();
  const prefixes: [string, CatalogIngredient][] = [];
  for (const ingredient of catalog) {
    for (const name of [ingredient.inciName, ...ingredient.aliases]) {
      if (name.endsWith("*")) prefixes.push([normalizeName(name.slice(0, -1)), ingredient]);
      else exact.set(normalizeName(name), ingredient);
    }
  }
  return { exact, prefixes };
}

const defaultMatcher = buildMatcher(INGREDIENTS);

/** Variantes testées pour un segment : "Aqua (Water)" -> ["aqua (water)", "aqua", "water"]. */
function candidates(raw: string): string[] {
  const normalized = normalizeName(raw);
  const withoutParens = normalizeName(normalized.replace(/\([^)]*\)/g, " "));
  const insideParens = [...normalized.matchAll(/\(([^)]*)\)/g)].map((m) => normalizeName(m[1]));
  const slashParts = withoutParens.includes("/") ? withoutParens.split("/").map(normalizeName) : [];
  return [...new Set([normalized, withoutParens, ...insideParens, ...slashParts])].filter(Boolean);
}

export function matchIngredient(raw: string, matcher: Matcher = defaultMatcher): CatalogIngredient | null {
  const options = candidates(raw);
  for (const option of options) {
    const hit = matcher.exact.get(option);
    if (hit) return hit;
  }
  for (const option of options) {
    for (const [prefix, ingredient] of matcher.prefixes) {
      if (option.startsWith(prefix)) return ingredient;
    }
  }
  return null;
}

// ─── Concentration relative ───────────────────────────────────────────────

export function concentrationLevel(position: number, onePercentIndex: number | null): ConcentrationLevel {
  if (position <= 5) return "high";
  if (onePercentIndex !== null && position - 1 >= onePercentIndex) return "low";
  return "medium";
}

/** Poids utilisé pour pondérer l'impact d'un ingrédient selon sa place dans la liste. */
export function positionWeight(level: ConcentrationLevel): number {
  return level === "high" ? 1 : level === "medium" ? 0.6 : 0.3;
}

// ─── Conflits ─────────────────────────────────────────────────────────────

export function findConflicts(
  slugs: Iterable<string>,
  conflicts: CatalogConflict[] = CONFLICTS,
  catalog: Record<string, CatalogIngredient> = Object.fromEntries(INGREDIENTS.map((i) => [i.slug, i])),
): DetectedConflict[] {
  const present = new Set(slugs);
  const severityRank: Record<ConflictSeverity, number> = { HIGH: 0, MODERATE: 1, LOW: 2 };
  return conflicts
    .filter((c) => present.has(c.a) && present.has(c.b))
    .map((c) => ({ ...c, ingredientA: catalog[c.a], ingredientB: catalog[c.b] }))
    .sort((x, y) => severityRank[x.severity] - severityRank[y.severity]);
}

// ─── Score de compatibilité ───────────────────────────────────────────────

const BASE_SCORE = 80;
const CONFLICT_PENALTY: Record<ConflictSeverity, number> = { HIGH: 15, MODERATE: 8, LOW: 3 };

export function computeCompatibility(
  actives: InciEntry[],
  conflicts: DetectedConflict[],
  profile: SkinProfileInput,
): CompatibilityResult {
  const factors: ScoreFactor[] = [];
  const avoided = new Set(
    SENSITIVITY_GROUPS.filter((g) => profile.sensitivities.includes(g.key)).flatMap((g) => g.slugs),
  );
  const concerns = new Set(profile.concerns as ConcernKey[]);
  const acneProne = profile.skinType === "OILY" || profile.skinType === "COMBINATION" || concerns.has("acne");
  let benefit = 0;

  for (const entry of actives) {
    const ing = entry.ingredient!;
    const w = positionWeight(entry.level);

    if (avoided.has(ing.slug)) {
      factors.push({ label: `${ing.commonName} fait partie de vos sensibilités déclarées`, impact: -Math.round(12 + 13 * w) });
    }
    if (profile.isPregnant && !ing.pregnancySafe) {
      factors.push({ label: `${ing.commonName} est déconseillé pendant la grossesse`, impact: -30 });
    }
    if (profile.isSensitive && ing.irritancy >= 3) {
      factors.push({ label: `${ing.commonName} peut irriter une peau sensible`, impact: -Math.round(ing.irritancy * 3 * w) });
    }
    if (acneProne && ing.comedogenicity >= 3) {
      factors.push({ label: `${ing.commonName} est comédogène (indice ${ing.comedogenicity}/5)`, impact: -Math.round(ing.comedogenicity * 3 * w) });
    }
    if (profile.skinType === "DRY" && ing.slug === "alcohol-denat" && entry.level === "high") {
      factors.push({ label: "Alcool dénaturé en haut de liste : risque de dessèchement", impact: -10 });
    }
    const matched = ing.goodFor.filter((c) => concerns.has(c));
    if (matched.length > 0) {
      const gain = Math.round(matched.length * 4 * w);
      benefit += gain;
      factors.push({ label: `${ing.commonName} cible vos préoccupations`, impact: gain });
    }
  }

  // Les bénéfices sont plafonnés pour qu'un produit ne compense pas un vrai risque.
  if (benefit > 20) {
    factors.push({ label: "Plafond des bénéfices atteint", impact: 20 - benefit });
  }

  for (const conflict of conflicts) {
    factors.push({
      label: `${conflict.ingredientA.commonName} + ${conflict.ingredientB.commonName} dans la même formule`,
      impact: -CONFLICT_PENALTY[conflict.severity],
    });
  }

  const total = factors.reduce((sum, f) => sum + f.impact, BASE_SCORE);
  const score = Math.max(0, Math.min(100, Math.round(total)));
  const verdict: Verdict = score >= 80 ? "excellent" : score >= 65 ? "compatible" : score >= 45 ? "prudence" : "deconseille";

  return {
    score,
    verdict,
    factors: factors.filter((f) => f.impact !== 0).sort((a, b) => a.impact - b.impact),
  };
}

// ─── Point d'entrée ───────────────────────────────────────────────────────

export function analyzeInci(input: string, profile: SkinProfileInput | null = null): InciAnalysis {
  const raws = splitInci(input);
  const matched = raws.map((raw) => matchIngredient(raw));

  const firstLowIdx = matched.findIndex((ing, idx) => idx >= 5 && ing?.usuallyUnderOnePercent);
  const onePercentIndex = firstLowIdx === -1 ? null : firstLowIdx;

  const seen = new Set<string>();
  const entries: InciEntry[] = raws.map((raw, idx) => {
    const ingredient = matched[idx];
    // Un même actif listé deux fois (alias) n'est compté qu'à sa première position.
    const duplicate = ingredient ? seen.has(ingredient.slug) : false;
    if (ingredient) seen.add(ingredient.slug);
    return {
      raw,
      position: idx + 1,
      ingredient: duplicate ? null : ingredient,
      level: concentrationLevel(idx + 1, onePercentIndex),
    };
  });

  const actives = entries.filter((e) => e.ingredient !== null);
  const conflicts = findConflicts(actives.map((e) => e.ingredient!.slug));

  return {
    entries,
    top5: entries.slice(0, 5),
    onePercentIndex,
    actives,
    conflicts,
    compatibility: profile ? computeCompatibility(actives, conflicts, profile) : null,
  };
}
