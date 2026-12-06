import { KEYBOARD_ROWS } from '../../config/constants.js';
import { $, clearEl, createEl } from '../dom.js';

export function createVirtualKeyboard({ onLetter, onToggleCase, onBackspace, onClear, onSpace }) {
  const row1El = $('kbd-row-1');
  const row2El = $('kbd-row-2');
  const row3El = $('kbd-row-3');
  const caseBtn = $('btn-case-toggle');
  const spaceBtn = $('btn-kbd-space');
  const backspaceBtn = $('btn-kbd-backspace');
  const clearBtn = $('btn-kbd-clear');

  let currentUpper = false;

  function renderLetters(isUpperCase) {
    currentUpper = Boolean(isUpperCase);
    const renderRow = (container, letters) => {
      clearEl(container);
      for (const ch of letters) {
        const display = currentUpper ? ch.toUpperCase() : ch.toLowerCase();
        const btn = createEl('button', {
          type: 'button',
          className: 'key-btn',
          text: display,
          dataset: { letter: ch },
          onClick: () => onLetter(currentUpper ? ch.toUpperCase() : ch.toLowerCase()),
        });
        container.appendChild(btn);
      }
    };

    renderRow(row1El, KEYBOARD_ROWS.ROW_1);
    renderRow(row2El, KEYBOARD_ROWS.ROW_2);
    renderRow(row3El, KEYBOARD_ROWS.ROW_3);

    caseBtn.textContent = currentUpper ? '大小写：大写 (A)' : '大小写：小写 (a)';
    caseBtn.classList.toggle('active-case', currentUpper);
  }

  caseBtn.addEventListener('click', onToggleCase);
  if (spaceBtn) spaceBtn.addEventListener('click', onSpace);
  backspaceBtn.addEventListener('click', onBackspace);
  clearBtn.addEventListener('click', onClear);

  renderLetters(false);

  return {
    renderLetters,
    setVisible(visible) {
      $('custom-kbd').style.display = visible ? 'block' : 'none';
    },
  };
}
