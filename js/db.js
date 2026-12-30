// データの保存と読み出し（IndexedDB）。
// IndexedDB は「終わったら知らせる」形の古い書き方なので、
// ここで Promise に包み、ほかのファイルでは await だけで使えるようにする。

const DB_NAME = 'daily-log';
const DB_VERSION = 3;
const STORE_NAMES = [
  'todos', 'readings', 'workouts', 'learnings', 'settings', 'customItems', 'customRecords', 'links',
];

let dbPromise = null;

function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    // 初めて開くとき（と版を上げたとき）にだけ呼ばれる
    request.onupgradeneeded = () => {
      const db = request.result;
      for (const name of STORE_NAMES) {
        // 版を上げるときは、すでにある入れ物はそのままにする（中のデータを残すため）
        if (db.objectStoreNames.contains(name)) continue;
        const store = db.createObjectStore(name, { keyPath: 'id' });
        // 読書と運動は1日1件。同じ日の2件目は保存できないようにする
        if (name === 'readings' || name === 'workouts') {
          store.createIndex('date', 'date', { unique: true });
        }
        // 追加した項目も、1つの項目につき1日1件
        if (name === 'customRecords') {
          store.createIndex('itemDate', ['itemId', 'date'], { unique: true });
        }
      }
    };

    request.onsuccess = () => {
      const db = request.result;
      // 新しい版のアプリが開かれたら、古い画面は接続を閉じて道をゆずる
      db.onversionchange = () => db.close();
      resolve(db);
    };
    request.onerror = () => reject(request.error);
  });
}

function getDatabase() {
  if (dbPromise === null) {
    dbPromise = openDatabase().catch((error) => {
      // 失敗を覚えたままにせず、次の操作でもう一度開き直す
      dbPromise = null;
      throw error;
    });
  }
  return dbPromise;
}

// 1回の「ひとまとまりの操作」を行う。
// 途中で失敗すると、その中の変更は全部なかったことになる。
async function transaction(storeNames, mode, work) {
  const db = await getDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeNames, mode);
    let result;
    // 個々の命令ではなく、全体が書き終わった時点で成功にする
    tx.oncomplete = () => resolve(result);
    tx.onabort = () => reject(tx.error || new Error('保存を中止しました'));
    try {
      result = work(tx);
    } catch (error) {
      tx.abort();
      reject(error);
    }
  });
}

export async function loadAll() {
  const requests = {};
  await transaction(STORE_NAMES, 'readonly', (tx) => {
    for (const name of STORE_NAMES) {
      requests[name] = tx.objectStore(name).getAll();
    }
  });

  const data = {};
  for (const name of STORE_NAMES) {
    data[name] = requests[name].result;
  }
  return data;
}

export function save(storeName, item) {
  return transaction([storeName], 'readwrite', (tx) => {
    tx.objectStore(storeName).put(item);
  });
}

export function remove(storeName, id) {
  return transaction([storeName], 'readwrite', (tx) => {
    tx.objectStore(storeName).delete(id);
  });
}

// 復元用。消すのと入れるのを1つのまとまりにしているので、
// 途中で失敗しても元のデータが残る。
export function replaceAll(data) {
  return transaction(STORE_NAMES, 'readwrite', (tx) => {
    for (const name of STORE_NAMES) {
      const store = tx.objectStore(name);
      store.clear();
      for (const item of data[name]) {
        store.add(item);
      }
    }
  });
}

// 追加した項目を、その記録とリンクごと消す。途中で失敗すれば全部残る
export function removeCustomItem(itemId) {
  return transaction(['customItems', 'customRecords', 'links'], 'readwrite', (tx) => {
    tx.objectStore('customItems').delete(itemId);
    const links = tx.objectStore('links').getAll();
    links.onsuccess = () => {
      for (const link of links.result) {
        if (link.target === itemId) tx.objectStore('links').delete(link.id);
      }
    };
    const request = tx.objectStore('customRecords').getAll();
    request.onsuccess = () => {
      for (const record of request.result) {
        if (record.itemId === itemId) tx.objectStore('customRecords').delete(record.id);
      }
    };
  });
}
