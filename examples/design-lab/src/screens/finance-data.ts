// The lab's bookings: one set, every count and sum is computed from it. Today is Sunday, 6 December 2026.
import type { AmountProps } from '../foundation/Design.js';

export interface Booking { id: string; date: Date; title: string; cat: string; account: string; value: number; time?: string }
/** One icon and one colour per category, everywhere. */
export const CATEGORIES: Record<string, { icon: string; color: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 'accent' | 'neutral' }> = {
  Lebensmittel: { icon: 'cart', color: 3 }, Mobilität: { icon: 'ticket', color: 4 }, Gesundheit: { icon: 'heart', color: 2 },
  Wohnen: { icon: 'house', color: 6 }, Ausgehen: { icon: 'utensils', color: 5 }, Einkommen: { icon: 'wallet', color: 'accent' }, Freizeit: { icon: 'book', color: 8 },
};
const RAW: Array<[month: number, day: number, title: string, cat: string, account: string, value: number, time?: string]> = [
  [12, 5, 'Supermarkt Beispiel', 'Lebensmittel', 'Karte', -42.1, '09:41'], [12, 5, 'Bahn', 'Mobilität', 'Karte', -20.3, '08:12'],
  [12, 4, 'Apotheke am Markt', 'Gesundheit', 'Karte', -26.8, '17:30'], [12, 3, 'Restaurant Beispiel', 'Ausgehen', 'Karte', -64.5, '20:05'],
  [12, 2, 'Supermarkt Beispiel', 'Lebensmittel', 'Karte', -58.35, '18:20'], [12, 1, 'Miete', 'Wohnen', 'Privatkonto', -1850],
  [11, 28, 'Supermarkt Beispiel', 'Lebensmittel', 'Karte', -71.2, '10:15'], [11, 27, 'Tankstelle', 'Mobilität', 'Karte', -68.4, '07:50'],
  [11, 25, 'Lohn', 'Einkommen', 'Privatkonto', 6200], [11, 21, 'Buchhandlung', 'Freizeit', 'Karte', -34.9, '14:02'],
  [11, 14, 'Strom', 'Wohnen', 'Privatkonto', -142.3], [11, 7, 'Supermarkt Beispiel', 'Lebensmittel', 'Karte', -88.6, '11:26'],
  [11, 2, 'Miete', 'Wohnen', 'Privatkonto', -1850],
];
// Three months more, the same handful of places with other days and amounts
const PLACES = [['Supermarkt Beispiel', 'Lebensmittel', 64], ['Tankstelle', 'Mobilität', 58], ['Apotheke am Markt', 'Gesundheit', 23], ['Restaurant Beispiel', 'Ausgehen', 71], ['Buchhandlung', 'Freizeit', 31], ['Supermarkt Beispiel', 'Lebensmittel', 92], ['Bahn', 'Mobilität', 20]] as const;
for (const month of [10, 9, 8]) {
  RAW.push([month, 26, 'Lohn', 'Einkommen', 'Privatkonto', 6200]);
  PLACES.forEach(([title, cat, base], i) => RAW.push([month, 24 - i * 3, title, cat, 'Karte', -(base + ((month * 7 + i * 13) % 20) + ((month + i) % 10) / 10)]));
  RAW.push([month, 1, 'Miete', 'Wohnen', 'Privatkonto', -1850]);
}
export const BOOKINGS: Booking[] = RAW.map(([month, day, title, cat, account, value, time], i) => ({ id: `b${i}`, date: new Date(2026, month - 1, day), title, cat, account, value, time }));

export const sum = (rows: readonly Booking[]): number => Math.round(rows.reduce((n, r) => n + r.value, 0) * 100) / 100;
export const monthName = (d: Date): string => d.toLocaleDateString('de-CH', { month: 'long', year: 'numeric' });
export const dayName = (d: Date): string => d.toLocaleDateString('de-CH', { weekday: 'long', day: 'numeric', month: 'long' });
export const shortDay = (d: Date): string => d.toLocaleDateString('de-CH', { day: 'numeric', month: 'short' });
/** Neighbours with the same name together, in their order. */
export function groupBy<T>(rows: readonly T[], name: (row: T) => string): Array<{ name: string; rows: T[] }> {
  const out: Array<{ name: string; rows: T[] }> = [];
  for (const row of rows) {
    const last = out[out.length - 1];
    if (last?.name === name(row)) last.rows.push(row);
    else out.push({ name: name(row), rows: [row] });
  }
  return out;
}
export const tone = (value: number): AmountProps['tone'] => (value > 0 ? 'positive' : undefined);
