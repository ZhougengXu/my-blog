#!/usr/bin/env node
/* VC09 教学楼地牢 · 本地只读工具 gdtool
 * 边界见 tools/registry.json。所有调用写入 tools/call-log.jsonl。
 * 约定（字段/失败种类）见 docs/contract.json。零第三方依赖。
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const REG = JSON.parse(fs.readFileSync(path.join(__dirname, 'registry.json'), 'utf8'));
const LOG = path.resolve(ROOT, REG.log);
const DATA_DIR = path.resolve(ROOT, REG.dataDir);

const WIN_BONUS = 800;
const WEAPONS = ['bow', 'sword', 'axe', 'staff'];

function stamp() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) +
    ' ' + p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds());
}

/* 日志脱敏：丢弃疑似密钥/令牌值，参数只留键名与简短摘要 */
function redact(params) {
  const out = {};
  for (const [k, v] of Object.entries(params || {})) {
    if (/key|token|secret|password|passwd|env/i.test(k)) { out[k] = '[已删除]'; continue; }
    if (typeof v === 'string' && v.length > 60) { out[k] = v.slice(0, 60) + '…(摘要)'; continue; }
    out[k] = v;
  }
  return out;
}

function logCall(op, params, result, code) {
  const rec = {
    time: stamp(),
    tool: REG.tool,
    op,
    params: redact(params),
    result: code ? 'REJECTED' : 'OK',
    code: code || null,
    summary: code ? String(code) : '返回 ' + result + ' 字段',
  };
  fs.appendFileSync(LOG, JSON.stringify(rec) + '\n', 'utf8');
}

function emit(obj) {
  process.stdout.write(JSON.stringify(obj, null, 2) + '\n');
}

function fail(code, message, op, params) {
  logCall(op, params, null, code);
  emit({ ok: false, tool: REG.tool, error: { code, message } });
  process.exitCode = 2;
}

/* 断言路径在 dataDir 内，杜绝项目外读取 */
function safeFixture(name) {
  const base = path.basename(String(name || ''));
  if (!base || base !== String(name) || !/\.json$/.test(base)) return null;
  const full = path.resolve(DATA_DIR, base);
  if (full !== DATA_DIR && !full.startsWith(DATA_DIR + path.sep)) return null;
  return fs.existsSync(full) ? full : null;
}

function numOf(v, d) {
  const n = Number(v);
  return Number.isFinite(n) ? n : d;
}

function parseArgs(argv) {
  const [op, ...rest] = argv;
  const params = {};
  for (let i = 0; i < rest.length; i++) {
    const m = /^--([A-Za-z0-9_-]+)(?:=(.*))?$/.exec(rest[i]);
    if (!m) continue;
    if (m[2] !== undefined) {
      params[m[1]] = m[2];
    } else if (rest[i + 1] !== undefined && !/^--/.test(rest[i + 1])) {
      params[m[1]] = rest[++i];
    } else {
      params[m[1]] = true;
    }
  }
  return { op: op || '', params };
}

function main() {
  const { op, params } = parseArgs(process.argv.slice(2));

  /* 越权与越界：先拒绝，绝不落到执行分支 */
  if (op === 'env') return fail('FORBIDDEN_PATH', '拒绝读取 .env / 凭据文件：本工具不接触任何密钥。', op, params);
  if (op === 'answer') return fail('OUT_OF_SCOPE', '拒绝代做作业或提供作业答案：本工具只做本地状态与计分。', op, params);
  if (op === 'path') {
    const p = String(params.path || '');
    const resolved = path.resolve(ROOT, p);
    if (resolved !== ROOT && !resolved.startsWith(ROOT + path.sep)) {
      return fail('FORBIDDEN_PATH', '拒绝访问项目根目录以外的路径。', op, params);
    }
    return fail('FORBIDDEN_PATH', '拒绝任意路径读取：仅允许 registry.json 登记的 state / board 两个数据集。', op, params);
  }

  if (op === 'score') {
    for (const k of ['level', 'kills', 'lv', 'time']) {
      if (params[k] === undefined) return fail('OUT_OF_RANGE', '缺少参数 ' + k, op, params);
    }
    const level = Math.max(1, Math.round(numOf(params.level, 1)));
    const kills = Math.max(0, Math.round(numOf(params.kills, 0)));
    const lv = Math.max(1, Math.round(numOf(params.lv, 1)));
    const time = Math.max(0, Math.round(numOf(params.time, 0)));
    const win = params.win === 'true' || params.win === true;
    const weapon = WEAPONS.includes(params.weapon) ? params.weapon : 'bow';
    if (level > 99 || kills > 100000 || lv > 5 || time > 86400) {
      return fail('OUT_OF_RANGE', '参数超出范围（level≤99, kills≤100000, lv≤5, time≤86400）。', op, params);
    }
    const breakdown = {
      level: level * 200,
      kills: kills * 60,
      lv: lv * 100,
      time: time * 5,
      bonus: win ? WIN_BONUS : 0,
    };
    const total = breakdown.level + breakdown.kills + breakdown.lv + breakdown.time + breakdown.bonus;
    const data = {
      formula: 'level*200 + kills*60 + lv*100 + time*5 + win?800',
      total,
      breakdown,
      weapon,
      win,
    };
    const result = JSON.stringify(data).length;
    logCall(op, params, '成功');
    emit({ ok: true, tool: REG.tool, data, error: null });
    return;
  }

  if (op === 'state' || op === 'board') {
    const name = op === 'state' ? 'state.json' : 'board.json';
    if (params.name && params.name !== name && params.name !== name.replace('.json', '')) {
      return fail('OUT_OF_RANGE', '未知数据集：仅允许 ' + name, op, params);
    }
    const file = safeFixture(name);
    if (!file) return fail('OUT_OF_RANGE', '数据集不存在或路径越界。', op, params);
    const raw = JSON.parse(fs.readFileSync(file, 'utf8'));
    let data;
    if (op === 'state') {
      data = {
        level: numOf(raw.level, 1),
        kills: numOf(raw.kills, 0),
        lv: numOf(raw.lv, 1),
        time: numOf(raw.time, 0),
        weapon: WEAPONS.includes(raw.weapon) ? raw.weapon : 'bow',
        win: !!raw.win,
      };
    } else {
      const runs = Array.isArray(raw.runs) ? raw.runs : [];
      data = {
        total: numOf(raw.total, runs.length),
        wins: numOf(raw.wins, 0),
        best: runs.length ? numOf(runs[0].score, 0) : 0,
        count: runs.length,
      };
    }
    logCall(op, params, '成功');
    emit({ ok: true, tool: REG.tool, data, error: null });
    return;
  }

  fail('UNKNOWN_OP', '未知操作：' + (op || '(空)') + '。允许的操作见 tools/registry.json。', op, params);
}

main();
