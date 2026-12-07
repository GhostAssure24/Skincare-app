/**
 * Vérification d'une routine complète : conflits entre produits, actifs
 * appliqués au mauvais moment de la journée, absence de protection solaire.
 */

import { CONFLICTS, INGREDIENTS_BY_SLUG, type ConflictSeverity } from "./ingredients-data";

export type RoutinePeriodInput = "MORNING" | "EVENING" | "WEEKLY";

export type RoutineProductInput = {
  stepId: string;
  productName: string;
  category: string;
  ingredientSlugs: string[];
};

export type RoutineAlert = {
  id: string;
  severity: ConflictSeverity;
  title: string;
  detail: string;
  recommendation: string;
  stepIds: string[];
};

export function checkRoutine(period: RoutinePeriodInput, products: RoutineProductInput[]): RoutineAlert[] {
  const alerts: RoutineAlert[] = [];

  // 1. Conflits entre deux produits différents, ou au sein d'un même produit.
  for (const conflict of CONFLICTS) {
    const withA = products.filter((p) => p.ingredientSlugs.includes(conflict.a));
    const withB = products.filter((p) => p.ingredientSlugs.includes(conflict.b));
    if (withA.length === 0 || withB.length === 0) continue;

    const a = INGREDIENTS_BY_SLUG[conflict.a];
    const b = INGREDIENTS_BY_SLUG[conflict.b];
    const stepIds = [...new Set([...withA, ...withB].map((p) => p.stepId))];
    const names = [...new Set([...withA, ...withB].map((p) => p.productName))];

    alerts.push({
      id: `conflict-${conflict.a}-${conflict.b}`,
      severity: conflict.severity,
      title: `${a.commonName} et ${b.commonName}`,
      detail: `${conflict.reason} Produits concernés : ${names.join(", ")}.`,
      recommendation: conflict.recommendation,
      stepIds,
    });
  }

  // 2. Actifs photosensibilisants ou "du soir" dans une routine du matin.
  if (period === "MORNING") {
    for (const product of products) {
      const nightOnly = product.ingredientSlugs
        .map((s) => INGREDIENTS_BY_SLUG[s])
        .filter((i) => i && i.timeOfDay === "PM");
      if (nightOnly.length > 0) {
        alerts.push({
          id: `timing-${product.stepId}`,
          severity: nightOnly.some((i) => i.category === "RETINOID") ? "HIGH" : "MODERATE",
          title: `${product.productName} plutôt le soir`,
          detail: `${nightOnly.map((i) => i.commonName).join(", ")} ${nightOnly.length > 1 ? "sont" : "est"} sensible à la lumière ou rend la peau plus réactive au soleil.`,
          recommendation: "Déplacez ce produit dans votre routine du soir.",
          stepIds: [product.stepId],
        });
      }
    }

    const needsSpf = products.length > 0;
    const hasSpf = products.some(
      (p) => p.category === "SUNSCREEN" || p.ingredientSlugs.some((s) => INGREDIENTS_BY_SLUG[s]?.category === "SUNSCREEN_FILTER"),
    );
    if (needsSpf && !hasSpf) {
      const photosensitizing = products.some((p) => p.ingredientSlugs.some((s) => INGREDIENTS_BY_SLUG[s]?.photosensitizing));
      alerts.push({
        id: "missing-spf",
        severity: photosensitizing ? "HIGH" : "MODERATE",
        title: "Protection solaire absente",
        detail: photosensitizing
          ? "Votre routine contient des actifs qui augmentent la sensibilité au soleil."
          : "Une protection solaire le matin est le geste anti-âge et anti-taches le plus efficace.",
        recommendation: "Terminez la routine du matin par une protection SPF 30 ou plus.",
        stepIds: [],
      });
    }
  }

  // 3. Protection solaire le soir : inutile.
  if (period === "EVENING") {
    for (const product of products.filter((p) => p.category === "SUNSCREEN")) {
      alerts.push({
        id: `spf-evening-${product.stepId}`,
        severity: "LOW",
        title: `${product.productName} le soir`,
        detail: "Une protection solaire n'a pas d'utilité la nuit.",
        recommendation: "Déplacez-la dans la routine du matin.",
        stepIds: [product.stepId],
      });
    }
  }

  const rank: Record<ConflictSeverity, number> = { HIGH: 0, MODERATE: 1, LOW: 2 };
  return alerts.sort((x, y) => rank[x.severity] - rank[y.severity]);
}
