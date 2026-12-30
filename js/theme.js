// 暗い画面と明るい画面の切り替え。
// これは記録ではなく「この端末の見え方」の好みなので、
// IndexedDB やバックアップには入れず、localStorage に覚えておく。

const KEY = 'daily-log-theme';
const BAR_COLORS = { dark: '#1f2433', light: '#fdfcf7' };

export function getTheme() {
  try {
    return localStorage.getItem(KEY) === 'dark' ? 'dark' : 'light';
  } catch {
    // 保存が禁止されている設定でも、アプリは使えるようにする
    return 'light';
  }
}

// 色そのものは style.css が data-theme を見て切り替える
export function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  // スマホの上部の帯の色もそろえる
  document.querySelector('meta[name="theme-color"]').content = BAR_COLORS[theme];
}

export function setTheme(theme) {
  applyTheme(theme);
  try {
    localStorage.setItem(KEY, theme);
  } catch (error) {
    console.error(error);
  }
}
