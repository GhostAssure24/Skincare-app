/**
 * Dates "calendaires" : les colonnes @db.Date stockent un jour sans heure.
 * On manipule des clés "AAAA-MM-JJ" dans le fuseau local et on les convertit
 * en Date UTC minuit pour Prisma, ce qui évite les décalages d'un jour.
 */

export function toDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Clé d'une date relue depuis une colonne @db.Date (UTC minuit). */
export function dbDateKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function keyToDbDate(key: string): Date {
  return new Date(`${key}T00:00:00.000Z`);
}

export function shiftKey(key: string, days: number): string {
  const d = keyToDbDate(key);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

const longFormatter = new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
const shortFormatter = new Intl.DateTimeFormat("fr-FR", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });

export function formatKeyLong(key: string): string {
  const text = longFormatter.format(keyToDbDate(key));
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function formatKeyShort(key: string): string {
  return shortFormatter.format(keyToDbDate(key));
}
