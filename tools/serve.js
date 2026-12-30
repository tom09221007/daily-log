// PCで動作確認するための小さなサーバー。アプリ本体では使わない。
// 使い方：node tools/serve.js を実行して、ブラウザで http://localhost:8080/ を開く

import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
const PORT = 8080;

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.png': 'image/png',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
};

createServer(async (request, response) => {
  try {
    let path = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    if (path.endsWith('/')) path += 'index.html';

    const filePath = resolve(join(ROOT, path));
    // このフォルダの外や、.git などの隠しファイルは見せない
    if (!filePath.startsWith(ROOT + sep) || path.includes('/.')) {
      throw new Error('許可していない場所');
    }

    const body = await readFile(filePath);
    response.writeHead(200, { 'Content-Type': TYPES[extname(filePath)] || 'application/octet-stream' });
    response.end(body);
  } catch {
    response.writeHead(404);
    response.end('Not Found');
  }
}).listen(PORT, '127.0.0.1', () => {
  console.log(`http://localhost:${PORT}/`);
});
