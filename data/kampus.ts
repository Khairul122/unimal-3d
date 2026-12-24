/** Dua kampus dalam satu sistem koordinat; Reuleut terletak sekitar 9 km di barat Bukit Indah. */
export type CampusId = "bukit-indah" | "reuleut";
export const campusAt = (x: number): CampusId => (x < -4000 ? "reuleut" : "bukit-indah");
