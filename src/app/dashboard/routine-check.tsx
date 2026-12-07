"use client";

import { useOptimistic, useTransition } from "react";
import { motion, useReducedMotion } from "motion/react";
import { CheckIcon } from "@phosphor-icons/react";
import { toggleRoutineToday } from "@/app/actions/routines";
import { cx } from "@/components/ui";

/**
 * Validation d'une routine : retour immédiat à l'appui (état optimiste),
 * confirmation par un ressort critique sur l'icône, au même instant que le changement d'état.
 */
export function RoutineCheck({ routineId, name, done }: { routineId: string; name: string; done: boolean }) {
  const [optimisticDone, setOptimisticDone] = useOptimistic(done);
  const [pending, startTransition] = useTransition();
  const reduce = useReducedMotion();

  return (
    <button
      type="button"
      aria-pressed={optimisticDone}
      aria-label={optimisticDone ? `${name} : faite, annuler` : `Marquer ${name} comme faite`}
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          setOptimisticDone(!optimisticDone);
          await toggleRoutineToday(routineId);
        })
      }
      className={cx(
        "inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full px-4 text-sm font-medium transition-[background-color,color,transform] duration-100 active:scale-[0.96]",
        optimisticDone
          ? "bg-accent text-on-accent"
          : "border border-border-strong bg-surface text-text hover:bg-surface-2",
      )}
    >
      <span className="grid size-5 place-items-center" aria-hidden>
        {optimisticDone ? (
          <motion.span
            key="done"
            initial={reduce ? false : { scale: 0.4, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", bounce: 0.3, duration: 0.35 }}
          >
            <CheckIcon size={18} weight="bold" />
          </motion.span>
        ) : (
          <span className="size-4 rounded-full border-2 border-current opacity-70" />
        )}
      </span>
      {optimisticDone ? "Faite" : "Valider"}
    </button>
  );
}
