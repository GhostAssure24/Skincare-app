/**
 * Proposition de routines de départ à partir du catalogue :
 * pour chaque créneau (moment x catégorie), on garde le produit le mieux noté
 * par le parser INCI pour ce profil, en écartant les actifs mal placés
 * (rétinoïdes le matin, vitamine C le soir).
 */
import { analyzeInci, type SkinProfileInput } from "./inci-parser";

export type CatalogProduct = { id: string; name: string; category: string; inciRaw: string };

const SLOTS = {
  MORNING: ["CLEANSER", "SERUM", "MOISTURIZER", "SUNSCREEN"],
  EVENING: ["CLEANSER", "SERUM", "MOISTURIZER"],
} as const;

export function recommendRoutines(products: CatalogProduct[], profile: SkinProfileInput) {
  const scored = products.map((p) => {
    const analysis = analyzeInci(p.inciRaw, profile);
    const times = new Set(analysis.actives.map((e) => e.ingredient!.timeOfDay));
    return { product: p, score: analysis.compatibility!.score, hasPmOnly: times.has("PM"), hasAmOnly: times.has("AM") };
  });

  const pick = (period: "MORNING" | "EVENING", category: string, exclude: Set<string>) =>
    scored
      .filter((s) => s.product.category === category && !exclude.has(s.product.id))
      .filter((s) => (period === "MORNING" ? !s.hasPmOnly : !s.hasAmOnly || category === "SUNSCREEN"))
      .filter((s) => s.score >= 45)
      .sort((a, b) => b.score - a.score)[0]?.product;

  const used = new Set<string>();
  const morning = SLOTS.MORNING.map((c) => pick("MORNING", c, new Set())).filter(Boolean) as CatalogProduct[];
  morning.filter((p) => p.category === "SERUM").forEach((p) => used.add(p.id));
  const evening = SLOTS.EVENING.map((c) => pick("EVENING", c, c === "SERUM" ? used : new Set())).filter(
    Boolean,
  ) as CatalogProduct[];

  return { morning, evening };
}
