# CONTEXT.md · VC09 教学楼地牢（项目上下文）

> 更新日期：2026-12-15
> 用途：新开对话时只需让助手读本文件，即可判断项目做到哪一步、边界在哪里。
> 维护人：郑润钿（逻辑与联络）、周耿旭（内容与装配）。

## 一、目标

- 课题 VC09「俯视角像素地牢闯关游戏（教学楼地牢）」，双人组，桌面 Chrome 单机离线可玩。
- 核心玩法：选武器进入五层教学楼，逐房清怪、进商店用金币买技能与被动、击败每层 Boss，通关或阵亡后结算，成绩写入本地排行榜。
- 交付形态：网页 HTML5，直接打开 `index.html`，无服务端、无联网、无账号。
- 第 5 周（实验 5）目标：补自动化测试与外部能力接入——冒烟测试、工具边界与调用记录、契约测试、可交接的项目上下文文档。
- 「外部能力」专指把本组已有能力包装成本地只读工具，不接远程服务、API 或第三方账号；工具不联网，源码即 `tools/gdtool.js`。

## 二、现状

- 主路径已打通：开始界面 → 选武器 → 战斗（移动/射击/冲刺/技能）→ 清怪进商店 → 下一层 → Boss → 结算 → 本地排行榜；另有暂停、重开、返回主菜单。
- 技术栈：原生 HTML5 + JavaScript，无构建步骤。核心文件：`index.html`、`css/style.css`、`js/util.js`（工具/输入/音效）、`js/art.js`（角色美术与精灵表）、`js/level.js`（关卡生成与贴图）、`js/flowfield.js`（寻路）、`js/leaderboard.js`（成绩与榜单）、`js/game.js`（主逻辑）。
- 持久化：仅 `localStorage` 键 `school_dungeon_board_v1`；有版本/结构校验、备份与 `stored=false` 失败返回；同一局由 `scoreSaved` 防重复入账。
- 测试、工具与门禁：`tests/`（Node 内置 `node:test`，零第三方依赖）、`tools/gdtool.js`、`tools/registry.json`、`tools/call-log.jsonl`、`docs/contract.json`、`docs/api.md`、`docs/assets-license.md`、`AGENTS.md`、`README.md`、`scripts/check-rules.js`、`scripts/gate.js`、`scripts/hooks/pre-commit`；`package.json` 提供 `npm test`、`npm run test:smoke`、`npm run test:contract`、`npm run check:rules`、`npm run gate`、`npm run hooks:install`。
- 已验证：12 条测试全通过（冒烟 S1–S6 共 6 条、UI 装配 U1–U3 共 3 条、契约 C1–C3 共 3 条），质量门禁 `npm run gate` 5/5 全绿。工具实际用 4 类失败：OUT_OF_RANGE、FORBIDDEN_PATH、OUT_OF_SCOPE、UNKNOWN_OP；`docs/contract.json` 的 `failureKinds` 共 7 类，另含 STORAGE_UNAVAILABLE、VERSION_MISMATCH、INVALID_INPUT。
- 音乐与音效：5 首本地 BGM（`assets/bgm-1..5.m4a`，`G.BGM_TRACKS` 随关卡切换，`btnTrack`/`btnTrackMenu`/`B` 循环选曲，静音同步）；15 个本地 wav（`assets/sfx/*.wav`，`G.SFX_FILES` 登记，`Sfx.initSfx()` 为每个事件备 3 个 `Audio`，缺失回退合成音）。
- 美术素材：`assets/art/` 下 6 种小怪、5 个 Boss（各 6 帧）、5 套主题瓦片、12 件家具与 6 种石墩、4 把武器（32×32，握持点 (10,16)）；`js/art.js`/`js/level.js` 优先用图，失败回退程序化绘制，图片就绪后重烘焙地图。
- 男女主角：`#genderPick` 的 `data-gender` 切换，`A.setHeroGender()` 换表，仅改外观与档案文案；`assets/hero.png`、`assets/hero-female.png` 均 832×1344（13×21 格，每格 64），女图缺失回退男角色。女图由 `assets/art/build-hero.py` 从 `assets/art/source/hero-female-raw.png` 生成（零依赖、可复现）；眼睛按游戏 23 像素采样网格重画为 4 像素宽像素眼（左 28–31 列、右 34–37 列；33 行睫毛，34–36 行依次为眼白+青虹膜 `#57cee4`、眼白+瞳孔、眼白+虹膜），游戏内稳定为「青-肤色-青」两点，44 像素立绘可见眼白、虹膜、瞳孔的层次。
- 未完成：Safari/Firefox 真机未测（本机 Firefox 未装、Safari 远程自动化未开），已做静态审查并补 `-webkit-backdrop-filter`、`webkitAudioContext` 回退；不阻塞主路径。

## 三、约定

- 计分：`关卡×200 + 击杀×60 + 等级×100 + 存活秒×5 + 通关奖励800`，降序保留前 20 条。
- 接口：`Board.submit(run)` 返回 `{entry, rank, total, isBest, stored}`；字段类型与失败种类以 `docs/contract.json` 为准。
- 工具：允许只读 `score` / `state` / `board`；拒绝 `.env`、项目外路径、索要作业答案；每次调用写 `tools/call-log.jsonl`，密钥与令牌一律删去。
- 协作：Git 主线 `main`，先拉取、再提交、后推送；改动前读 `docs/api.md` 与 `CONTEXT.md`，改完跑 `npm test`。
- 用户可见提示统一由 `G.CONTROLS` 与 `js/game.js` 的 toast 文案维护，避免两处不一。

## 四、不做

- 不做联网对战、在线排行榜、账号体系与服务端（课程边界：单机离线）。
- 不做内购、支付、开箱等商业化功能。
- 不做外挂式修改与不可复现的破坏平衡功能。
- 不做多职业连招、手柄支持、多语言（非主路径，收束范围）。
- 工具不访问网络、不读项目外路径、不接触密钥/凭据，不代做作业。
- 测试不删除、不放宽断言；失败路径必须有提示，不出现空白页。
