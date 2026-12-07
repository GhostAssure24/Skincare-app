/**
 * Seed : 30 actifs INCI, leurs conflits majeurs et un petit catalogue de produits.
 * Idempotent : peut être relancé sans dupliquer les données (upsert).
 *
 *   npx prisma db seed
 */
import "dotenv/config";
import { createPrismaClient } from "../src/lib/prisma";
import { CONFLICTS, INGREDIENTS } from "../src/lib/ingredients-data";
import { analyzeInci } from "../src/lib/inci-parser";
import type { ProductCategory } from "../src/generated/prisma/enums";

const prisma = createPrismaClient();

/** Catalogue de départ. Marques fictives, listes INCI réalistes. */
const PRODUCTS: { name: string; brand: string; category: ProductCategory; inci: string }[] = [
  {
    name: "Gel nettoyant doux",
    brand: "Atelier Derme",
    category: "CLEANSER",
    inci: "Aqua, Glycerin, Coco-Betaine, Sodium Lauroyl Methyl Isethionate, Panthenol, Ceramide NP, Citric Acid, Sodium Benzoate, Phenoxyethanol",
  },
  {
    name: "Mousse purifiante BHA",
    brand: "Clairance",
    category: "CLEANSER",
    inci: "Aqua, Cocamidopropyl Betaine, Glycerin, Salicylic Acid, Niacinamide, Sodium Hydroxide, Zinc PCA, Phenoxyethanol, Parfum",
  },
  {
    name: "Lotion exfoliante 7 %",
    brand: "Lumen Lab",
    category: "TONER",
    inci: "Aqua, Glycolic Acid, Rosa Damascena Flower Water, Glycerin, Sodium Hydroxide, Aloe Barbadensis Leaf Juice, Panthenol, Centella Asiatica Extract, Phenoxyethanol, Parfum, Linalool",
  },
  {
    name: "Sérum niacinamide 10 %",
    brand: "Formule Nue",
    category: "SERUM",
    inci: "Aqua, Niacinamide, Pentylene Glycol, Zinc PCA, Sodium Hyaluronate, Tamarindus Indica Seed Gum, Xanthan Gum, Phenoxyethanol, Chlorphenesin",
  },
  {
    name: "Sérum vitamine C 15 %",
    brand: "Lumen Lab",
    category: "SERUM",
    inci: "Aqua, Ascorbic Acid, Propanediol, Glycerin, Tocopherol, Ferulic Acid, Sodium Hyaluronate, Panthenol, Phenoxyethanol",
  },
  {
    name: "Sérum rétinol 0,3 %",
    brand: "Atelier Derme",
    category: "SERUM",
    inci: "Aqua, Squalane, Glycerin, Caprylic/Capric Triglyceride, Niacinamide, Retinol, Ceramide NP, Bisabolol, Tocopherol, Phenoxyethanol",
  },
  {
    name: "Concentré hydratant B5",
    brand: "Formule Nue",
    category: "SERUM",
    inci: "Aqua, Glycerin, Sodium Hyaluronate, Panthenol, Allantoin, Betaine, Ceramide NP, Phenoxyethanol",
  },
  {
    name: "Crème barrière céramides",
    brand: "Atelier Derme",
    category: "MOISTURIZER",
    inci: "Aqua, Glycerin, Squalane, Cetearyl Alcohol, Butyrospermum Parkii Butter, Ceramide NP, Ceramide AP, Ceramide EOP, Panthenol, Centella Asiatica Leaf Extract, Cholesterol, Tocopherol, Phenoxyethanol",
  },
  {
    name: "Gel-crème matifiant",
    brand: "Clairance",
    category: "MOISTURIZER",
    inci: "Aqua, Glycerin, Dimethicone, Niacinamide, Azelaic Acid, Silica, Sodium Hyaluronate, Zinc PCA, Phenoxyethanol, Parfum",
  },
  {
    name: "Fluide minéral SPF 50",
    brand: "Brume Solaire",
    category: "SUNSCREEN",
    inci: "Aqua, Zinc Oxide, Caprylic/Capric Triglyceride, Titanium Dioxide, Glycerin, Niacinamide, Polyhydroxystearic Acid, Tocopherol, Phenoxyethanol",
  },
  {
    name: "Soin ciblé peroxyde 5 %",
    brand: "Clairance",
    category: "TREATMENT",
    inci: "Aqua, Benzoyl Peroxide, Glycerin, Carbomer, Sodium Hydroxide, Allantoin, Phenoxyethanol",
  },
  {
    name: "Masque azélaïque 10 %",
    brand: "Formule Nue",
    category: "MASK",
    inci: "Aqua, Azelaic Acid, Kaolin, Glycerin, Centella Asiatica Extract, Panthenol, Phenoxyethanol",
  },
];

async function main() {
  console.log("Ingrédients...");
  const idBySlug = new Map<string, string>();
  for (const ing of INGREDIENTS) {
    const data = {
      inciName: ing.inciName,
      commonName: ing.commonName,
      category: ing.category,
      description: ing.description,
      comedogenicity: ing.comedogenicity,
      irritancy: ing.irritancy,
      timeOfDay: ing.timeOfDay,
      photosensitizing: ing.photosensitizing,
      pregnancySafe: ing.pregnancySafe,
      goodFor: ing.goodFor,
      aliases: ing.aliases,
    };
    const row = await prisma.ingredient.upsert({
      where: { slug: ing.slug },
      create: { slug: ing.slug, ...data },
      update: data,
    });
    idBySlug.set(ing.slug, row.id);
  }

  console.log("Conflits...");
  for (const c of CONFLICTS) {
    const ingredientAId = idBySlug.get(c.a)!;
    const ingredientBId = idBySlug.get(c.b)!;
    const data = { severity: c.severity, reason: c.reason, recommendation: c.recommendation };
    await prisma.ingredientConflict.upsert({
      where: { ingredientAId_ingredientBId: { ingredientAId, ingredientBId } },
      create: { ingredientAId, ingredientBId, ...data },
      update: data,
    });
  }

  console.log("Produits du catalogue...");
  for (const p of PRODUCTS) {
    const existing = await prisma.product.findFirst({ where: { name: p.name, brand: p.brand, ownerId: null } });
    const product = existing
      ? await prisma.product.update({ where: { id: existing.id }, data: { category: p.category, inciRaw: p.inci } })
      : await prisma.product.create({ data: { name: p.name, brand: p.brand, category: p.category, inciRaw: p.inci } });

    const { actives } = analyzeInci(p.inci);
    await prisma.productIngredient.deleteMany({ where: { productId: product.id } });
    await prisma.productIngredient.createMany({
      data: actives.map((e) => ({
        productId: product.id,
        ingredientId: idBySlug.get(e.ingredient!.slug)!,
        position: e.position,
      })),
    });
  }

  const counts = await Promise.all([
    prisma.ingredient.count(),
    prisma.ingredientConflict.count(),
    prisma.product.count({ where: { ownerId: null } }),
  ]);
  console.log(`OK : ${counts[0]} ingrédients, ${counts[1]} conflits, ${counts[2]} produits.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
