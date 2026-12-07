import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

/**
 * Primitives d'interface partagées (Server Components).
 * Rayons : contrôles rounded-xl, surfaces rounded-2xl, pastilles rounded-full.
 */

export function cx(...classes: (string | false | null | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}

const base =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 text-sm font-medium transition-[transform,background-color,color] duration-100 ease-out active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50";

export const buttonStyles = {
  primary: cx(base, "bg-accent text-on-accent hover:bg-accent-hover"),
  secondary: cx(base, "border border-border bg-surface text-text hover:bg-surface-2"),
  ghost: cx(base, "text-muted hover:bg-surface-2 hover:text-text"),
  danger: cx(base, "border border-border bg-surface text-danger hover:bg-danger-soft"),
};

export function ButtonLink({
  variant = "primary",
  className,
  ...props
}: ComponentProps<typeof Link> & { variant?: keyof typeof buttonStyles }) {
  return <Link className={cx(buttonStyles[variant], className)} {...props} />;
}

export function PageHeader({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <header className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">{title}</h1>
        {description && <p className="mt-2 max-w-[60ch] text-muted">{description}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </header>
  );
}

export function Surface({ className, ...props }: ComponentProps<"section">) {
  return <section className={cx("rounded-2xl border border-border bg-surface p-5 shadow-soft sm:p-6", className)} {...props} />;
}

export function SectionTitle({ children, className }: { children: ReactNode; className?: string }) {
  return <h2 className={cx("text-lg font-semibold tracking-tight", className)}>{children}</h2>;
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-start gap-3 rounded-2xl border border-dashed border-border-strong/60 p-6 sm:p-8">
      <span className="grid size-11 place-items-center rounded-xl bg-accent-soft text-accent-soft-text" aria-hidden>
        {icon}
      </span>
      <div>
        <p className="font-semibold">{title}</p>
        <p className="mt-1 max-w-[55ch] text-sm text-muted">{description}</p>
      </div>
      {action}
    </div>
  );
}

export function Pill({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "accent" }) {
  return (
    <span
      className={cx(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
        tone === "accent" ? "bg-accent-soft text-accent-soft-text" : "bg-surface-2 text-muted",
      )}
    >
      {children}
    </span>
  );
}
