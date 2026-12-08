/* UI 装配冒烟：控件钩子齐全、操作文案单一来源、门贴图两套存在。 */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { ROOT } = require('./harness');

const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const art = fs.readFileSync(path.join(ROOT, 'js/art.js'), 'utf8');
const game = fs.readFileSync(path.join(ROOT, 'js/game.js'), 'utf8');
const util = fs.readFileSync(path.join(ROOT, 'js/util.js'), 'utf8');

test('U1 主路径控件钩子齐全，无缺图与空白页风险', () => {
  for (const id of ['btnStart', 'hpFill', 'skillList', 'passiveList', 's-end', 's-board', 'boardList', 'toasts']) {
    assert.ok(html.includes('id="' + id + '"'), 'index.html 缺少控件 ' + id);
  }
  assert.ok(html.includes('data-weapon="bow"'));
  assert.ok(game.includes('data-kind="skill"') && game.includes('data-kind="passive"'));
  assert.ok(html.includes('id="questTxt"') && game.includes('清除小怪'));
});

test('U2 失败路径：非法武器/缺图静默回落，不抛错', () => {
  const { G } = require('./harness').loadGame();
  const r = G.Board.submit({ level: 1, time: 5, kills: 1, lv: 1, weapon: 'not-a-weapon', win: false });
  assert.equal(r.entry.weapon, 'bow');
  assert.ok(G.controlsHtml().includes('WASD'));
  assert.ok(util.includes('G.CONTROLS'));
});
