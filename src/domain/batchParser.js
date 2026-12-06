/**
 * Parse multiline text input into [text, note] pairs.
 * Format per line: "text | note(optional)". Blank lines and lines with empty text are skipped.
 */
export function parseBatchLines(rawInput) {
  if (typeof rawInput !== 'string') return [];

  const parsed = [];
  for (const line of rawInput.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed) continue;

    const sep = trimmed.indexOf('|');
    if (sep < 0) {
      parsed.push({ text: trimmed, note: '' });
      continue;
    }

    const text = trimmed.slice(0, sep).trim();
    const note = trimmed.slice(sep + 1).trim();
    if (text) {
      parsed.push({ text, note });
    }
  }

  return parsed;
}
