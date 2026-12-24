// Every date in the app is India time, whatever the phone is set to. India has no daylight saving, so +5:30 is exact.
const offset = 5.5 * 36e5;
const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const at = (date: string) => new Date(date + 'T00:00:00Z');
export const today = (now = Date.now()) => new Date(now + offset).toISOString().slice(0, 10);
export const daysUntil = (date: string, now = Date.now()) => Math.round((at(date).getTime() - at(today(now)).getTime()) / 864e5);
export const weekday = (date: string) => days[at(date).getUTCDay()];
export const dayNumber = (date: string) => String(at(date).getUTCDate());
export const month = (date: string) => months[at(date).getUTCMonth()];
export const shortDate = (date: string) => `${dayNumber(date)} ${month(date)}`;
export const longDate = (iso: string) => {const d = new Date(Date.parse(iso) + offset); return `${d.getUTCDate()} ${months[d.getUTCMonth()]} ${d.getUTCFullYear()}`;};
export function dayName(date: string, now = Date.now()) {
  const away = daysUntil(date, now);
  return away === 0 ? 'Today' : away === 1 ? 'Tomorrow' : `${weekday(date)}, ${shortDate(date)}`;
}
/** "in 45 min", "in 3 hr": only useful for shows later today. */
export function startsIn(iso: string, now = Date.now()) {
  const minutes = Math.round((Date.parse(iso) - now) / 6e4);
  return minutes < 1 ? 'starting now' : minutes < 60 ? `in ${minutes} min` : minutes < 600 ? `in ${Math.floor(minutes / 60)} hr${minutes % 60 >= 10 ? ` ${minutes % 60} min` : ''}` : '';
}
/** "10:30 am" in India, for a moment in time. */
export function clockTime(iso: string) {const d = new Date(Date.parse(iso) + offset), h = d.getUTCHours(); return `${h % 12 || 12}:${String(d.getUTCMinutes()).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`;}
/** A Bengali greeting for the time of day in India. */
export function greeting(now = Date.now()) {const hour = new Date(now + offset).getUTCHours(); return hour < 5 ? 'স্বাগতম' : hour < 12 ? 'সুপ্রভাত' : hour < 17 ? 'শুভ অপরাহ্ন' : hour < 21 ? 'শুভ সন্ধ্যা' : 'শুভ রাত্রি';}
export const runtime = (minutes: number) => minutes ? `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, '0')}m` : '';
/** 9:00 in the morning in India on a date, as a moment in time. */
export const morningOf = (date: string) => new Date(Date.parse(date + 'T09:00:00+05:30'));
