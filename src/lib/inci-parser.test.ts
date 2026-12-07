import { test } from "node:test";
import assert from "node:assert/strict";
import { analyzeInci, matchIngredient, splitInci } from "./inci-parser";
import { checkRoutine } from "./routine-check";
import { computeStreak } from "./streak";
import { CONFLICTS, INGREDIENTS, INGREDIENTS_BY_SLUG } from "./ingredients-data";

test("le référentiel contient 30 actifs et des conflits cohérents", () => {
  assert.equal(INGREDIENTS.length, 30);
  for (const c of CONFLICTS) {
    assert.ok(INGREDIENTS_BY_SLUG[c.a], `slug inconnu ${c.a}`);
    assert.ok(INGREDIENTS_BY_SLUG[c.b], `slug inconnu ${c.b}`);
  }
});

test("splitInci gère préfixe, parenthèses et mention 'may contain'", () => {
  const parts = splitInci(
    "Ingredients: Aqua (Water, Eau), Glycerin, Niacinamide; Parfum. May contain: CI 77491",
  );
  assert.deepEqual(parts, ["Aqua (Water, Eau)", "Glycerin", "Niacinamide", "Parfum"]);
});

test("matchIngredient reconnaît alias, accents, slash et préfixe", () => {
  assert.equal(matchIngredient("Sodium Hyaluronate")?.slug, "hyaluronic-acid");
  assert.equal(matchIngredient("FRAGRANCE (PARFUM)")?.slug, "parfum");
  assert.equal(matchIngredient("Centella Asiatica Leaf Extract")?.slug, "centella-asiatica");
  assert.equal(matchIngredient("Alcohol Denat.")?.slug, "alcohol-denat");
  assert.equal(matchIngredient("Glyceryl Stearate"), null);
});

test("top 5, ligne du 1 % et niveaux de concentration", () => {
  const a = analyzeInci(
    "Aqua, Glycerin, Niacinamide, Squalane, Butylene Glycol, Cetearyl Alcohol, Panthenol, Phenoxyethanol, Retinol, Tocopherol",
  );
  assert.equal(a.top5.length, 5);
  assert.equal(a.top5[2].ingredient?.slug, "niacinamide");
  assert.equal(a.onePercentIndex, 7);
  const retinol = a.entries.find((e) => e.ingredient?.slug === "retinol")!;
  assert.equal(retinol.level, "low");
  const panthenol = a.entries.find((e) => e.ingredient?.slug === "panthenol")!;
  assert.equal(panthenol.level, "medium");
});

test("conflits détectés et triés par sévérité", () => {
  const a = analyzeInci("Aqua, Glycolic Acid, Retinol, Ascorbic Acid, Niacinamide");
  assert.equal(a.conflicts[0].severity, "HIGH");
  const pairs = a.conflicts.map((c) => `${c.a}+${c.b}`);
  assert.ok(pairs.includes("retinol+glycolic-acid"));
  assert.ok(pairs.includes("ascorbic-acid+niacinamide"));
});

test("le score baisse pour une peau sensible avec sensibilité au parfum", () => {
  const inci = "Aqua, Alcohol Denat., Glycolic Acid, Parfum, Linalool";
  const tolerant = analyzeInci(inci, { skinType: "NORMAL", isSensitive: false, concerns: [], sensitivities: [] });
  const sensitive = analyzeInci(inci, {
    skinType: "DRY",
    isSensitive: true,
    concerns: [],
    sensitivities: ["parfum", "alcool"],
  });
  assert.ok(sensitive.compatibility!.score < tolerant.compatibility!.score);
  assert.equal(sensitive.compatibility!.verdict, "deconseille");
});

test("le score récompense les actifs ciblés et reste borné", () => {
  const a = analyzeInci("Aqua, Niacinamide, Azelaic Acid, Panthenol, Ceramide NP, Glycerin", {
    skinType: "OILY",
    isSensitive: false,
    concerns: ["acne", "rougeurs"],
    sensitivities: [],
  });
  assert.ok(a.compatibility!.score >= 90);
  assert.ok(a.compatibility!.score <= 100);
});

test("checkRoutine signale rétinol le matin et SPF manquant", () => {
  const alerts = checkRoutine("MORNING", [
    { stepId: "s1", productName: "Sérum nuit", category: "SERUM", ingredientSlugs: ["retinol"] },
    { stepId: "s2", productName: "Exfoliant", category: "TONER", ingredientSlugs: ["glycolic-acid"] },
  ]);
  const ids = alerts.map((a) => a.id);
  assert.ok(ids.includes("conflict-retinol-glycolic-acid"));
  assert.ok(ids.includes("timing-s1"));
  assert.ok(ids.includes("missing-spf"));
  assert.equal(alerts.find((a) => a.id === "missing-spf")!.severity, "HIGH");
});

test("computeStreak : la série survit jusqu'au soir et calcule le record", () => {
  const days = ["2026-12-01", "2026-12-02", "2026-12-04", "2026-12-05", "2026-12-06"];
  assert.deepEqual(computeStreak(days, "2026-12-07"), { current: 3, best: 3, todayDone: false });
  assert.deepEqual(computeStreak([...days, "2026-12-07"], "2026-12-07"), { current: 4, best: 4, todayDone: true });
  assert.equal(computeStreak(days, "2026-12-09").current, 0);
});
