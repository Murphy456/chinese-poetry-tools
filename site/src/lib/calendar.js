// Day zero starts at 1970-01-01 00:00 in Beijing. It is independent of game records.
export function edition(ms, size) {
  const day = Math.floor((ms + 8 * 3600000) / 86400000);
  return { index: ((day % size) + size) % size, date: new Date(day * 86400000).toISOString().slice(0, 10) };
}
