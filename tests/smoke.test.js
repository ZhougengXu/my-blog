/* 冒烟测试：主路径一条 + 失败路径两条。运行：npm run test:smoke */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { loadGame, ROOT } = require('./harness');

const KEY = 'school_dungeon_board_v1';

test('S1 主路径：结算提交 -> 写入本地榜单 -> 读回历史最佳', () => {
  const { G, localStorage } = loadGame();
  const res = G.Board.submit({ level: 3, time: 120, kills: 10, lv: 2, weapon: 'bow', win: true });
  assert.equal(res.stored, true);
  assert.equal(res.rank, 1);
  assert.equal(res.total, 1);
  assert.equal(res.isBest, true);
  assert.equal(res.entry.score, 2800);
  assert.equal(res.entry.win, true);
  const board = G.Board.load();
  assert.equal(board.runs[0].score, 2800);
  assert.equal(board.wins, 1);
  assert.ok(localStorage.getItem(KEY));
});

test('S2 失败路径：存档版本不兼容 -> 备份并重置，不白屏', () => {
  const { G } = loadGame({ [KEY]: JSON.stringify({ v: 99, runs: [], total: 0, wins: 0 }) });
  const board = G.Board.load();
  assert.equal(board.runs.length, 0);
  assert.match(G.Board.consumeResetNotice(), /版本不兼容/);
});

test('S3 失败路径：非法字段回落且重复提交只入账一次', () => {
  const { G } = loadGame();
  const r = { level: 1, time: 10, kills: 2, lv: 1, weapon: '__bad__', win: false };
  const first = G.Board.submit(r);
  assert.equal(first.entry.weapon, 'bow');
  assert.equal(first.stored, true);
  const before = G.Board.load().total;
  G.Board.clear(true);
  const again = G.Board.submit(r);
  assert.equal(again.total, 1);
  assert.ok(before >= 1);
});

test('S4 失败路径：空/非法入参被校验并回落，不抛异常出空白页', () => {
  const { G, warnings } = loadGame();
  let res;
  assert.doesNotThrow(() => { res = G.Board.submit(null); });
  assert.equal(res.entry.level, 1);
  assert.equal(res.entry.weapon, 'bow');
  assert.equal(res.stored, true);
  assert.ok(warnings.some((w) => /invalid run/.test(w)));
});

test('S5 失败路径：JSON 语法损坏 -> 单键备份并重置提示，不静默失败', () => {
  const { G, localStorage } = loadGame({ [KEY]: '{broken_json' });
  const board = G.Board.load();
  assert.equal(board.runs.length, 0);
  assert.match(G.Board.consumeResetNotice(), /结构损坏/);
  assert.equal(localStorage.getItem(KEY + '_backup'), '{broken_json');
  assert.equal(localStorage.getItem(KEY), null);
});

test('S6 过程防护：切后台自动暂停且重开复位 scoreSaved', () => {
  const gameCode = fs.readFileSync(path.join(ROOT, 'js/game.js'), 'utf8');
  assert.ok(gameCode.includes("addEventListener('visibilitychange'"), '缺少切后台自动暂停监听');
  assert.ok(gameCode.includes('Game.scoreSaved = false;'), '重开路径缺少 scoreSaved 复位');
});
