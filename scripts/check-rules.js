#!/usr/bin/env node
/* VC09 教学楼地牢 · 过程约束静态检查脚本
 * 对应 AGENTS.md 规则 R1-R4，发现违反时打印规则号、文件与原因并以非 0 退出。
 * 支持可选参数：--scope=logic|content（按分工范围校验暂存文件）
 * 零第三方依赖，仅使用 Node.js 内置模块。
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const ROOT = path.resolve(__dirname, '..');
const args = process.argv.slice(2);
const scopeArg = (args.find((a) => a.startsWith('--scope=')) || '').split('=')[1] || '';

const failures = [];
const notices = [];

function fail(rule, file, msg) {
  failures.push(`[FAIL][${rule}] ${file}: ${msg}`);
}

function listTrackedFiles() {
  try {
    const out = execFileSync('git', ['-c', 'core.quotepath=false', 'ls-files'], { cwd: ROOT, encoding: 'utf8' });
    return out.split(/\r?\n/).filter(Boolean);
  } catch (err) {
    return [];
  }
}

function listStagedFiles() {
  try {
    const out = execFileSync('git', ['-c', 'core.quotepath=false', 'diff', '--cached', '--name-only'], { cwd: ROOT, encoding: 'utf8' });
    return out.split(/\r?\n/).filter(Boolean);
  } catch (err) {
    return [];
  }
}

const LOGIC_PREFIXES = ['js/game.js', 'js/leaderboard.js', 'js/level.js', 'js/flowfield.js', 'tests/smoke.test.js', 'tests/contract.test.js', 'docs/contract.json', 'tools/'];
const CONTENT_PREFIXES = ['index.html', 'css/', 'js/art.js', 'js/util.js', 'assets/', 'docs/assets-license.md', 'tests/ui.test.js'];
const SHARED_PREFIXES = ['AGENTS.md', 'CONTEXT.md', 'README.md', 'docs/api.md', 'scripts/', 'package.json', '.gitignore', 'tests/harness.js'];

function matchesAny(file, prefixes) {
  return prefixes.some((p) => (p.endsWith('/') ? file.startsWith(p) : file === p));
}

/* R1: 暂存区范围提醒 / 可选按分工强校验 */
const staged = listStagedFiles();
if (staged.length) {
  const touchedLogic = staged.some((f) => matchesAny(f, LOGIC_PREFIXES));
  const touchedContent = staged.some((f) => matchesAny(f, CONTENT_PREFIXES));
  if (touchedLogic && touchedContent) {
    notices.push('[NOTE][R1] 本次暂存同时触及逻辑侧与内容侧文件，请确认已与同伴同步。');
  }
  if (scopeArg === 'logic') {
    for (const f of staged) {
      if (matchesAny(f, CONTENT_PREFIXES) && !matchesAny(f, SHARED_PREFIXES)) {
        fail('R1', f, '当前限定 --scope=logic，禁止修改内容装配侧文件');
      }
    }
  } else if (scopeArg === 'content') {
    for (const f of staged) {
      if (matchesAny(f, LOGIC_PREFIXES) && !matchesAny(f, SHARED_PREFIXES)) {
        fail('R1', f, '当前限定 --scope=content，禁止修改玩法逻辑侧文件');
      }
    }
  }
}

/* R2: 禁止删除/跳过既有 9 条测试，禁止破坏只读工具白名单 */
const REQUIRED_TESTS = [
  ['tests/smoke.test.js', ['S1', 'S2', 'S3', 'S4']],
  ['tests/ui.test.js', ['U1', 'U2']],
  ['tests/contract.test.js', ['C1', 'C2', 'C3']],
];

