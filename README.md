# VC09 教学楼地牢 · 午夜突围

俯视角像素地牢闯关小游戏，原生 HTML5 + JavaScript 实现，单机离线运行、零第三方依赖。

## 快速启动

1. 请先完整解压项目目录，再使用桌面 Chrome（推荐最新版）打开根目录 `index.html` 即可开始游玩（无需构建或后端服务；Safari/Firefox 非基准环境）。
2. 如需通过本地静态服务体验，可在项目根目录运行任意静态服务器后访问 `index.html`。
3. 操作方式：`WASD` 移动、鼠标瞄准、左键攻击、`空格` 冲刺、`Q`/`E` 技能、`P`/`Esc` 暂停、`M` 静音、`B` 切歌、`N` 开关小地图。

## 过程约束与质量门禁（Harness）

- 团队协作与助手规则见根目录 `AGENTS.md`（对成员与编程助手同时生效）。
- 完整项目上下文见 `CONTEXT.md`，接口与数据契约见 `docs/contract.json` 与 `docs/api.md`，素材来源见 `docs/assets-license.md`。

### 1. 安装提交前钩子（首次克隆后必做）

由于 `.git/hooks/` 不纳入版本库，本组将提交前钩子放在 `scripts/hooks/pre-commit`。克隆仓库后在项目根目录执行：

```sh
npm run hooks:install
```

等价于手动执行：

```sh
git config core.hooksPath scripts/hooks
chmod +x scripts/hooks/pre-commit
```

安装后，每次执行 `git commit` 时会自动运行规则静态检查 `scripts/check-rules.js` 与完整质量门禁 `npm run gate`，发现违反规则或测试失败时以非 `0` 状态码中断提交。

### 2. 一键运行质量门禁

```sh
npm run gate
```

门禁按顺序串联五项检查（均零依赖）：
1. `check-rules`：静态检查密钥/凭据特征、零第三方依赖与无外链、既有测试防删除与防 `.skip`/`.only`、核心 UI 钩子与历史错拼。
2. `syntax`：使用 `node --check` 校验全部 JS 脚本语法。
3. `smoke`：运行 `npm run test:smoke`（逻辑冒烟与 UI 装配测试）。
4. `contract`：运行 `npm run test:contract`（基于 `docs/contract.json` 的契约测试）。
5. `tool-check`：验证本地只读工具 `tools/gdtool.js` 的合法调用与越权拒绝。

### 3. 单独运行子检查

- 仅跑规则检查：`npm run check:rules`（支持 `--scope=logic` 或 `--scope=content` 校验分工范围）
- 仅跑全部测试：`npm test`
- 仅跑只读工具：`node tools/gdtool.js score --level 3 --kills 10 --lv 2 --time 120 --win true`
