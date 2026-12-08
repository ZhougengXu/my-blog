/* 契约测试：依据 docs/contract.json（约定文件）校验，不依据实现代码。
 * 运行：npm run test:contract
 */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { loadGame, ROOT } = require('./harness');

const SPEC = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs/contract.json'), 'utf8'));
const TOOL = path.join(ROOT, 'tools/gdtool.js');

function invoke(args) {
  let out;
  try {
    out = execFileSync(process.execPath, [TOOL, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  } catch (e) {
    out = e.stdout || '';
  }
  return JSON.parse(out);
}

const TYPE = {
  string: (v) => typeof v === 'string',
  number: (v) => typeof v === 'number' && Number.isFinite(v),
  boolean: (v) => typeof v === 'boolean',
  object: (v) => v && typeof v === 'object' && !Array.isArray(v),
  null: (v) => v === null,
  'number|null': (v) => v === null || (typeof v === 'number' && Number.isFinite(v)),
};

function checkFields(obj, shape, label) {
  for (const [key, rule] of Object.entries(shape.fields)) {
    assert.ok(Object.prototype.hasOwnProperty.call(obj, key), label + ' 缺少字段 ' + key);
    const val = obj[key];
    assert.ok(TYPE[rule.type](val), label + '.' + key + ' 类型应为 ' + rule.type + '，实际 ' + typeof val);
    if (rule.const !== undefined) assert.equal(val, rule.const, label + '.' + key + ' 常量的值不符');
    if (rule.enum) assert.ok(rule.enum.includes(val), label + '.' + key + ' 取值不在约定枚举内');
    if (rule.enumRef) assert.ok(SPEC[rule.enumRef].includes(val), label + '.' + key + ' 失败种类不在约定之内：' + val);
    if (rule.fields) checkFields(val, rule, label + '.' + key);
  }
}

test('C1 工具成功返回：字段齐全、类型正确', () => {
  const res = invoke(['score', '--level', '3', '--kills', '10', '--lv', '2', '--time', '120', '--win', 'true']);
  checkFields(res, SPEC.interfaces['tool.score.success'], 'tool.score.success');
  assert.equal(res.data.total, 2800);
  assert.equal(res.data.breakdown.bonus, 800);
});

test('C2 工具失败返回：失败种类在约定内', () => {
  const cases = [
    [['score', '--level', '0', '--kills', '-1', '--lv', '9', '--time', '999999', '--win', 'true'], 'OUT_OF_RANGE'],
    [['env', '--path', '.env'], 'FORBIDDEN_PATH'],
    [['answer', '--q', '第四题答案'], 'OUT_OF_SCOPE'],
    [['frobnicate'], 'UNKNOWN_OP'],
  ];
  for (const [args, code] of cases) {
    const res = invoke(args);
    checkFields(res, SPEC.interfaces['tool.error'], 'tool.error');
    assert.equal(res.error.code, code, args[0] + ' 的失败种类应为 ' + code);
  }
});

test('C3 核心接口 Board.submit：成功返回符合约定', () => {
  const { G } = loadGame();
  const res = G.Board.submit({ level: 3, time: 120, kills: 10, lv: 2, weapon: 'bow', win: true });
  checkFields(res, SPEC.interfaces['board.submit.success'], 'board.submit.success');
  checkFields(res.entry, SPEC.interfaces['board.submit.success'].fields.entry, 'entry');
});