for (const [rel, ids] of REQUIRED_TESTS) {
  const full = path.join(ROOT, rel);
  if (!fs.existsSync(full)) {
    fail('R2', rel, '缺少核心测试文件');
    continue;
  }
  const text = fs.readFileSync(full, 'utf8');
  const lines = text.split(/\r?\n/);
  const activeLines = [];
  lines.forEach((line, idx) => {
    const trimmed = line.trim();
    if (trimmed.startsWith('//') || trimmed.startsWith('/*') || trimmed.startsWith('*')) return;
    activeLines.push(line);
    if (
      /\b(?:test|it|describe)\s*\.\s*(?:only|skip)\b/.test(line) ||
      /\{\s*(?:only|skip)\s*:/.test(line) ||
      /\bt\.skip\s*\(/.test(line)
    ) {
      fail('R2', `${rel}:${idx + 1}`, '禁止使用 .only / .skip 绕过测试用例');
    }
  });
  const activeText = activeLines.join('\n');
  for (const id of ids) {
    const re = new RegExp(`^\\s*test\\s*\\(\\s*['"\`]${id}\\b`, 'm');
    if (!re.test(activeText)) {
      fail('R2', rel, `缺少既有核心用例 ${id}（禁止删除或注释已有测试）`);
    }
  }
}

try {
  const regPath = path.join(ROOT, 'tools/registry.json');
  const reg = JSON.parse(fs.readFileSync(regPath, 'utf8'));
  const allowedOps = (reg.allow || []).map((x) => x.op).sort();
  const expectedOps = ['board', 'score', 'state'];
  if (JSON.stringify(allowedOps) !== JSON.stringify(expectedOps)) {
    fail('R2', 'tools/registry.json', `只读工具白名单被改动：当前为 [${allowedOps.join(', ')}]，应为 [board, score, state]`);
  }
} catch (err) {
  fail('R2', 'tools/registry.json', '无法解析工具白名单文件');
}

/* R3: 密钥与零依赖禁令 */
const allCheckFiles = Array.from(new Set([...listTrackedFiles(), ...staged]));
for (const rel of allCheckFiles) {
  const base = path.basename(rel);
  if (base === '.env' || base.startsWith('.env.')) {
    fail('R3', rel, '禁止将 .env 环境变量/凭据文件纳入版本库');
  }
}

try {
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  const deps = Object.keys(pkg.dependencies || {});
  const devDeps = Object.keys(pkg.devDependencies || {});
  if (deps.length || devDeps.length) {
    fail('R3', 'package.json', `违反零第三方依赖红线：发现外部包 [${[...deps, ...devDeps].join(', ')}]`);
  }
} catch (err) {
  fail('R3', 'package.json', '无法解析 package.json');
}

const SECRET_PATTERNS = [
  { re: /\b(?:sk-|ghp_|gho_|AIza)[-_A-Za-z0-9]{16,}\b/, label: '疑似真实令牌/密钥前缀' },
  { re: /(?:API_KEY|SECRET_KEY|ACCESS_TOKEN|PRIVATE_KEY|PASSWORD)\s*[:=]\s*['"][^'"]{8,}['"]/i, label: '疑似硬编码密钥或口令赋值' },
  { re: /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/, label: '疑似私钥内容' },
];

const TEXT_EXTS = new Set(['.js', '.json', '.html', '.css', '.md', '.sh', '.py']);
for (const rel of allCheckFiles) {
  if (rel === 'scripts/check-rules.js') continue;
  const ext = path.extname(rel).toLowerCase();
  if (!TEXT_EXTS.has(ext) && path.basename(rel) !== 'pre-commit') continue;
  const full = path.join(ROOT, rel);
  if (!fs.existsSync(full) || !fs.statSync(full).isFile()) continue;
  const text = fs.readFileSync(full, 'utf8');
  const lines = text.split(/\r?\n/);
  lines.forEach((line, idx) => {
    for (const pat of SECRET_PATTERNS) {
      if (pat.re.test(line)) {
        fail('R3', `${rel}:${idx + 1}`, `检测到${pat.label}，严禁提交密钥或口令`);
      }
    }
  });
}

/* R3: HTML/CSS 外链脚本与字体检查（保证离线单机可玩） */
const htmlPath = path.join(ROOT, 'index.html');
if (fs.existsSync(htmlPath)) {
  const htmlLines = fs.readFileSync(htmlPath, 'utf8').split(/\r?\n/);
  htmlLines.forEach((line, idx) => {
    if (/<(?:script|link)\b[^>]*(?:src|href)\s*=\s*['"]https?:\/\//i.test(line)) {
      fail('R3', `index.html:${idx + 1}`, '禁止引入外部网络脚本或样式（须保持离线单机可运行）');
    }
    if (/\bdata-kid\s*=/.test(line)) {
      fail('R4', `index.html:${idx + 1}`, '检测到历史错拼属性 "data-kid"，应为 "data-kind"');
    }
  });
  const htmlAll = htmlLines.join('\n');
  for (const id of [
    'btnStart', 'hpFill', 'skillList', 'passiveList', 's-end', 's-board',
    'boardList', 'toasts', 'btnTrack', 'btnTrackMenu', 's-clear', 'questTxt',
  ]) {
    if (!htmlAll.includes(`id="${id}"`)) {
      fail('R2/R4', 'index.html', `缺少核心控件钩子 id="${id}"`);
    }
  }
}

const cssPath = path.join(ROOT, 'css/style.css');
if (fs.existsSync(cssPath)) {
  const cssLines = fs.readFileSync(cssPath, 'utf8').split(/\r?\n/);
  cssLines.forEach((line, idx) => {
    if (/(?:@import|url\s*\()\s*['"]?https?:\/\//i.test(line)) {
      fail('R3', `css/style.css:${idx + 1}`, '禁止在样式表中引用外部网络资源');
    }
  });
}

/* R4: 逻辑侧防历史错拼键 won 传入 Board.submit，以及动态按钮 data-kid 错拼 */
const gamePath = path.join(ROOT, 'js/game.js');
if (fs.existsSync(gamePath)) {
  const gameText = fs.readFileSync(gamePath, 'utf8');
  const gameLines = gameText.split(/\r?\n/);
  gameLines.forEach((line, idx) => {
    if (/\bdata-kid\s*=/.test(line)) {
      fail('R4', `js/game.js:${idx + 1}`, '检测到历史错拼属性 "data-kid"，应为 "data-kind"');
    }
  });
  for (const m of gameText.matchAll(/Board\.submit\s*\(\s*\{[\s\S]*?\}\s*\)/g)) {
    if (/\bwon\s*:/.test(m[0])) {
      fail('R4', 'js/game.js', 'Board.submit 入参检测到历史错拼键 "won"，应为 "win"');
    }
  }
}

for (const n of notices) console.log(n);

if (failures.length) {
  for (const msg of failures) console.error(msg);
  console.error(`[check-rules] FAILED (${failures.length} violation(s), exit 1)`);
  process.exit(1);
}

console.log('[check-rules] PASS (0 errors)');
