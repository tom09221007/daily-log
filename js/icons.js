// 文字の代わりに絵を出すボタン。
// 絵だけだと読み上げで何のボタンか分からないので、必ず名前（aria-label）を付ける。

const SVG_NS = 'http://www.w3.org/2000/svg';

// d は線の形
const ICONS = {
  trash: 'M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12',
  pencil: 'M5 19l1-4L16 5l3 3L9 18z',
  check: 'M5 13l4 4L19 7',
  close: 'M6 6l12 12M18 6L6 18',
  moon: 'M20 14.5A8 8 0 019.5 4a8 8 0 1010.5 10.5z',
  sun: 'M12 8a4 4 0 100 8 4 4 0 000-8zM12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
};

export function setIcon(button, iconName, label) {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(SVG_NS, 'path');
  path.setAttribute('d', ICONS[iconName]);
  svg.append(path);

  button.classList.add('icon');
  button.setAttribute('aria-label', label);
  button.replaceChildren(svg);
  return button;
}
