/**
 * Compute Friday 00:00:00.000 ~ next Thursday 23:59:59.999 (exclusive end = next Friday 00:00:00.000)
 * in local time for the given reference date.
 */
export function getFridayCycleRange(refDate = new Date()) {
  const start = new Date(
    refDate.getFullYear(),
    refDate.getMonth(),
    refDate.getDate(),
    0,
    0,
    0,
    0
  );
  // Fri(5)->0, Sat(6)->1, Sun(0)->2, Mon(1)->3, Tue(2)->4, Wed(3)->5, Thu(4)->6
  const daysSinceFriday = (start.getDay() + 2) % 7;
  start.setDate(start.getDate() - daysSinceFriday);

  const end = new Date(start.getTime());
  end.setDate(end.getDate() + 7);

  return {
    startMs: start.getTime(),
    endMs: end.getTime(),
  };
}

export function isNewSpellingWord(enabledAtMs, nowMs = Date.now()) {
  const { startMs, endMs } = getFridayCycleRange(new Date(nowMs));
  const ts = Number(enabledAtMs) || 0;
  return ts >= startMs && ts < endMs;
}

export function filterSpellingWords(rows, filter = 'all', nowMs = Date.now()) {
  if (!Array.isArray(rows)) return [];
  return rows.filter(row => {
    const isNew = isNewSpellingWord(row.enabled_at, nowMs);
    if (filter === 'new') return isNew;
    if (filter === 'old') return !isNew;
    return true;
  });
}

function pad2(num) {
  return String(num).padStart(2, '0');
}

export function formatDateTimeShort(ms) {
  const d = new Date(Number(ms) || Date.now());
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

export function toDatetimeLocalValue(ms = Date.now()) {
  const d = new Date(Number(ms) || Date.now());
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}T${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

export function formatCycleLabel(refDate = new Date()) {
  const { startMs, endMs } = getFridayCycleRange(refDate);
  const s = new Date(startMs);
  const e = new Date(endMs - 1);
  return `新词周期：${s.getMonth() + 1}/${s.getDate()}(五) ~ ${e.getMonth() + 1}/${e.getDate()}(四)`;
}
