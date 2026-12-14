# AGENTS.md · VC09 教学楼地牢 过程约束与质量门禁（Harness）

> 适用对象：本组所有成员（郑润钿、周耿旭）及编程助手（CodeBuddy 等）。
> 生效方式：本文件随仓库同步，关键条款由 `scripts/check-rules.js`、`scripts/gate.js` 与 `scripts/hooks/pre-commit` 自动把关。

## R1 允许改动的目录与模块（分工边界）

- **玩法逻辑侧（郑润钿）**：`js/game.js`、`js/leaderboard.js`、`js/level.js`、`js/flowfield.js`、`tests/smoke.test.js`、`tests/contract.test.js`、`docs/contract.json`、`tools/`。
- **内容装配侧（周耿旭）**：`index.html`、`css/style.css`、`js/art.js`、`js/util.js`、`assets/`、`docs/assets-license.md`、`tests/ui.test.js`。
- **共享文档与门禁**：`AGENTS.md`、`CONTEXT.md`、`docs/api.md`、`README.md`、`scripts/`、`package.json`。
- **单次任务边界**：每次只改任务声明的文件列表；跨分工改动须先在提交说明注明并经同伴确认。

## R2 禁止改动项

1. **禁止删除或放宽既有测试**：`tests/` 下既有 9 条核心用例（`S1`–`S4`、`U1`–`U2`、`C1`–`C3`）只允许补充，禁止删除、注释或使用 `.skip` / `.only` 跳过。
2. **禁止破坏工具白名单**：`tools/registry.json` 只允许只读操作 `score`、`state`、`board`；禁止给 `tools/gdtool.js` 添加联网、写盘或读 `.env`/项目外路径的能力。
3. **禁止改松门禁**：禁止通过删减 `scripts/gate.js` 或 `scripts/check-rules.js` 检查项来「强行过检」；确属门禁本身缺陷时，必须单独提交修复并写明原因。
4. **禁止静默改契约与钩子**：未先同步 `docs/contract.json` / `docs/api.md` 前，禁止修改 `Board.submit` 入参/返回字段或擅改 `index.html` 中 11 个核心控件 `id` 及 `data-weapon`、`data-gender`、`data-kind` 钩子。
5. **禁止删除本地历史快照**：保留本地 `游戏开发1.0.zip`～`游戏开发4.0.zip` 等老版本归档（已由 `.gitignore` 忽略，不提交入库）。

## R3 密钥与依赖禁令

1. **凭据与隐私红线**：严禁向仓库提交 `.env` / `.env.*`、硬编码密钥/令牌（如 `API_KEY`、`SECRET`、`TOKEN`、`PASSWORD`）或个人实名信息（姓名、学号、手机号）。
2. **零第三方依赖红线**：本游戏为单机离线 HTML5，禁止在 `package.json` 的 `dependencies` / `devDependencies` 引入外部包；测试与脚本仅使用 Node.js 内置模块；禁止在 `index.html` / `css/style.css` 引入外部网络脚本、CDN 或外链字体。

## R4 契约与防静默错漏规则

1. `Board.submit` 必须保留空/非法入参入口校验与字段对齐，严禁传入 `won` 等历史错拼键（对应报告 04 故障 `e5b83a1` 与报告 05 空入参白屏 `d4e3613`）。
2. 商店按钮属性必须为 `data-kind`，严禁出现 `data-kid` 等拼错（对应报告 04 故障 `7c1a9f3`）。
3. 操作提示文案须由 `js/util.js` 的 `G.CONTROLS` 统一维护，开始界面与 HUD 保持一致。

## R5 一次改动如何算通过

1. 运行 `npm run gate` 且全部 5 项检查通过（退出码 `0`）。
2. 在桌面 Chrome 打开 `index.html`，实测受影响路径无报错、无缺图、1280×720 与 1024×768 视口无溢出。
3. 严禁使用 `git commit --no-verify` 绕过提交前钩子。
4. 交给助手修改后，必须亲自通读 `git diff` 核对文件范围与关键逻辑。
