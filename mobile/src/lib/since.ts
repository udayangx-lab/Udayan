// How the cinema's years are written, the same as on the website (lib/since.ts): "Since" first, then "1946 – 2026".
/** What follows the year on its own label: "– 2026" for the year Udayan began, nothing for a cinema that opened later. */
export const untilToday = (year: string) => year === '1946' ? '– 2026' : '';
export const since = (year: string) => `Since ${year} ${untilToday(year)}`.trim();
