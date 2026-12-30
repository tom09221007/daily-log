// 左右のスワイプで、前後の日・週・月に移る。
// 移動の中身は持たず、画面の「前」「次」ボタンを押すだけにしている。
// こうすると、未来に移れないなどの決まりを、ここに書き直さなくてよいため。

// これより短いなぞりは、画面を押しただけのことがあるので移らない
const MIN_DISTANCE = 60;

const BUTTONS = {
  'day-view': { prev: 'prev-day', next: 'next-day' },
  'week-view': { prev: 'prev-week', next: 'next-week' },
  'month-view': { prev: 'prev-month', next: 'next-month' },
};

// dx は横、dy は縦に動いた長さ。'prev'、'next'、null（移らない）のどれかを返す
export function swipeDirection(dx, dy) {
  if (Math.abs(dx) < MIN_DISTANCE) return null;
  // 縦にスクロールするときの少しの横ぶれで、移らないようにする
  if (Math.abs(dx) <= Math.abs(dy) * 2) return null;
  return dx < 0 ? 'next' : 'prev';
}

// 入力欄からなぞったときに、移らないかどうか。
// カーソルが出ている欄は、文字を動かす操作。追加や直しの欄の書きかけは、移ると消えてしまう
export function blocksSwipe(field, focused) {
  if (!field) return false;
  return field === focused || Boolean(field.value && field.closest('.add-form'));
}

export function initSwipe() {
  let start = null;

  document.addEventListener('touchstart', (event) => {
    // 指2本は拡大の操作
    const field = event.target.closest('input, textarea, select');
    start = event.touches.length === 1 && !blocksSwipe(field, document.activeElement)
      ? { x: event.touches[0].clientX, y: event.touches[0].clientY }
      : null;
  }, { passive: true });

  document.addEventListener('touchend', (event) => {
    if (!start) return;
    const end = event.changedTouches[0];
    const direction = swipeDirection(end.clientX - start.x, end.clientY - start.y);
    start = null;
    if (!direction) return;

    // いま出ている画面を探す。設定と最初の説明を開いている間は、どれも隠れている
    const view = Object.keys(BUTTONS).find((id) => !document.getElementById(id).hidden);
    // 押せないボタン（disabled）は、click() を呼んでも何も起きない
    if (view) document.getElementById(BUTTONS[view][direction]).click();
  }, { passive: true });

  document.addEventListener('touchcancel', () => {
    start = null;
  }, { passive: true });
}
