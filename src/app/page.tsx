import { ArrowRightIcon, FlaskIcon, ListChecksIcon, BookOpenTextIcon } from "@phosphor-icons/react/dist/ssr";
import { ButtonLink } from "@/components/ui";
import { InciPreview } from "@/components/inci-preview";
import { getCurrentUser } from "@/lib/session";

export default async function HomePage() {
  const user = await getCurrentUser().catch(() => null);
  const hasProfile = Boolean(user?.skinProfile);

  return (
    <div className="flex flex-col gap-16">
      {/* Hero partagé : message à gauche, vrai aperçu de l'analyseur à droite */}
      <section className="grid items-center gap-10 lg:grid-cols-[1.1fr_1fr]">
        <div>
          <h1 className="text-4xl font-semibold leading-[1.05] tracking-tight sm:text-5xl">
            Des soins qui vont bien ensemble.
          </h1>
          <p className="mt-4 max-w-[46ch] text-lg text-muted">
            Un diagnostic de peau, des routines vérifiées actif par actif et un suivi quotidien de vos résultats.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink href={hasProfile ? "/dashboard" : "/diagnostic"}>
              {hasProfile ? "Ma journée" : "Faire mon diagnostic"}
              <ArrowRightIcon size={18} aria-hidden />
            </ButtonLink>
            <ButtonLink href="/analyse-inci" variant="secondary">
              Analyser un produit
            </ButtonLink>
          </div>
        </div>
        <InciPreview />
      </section>

      <section aria-labelledby="fonctionnement" className="grid gap-8 border-t border-border pt-12 md:grid-cols-3">
        <h2 id="fonctionnement" className="sr-only">
          Fonctionnement
        </h2>
        {[
          {
            icon: ListChecksIcon,
            title: "Routines sans conflits",
            text: "Rétinol et AHA le même soir, vitamine C avec peroxyde : chaque association à risque est signalée avec une solution.",
          },
          {
            icon: FlaskIcon,
            title: "Lecture des listes INCI",
            text: "Collez la composition d'un produit : actifs reconnus, concentration relative et score adapté à votre peau.",
          },
          {
            icon: BookOpenTextIcon,
            title: "Journal de peau",
            text: "Notez l'état de votre peau et votre quotidien pour relier sommeil, stress ou soleil à vos poussées.",
          },
        ].map(({ icon: Icon, title, text }) => (
          <div key={title} className="flex flex-col gap-3">
            <Icon size={28} className="text-accent" aria-hidden />
            <h3 className="font-semibold">{title}</h3>
            <p className="max-w-[40ch] text-sm text-muted">{text}</p>
          </div>
        ))}
      </section>

      <p className="text-xs text-muted">
        Les analyses sont indicatives et ne remplacent pas l&apos;avis d&apos;un dermatologue.
      </p>
    </div>
  );
}
