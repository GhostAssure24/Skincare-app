import type { Metadata } from "next";
import Link from "next/link";
import {
  CalendarDotsIcon,
  CaretRightIcon,
  ListChecksIcon,
  MoonStarsIcon,
  SunHorizonIcon,
  WarningCircleIcon,
} from "@phosphor-icons/react/dist/ssr";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { checkRoutine } from "@/lib/routine-check";
import { PERIOD_LABELS } from "@/lib/labels";
import { createRoutine } from "@/app/actions/routines";
import { ButtonLink, EmptyState, PageHeader, Pill, buttonStyles, cx } from "@/components/ui";

export const metadata: Metadata = { title: "Routines" };

const PERIOD_ICON = { MORNING: SunHorizonIcon, EVENING: MoonStarsIcon, WEEKLY: CalendarDotsIcon } as const;
const PERIOD_ORDER = { MORNING: 0, EVENING: 1, WEEKLY: 2 } as const;
const field = "min-h-11 w-full rounded-xl border border-border-strong bg-surface px-3 text-text";

export default async function RoutinesPage() {
  const user = await getCurrentUser();

  if (!user) {
    return (
      <>
        <PageHeader title="Routines" />
        <EmptyState
          icon={<ListChecksIcon size={22} />}
          title="Pas encore de routine"
          description="Le diagnostic crée automatiquement une routine du matin et une du soir adaptées à votre peau."
          action={<ButtonLink href="/diagnostic">Faire mon diagnostic</ButtonLink>}
        />
      </>
    );
  }

  const routines = await prisma.routine.findMany({
    where: { userId: user.id },
    include: {
      steps: {
        orderBy: { order: "asc" },
        include: { product: { include: { ingredients: { include: { ingredient: { select: { slug: true } } } } } } },
      },
    },
  });
  routines.sort((a, b) => PERIOD_ORDER[a.period] - PERIOD_ORDER[b.period] || a.name.localeCompare(b.name));

  return (
    <>
      <PageHeader title="Routines" description="Chaque routine est vérifiée actif par actif. Ouvrez-en une pour la modifier." />

      {routines.length === 0 ? (
        <EmptyState
          icon={<ListChecksIcon size={22} />}
          title="Aucune routine"
          description="Créez votre première routine avec le formulaire ci-dessous."
        />
      ) : (
        <ul className="flex flex-col gap-3">
          {routines.map((r) => {
            const Icon = PERIOD_ICON[r.period];
            const alerts = checkRoutine(
              r.period,
              r.steps.map((s) => ({
                stepId: s.id,
                productName: s.product.name,
                category: s.product.category,
                ingredientSlugs: s.product.ingredients.map((pi) => pi.ingredient.slug),
              })),
            );
            const serious = alerts.filter((a) => a.severity !== "LOW").length;
            return (
              <li key={r.id}>
                <Link
                  href={`/routines/${r.id}`}
                  className="flex items-center gap-4 rounded-2xl border border-border bg-surface p-4 shadow-soft transition-[transform,border-color] duration-100 hover:border-border-strong active:scale-[0.99] sm:p-5"
                >
                  <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-surface-2 text-accent" aria-hidden>
                    <Icon size={22} weight="duotone" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold">{r.name}</span>
                      {!r.isActive && <Pill>En pause</Pill>}
                    </span>
                    <span className="block text-sm text-muted">
                      {PERIOD_LABELS[r.period]}, {r.steps.length} étape{r.steps.length > 1 ? "s" : ""}
                    </span>
                  </span>
                  {serious > 0 ? (
                    <span className="flex shrink-0 items-center gap-1.5 text-sm font-medium text-warning">
                      <WarningCircleIcon size={18} weight="fill" aria-hidden />
                      {serious} alerte{serious > 1 ? "s" : ""}
                    </span>
                  ) : (
                    <span className="hidden shrink-0 text-sm text-muted sm:inline">Aucun conflit</span>
                  )}
                  <CaretRightIcon size={18} className="shrink-0 text-muted" aria-hidden />
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      <section className="mt-10 border-t border-border pt-8" aria-labelledby="nouvelle-routine">
        <h2 id="nouvelle-routine" className="text-lg font-semibold tracking-tight">
          Nouvelle routine
        </h2>
        <form action={createRoutine} className="mt-4 grid gap-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_auto] sm:items-end">
          <div className="flex flex-col gap-2">
            <label htmlFor="name" className="text-sm font-medium">Nom</label>
            <input id="name" name="name" required maxLength={80} className={field} />
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="period" className="text-sm font-medium">Moment</label>
            <select id="period" name="period" defaultValue="EVENING" className={field}>
              {Object.entries(PERIOD_LABELS).map(([v, l]) => (
                <option key={v} value={v}>{l}</option>
              ))}
            </select>
          </div>
          <button type="submit" className={cx(buttonStyles.primary)}>
            Créer
          </button>
        </form>
      </section>
    </>
  );
}
