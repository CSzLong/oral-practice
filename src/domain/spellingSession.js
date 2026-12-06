export function createEasySlots(targetText) {
  return Array.from(String(targetText || '')).map(ch => {
    if (/[a-zA-Z]/.test(ch)) {
      return { fixed: false, char: '' };
    }
    return { fixed: true, char: ch === ' ' ? ' ' : ch };
  });
}

export function findFirstEditableIndex(slots) {
  return slots.findIndex(slot => !slot.fixed);
}

export function findNextEmptySlot(slots, fromIdx) {
  for (let i = Math.max(0, fromIdx); i < slots.length; i++) {
    if (!slots[i].fixed && !slots[i].char) return i;
  }
  for (let i = 0; i < slots.length; i++) {
    if (!slots[i].fixed && !slots[i].char) return i;
  }
  return -1;
}

export function findPrevEditableSlot(slots, fromIdx) {
  for (let i = Math.min(fromIdx, slots.length - 1); i >= 0; i--) {
    if (!slots[i].fixed) return i;
  }
  return -1;
}

export function applyEasyLetter(slots, activeIdx, letter) {
  const nextSlots = slots.map(s => ({ ...s }));
  let targetIdx = activeIdx;

  if (targetIdx < 0 || targetIdx >= nextSlots.length || nextSlots[targetIdx].fixed) {
    targetIdx = findNextEmptySlot(nextSlots, 0);
  }
  if (targetIdx < 0) {
    return { slots: nextSlots, activeIdx };
  }

  nextSlots[targetIdx].char = letter;

  let nextActive = findNextEmptySlot(nextSlots, targetIdx + 1);
  if (nextActive < 0) {
    const nextEditable = nextSlots.findIndex((s, idx) => idx > targetIdx && !s.fixed);
    nextActive = nextEditable >= 0 ? nextEditable : targetIdx;
  }

  return { slots: nextSlots, activeIdx: nextActive };
}

export function applyEasyBackspace(slots, activeIdx) {
  const nextSlots = slots.map(s => ({ ...s }));
  if (activeIdx >= 0 && activeIdx < nextSlots.length && !nextSlots[activeIdx].fixed && nextSlots[activeIdx].char) {
    nextSlots[activeIdx].char = '';
    return { slots: nextSlots, activeIdx };
  }

  const prevIdx = findPrevEditableSlot(nextSlots, activeIdx - 1);
  if (prevIdx >= 0) {
    nextSlots[prevIdx].char = '';
    return { slots: nextSlots, activeIdx: prevIdx };
  }

  return { slots: nextSlots, activeIdx };
}

export function evaluateEasySpelling(targetText, slots) {
  const target = String(targetText || '').trim();
  const targetChars = Array.from(target);
  const statusMap = {};
  let allRight = true;

  slots.forEach((slot, idx) => {
    if (slot.fixed) return;
    const expected = targetChars[idx] || '';
    const isMatch = slot.char !== '' && slot.char.toLowerCase() === expected.toLowerCase();
    statusMap[idx] = isMatch ? 'correct' : 'wrong';
    if (!isMatch) {
      allRight = false;
    }
  });

  const userString = slots
    .map(slot => (slot.fixed ? slot.char : slot.char))
    .join('')
    .trim();

  const isCorrect = allRight && userString.toLowerCase() === target.toLowerCase();

  return {
    isCorrect,
    statusMap,
    target,
  };
}

export function evaluateHardSpelling(targetText, typedText) {
  const target = String(targetText || '').trim();
  const typed = String(typedText || '').trim();

  if (!typed) {
    return {
      isEmpty: true,
      isCorrect: false,
      target,
    };
  }

  return {
    isEmpty: false,
    isCorrect: typed.toLowerCase() === target.toLowerCase(),
    target,
  };
}
