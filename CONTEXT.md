# CONTEXT.md · VC09 教学楼地牢（项目上下文）

> 更新日期：2026-12-09
> 用途：新开对话时只需让助手读本文件，即可判断项目做到哪一步、边界在哪里。
> 维护人：郑润钿（逻辑与联络）、周耿旭（内容与装配）。

## 一、目标

- 课题 VC09「俯视角像素地牢闯关游戏（教学楼地牢）」，双人组，桌面 Chrome 单机离线可玩。
- 核心玩法：选武器进入五层教学楼，逐房清怪、进商店用金币买技能与被动、击败每层 Boss，通关或阵亡后进入结算，成绩写入本地排行榜。
- 交付形态：网页 HTML5，直接打开 `index.html`，无服务端、无联网、无账号。
- 本学期第 5 周（实验 5）目标：补上自动化测试与外部能力接入——主路径冒烟测试、工具边界与调用记录、契约测试、可交接的项目上下文文档。
- 「外部能力」在本课题专指**把本组已有能力包装成本地只读工具**，不是接入任何远程服务、API 或第三方账号；工具不联网，来源即本组源码 `tools/gdtool.js`。

## 二、现状

- 主路径已打通：开始界面 → 选武器 → 战斗（移动/射击/冲刺/技能）→ 清怪进商店 → 下一层 → Boss → 结算 → 本地排行榜；另有暂停、重开、返回主菜单。
- 技术栈：原生 HTML5 + JavaScript，无构建步骤。核心文件：`index.html`、`css/style.css`、`js/util.js`（工具/输入/音效）、`js/art.js`（角色美术与精灵表）、`js/level.js`（关卡生成与场景贴图）、`js/flowfield.js`（寻路）、`js/leaderboard.js`（成绩与榜单）、`js/game.js`（主逻辑）。
- 持久化：仅 `localStorage` 键 `school_dungeon_board_v1`；有版本校验、结构校验、备份与 `stored=false` 失败返回；同一局由 `scoreSaved` 防重复入账。
- 本期新增：`tests/`（Node 内置 `node:test`，零第三方依赖）、`tools/gdtool.js`（本地只读工具）、`docs/contract.json`（机器可读契约）、`docs/api.md`、`tools/registry.json`（工具边界）。`package.json` 提供 `npm test`、`npm run test:smoke`、`npm run test:contract`。
- 已验证：测试共 9 条全部通过——冒烟 4 条（主路径 1、失败路径 3）、UI 装配 2 条（主路径 1、失败路径 1，U1 另核对 15 个音效文件存在）、契约 3 组；工具成功调用与越权/越界拒绝各留有调用记录。工具实际使用的失败种类为约定内 4 类：OUT_OF_RANGE、FORBIDDEN_PATH、OUT_OF_SCOPE、UNKNOWN_OP；`docs/contract.json` 的 `failureKinds` 枚举共 7 类，另含 STORAGE_UNAVAILABLE、VERSION_MISMATCH、INVALID_INPUT。
- 遗留项进展：背景音乐已接入五首本地纯音乐（`assets/bgm-1..5.m4a` 对应五关，`G.BGM_TRACKS` 默认随关卡切换，`btnTrack` / `btnTrackMenu` / `B` 键可手动循环选曲，静音同步）；「清空战绩」已有界面二次确认入口（`index.html` 的 `s-clear` 面板 + `js/game.js` 的 `clearBoard()`，确认后调 `Board.clear(true)` 并清主记录与备份键）。外部音效已替换为 15 个本地 wav：`assets/sfx/{shoot,bow,slash,heavy,magic,hit,kill,hurt,dash,levelup,boss,clear,select,deny,explode}.wav`，`G.SFX_FILES` 登记，`Sfx.initSfx()` 为每个事件准备 3 个 `Audio` 实例支持连发，素材缺失或加载失败回退原 WebAudio 合成音，`Sfx.setMuted()` 同步音量。独立美术素材已接入 `assets/art/`：6 种小怪、5 个 Boss 的 6 帧精灵表，5 个主题地板/墙瓦片，12 件家具道具与 6 种石墩，`js/art.js`/`js/level.js` 优先加载图片、失败回退程序化绘制，图片就绪后重烘焙地图；4 把武器贴图（`assets/art/weapons/{bow,sword,axe,staff}.png`，32×32、握持点 (10,16)）已接入 `A.weapon`，法杖呼吸光由代码叠加，缺图回退原程序化绘制。开场可选男女主角（`#genderPick` 的 `data-gender`，默认男）：`assets/hero.png` 与 `assets/hero-female.png` 都是 832×1344、13 列 × 21 行、每格 64；`A.setHeroGender()` 切换精灵表，仅改外观与档案文案，属性与玩法不变，女图缺失时自动回退男角色。仍未完成：Safari/Firefox 真机未测（本机 Firefox 未安装、Safari 远程自动化未开启），已做静态审查并补 `-webkit-backdrop-filter` 与 `webkitAudioContext` 回退。非阻塞主路径。

## 三、约定

- 计分公式：`关卡×200 + 击杀×60 + 等级×100 + 存活秒×5 + 通关奖励800`，按分数降序保留前 20 条。
- 接口约定：`Board.submit(run)` 返回 `{entry, rank, total, isBest, stored}`；字段类型与失败种类以 `docs/contract.json` 为准，契约测试只读该文件。
- 工具约定：允许 `score` / `state` / `board` 三个只读操作；拒绝 `.env`、项目外路径、索要作业答案等越权/越界请求；每次调用写入 `tools/call-log.jsonl`，密钥与令牌一律删去。
- 协作约定：Git 本地主线 `main`，先拉取、再提交、后推送；改动前读 `docs/api.md` 与 `CONTEXT.md`，改完跑 `npm test`。
- 用户可见提示统一由 `G.CONTROLS`、`js/game.js` 的 toast 文案维护，避免两处写法不一。

## 四、不做

- 不做联网对战、在线排行榜、账号体系与服务端（课程边界：单机离线）。
- 不做内购、支付、开箱等商业化功能。
- 不做外挂式修改与不可复现的破坏平衡功能。
- 不做多职业连招、手柄支持、多语言（非主路径，收束范围）。
- 工具不访问网络、不读取项目外路径、不接触任何密钥/凭据，不代做作业。
- 测试不删除、不放宽断言；失败路径必须有提示，不出现空白页。
