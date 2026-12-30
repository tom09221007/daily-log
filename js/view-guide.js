// 最初の説明を、自動で出すかどうか。

// 「見た」という印。データではないので、バックアップには入れない
const SEEN_KEY = 'daily-log-guide-seen';

// まだ何も記録していない人にだけ、自動で出す
export function shouldShowGuide(data) {
  if (localStorage.getItem(SEEN_KEY)) return false;
  const lists = [data.todos, data.readings, data.workouts, data.learnings, data.customItems];
  return lists.every((list) => list.length === 0);
}

export function markGuideSeen() {
  localStorage.setItem(SEEN_KEY, '1');
}
