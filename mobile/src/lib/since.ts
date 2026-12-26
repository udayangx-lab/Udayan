// How the cinema's beginning is written, the same as on the website (lib/since.ts): "Entertaining since 1946".
/** The words before the year: the cinema that began it all has been entertaining since; a later one is simply open since. */
export const sinceWords = (year: string) => year === '1946' ? 'Entertaining since' : 'Since';
export const since = (year: string) => `${sinceWords(year)} ${year}`;
