// How the cinema's beginning is written, on the website and in the texts it sends to the app: "Entertaining since 1946".
const first = 1946;
/** The words before the year: the cinema that began it all has been entertaining since; a later one is simply open since. */
export const sinceWords = (year: string | number) => Number(year) === first ? 'Entertaining since' : 'Since';
export const since = (year: string | number) => `${sinceWords(year)} ${year}`;

/** Earlier standard wording that may still be saved. Where it is unchanged, today's takes its place; anything the cinema has written itself stays. */
const retired: Record<string, string> = {
  'ENTERTAINING GENERATIONS. SINCE 1946.': 'ENTERTAINING SINCE 1946',
  'ENTERTAINING GENERATIONS. SINCE 1946 – 2026.': 'ENTERTAINING SINCE 1946',
  'ENTERTAINING SINCE 27 DECEMBER 1946': 'ENTERTAINING SINCE 1946',
  'ENTERTAINING SINCE 1946 – 2026': 'ENTERTAINING SINCE 1946',
  'UDAYAN CINEMA · SINCE 1946 – 2026': 'ENTERTAINING SINCE 1946',
  'Great stories. Shared memories.\nYour cinema, since 1946.': 'Great stories. Shared memories.\nEntertaining since 1946.',
  'Great stories. Shared memories.\nYour cinema, since 1946 – 2026.': 'Great stories. Shared memories.\nEntertaining since 1946.',
  'Entertaining Sheoraphuli since 1946 – 2026': 'Entertaining Sheoraphuli since 1946',
  'Since 1946': 'Entertaining since 1946',
  'Since 1946 – 2026': 'Entertaining since 1946',
  // The celebration runs for a week after the day itself.
  'UDAYAN TURNS 80 TODAY. THANK YOU, HOOGHLY.': 'UDAYAN TURNS 80. THANK YOU, HOOGHLY.',
};
export function currentYears<T>(value: T): T {
  // Inside a longer text, such as an email's closing lines, only the years themselves are put right.
  if (typeof value === 'string') return (retired[value.replace(/\r\n/g, '\n').trim()] ?? value.replaceAll('Entertaining since 1946 – 2026', 'Entertaining since 1946')) as T;
  if (Array.isArray(value)) return value.map(currentYears) as T;
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, currentYears(item)])) as T;
  return value;
}
