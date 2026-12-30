// 文字の代わりに絵を出すボタン。
// 絵だけだと読み上げで何のボタンか分からないので、必ず名前（aria-label）を付ける。

const SVG_NS = 'http://www.w3.org/2000/svg';

// d は線の形
const ICONS = {
  trash: 'M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12',
  pencil: 'M5 19l1-4L16 5l3 3L9 18z',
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
