// 「図鑑」の画面。届いた順に左上から並べ、まだの枠は「？」だけにする。

import { PET_CHOICES, BOOK_PETS } from './config.js';
import { petIcon } from './pet-art.js';
import { mainSettings, bookEntries } from './rules.js';

const $ = (id) => document.getElementById(id);

function card(entry) {
  const item = document.createElement('li');
  if (!entry) {
    item.className = 'unknown';
    item.innerHTML = '<b>？</b><span>まだ</span>';
    return item;
  }
  const [year, month] = entry.month.split('-').map(Number);
  // ここに入れるのは、pet-art.js と config.js の決まった文字と、数字にした年月だけ
  item.innerHTML = `<svg class="pet" viewBox="-28 -20 156 128" aria-hidden="true">${petIcon(entry.petId)}</svg>`
    + `<b>${PET_CHOICES[entry.petId].name}</b><span>${year}年${month}月</span>`;
  return item;
}

export function renderBookView(data) {
  const collected = bookEntries(mainSettings(data).collected);
  const total = BOOK_PETS.length;
  $('book-count').textContent = `${collected.length} / ${total}`;
  $('book-list').replaceChildren(...Array.from({ length: total }, (_, i) => card(collected[i])));
  $('book-complete').hidden = collected.length < total;
}
