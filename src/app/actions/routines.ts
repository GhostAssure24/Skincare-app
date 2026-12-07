"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import { keyToDbDate, toDateKey } from "@/lib/dates";
import type { RoutinePeriod } from "@/generated/prisma/enums";

const PERIODS: RoutinePeriod[] = ["MORNING", "EVENING", "WEEKLY"];

/** Vérifie que la routine appartient bien à l'utilisateur courant. */
async function ownedRoutine(routineId: string) {
  const userId = await requireUserId();
  const routine = await prisma.routine.findFirst({ where: { id: routineId, userId } });
  if (!routine) throw new Error("Routine introuvable.");
  return { routine, userId };
}

function refresh(routineId?: string) {
  revalidatePath("/dashboard");
  revalidatePath("/routines");
  if (routineId) revalidatePath(`/routines/${routineId}`);
}

/** Coche ou décoche une routine pour aujourd'hui. Renvoie le nouvel état. */
export async function toggleRoutineToday(routineId: string): Promise<boolean> {
  const { userId } = await ownedRoutine(routineId);
  const date = keyToDbDate(toDateKey());
  const existing = await prisma.routineLog.findUnique({ where: { routineId_date: { routineId, date } } });

  if (existing) {
    await prisma.routineLog.delete({ where: { id: existing.id } });
  } else {
    await prisma.routineLog.create({ data: { routineId, userId, date } });
  }
  revalidatePath("/dashboard");
  return !existing;
}

export async function createRoutine(formData: FormData) {
  const userId = await requireUserId();
  const name = String(formData.get("name") ?? "").trim().slice(0, 80);
  const period = String(formData.get("period")) as RoutinePeriod;
  if (!name || !PERIODS.includes(period)) return;

  const routine = await prisma.routine.create({ data: { userId, name, period } });
  refresh();
  redirect(`/routines/${routine.id}`);
}

export async function updateRoutine(routineId: string, formData: FormData) {
  await ownedRoutine(routineId);
  const name = String(formData.get("name") ?? "").trim().slice(0, 80);
  const period = String(formData.get("period")) as RoutinePeriod;
  if (!name || !PERIODS.includes(period)) return;
  await prisma.routine.update({ where: { id: routineId }, data: { name, period } });
  refresh(routineId);
}

export async function setRoutineActive(routineId: string, isActive: boolean) {
  await ownedRoutine(routineId);
  await prisma.routine.update({ where: { id: routineId }, data: { isActive } });
  refresh(routineId);
}

export async function deleteRoutine(routineId: string) {
  await ownedRoutine(routineId);
  await prisma.routine.delete({ where: { id: routineId } });
  refresh();
  redirect("/routines");
}

export async function addStep(routineId: string, formData: FormData) {
  const { userId } = await ownedRoutine(routineId);
  const productId = String(formData.get("productId") ?? "");
  const product = await prisma.product.findFirst({
    where: { id: productId, OR: [{ ownerId: null }, { ownerId: userId }] },
  });
  if (!product) return;

  const last = await prisma.routineStep.findFirst({ where: { routineId }, orderBy: { order: "desc" } });
  await prisma.routineStep.create({ data: { routineId, productId, order: (last?.order ?? -1) + 1 } });
  refresh(routineId);
}

export async function removeStep(routineId: string, stepId: string) {
  await ownedRoutine(routineId);
  await prisma.routineStep.deleteMany({ where: { id: stepId, routineId } });
  refresh(routineId);
}

export async function moveStep(routineId: string, stepId: string, direction: "up" | "down") {
  await ownedRoutine(routineId);
  const steps = await prisma.routineStep.findMany({ where: { routineId }, orderBy: { order: "asc" } });
  const index = steps.findIndex((s) => s.id === stepId);
  const target = direction === "up" ? index - 1 : index + 1;
  if (index === -1 || target < 0 || target >= steps.length) return;

  [steps[index], steps[target]] = [steps[target], steps[index]];
  await prisma.$transaction(steps.map((s, i) => prisma.routineStep.update({ where: { id: s.id }, data: { order: i } })));
  refresh(routineId);
}
