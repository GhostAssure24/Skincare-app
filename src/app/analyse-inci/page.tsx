import type { Metadata } from "next";
import { InciAnalyzer } from "./inci-analyzer";
import { getCurrentUser, toProfileInput } from "@/lib/session";

export const metadata: Metadata = { title: "Analyse INCI" };

export default async function AnalyseInciPage() {
  const user = await getCurrentUser().catch(() => null);
  const profile = toProfileInput(user?.skinProfile);

  return (
    <>
      <header className="mb-8">
        <h1 className="text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">Analyse INCI</h1>
        <p className="mt-2 max-w-[60ch] text-muted">
          Collez la liste d&apos;ingrédients d&apos;un produit. L&apos;analyse se met à jour pendant la saisie.
        </p>
      </header>
      <InciAnalyzer profile={profile} canSave={Boolean(user)} />
    </>
  );
}
