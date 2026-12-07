"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getCurrentUserId, USER_COOKIE } from "@/lib/session";
import { CONCERNS, SENSITIVITY_GROUPS } from "@/lib/ingredients-data";
import { recommendRoutines } from "@/lib/recommend";
import type { SkinType } from "@/generated/prisma/enums";

export type DiagnosticInput = {
  name: string;
  skinType: SkinType;
  isSensitive: boolean;
  concerns: string[];
  sensitivities: string[];
  ageRange: string;
  sunExposure: string;
  isPregnant: boolean;
};

export type DiagnosticResult = { ok: false; error: string };

const SKIN_TYPES: SkinType[] = ["DRY", "OILY", "COMBINATION", "NORMAL"];
const CONCERN_KEYS = new Set<string>(CONCERNS.map((c) => c.key));
const SENSITIVITY_KEYS = new Set(SENSITIVITY_GROUPS.map((g) => g.key));

export async function saveDiagnostic(input: DiagnosticInput): Promise<DiagnosticResult | void> {
  if (!SKIN_TYPES.includes(input.skinType)) return { ok: false, error: "Choisissez votre type de peau." };
  const concerns = input.concerns.filter((c) => CONCERN_KEYS.has(c));
  if (concerns.length === 0) return { ok: false, error: "Choisissez au moins une préoccupation." };
  const sensitivities = input.sensitivities.filter((s) => SENSITIVITY_KEYS.has(s));
  const name = input.name.trim().slice(0, 80) || null;

  const profileData = {
    skinType: input.skinType,
    isSensitive: Boolean(input.isSensitive),
    concerns,
    sensitivities,
    ageRange: input.ageRange.slice(0, 16) || null,
    sunExposure: input.sunExposure.slice(0, 16) || null,
    isPregnant: Boolean(input.isPregnant),
  };

  const existingId = await getCurrentUserId();
  const existing = existingId ? await prisma.user.findUnique({ where: { id: existingId } }) : null;

  const user = existing
    ? await prisma.user.update({
        where: { id: existing.id },
        data: {
          name,
          skinProfile: { upsert: { create: profileData, update: profileData } },
        },
      })
    : await prisma.user.create({ data: { name, skinProfile: { create: profileData } } });

  // Premier diagnostic : on propose deux routines de départ, modifiables ensuite.
  const routineCount = await prisma.routine.count({ where: { userId: user.id } });
  if (routineCount === 0) {
    const catalog = await prisma.product.findMany({ where: { ownerId: null } });
    const { morning, evening } = recommendRoutines(catalog, profileData);
    await prisma.routine.create({
      data: {
        userId: user.id,
        name: "Routine du matin",
        period: "MORNING",
        steps: { create: morning.map((p, i) => ({ productId: p.id, order: i })) },
      },
    });
    await prisma.routine.create({
      data: {
        userId: user.id,
        name: "Routine du soir",
        period: "EVENING",
        steps: { create: evening.map((p, i) => ({ productId: p.id, order: i })) },
      },
    });
  }

  const store = await cookies();
  store.set(USER_COOKIE, user.id, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });

  revalidatePath("/", "layout");
  redirect("/dashboard");
}
