"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpenTextIcon,
  CalendarCheckIcon,
  DropIcon,
  FlaskIcon,
  ListChecksIcon,
  UserCircleIcon,
  type Icon,
} from "@phosphor-icons/react";
import { cx } from "./ui";

type NavItem = { href: string; label: string; short: string; icon: Icon };

/** Libellés nommés d'après leur contenu, identiques sur desktop et mobile. */
const NAV: NavItem[] = [
  { href: "/dashboard", label: "Aujourd'hui", short: "Aujourd'hui", icon: CalendarCheckIcon },
  { href: "/routines", label: "Routines", short: "Routines", icon: ListChecksIcon },
  { href: "/analyse-inci", label: "Analyse INCI", short: "Analyse", icon: FlaskIcon },
  { href: "/journal", label: "Journal de peau", short: "Journal", icon: BookOpenTextIcon },
  { href: "/diagnostic", label: "Profil de peau", short: "Profil", icon: UserCircleIcon },
];

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AppNav({ userName }: { userName: string | null }) {
  const pathname = usePathname();

  return (
    <>
      {/* Desktop : barre latérale translucide, le contenu défile dessous. */}
      <aside className="material-chrome fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-border lg:flex">
        <Link
          href="/"
          className="mx-4 mt-6 mb-8 flex items-center gap-2.5 rounded-xl px-2 py-1.5 text-text"
          aria-label="Skincare, accueil"
        >
          <span className="grid size-9 place-items-center rounded-xl bg-accent text-on-accent" aria-hidden>
            <DropIcon size={20} weight="fill" />
          </span>
          <span className="text-lg font-semibold tracking-tight">Skincare</span>
        </Link>

        <nav aria-label="Navigation principale" className="flex-1 px-3">
          <ul className="flex flex-col gap-1">
            {NAV.map((item) => {
              const active = isActive(pathname, item.href);
              const Icon = item.icon;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={cx(
                      "flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-[background-color,color,transform] duration-100 active:scale-[0.98]",
                      active ? "bg-accent-soft text-accent-soft-text" : "text-muted hover:bg-surface-2 hover:text-text",
                    )}
                  >
                    <Icon size={20} weight={active ? "fill" : "regular"} aria-hidden />
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <p className="mx-6 mb-6 text-xs text-muted">
          {userName ? `Profil de ${userName}` : "Conseils indicatifs, ne remplacent pas l'avis d'un dermatologue."}
        </p>
      </aside>

      {/* Mobile : barre d'onglets inférieure, cibles de 44 px minimum. */}
      <nav
        aria-label="Navigation principale"
        className="material-chrome fixed inset-x-0 bottom-0 z-30 border-t border-border pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        <ul className="mx-auto grid max-w-lg grid-cols-5">
          {NAV.map((item) => {
            const active = isActive(pathname, item.href);
            const Icon = item.icon;
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cx(
                    "flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-[color,transform] duration-100 active:scale-[0.94]",
                    active ? "text-accent" : "text-muted",
                  )}
                >
                  <Icon size={24} weight={active ? "fill" : "regular"} aria-hidden />
                  {item.short}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
