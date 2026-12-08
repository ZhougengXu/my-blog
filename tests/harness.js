/* 测试夹具：在 Node 里用沙箱加载本组前端模块，模拟 localStorage/document。 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');

function makeLocalStorage(initial) {
  const store = new Map(Object.entries(initial || {}));
  return {
    getItem: (k) => (store.has(String(k)) ? store.get(String(k)) : null),
    setItem: (k, v) => store.set(String(k), String(v)),
    removeItem: (k) => store.delete(String(k)),
    clear: () => store.clear(),
    _store: store,
  };
}

function loadGame(storageInit) {
  const warnings = [];
  const errors = [];
  const localStorage = makeLocalStorage(storageInit);
  const elStub = () => ({
    className: '', textContent: '', innerHTML: '', style: {},
    appendChild() {}, addEventListener() {}, classList: { add() {}, remove() {}, toggle() {} },
  });
  const sandbox = {
    console: {
      warn: (...a) => warnings.push(a.join(' ')),
      error: (...a) => errors.push(a.join(' ')),
      log() {},
    },
    localStorage,
    document: { createElement: elStub, querySelectorAll: () => [], getElementById: elStub },
    Date, Math, JSON, Number, String, Boolean, Array, Object, parseInt, isNaN,
    setTimeout, clearTimeout,
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  for (const f of ['js/util.js', 'js/leaderboard.js']) {
    const code = fs.readFileSync(path.join(ROOT, f), 'utf8');
    vm.runInContext(code, sandbox, { filename: f });
  }
  return { G: sandbox.G, localStorage, warnings, errors };
}

module.exports = { loadGame, ROOT };
