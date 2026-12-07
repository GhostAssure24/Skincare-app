"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import { keyToDbDate, toDateKey } from "@/lib/dates";
import { LIFESTYLE_TAGS } from "@/lib/journal-options";

export type JournalState = { status: "idle" | "saved" | "error"; message?: string };

const TAG_KEYS = new Set<string>(LIFESTYLE_TAGS.map((t) => t.key));

function scale(formData: FormData, key: string): number | null {
  const n = Number(formData.get(key));
  return Number.isInteger(n) && n >= 1 && n <= 5 ? n : null;
}

export async function saveJournalEntry(_prev: JournalState, formData: FormData): Promise<JournalState> {
  const userId = await requireUserId();

  const dateKey = String(formData.get("date") ?? toDateKey());
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey) || dateKey > toDateKey()) {
    return { status: "error", message: "Date invalide : choisissez aujourd'hui ou un jour passé." };
  }

  const overall = scale(formData, "overall");
  const hydration = scale(formData, "hydration");
  const redness = scale(formData, "redness");
  const breakouts = scale(formData, "breakouts");
  if (!overall || !hydration || !redness || !breakouts) {
    return { status: "error", message: "Renseignez les quatre indicateurs, de 1 à 5." };
  }

  const lifestyleTags = formData.getAll("tags").map(String).filter((t) => TAG_KEYS.has(t));
  const notes = String(formData.get("notes") ?? "").trim().slice(0, 2000) || null;
  const date = keyToDbDate(dateKey);
  const data = { overall, hydration, redness, breakouts, lifestyleTags, notes };

  await prisma.skinJournal.upsert({
    where: { userId_date: { userId, date } },
    create: { userId, date, ...data },
    update: data,
  });

  revalidatePath("/journal");
  revalidatePath("/dashboard");
  return { status: "saved", message: "Entrée enregistrée." };
}
