import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

// e2e/run.py 會在本機起一個臨時網站伺服器。Mac mini 上 8799 是正式評鑑站的埠，
// 預設埠不可是 8799，也不可是正式服務的其他埠；E2E_PORT 要能指定埠。
const root = path.join(import.meta.dirname, '..');
const runPy = fs.readFileSync(path.join(root, 'e2e/run.py'), 'utf8');
const PROD_PORTS = [8796, 8797, 8799, 8800, 8801, 8802, 8803, 8804];

function probe(env) {
  // 只 import 取埠，不啟動瀏覽器、不開伺服器
  const code = "import sys; sys.path.insert(0, 'e2e'); import run; print(run.PORT, run.BASE)";
  const r = spawnSync('python3', ['-c', code], {
    cwd: root, encoding: 'utf8', env: { PATH: process.env.PATH, HOME: process.env.HOME, ...env },
  });
  return r;
}

test('run.py 原始碼沒有寫死 8799', () => {
  assert.doesNotMatch(runPy, /^PORT\s*=\s*8799\b/m);
  assert.match(runPy, /E2E_PORT/);
});

test('run.py 沒設 E2E_PORT 時預設埠不是任何正式服務的埠', (t) => {
  const r = probe({});
  if (r.status !== 0) return t.skip('這台 python 沒有 playwright，略過 import 檢查');
  const [port, base] = r.stdout.trim().split(' ');
  assert.ok(!PROD_PORTS.includes(Number(port)), `預設埠 ${port} 是正式服務的埠`);
  assert.equal(base, `http://localhost:${port}/`);
});

test('E2E_PORT 可指定埠，BASE 跟著變', (t) => {
  const r = probe({ E2E_PORT: '9317' });
  if (r.status !== 0) return t.skip('這台 python 沒有 playwright，略過 import 檢查');
  assert.equal(r.stdout.trim(), '9317 http://localhost:9317/');
});
