// 削除した直後の「元に戻す」。
// 確認の画面を毎回出すと手間なので、消したあとで取り消せるようにしている。

// この時間がたつと帯を消す。読んで押すのに足りる長さ
const SHOW_MS = 6000;

let timer = null;

function hideUndo() {
  clearTimeout(timer);
  document.getElementById('undo').hidden = true;
}

// restore は「元に戻す」を押したときに呼ぶ。戻せるのは最後に消した1件だけ
export function showUndo(restore) {
  clearTimeout(timer);
  const bar = document.getElementById('undo');
  // 続けて消したときも動きがもう一度出るように、いったん隠して画面に反映させてから出す
  bar.hidden = true;
  void bar.offsetWidth;
  bar.hidden = false;
  document.getElementById('undo-button').onclick = () => {
    hideUndo();
    restore();
  };
  timer = setTimeout(hideUndo, SHOW_MS);
}
