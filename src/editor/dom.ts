export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function button(
  label: string,
  onClick: () => void,
  options: { className?: string; testId?: string; title?: string } = {},
): HTMLButtonElement {
  const node = el('button', options.className, label);
  node.type = 'button';
  if (options.testId) node.dataset.testid = options.testId;
  if (options.title) node.title = options.title;
  node.addEventListener('click', onClick);
  return node;
}

export function selectEl<T extends string>(
  options: readonly { value: T; label: string }[],
  value: T,
  onChange: (value: T) => void,
  testId?: string,
): HTMLSelectElement {
  const node = el('select', 'input');
  if (testId) node.dataset.testid = testId;
  for (const option of options) {
    const item = el('option', undefined, option.label);
    item.value = option.value;
    node.appendChild(item);
  }
  node.value = value;
  node.addEventListener('change', () => onChange(node.value as T));
  return node;
}

export interface NumberOptions {
  min?: number;
  max?: number;
  step?: number;
  testId?: string;
}

export function numberInput(
  value: number,
  options: NumberOptions,
  onChange: (value: number) => void,
): HTMLInputElement {
  const node = el('input', 'input');
  node.type = 'number';
  if (options.testId) node.dataset.testid = options.testId;
  if (options.min !== undefined) node.min = String(options.min);
  if (options.max !== undefined) node.max = String(options.max);
  if (options.step !== undefined) node.step = String(options.step);
  node.value = String(value);

  let last = value;
  const min = options.min ?? -Infinity;
  const max = options.max ?? Infinity;
  const commit = (next: number): void => {
    last = next;
    onChange(next);
  };

  node.addEventListener('input', () => {
    const current = node.valueAsNumber;
    if (Number.isFinite(current) && current >= min && current <= max) commit(current);
  });
  node.addEventListener('blur', () => {
    const current = node.valueAsNumber;
    if (Number.isFinite(current)) {
      const clamped = Math.min(max, Math.max(min, current));
      node.value = String(clamped);
      if (clamped !== last) commit(clamped);
    } else {
      node.value = String(last);
    }
  });
  return node;
}

export function textInput(
  value: string,
  onInput: (value: string) => void,
  options: { multiline?: boolean; rows?: number; testId?: string } = {},
): HTMLInputElement | HTMLTextAreaElement {
  const node = options.multiline
    ? el('textarea', 'input')
    : (el('input', 'input') as HTMLInputElement);
  if (node instanceof HTMLTextAreaElement) node.rows = options.rows ?? 3;
  else node.type = 'text';
  if (options.testId) node.dataset.testid = options.testId;
  node.value = value;
  node.addEventListener('input', () => onInput(node.value));
  return node;
}

/** Label + control row used by all editor panels. */
export function row(label: string, control: HTMLElement, hint?: string): HTMLElement {
  const wrap = el('div', 'field');
  wrap.appendChild(el('div', 'field-label', label));
  wrap.appendChild(control);
  if (hint) wrap.appendChild(el('div', 'hint', hint));
  return wrap;
}

export function section(title: string): HTMLElement {
  return el('div', 'section-title', title);
}
