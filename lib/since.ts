// How the cinema's years are written, on the website and in the texts it sends to the app: always "Since" first, then "1946 – 2026".
const first = 1946, today = 2026;
/** What follows the year on its own label: " – 2026" for the year Udayan began, nothing for a cinema that opened later. */
export const untilToday = (year: string | number) => Number(year) === first ? ` – ${today}` : '';
export const since = (year: string | number, word = 'Since') => `${word} ${year}${untilToday(year)}`;

/** Earlier standard wording that may still be saved. Where it is unchanged, today's takes its place; anything the cinema has written itself stays. */
const retired: Record<string, string> = {
  'ENTERTAINING GENERATIONS. SINCE 1946.': 'ENTERTAINING GENERATIONS. SINCE 1946 – 2026.',
  'ENTERTAINING SINCE 27 DECEMBER 1946': 'ENTERTAINING SINCE 1946 – 2026',
  'ENTERTAINING SINCE 1946': 'UDAYAN CINEMA · SINCE 1946 – 2026',
  'Great stories. Shared memories.\nYour cinema, since 1946.': 'Great stories. Shared memories.\nYour cinema, since 1946 – 2026.',
  'Entertaining Sheoraphuli since 1946': 'Entertaining Sheoraphuli since 1946 – 2026',
  'Since 1946': 'Since 1946 – 2026',
  // The celebration runs for a week after the day itself.
  'UDAYAN TURNS 80 TODAY. THANK YOU, HOOGHLY.': 'UDAYAN TURNS 80. THANK YOU, HOOGHLY.',
};
export function currentYears<T>(value: T): T {
  if (typeof value === 'string') return (retired[value.replace(/\r\n/g, '\n').trim()] ?? value) as T;
  if (Array.isArray(value)) return value.map(currentYears) as T;
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, currentYears(item)])) as T;
  return value;
}
