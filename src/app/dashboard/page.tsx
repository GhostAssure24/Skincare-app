import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRightIcon,
  BookOpenTextIcon,
  FireIcon,
  MoonStarsIcon,
  SunHorizonIcon,
  CalendarDotsIcon,
  UserCircleIcon,
} from "@phosphor-icons/react/dist/ssr";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { getStreak } from "@/lib/progress";
import { dbDateKey, formatKeyLong, formatKeyShort, keyToDbDate, toDateKey } from "@/lib/dates";
import { CATEGORY_LABELS, PERIOD_LABELS } from "@/lib/labels";
import { ButtonLink, EmptyState, Surface, cx } from "@/components/ui";
import { RoutineCheck } from "./routine-check";

export const metadata: Metadata = { title: "Aujourd'hui" };

const PERIOD_ICON = { MORNING: SunHorizonIcon, EVENING: MoonStarsIcon, WEEKLY: CalendarDotsIcon } as const;
const PERIOD_ORDER = { MORNING: 0, EVENING: 1, WEEKLY: 2 } as const;

export default async function DashboardPage() {
  const user = await getCurrentUser();
  const todayKey = toDateKey();

  if (!user) {
    return (
      <>
        <PageTitle todayKey={todayKey} />
        <EmptyState
          icon={<UserCircleIcon size={22} />}
          title="Commençons par votre peau"
          description="Le diagnostic prend deux minutes et crée vos routines du matin et du soir."
          action={<ButtonLink href="/diagnostic">Faire mon diagnostic</ButtonLink>}
        />
      </>
    );
  }

  const [routines, todayLogs, lastEntry] = await Promise.all([
    prisma.routine.findMany({
      where: { userId: user.id, isActive: true },
      include: { steps: { orderBy: { order: "asc" }, include: { product: { select: { name: true, category: true } } } } },
    }),
    prisma.routineLog.findMany({ where: { userId: user.id, date: keyToDbDate(todayKey) }, select: { routineId: true } }),
    prisma.skinJournal.findFirst({ where: { userId: user.id }, orderBy: { date: "desc" } }),
  ]);

  routines.sort((a, b) => PERIOD_ORDER[a.period] - PERIOD_ORDER[b.period]);
  const daily = routines.filter((r) => r.period !== "WEEKLY");
  const doneIds = new Set(todayLogs.map((l) => l.routineId));
  const streak = await getStreak(user.id, daily.map((r) => r.id));
  const doneToday = daily.filter((r) => doneIds.has(r.id)).length;
  const journalToday = lastEntry && dbDateKey(lastEntry.date) === todayKey;

  return (
    <>
      <PageTitle todayKey={todayKey} name={user.name} />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        {/* Routines du jour */}
        <section aria-labelledby="routines-du-jour" className="flex flex-col gap-4">
          <div className="flex items-baseline justify-between">
            <h2 id="routines-du-jour" className="text-lg font-semibold tracking-tight">
              Routines du jour
            </h2>
            <p className="text-sm text-muted tabular-nums">
              {doneToday} sur {daily.length} faite{doneToday > 1 ? "s" : ""}
            </p>
          </div>

          {routines.length === 0 ? (
            <EmptyState
              icon={<SunHorizonIcon size={22} />}
              title="Aucune routine active"
              description="Créez une routine ou réactivez-en une pour suivre vos soins au quotidien."
              action={<ButtonLink href="/routines">Gérer mes routines</ButtonLink>}
            />
          ) : (
            routines.map((routine) => {
              const Icon = PERIOD_ICON[routine.period];
              const done = doneIds.has(routine.id);
              return (
                <Surface key={routine.id} className={cx("transition-colors", done && "border-accent/40")}>
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex min-w-0 items-start gap-3">
                      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-surface-2 text-accent" aria-hidden>
                        <Icon size={22} weight="duotone" />
                      </span>
                      <div className="min-w-0">
                        <Link href={`/routines/${routine.id}`} className="font-semibold hover:underline">
                          {routine.name}
                        </Link>
                        <p className="text-sm text-muted">
                          {PERIOD_LABELS[routine.period]}, {routine.steps.length} étape{routine.steps.length > 1 ? "s" : ""}
                        </p>
                      </div>
                    </div>
                    <RoutineCheck routineId={routine.id} name={routine.name} done={done} />
                  </div>
                  {routine.steps.length > 0 && (
                    <ol className="mt-4 flex flex-col gap-1.5 border-t border-border pt-4 text-sm">
                      {routine.steps.map((s, i) => (
                        <li key={s.id} className="flex items-baseline gap-3">
                          <span className="w-4 shrink-0 text-right text-muted tabular-nums">{i + 1}</span>
                          <span className="min-w-0 flex-1 truncate">{s.product.name}</span>
                          <span className="shrink-0 text-xs text-muted">{CATEGORY_LABELS[s.product.category]}</span>
                        </li>
                      ))}
                    </ol>
                  )}
                </Surface>
              );
            })
          )}
        </section>

        <aside className="flex flex-col gap-6">
          {/* Série */}
          <Surface aria-labelledby="serie">
            <div className="flex items-center gap-3">
              <span
                className={cx(
                  "grid size-10 place-items-center rounded-xl",
                  streak.current > 0 ? "bg-accent-soft text-accent-soft-text" : "bg-surface-2 text-muted",
                )}
                aria-hidden
              >
                <FireIcon size={22} weight={streak.current > 0 ? "fill" : "regular"} />
              </span>
              <h2 id="serie" className="font-semibold">
                Série en cours
              </h2>
            </div>
            <p className="mt-4 text-5xl font-semibold tracking-tight tabular-nums">
              {streak.current}
              <span className="ml-2 text-base font-normal text-muted">jour{streak.current > 1 ? "s" : ""}</span>
            </p>
            <p className="mt-1 text-sm text-muted">
              {streak.todayDone
                ? "Journée complète. À demain."
                : streak.current > 0
                  ? "Validez vos routines du jour pour prolonger la série."
                  : "Validez toutes vos routines du jour pour lancer une série."}
            </p>

            <ol className="mt-5 grid grid-cols-7 gap-1.5" aria-label="Sept derniers jours">
              {streak.week.map((d) => (
                <li key={d.key} className="flex flex-col items-center gap-1.5">
                  <span
                    className={cx(
                      "h-8 w-full rounded-lg",
                      d.done ? "bg-accent" : "bg-surface-2",
                      d.key === todayKey && !d.done && "ring-2 ring-inset ring-border-strong",
                    )}
                  />
                  <span className="text-[11px] text-muted">{formatKeyShort(d.key).slice(0, 3)}</span>
                  <span className="sr-only">{d.done ? "complet" : "incomplet"}</span>
                </li>
              ))}
            </ol>
            <p className="mt-4 border-t border-border pt-3 text-sm text-muted">
              Record : <span className="font-medium text-text tabular-nums">{streak.best}</span> jour{streak.best > 1 ? "s" : ""}
            </p>
          </Surface>

          {/* Journal */}
          <Surface>
            <div className="flex items-center gap-3">
              <span className="grid size-10 place-items-center rounded-xl bg-surface-2 text-accent" aria-hidden>
                <BookOpenTextIcon size={22} weight="duotone" />
              </span>
              <h2 className="font-semibold">Journal de peau</h2>
            </div>
            <p className="mt-3 text-sm text-muted">
              {journalToday
                ? `Noté aujourd'hui : état général ${lastEntry!.overall} sur 5.`
                : lastEntry
                  ? `Dernière entrée : ${formatKeyLong(dbDateKey(lastEntry.date))}.`
                  : "Aucune entrée pour l'instant."}
            </p>
            <ButtonLink href="/journal" variant="secondary" className="mt-4 w-full">
              {journalToday ? "Voir le journal" : "Noter ma peau aujourd'hui"}
              <ArrowRightIcon size={16} aria-hidden />
            </ButtonLink>
          </Surface>
        </aside>
      </div>
    </>
  );
}

function PageTitle({ todayKey, name }: { todayKey: string; name?: string | null }) {
  return (
    <header className="mb-8">
      <p className="text-sm font-medium text-muted">{formatKeyLong(todayKey)}</p>
      <h1 className="mt-1 text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">
        {name ? `Bonjour ${name}` : "Aujourd'hui"}
      </h1>
    </header>
  );
}
