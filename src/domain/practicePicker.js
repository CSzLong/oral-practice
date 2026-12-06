/**
 * Pick a random item from candidates while avoiding immediate repeat when possible.
 */
export function pickNonRepeatingItem(candidates, lastId = null, rng = Math.random) {
  if (!Array.isArray(candidates) || candidates.length === 0) {
    return null;
  }

  let pool = candidates;
  if (candidates.length > 1 && lastId != null) {
    const filtered = candidates.filter(item => item.id !== lastId);
    if (filtered.length > 0) {
      pool = filtered;
    }
  }

  const idx = Math.floor(rng() * pool.length);
  return pool[Math.min(idx, pool.length - 1)] || null;
}

export function countLetters(text) {
  return String(text || '').replace(/[^a-zA-Z]/g, '').length;
}
