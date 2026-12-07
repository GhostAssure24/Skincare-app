import { ButtonLink } from "@/components/ui";

export default function NotFound() {
  return (
    <div className="flex max-w-xl flex-col items-start gap-4">
      <h1 className="text-2xl font-semibold tracking-tight">Page introuvable</h1>
      <p className="text-muted">Ce lien ne mène nulle part, ou cette routine ne vous appartient pas.</p>
      <ButtonLink href="/dashboard">Revenir à ma journée</ButtonLink>
    </div>
  );
}
