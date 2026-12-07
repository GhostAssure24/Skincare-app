import type { Metadata } from "next";
import { DiagnosticForm, type DiagnosticDefaults } from "./diagnostic-form";
import { getCurrentUser, asStringArray } from "@/lib/session";

export const metadata: Metadata = { title: "Diagnostic de peau" };

export default async function DiagnosticPage() {
  const user = await getCurrentUser().catch(() => null);
  const p = user?.skinProfile;

  const defaults: DiagnosticDefaults | null = p
    ? {
        name: user?.name ?? "",
        skinType: p.skinType,
        isSensitive: p.isSensitive,
        concerns: asStringArray(p.concerns),
        sensitivities: asStringArray(p.sensitivities),
        ageRange: p.ageRange ?? "",
        sunExposure: p.sunExposure ?? "",
        isPregnant: p.isPregnant,
      }
    : null;

  return (
    <>
      <header className="mb-8">
        <h1 className="text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">
          {defaults ? "Votre profil de peau" : "Diagnostic de peau"}
        </h1>
        <p className="mt-2 max-w-[60ch] text-muted">
          {defaults
            ? "Mettez à jour vos réponses : les scores et les alertes s'adaptent aussitôt."
            : "Six questions pour adapter les analyses et vous proposer deux routines de départ."}
        </p>
      </header>
      <DiagnosticForm defaults={defaults} />
    </>
  );
}
