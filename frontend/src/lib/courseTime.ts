/** A length in minutes as people say it: « 12 min », « 1 h 05 ». */
export function formatMinutes(total: number): string {
  if (total < 60) return `${total} min`;
  const hours = Math.floor(total / 60);
  const minutes = total % 60;
  return minutes === 0 ? `${hours} h` : `${hours} h ${String(minutes).padStart(2, '0')}`;
}

export const plural = (count: number, one: string, many = `${one}s`) => `${count} ${count > 1 ? many : one}`;
