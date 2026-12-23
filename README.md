# VC09 教学楼地牢 · 午夜突围

俯视角像素地牢闯关小游戏，原生 HTML5 + JavaScript 实现，单机离线运行、零第三方依赖。

## 启动说明（安装、配置、启动、停止）

1. **安装**：准备桌面版 Chrome 或 Edge 浏览器即可游玩（推荐视口 1280×720、缩放 100%；Safari/Firefox 非基准环境）；如需运行自动化测试与质量门禁，需安装 Node.js 18 及以上版本（仅用内置 `node:test`），**无需执行 `npm install`**（零第三方依赖）；如需本地静态服务，需 Python 3。
2. **配置**：解压离线包后，请务必进入内层包含 `package.json` 与 `index.html` 的 `游戏开发` 子目录再执行命令。纯单机离线网页游戏，**无必需密钥、Token 或环境变量**，无需新建 `.env` 或配置文件。
3. **启动**：
   - 方式一（直接打开）：用桌面 Chrome 或 Edge 直接打开 `游戏开发/index.html` 即可开始游玩。
   - 方式二（本地静态服务，推荐用于校验音频与跨机环境）：在 `游戏开发` 目录执行 `python -m http.server 8080 --bind 127.0.0.1`（Windows 若命中应用商店别名或不可用，改用 `python3 -m http.server 8080 --bind 127.0.0.1`），随后用 Chrome/Edge 访问 `http://127.0.0.1:8080/index.html`（页面已内联空图标，无 `/favicon.ico` 404 报错）。
   - 运行测试与门禁（可选）：在 `游戏开发` 目录执行 `npm test` 或 `npm run gate`。
4. **停止**：方式一直接关闭浏览器标签页；方式二关闭浏览器标签页后，在终端按 `Ctrl + C` 停止本地静态服务并释放 8080 端口。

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
