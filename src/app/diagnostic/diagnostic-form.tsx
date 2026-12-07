"use client";

import { useState, useTransition } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowLeftIcon, ArrowRightIcon, CheckIcon, WarningCircleIcon } from "@phosphor-icons/react";
import { saveDiagnostic, type DiagnosticInput } from "@/app/actions/diagnostic";
import { CONCERNS, SENSITIVITY_GROUPS } from "@/lib/ingredients-data";
import { buttonStyles, cx } from "@/components/ui";

export type DiagnosticDefaults = DiagnosticInput;

const SKIN_TYPES = [
  { value: "DRY", label: "Sèche", hint: "Tiraillements, aspect terne, peu de brillance." },
  { value: "OILY", label: "Grasse", hint: "Brillance sur tout le visage en milieu de journée." },
  { value: "COMBINATION", label: "Mixte", hint: "Zone T brillante, joues normales ou sèches." },
  { value: "NORMAL", label: "Normale", hint: "Confortable, rarement brillante ou tiraillée." },
] as const;

const AGES = ["Moins de 25 ans", "25 à 34 ans", "35 à 44 ans", "45 à 54 ans", "55 ans et plus"];
const SUN = [
  { value: "faible", label: "Faible", hint: "Surtout en intérieur." },
  { value: "moderee", label: "Modérée", hint: "Trajets et sorties régulières." },
  { value: "forte", label: "Forte", hint: "Extérieur, sport, climat ensoleillé." },
];

const STEPS = ["Type de peau", "Réactivité", "Préoccupations", "À éviter", "Mode de vie", "Prénom"] as const;

const EMPTY: DiagnosticInput = {
  name: "",
  skinType: "" as DiagnosticInput["skinType"],
  isSensitive: false,
  concerns: [],
  sensitivities: [],
  ageRange: "",
  sunExposure: "",
  isPregnant: false,
};

/** Carte de choix : radio ou case à cocher natives, stylées, accessibles au clavier. */
function Choice({
  type,
  name,
  checked,
  onChange,
  label,
  hint,
}: {
  type: "radio" | "checkbox";
  name: string;
  checked: boolean;
  onChange: () => void;
  label: string;
  hint?: string;
}) {
  return (
    <label
      className={cx(
        "relative flex min-h-14 cursor-pointer items-start gap-3 rounded-xl border p-4 transition-[border-color,background-color,transform] duration-100 active:scale-[0.99]",
        checked ? "border-accent bg-accent-soft" : "border-border bg-surface hover:border-border-strong",
      )}
    >
      <input type={type} name={name} checked={checked} onChange={onChange} className="peer sr-only" />
      <span
        aria-hidden
        className={cx(
          "mt-0.5 grid size-5 shrink-0 place-items-center border-2 transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent",
          type === "radio" ? "rounded-full" : "rounded-md",
          checked ? "border-accent bg-accent text-on-accent" : "border-border-strong",
        )}
      >
        {checked && <CheckIcon size={12} weight="bold" />}
      </span>
      <span>
        <span className="block font-medium">{label}</span>
        {hint && <span className="mt-0.5 block text-sm text-muted">{hint}</span>}
      </span>
    </label>
  );
}

