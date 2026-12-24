/** Huruf kecil tanpa tanda baca dan aksen, supaya "Mushala" ditemukan dari "MUSHALA" atau "mushalá". */
export const fold = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu, "").replace(/[^a-z0-9]+/g, " ").trim();

/**
 * Seberapa cocok `query` dengan sebuah nama dan kata kunci lainnya: 0 paling cocok, null tidak cocok.
 * Setiap kata yang diketik harus menjadi awal salah satu kata.
 */
export function score(query: string, name: string, others: string[] = []) {
  const q = fold(query);
  const starts = (text: string) => q.split(" ").every((w) => ` ${text}`.includes(` ${w}`));
  if (!q) return null;
  if (fold(name).startsWith(q)) return 0;
  if (starts(fold(name))) return 1;
  if (others.some((o) => fold(o) === q)) return 1;
  return others.some((o) => starts(fold(o))) ? 2 : starts(fold([name, ...others].join(" "))) ? 3 : null;
}
