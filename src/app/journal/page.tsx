import type { Metadata } from "next";
import { BookOpenTextIcon, UserCircleIcon } from "@phosphor-icons/react/dist/ssr";
import { prisma } from "@/lib/prisma";
import { asStringArray, getCurrentUser } from "@/lib/session";
import { dbDateKey, formatKeyLong, formatKeyShort, keyToDbDate, shiftKey, toDateKey } from "@/lib/dates";
import { METRICS, TAG_LABELS } from "@/lib/journal-options";
import { ButtonLink, EmptyState, PageHeader, Pill, Surface, cx } from "@/components/ui";
import { JournalForm } from "./journal-form";

export const metadata: Metadata = { title: "Journal de peau" };

export default async function JournalPage() {
  const user = await getCurrentUser();
  if (!user) {
    return (
      <>
        <PageHeader title="Journal de peau" />
        <EmptyState
          icon={<UserCircleIcon size={22} />}
          title="Un profil est nécessaire"
          description="Faites le diagnostic pour commencer à suivre l'évolution de votre peau."
          action={<ButtonLink href="/diagnostic">Faire mon diagnostic</ButtonLink>}
        />
      </>
    );
  }

  const todayKey = toDateKey();
  const entries = await prisma.skinJournal.findMany({
    where: { userId: user.id, date: { gte: keyToDbDate(shiftKey(todayKey, -89)) } },
    orderBy: { date: "desc" },
  });
  const today = entries.find((e) => dbDateKey(e.date) === todayKey);
  const byKey = new Map(entries.map((e) => [dbDateKey(e.date), e]));
  const last14 = Array.from({ length: 14 }, (_, i) => shiftKey(todayKey, i - 13));

  // Influence des habitudes : moyenne de l'état général avec et sans chaque tag (3 entrées minimum).
  const insights = Object.keys(TAG_LABELS)
    .map((tag) => {
      const withTag = entries.filter((e) => asStringArray(e.lifestyleTags).includes(tag));
      const without = entries.filter((e) => !asStringArray(e.lifestyleTags).includes(tag));
      if (withTag.length < 3 || without.length < 3) return null;
      const avg = (list: typeof entries) => list.reduce((s, e) => s + e.overall, 0) / list.length;
      return { tag, delta: avg(withTag) - avg(without), count: withTag.length };
    })
    .filter((x): x is { tag: string; delta: number; count: number } => x !== null && Math.abs(x.delta) >= 0.4)
    .sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta))
    .slice(0, 3);

  return (
    <>
      <PageHeader title="Journal de peau" description="Une minute par jour pour comprendre ce qui aide votre peau." />

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <Surface aria-labelledby="entree-du-jour">
          <h2 id="entree-du-jour" className="text-lg font-semibold tracking-tight">
            {formatKeyLong(todayKey)}
          </h2>
          <p className="mb-6 text-sm text-muted">{today ? "Entrée du jour, modifiable." : "Comment va votre peau aujourd'hui ?"}</p>
          <JournalForm
            dateKey={todayKey}
            defaults={
              today
                ? {
                    overall: today.overall,
                    hydration: today.hydration,
                    redness: today.redness,
                    breakouts: today.breakouts,
                    tags: asStringArray(today.lifestyleTags),
                    notes: today.notes ?? "",
                  }
                : null
            }
          />
        </Surface>

        <div className="flex flex-col gap-8">
          <section aria-labelledby="tendance">
            <h2 id="tendance" className="text-lg font-semibold tracking-tight">
              État général, 14 jours
            </h2>
            <ol className="mt-4 flex h-32 items-end gap-1.5" aria-label="État général des 14 derniers jours">
              {last14.map((key) => {
                const e = byKey.get(key);
                return (
                  <li key={key} className="flex h-full flex-1 flex-col justify-end" title={formatKeyShort(key)}>
                    {e ? (
                      <span
                        className="block rounded-md bg-accent"
                        style={{ height: `${(e.overall / 5) * 100}%` }}
                        aria-label={`${formatKeyShort(key)} : ${e.overall} sur 5`}
                      />
                    ) : (
                      <span className="block h-1 rounded-full bg-surface-2" aria-label={`${formatKeyShort(key)} : pas d'entrée`} />
                    )}
                  </li>
                );
              })}
            </ol>
            <div className="mt-2 flex justify-between text-xs text-muted">
              <span>{formatKeyShort(last14[0])}</span>
              <span>Aujourd&apos;hui</span>
            </div>
          </section>

          {insights.length > 0 && (
            <section aria-labelledby="influences">
              <h2 id="influences" className="text-lg font-semibold tracking-tight">
                Ce qui semble compter
              </h2>
              <ul className="mt-3 flex flex-col gap-2 text-sm">
                {insights.map((i) => (
                  <li key={i.tag} className="flex items-center justify-between gap-3 rounded-xl bg-surface p-3 ring-1 ring-border">
                    <span>{TAG_LABELS[i.tag]}</span>
                    <span className={cx("font-medium tabular-nums", i.delta < 0 ? "text-danger" : "text-success")}>
                      {i.delta > 0 ? "+" : ""}
                      {i.delta.toFixed(1)} pt
                    </span>
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-xs text-muted">Écart moyen d&apos;état général, sur vos 90 derniers jours. Une corrélation, pas une cause.</p>
            </section>
          )}

          <section aria-labelledby="historique">
            <h2 id="historique" className="text-lg font-semibold tracking-tight">
              Historique
            </h2>
            {entries.length === 0 ? (
              <div className="mt-3">
                <EmptyState
                  icon={<BookOpenTextIcon size={22} />}
                  title="Aucune entrée"
                  description="Votre première note apparaîtra ici. Après quelques jours, les tendances se dessinent."
                />
              </div>
            ) : (
              <ul className="mt-3 flex flex-col gap-3">
                {entries.slice(0, 10).map((e) => {
                  const tags = asStringArray(e.lifestyleTags);
                  return (
                    <li key={e.id} className="rounded-2xl border border-border bg-surface p-4">
                      <p className="font-medium">{formatKeyLong(dbDateKey(e.date))}</p>
                      <dl className="mt-2 grid grid-cols-4 gap-2 text-center">
                        {METRICS.map((m) => (
                          <div key={m.key}>
                            <dt className="truncate text-[11px] text-muted">{m.label}</dt>
                            <dd className="font-semibold tabular-nums">{e[m.key]}/5</dd>
                          </div>
                        ))}
                      </dl>
                      {tags.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {tags.map((t) => (
                            <Pill key={t}>{TAG_LABELS[t] ?? t}</Pill>
                          ))}
                        </div>
                      )}
                      {e.notes && <p className="mt-3 text-sm text-muted">{e.notes}</p>}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      </div>
    </>
  );
}