export function DiagnosticForm({ defaults }: { defaults: DiagnosticDefaults | null }) {
  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState(1);
  const [data, setData] = useState<DiagnosticInput>(defaults ?? EMPTY);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const reduce = useReducedMotion();

  const set = <K extends keyof DiagnosticInput>(key: K, value: DiagnosticInput[K]) => {
    setData((d) => ({ ...d, [key]: value }));
    setError(null);
  };
  const toggle = (key: "concerns" | "sensitivities", value: string) =>
    set(key, data[key].includes(value) ? data[key].filter((v) => v !== value) : [...data[key], value]);

  /** Validation en ligne, à chaque étape plutôt qu'à la fin. */
  function validate(i: number): string | null {
    if (i === 0 && !data.skinType) return "Choisissez le type qui vous ressemble le plus.";
    if (i === 2 && data.concerns.length === 0) return "Choisissez au moins une préoccupation.";
    return null;
  }

  function go(delta: 1 | -1) {
    if (delta === 1) {
      const message = validate(step);
      if (message) return setError(message);
    }
    setError(null);
    setDirection(delta);
    setStep((s) => s + delta);
  }

  function submit() {
    startTransition(async () => {
      try {
        // En cas de succès, l'action redirige vers /dashboard.
        const result = await saveDiagnostic(data);
        if (result && !result.ok) setError(result.error);
      } catch {
        setError("Enregistrement impossible pour le moment. Vos réponses sont conservées, réessayez.");
      }
    });
  }

  const isLast = step === STEPS.length - 1;
  const offset = reduce ? 0 : 24;

  return (
    <form
      className="max-w-2xl"
      onSubmit={(e) => {
        e.preventDefault();
        if (isLast) submit();
        else go(1);
      }}
    >
      {/* Progression lisible en texte, la barre n'est qu'un renfort visuel */}
      <div className="mb-6">
        <p className="text-sm text-muted" aria-live="polite">
          Étape {step + 1} sur {STEPS.length} : <span className="font-medium text-text">{STEPS[step]}</span>
        </p>
        <div className="mt-2 grid grid-cols-6 gap-1.5" aria-hidden>
          {STEPS.map((s, i) => (
            <span key={s} className={cx("h-1 rounded-full transition-colors", i <= step ? "bg-accent" : "bg-surface-2")} />
          ))}
        </div>
      </div>

      <div className="relative min-h-[22rem]">
        <AnimatePresence mode="wait" initial={false} custom={direction}>
          <motion.fieldset
            key={step}
            custom={direction}
            initial={{ opacity: 0, x: direction * offset }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -direction * offset }}
            transition={{ type: "spring", bounce: 0, duration: 0.3 }}
            className="flex flex-col gap-3"
          >
            {step === 0 && (
              <>
                <legend className="mb-3 text-xl font-semibold tracking-tight">
                  En fin de journée, sans soin, votre peau est plutôt...
                </legend>
                <div className="grid gap-3 sm:grid-cols-2">
                  {SKIN_TYPES.map((t) => (
                    <Choice
                      key={t.value}
                      type="radio"
                      name="skinType"
                      checked={data.skinType === t.value}
                      onChange={() => set("skinType", t.value)}
                      label={t.label}
                      hint={t.hint}
                    />
                  ))}
                </div>
              </>
            )}

            {step === 1 && (
              <>
                <legend className="mb-3 text-xl font-semibold tracking-tight">
                  Votre peau réagit-elle facilement (picotements, rougeurs, échauffements) ?
                </legend>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Choice type="radio" name="sensitive" checked={data.isSensitive} onChange={() => set("isSensitive", true)} label="Oui, souvent" hint="Les scores pénaliseront les actifs irritants." />
                  <Choice type="radio" name="sensitive" checked={!data.isSensitive} onChange={() => set("isSensitive", false)} label="Rarement ou jamais" />
                </div>
              </>
            )}

            {step === 2 && (
              <>
                <legend className="mb-3 text-xl font-semibold tracking-tight">Qu&apos;aimeriez-vous améliorer ?</legend>
                <p className="-mt-2 mb-1 text-sm text-muted">Plusieurs choix possibles.</p>
                <div className="grid gap-3 sm:grid-cols-2">
                  {CONCERNS.map((c) => (
                    <Choice key={c.key} type="checkbox" name="concerns" checked={data.concerns.includes(c.key)} onChange={() => toggle("concerns", c.key)} label={c.label} />
                  ))}
                </div>
              </>
            )}

            {step === 3 && (
              <>
                <legend className="mb-3 text-xl font-semibold tracking-tight">Des ingrédients que vous tolérez mal ?</legend>
                <p className="-mt-2 mb-1 text-sm text-muted">Facultatif. Ils seront signalés dans chaque analyse.</p>
                <div className="grid gap-3 sm:grid-cols-2">
                  {SENSITIVITY_GROUPS.map((g) => (
                    <Choice key={g.key} type="checkbox" name="sensitivities" checked={data.sensitivities.includes(g.key)} onChange={() => toggle("sensitivities", g.key)} label={g.label} />
                  ))}
                </div>
              </>
            )}

            {step === 4 && (
              <>
                <legend className="mb-3 text-xl font-semibold tracking-tight">Un peu de contexte</legend>
                <div className="flex flex-col gap-2">
                  <label htmlFor="ageRange" className="text-sm font-medium">Tranche d&apos;âge</label>
                  <select
                    id="ageRange"
                    value={data.ageRange}
                    onChange={(e) => set("ageRange", e.target.value)}
                    className="min-h-11 rounded-xl border border-border-strong bg-surface px-3 text-text"
                  >
                    <option value="">Je préfère ne pas répondre</option>
                    {AGES.map((a) => (
                      <option key={a} value={a}>{a}</option>
                    ))}
                  </select>
                </div>
                <p className="mt-3 text-sm font-medium">Exposition au soleil</p>
                <div className="grid gap-3 sm:grid-cols-3">
                  {SUN.map((s) => (
                    <Choice key={s.value} type="radio" name="sun" checked={data.sunExposure === s.value} onChange={() => set("sunExposure", s.value)} label={s.label} hint={s.hint} />
                  ))}
                </div>
                <div className="mt-3">
                  <Choice
                    type="checkbox"
                    name="pregnant"
                    checked={data.isPregnant}
                    onChange={() => set("isPregnant", !data.isPregnant)}
                    label="Enceinte ou allaitante"
                    hint="Les rétinoïdes et l'acide salicylique seront signalés comme déconseillés."
                  />
                </div>
              </>
            )}

            {step === 5 && (
              <>
                <legend className="mb-3 text-xl font-semibold tracking-tight">Comment souhaitez-vous qu&apos;on vous appelle ?</legend>
                <div className="flex flex-col gap-2">
                  <label htmlFor="name" className="text-sm font-medium">Prénom</label>
                  <input
                    id="name"
                    autoComplete="given-name"
                    value={data.name}
                    maxLength={80}
                    onChange={(e) => set("name", e.target.value)}
                    aria-describedby="name-help"
                    className="min-h-11 rounded-xl border border-border-strong bg-surface px-3 text-text"
                  />
                  <p id="name-help" className="text-sm text-muted">Facultatif, uniquement pour personnaliser l&apos;accueil.</p>
                </div>
              </>
            )}
          </motion.fieldset>
        </AnimatePresence>
      </div>

      {error && (
        <p role="alert" className="mt-4 flex items-center gap-2 text-sm font-medium text-danger">
          <WarningCircleIcon size={18} weight="fill" aria-hidden />
          {error}
        </p>
      )}

      <div className="mt-6 flex items-center justify-between gap-3 border-t border-border pt-6">
        <button type="button" onClick={() => go(-1)} disabled={step === 0 || pending} className={buttonStyles.ghost}>
          <ArrowLeftIcon size={18} aria-hidden />
          Retour
        </button>
        <button type="submit" disabled={pending} className={buttonStyles.primary}>
          {isLast ? (pending ? "Enregistrement..." : defaults ? "Mettre à jour" : "Voir ma routine") : "Continuer"}
          {!isLast && <ArrowRightIcon size={18} aria-hidden />}
        </button>
      </div>
    </form>
  );
}
