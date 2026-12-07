"use client";

import { WarningCircleIcon, ArrowClockwiseIcon } from "@phosphor-icons/react";
import { buttonStyles } from "@/components/ui";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  // En production, le message des erreurs serveur est masqué : la détection ne sert qu'en développement.
  const message = error instanceof Error ? error.message : String(error);
  const dbIssue = /DATABASE_URL|ECONNREFUSED|connect|Access denied|pool/i.test(message);
  return (
    <div className="flex max-w-xl flex-col items-start gap-4">
      <span className="grid size-11 place-items-center rounded-xl bg-danger-soft text-danger" aria-hidden>
        <WarningCircleIcon size={24} weight="fill" />
      </span>
      <h1 className="text-2xl font-semibold tracking-tight">Cette page n&apos;a pas pu se charger</h1>
      <p className="text-muted">
        {dbIssue
          ? "La base de données ne répond pas. Vérifiez que le conteneur MySQL tourne et que DATABASE_URL est correcte dans .env."
          : "Une erreur inattendue s'est produite. Vos données ne sont pas perdues."}
      </p>
      <button type="button" onClick={retry} className={buttonStyles.primary}>
        <ArrowClockwiseIcon size={18} aria-hidden />
        Réessayer
      </button>
    </div>
  );
}
