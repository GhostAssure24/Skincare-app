import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowDownIcon,
  ArrowLeftIcon,
  ArrowUpIcon,
  CheckCircleIcon,
  FlaskIcon,
  PlusIcon,
  TrashIcon,
} from "@phosphor-icons/react/dist/ssr";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { checkRoutine } from "@/lib/routine-check";
import { INGREDIENTS_BY_SLUG } from "@/lib/ingredients-data";
import { CATEGORY_LABELS, PERIOD_LABELS } from "@/lib/labels";
import {
  addStep,
  deleteRoutine,
  moveStep,
  removeStep,
  setRoutineActive,
  updateRoutine,
} from "@/app/actions/routines";
import { SeverityIcon, SeverityLabel, severityStyles } from "@/components/severity";
import { EmptyState, Pill, Surface, buttonStyles, cx } from "@/components/ui";

export const metadata: Metadata = { title: "Routine" };

const field = "min-h-11 w-full rounded-xl border border-border-strong bg-surface px-3 text-text";
const iconButton =
  "grid size-11 place-items-center rounded-xl text-muted transition-[background-color,color,transform] duration-100 hover:bg-surface-2 hover:text-text active:scale-[0.94] disabled:pointer-events-none disabled:opacity-30";

export default async function RoutinePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) notFound();

  const routine = await prisma.routine.findFirst({
    where: { id, userId: user.id },
    include: {
      steps: {
        orderBy: { order: "asc" },
        include: {
          product: {
            include: { ingredients: { orderBy: { position: "asc" }, include: { ingredient: { select: { slug: true } } } } },
          },
        },
      },
    },
  });
  if (!routine) notFound();

  const library = await prisma.product.findMany({
    where: { OR: [{ ownerId: null }, { ownerId: user.id }] },
    orderBy: [{ category: "asc" }, { name: "asc" }],
    select: { id: true, name: true, brand: true, category: true, ownerId: true },
  });

  const alerts = checkRoutine(
    routine.period,
    routine.steps.map((s) => ({
      stepId: s.id,
      productName: s.product.name,
      category: s.product.category,
      ingredientSlugs: s.product.ingredients.map((pi) => pi.ingredient.slug),
    })),
  );
  const flagged = new Map<string, "HIGH" | "MODERATE" | "LOW">();
  for (const a of alerts) for (const sid of a.stepIds) if (!flagged.has(sid)) flagged.set(sid, a.severity);

  const usedIds = new Set(routine.steps.map((s) => s.productId));
  const available = library.filter((p) => !usedIds.has(p.id));

  return (
    <>
      <Link href="/routines" className={cx(buttonStyles.ghost, "-ml-3 mb-4")}>
        <ArrowLeftIcon size={18} aria-hidden />
        Routines
      </Link>

      <header className="mb-8 flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">{routine.name}</h1>
          {!routine.isActive && <Pill>En pause</Pill>}
        </div>
        <p className="text-muted">
          {PERIOD_LABELS[routine.period]}, {routine.steps.length} étape{routine.steps.length > 1 ? "s" : ""}
        </p>
      </header>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-8">
          {/* Alertes de conflits : affichées avant les étapes, là où l'œil arrive en premier */}
          <section aria-labelledby="alertes">
            <h2 id="alertes" className="sr-only">
              Alertes
            </h2>
            {alerts.length === 0 ? (
              routine.steps.length > 0 && (
                <p className="flex items-center gap-2 rounded-xl bg-success-soft p-4 text-sm font-medium text-success">
                  <CheckCircleIcon size={20} weight="fill" aria-hidden />
                  Aucun conflit d&apos;actifs dans cette routine.
                </p>
              )
            ) : (
              <ul className="flex flex-col gap-3" role="list">
                {alerts.map((a) => (
                  <li key={a.id} className={cx("flex gap-3 rounded-xl border p-4", severityStyles[a.severity].box)}>
                    <SeverityIcon severity={a.severity} />
                    <div className="text-sm">
                      <SeverityLabel severity={a.severity} />
                      <p className="mt-0.5 font-semibold">{a.title}</p>
                      <p className="mt-1 text-muted">{a.detail}</p>
                      <p className="mt-1">{a.recommendation}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section aria-labelledby="etapes">
            <h2 id="etapes" className="mb-3 text-lg font-semibold tracking-tight">
              Étapes
            </h2>
            {routine.steps.length === 0 ? (
              <EmptyState
                icon={<PlusIcon size={22} />}
                title="Routine vide"
                description="Ajoutez vos produits dans l'ordre d'application, du plus léger au plus riche."
              />
            ) : (
              <ol className="flex flex-col gap-2">
                {routine.steps.map((s, i) => {
                  const severity = flagged.get(s.id);
                  const actives = s.product.ingredients
                    .map((pi) => INGREDIENTS_BY_SLUG[pi.ingredient.slug])
                    .filter((ing) => ing && !["HUMECTANT", "PRESERVATIVE", "SOLVENT"].includes(ing.category))
                    .slice(0, 4);
                  return (
                    <li
                      key={s.id}
                      className={cx(
                        "flex items-center gap-3 rounded-2xl border bg-surface p-3 sm:p-4",
                        severity ? severityStyles[severity].box : "border-border",
                      )}
                    >
                      <span className="grid size-8 shrink-0 place-items-center rounded-full bg-surface-2 text-sm font-semibold tabular-nums">
                        {i + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="flex items-center gap-2 font-medium">
                          <span className="truncate">{s.product.name}</span>
                          {severity && <SeverityIcon severity={severity} size={16} />}
                        </p>
                        <p className="truncate text-sm text-muted">
                          {CATEGORY_LABELS[s.product.category]}, {s.product.brand}
                        </p>
                        {actives.length > 0 && (
                          <p className="mt-1 truncate text-xs text-muted">{actives.map((a) => a!.commonName).join(", ")}</p>
                        )}
                      </div>
                      <div className="flex shrink-0 items-center">
                        <form action={moveStep.bind(null, routine.id, s.id, "up")}>
                          <button type="submit" disabled={i === 0} className={iconButton} aria-label={`Monter ${s.product.name}`}>
                            <ArrowUpIcon size={18} aria-hidden />
                          </button>
                        </form>
                        <form action={moveStep.bind(null, routine.id, s.id, "down")}>
                          <button
                            type="submit"
                            disabled={i === routine.steps.length - 1}
                            className={iconButton}
                            aria-label={`Descendre ${s.product.name}`}
                          >
                            <ArrowDownIcon size={18} aria-hidden />
                          </button>
                        </form>
                        <form action={removeStep.bind(null, routine.id, s.id)}>
                          <button type="submit" className={cx(iconButton, "hover:text-danger")} aria-label={`Retirer ${s.product.name}`}>
                            <TrashIcon size={18} aria-hidden />
                          </button>
                        </form>
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}

            <form action={addStep.bind(null, routine.id)} className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-end">
              <div className="flex flex-1 flex-col gap-2">
                <label htmlFor="productId" className="text-sm font-medium">
                  Ajouter un produit
                </label>
                <select id="productId" name="productId" required defaultValue="" className={field}>
                  <option value="" disabled>
                    Choisir dans la bibliothèque
                  </option>
                  {available.map((p) => (
                    <option key={p.id} value={p.id}>
                      {CATEGORY_LABELS[p.category]} : {p.name} ({p.ownerId ? "mon produit" : p.brand})
                    </option>
                  ))}
                </select>
              </div>
              <button type="submit" className={buttonStyles.primary}>
                <PlusIcon size={18} aria-hidden />
                Ajouter
              </button>
            </form>
            <p className="mt-2 text-sm text-muted">
              Produit absent ?{" "}
              <Link href="/analyse-inci" className="inline-flex items-center gap-1 font-medium text-accent underline underline-offset-2">
                <FlaskIcon size={14} aria-hidden />
                Analysez-le puis enregistrez-le
              </Link>
            </p>
          </section>
        </div>

        <aside className="flex flex-col gap-6">
          <Surface>
            <h2 className="mb-4 font-semibold">Réglages</h2>
            <form action={updateRoutine.bind(null, routine.id)} className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <label htmlFor="r-name" className="text-sm font-medium">Nom</label>
                <input id="r-name" name="name" defaultValue={routine.name} required maxLength={80} className={field} />
              </div>
              <div className="flex flex-col gap-2">
                <label htmlFor="r-period" className="text-sm font-medium">Moment</label>
                <select id="r-period" name="period" defaultValue={routine.period} className={field}>
                  {Object.entries(PERIOD_LABELS).map(([v, l]) => (
                    <option key={v} value={v}>{l}</option>
                  ))}
                </select>
              </div>
              <button type="submit" className={buttonStyles.secondary}>
                Enregistrer
              </button>
            </form>

            <form action={setRoutineActive.bind(null, routine.id, !routine.isActive)} className="mt-6 border-t border-border pt-6">
              <p className="mb-3 text-sm text-muted">
                {routine.isActive
                  ? "Une routine en pause n'apparaît plus dans votre journée et ne compte pas dans la série."
                  : "Réactivez-la pour la retrouver dans votre journée."}
              </p>
              <button type="submit" className={cx(buttonStyles.secondary, "w-full")}>
                {routine.isActive ? "Mettre en pause" : "Réactiver"}
              </button>
            </form>

            {/* Suppression en deux temps, sans boîte de dialogue bloquante */}
            <details className="group mt-6 border-t border-border pt-6">
              <summary className={cx(buttonStyles.danger, "w-full cursor-pointer list-none")}>Supprimer la routine</summary>
              <div className="mt-3 rounded-xl bg-danger-soft p-4 text-sm">
                <p>L&apos;historique de validation de cette routine sera aussi supprimé. Action définitive.</p>
                <form action={deleteRoutine.bind(null, routine.id)} className="mt-3">
                  <button type="submit" className={cx(buttonStyles.danger, "w-full")}>
                    <TrashIcon size={18} aria-hidden />
                    Confirmer la suppression
                  </button>
                </form>
              </div>
            </details>
          </Surface>
        </aside>
      </div>
    </>
  );
}
