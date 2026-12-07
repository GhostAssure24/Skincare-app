/** Squelette qui reprend la forme des pages : titre, puis blocs de contenu. */
export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Chargement" className="animate-pulse motion-reduce:animate-none">
      <div className="mb-3 h-4 w-40 rounded-full bg-surface-2" />
      <div className="mb-8 h-9 w-72 max-w-full rounded-xl bg-surface-2" />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-4">
          <div className="h-40 rounded-2xl bg-surface-2" />
          <div className="h-40 rounded-2xl bg-surface-2" />
        </div>
        <div className="h-64 rounded-2xl bg-surface-2" />
      </div>
    </div>
  );
}
