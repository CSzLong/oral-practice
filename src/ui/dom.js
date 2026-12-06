export function $(id) {
  return document.getElementById(id);
}

export function clearEl(el) {
  while (el.firstChild) {
    el.removeChild(el.firstChild);
  }
}

export function createEl(tag, options = {}) {
  const el = document.createElement(tag);
  if (options.className) el.className = options.className;
  if (options.text !== undefined) el.textContent = options.text;
  if (options.type) el.type = options.type;
  if (options.value !== undefined) el.value = options.value;
  if (options.attrs) {
    for (const [key, val] of Object.entries(options.attrs)) {
      el.setAttribute(key, val);
    }
  }
  if (options.dataset) {
    for (const [key, val] of Object.entries(options.dataset)) {
      el.dataset[key] = val;
    }
  }
  if (options.onClick) {
    el.addEventListener('click', options.onClick);
  }
  return el;
}
