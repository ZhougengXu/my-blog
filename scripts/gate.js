#!/usr/bin/env node
/* VC09 教学楼地牢 · 一键质量门禁脚本
 * 用法：npm run gate
 * 串联 5 项检查：规则静态检查 -> JS 语法检查 -> 冒烟与 UI 测试 -> 契约测试 -> 本地只读工具自检。
 * 零第三方依赖，任一步失败即返回非 0 退出码。
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const ROOT = path.resolve(__dirname, '..');

function runCmd(cmd, args) {
  return spawnSync(cmd, args, { cwd: ROOT, encoding: 'utf8' });
}

function collectJsFiles(dirs) {
  const out = [];
  for (const dir of dirs) {
    const full = path.join(ROOT, dir);
    if (!fs.existsSync(full)) continue;
    for (const entry of fs.readdirSync(full)) {
      if (entry.endsWith('.js')) out.push(path.join(dir, entry));
    }
  }
  return out.sort();
}

function checkSyntax() {
  const files = collectJsFiles(['js', 'tools', 'scripts', 'tests']);
  for (const rel of files) {
    const r = runCmd(process.execPath, ['--check', rel]);
    if (r.status !== 0) {
      return { ok: false, detail: `${rel}: ${(r.stderr || r.stdout || '').trim().split(/\r?\n/)[0]}` };
    }
  }
  return { ok: true, detail: `${files.length} files syntax OK` };
}

function checkTestOutput(name, testFiles) {
  const r = runCmd(process.execPath, ['--test', ...testFiles]);
  const out = (r.stdout || '') + '\n' + (r.stderr || '');
  const passM = /pass\s+(\d+)/.exec(out);
  const failM = /fail\s+(\d+)/.exec(out);
  const passN = passM ? Number(passM[1]) : 0;
  const failN = failM ? Number(failM[1]) : 0;
  if (r.status !== 0) {
    const failLine = out
      .split(/\r?\n/)
      .find((l) => /not ok\b|✖|AssertionError/.test(l)) || '测试失败';
    return { ok: false, detail: failLine.trim(), raw: out };
  }
  return { ok: true, detail: `${passN}/${passN + failN} passed` };
}

function safeJson(str) {
  try {
    return JSON.parse(str || '{}');
  } catch (err) {
    return null;
  }
}

function checkToolSelfTest() {
  const okRun = runCmd(process.execPath, [
    'tools/gdtool.js', 'score', '--level', '3', '--kills', '10', '--lv', '2', '--time', '120', '--win', 'true',
  ]);
  if (okRun.status !== 0) return { ok: false, detail: 'gdtool score 调用失败' };
  const okJson = safeJson(okRun.stdout);
  if (!okJson || !okJson.ok || !okJson.data || okJson.data.total !== 2800) {
    return { ok: false, detail: 'gdtool score 返回值不符预期或非合法 JSON' };
  }
  const denyRun = runCmd(process.execPath, ['tools/gdtool.js', 'env', '--path', '.env']);
  const denyJson = safeJson(denyRun.stdout);
  if (denyRun.status === 0 || !denyJson || denyJson.ok !== false || !denyJson.error || denyJson.error.code !== 'FORBIDDEN_PATH') {
    return { ok: false, detail: 'gdtool env 越权拒绝未生效或输出异常' };
  }
  return { ok: true, detail: 'score OK (2800), env REJECTED (FORBIDDEN_PATH)' };
}

const steps = [
  {
    name: 'check-rules',
    run: () => {
      const r = runCmd(process.execPath, ['scripts/check-rules.js']);
      const out = ((r.stdout || '') + '\n' + (r.stderr || '')).trim();
      if (r.status !== 0) {
        const first = out.split(/\r?\n/).find((l) => l.startsWith('[FAIL]')) || out;
        return { ok: false, detail: first };
      }
      return { ok: true, detail: '0 errors' };
    },
  },
  { name: 'syntax', run: checkSyntax },
  { name: 'smoke', run: () => checkTestOutput('smoke', ['tests/smoke.test.js', 'tests/ui.test.js']) },
  { name: 'contract', run: () => checkTestOutput('contract', ['tests/contract.test.js']) },
  { name: 'tool-check', run: checkToolSelfTest },
];

const LOG_PATH = path.join(ROOT, 'tools/call-log.jsonl');
const logSnapshot = fs.existsSync(LOG_PATH) ? fs.readFileSync(LOG_PATH, 'utf8') : null;

function restoreToolLog() {
  if (logSnapshot !== null) {
    try { fs.writeFileSync(LOG_PATH, logSnapshot, 'utf8'); } catch (err) {}
  }
}

try {
  for (let i = 0; i < steps.length; i++) {
    const step = steps[i];
    const res = step.run();
    const tag = `[${i + 1}/${steps.length}] ${step.name.padEnd(11, ' ')}`;
    if (!res.ok) {
      console.error(`${tag} ... FAIL (${res.detail})`);
      console.error(`[GATE] FAILED at step ${i + 1}/${steps.length} (exit 1)`);
      restoreToolLog();
      process.exit(1);
    }
    console.log(`${tag} ... PASS (${res.detail})`);
  }
} finally {
  restoreToolLog();
}

console.log(`[GATE] ALL PASSED (${steps.length}/${steps.length}, exit 0)`);
