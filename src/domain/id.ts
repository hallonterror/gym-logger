/** Short, sortable, collision-safe enough for one person's data. */
export function newId(now: Date = new Date()): string {
  const random = Math.floor(Math.random() * 36 ** 6)
    .toString(36)
    .padStart(6, '0');
  return `${now.getTime().toString(36)}-${random}`;
}
