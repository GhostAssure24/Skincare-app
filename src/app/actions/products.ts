"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import { analyzeInci } from "@/lib/inci-parser";
import type { ProductCategory } from "@/generated/prisma/enums";

export type SaveProductState = { status: "idle" | "saved" | "error"; message?: string };

const CATEGORIES: ProductCategory[] = [
  "CLEANSER",
  "TONER",
  "SERUM",
  "MOISTURIZER",
  "SUNSCREEN",
  "TREATMENT",
  "MASK",
  "OIL",
  "EYE_CARE",
];

/** Enregistre un produit analysé dans la bibliothèque de l'utilisateur. */
export async function saveAnalyzedProduct(_prev: SaveProductState, formData: FormData): Promise<SaveProductState> {
  const userId = await requireUserId().catch(() => null);
  if (!userId) return { status: "error", message: "Faites d'abord le diagnostic pour enregistrer vos produits." };

  const name = String(formData.get("name") ?? "").trim().slice(0, 160);
  const brand = String(formData.get("brand") ?? "").trim().slice(0, 120);
  const category = String(formData.get("category")) as ProductCategory;
  const inciRaw = String(formData.get("inci") ?? "").trim();

  if (!name) return { status: "error", message: "Donnez un nom au produit." };
  if (!CATEGORIES.includes(category)) return { status: "error", message: "Choisissez une catégorie." };
  if (inciRaw.length < 3) return { status: "error", message: "La liste INCI est vide." };

  const { actives } = analyzeInci(inciRaw);
  const ingredients = await prisma.ingredient.findMany({
    where: { slug: { in: actives.map((e) => e.ingredient!.slug) } },
    select: { id: true, slug: true },
  });
  const idBySlug = new Map(ingredients.map((i) => [i.slug, i.id]));

  await prisma.product.create({
    data: {
      name,
      brand: brand || "Sans marque",
      category,
      inciRaw,
      ownerId: userId,
      ingredients: {
        create: actives
          .filter((e) => idBySlug.has(e.ingredient!.slug))
          .map((e) => ({ ingredientId: idBySlug.get(e.ingredient!.slug)!, position: e.position })),
      },
    },
  });

  revalidatePath("/routines", "layout");
  return { status: "saved", message: `${name} est ajouté à vos produits.` };
}
