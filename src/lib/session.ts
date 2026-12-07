import "server-only";
import { cookies } from "next/headers";
import { cache } from "react";
import { prisma } from "./prisma";
import type { SkinProfileInput } from "./inci-parser";

/**
 * Identification légère sans compte : l'identifiant utilisateur est stocké
 * dans un cookie httpOnly créé à la fin du diagnostic.
 */
export const USER_COOKIE = "sk_uid";

export async function getCurrentUserId(): Promise<string | null> {
  const store = await cookies();
  return store.get(USER_COOKIE)?.value ?? null;
}

export const getCurrentUser = cache(async () => {
  const id = await getCurrentUserId();
  if (!id) return null;
  return prisma.user.findUnique({ where: { id }, include: { skinProfile: true } });
});

export async function requireUserId(): Promise<string> {
  const id = await getCurrentUserId();
  if (!id) throw new Error("Aucun profil : commencez par le diagnostic.");
  return id;
}

function asStringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((v): v is string => typeof v === "string") : [];
}

type ProfileRow = {
  skinType: SkinProfileInput["skinType"];
  isSensitive: boolean;
  concerns: unknown;
  sensitivities: unknown;
  isPregnant: boolean;
};

export function toProfileInput(profile: ProfileRow | null | undefined): SkinProfileInput | null {
  if (!profile) return null;
  return {
    skinType: profile.skinType,
    isSensitive: profile.isSensitive,
    concerns: asStringArray(profile.concerns),
    sensitivities: asStringArray(profile.sensitivities),
    isPregnant: profile.isPregnant,
  };
}

export { asStringArray };
