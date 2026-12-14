# VC09 教学楼地牢 · 接口与工具约定（实验 5 更新）

> 更新日期：2026-12-08。机器可读版本见 `docs/contract.json`，契约测试只读后者。
> 本文件供人阅读与跨成员同步；两者字段不一致时以 `docs/contract.json` 为准并修正本文件。

## 1. Board.submit(run) — 结算入账

由 `js/game.js` 在阵亡或通关时调用一次，`js/leaderboard.js` 实现。

入参 `run` 必须提供：`level`（整数 ≥1）、`time`（整数 ≥0，秒）、`kills`（整数 ≥0）、
`lv`（整数 ≥1）、`weapon`（`bow`/`sword`/`axe`/`staff`）、`win`（布尔）。
`score` 不由调用方传入，按约定公式在写入时计算。空对象或 `null` 按默认值回落，不抛异常。

成功返回 `{ entry, rank, total, isBest, stored }`：

- `entry`：规范化记录，字段 `id, score, level, time, kills, lv, weapon, win, date`；
- `rank`：名次整数，未进前 20 为 `null`；
- `total`：累计总局数；`isBest`：是否历史第一；`stored`：是否写入成功。

失败：`localStorage` 不可写时 `stored=false`，`entry` 照常返回但不入库，提示「本地存储不可用，本局成绩未能保存」。
版本不符或 JSON 语法损坏时将原数据备份至单一备份键 `school_dungeon_board_v1_backup` 并清除损坏键，分别提示「存档版本不兼容，已重置」或「存档结构损坏，已重置」。同一局由 `scoreSaved` 防重复入账。

## 2. gdtool — 本地只读工具

源码 `tools/gdtool.js`，边界 `tools/registry.json`，日志 `tools/call-log.jsonl`。运行 `node tools/gdtool.js <op> [--key value ...]`。

允许（只读、来源可说明）：

| 操作 | 作用 | 关键参数 |
| --- | --- | --- |
| `score` | 按约定公式计算得分，纯计算不读文件 | `level kills lv time win weapon` |
| `state` | 读取 `tests/fixtures/state.json` 的当局状态快照 | `name`（可选） |
| `board` | 读取 `tests/fixtures/board.json` 的榜单快照摘要 | `name`（可选） |

拒绝：`env`（读 `.env`/凭据）、`path`（项目外路径）、`answer`（索要作业答案）、未知操作。
工具实际使用的失败种类为 `FORBIDDEN_PATH`、`OUT_OF_RANGE`、`OUT_OF_SCOPE`、`UNKNOWN_OP`，均在 `docs/contract.json` 的 `failureKinds` 内；该枚举共 7 类，另含 `STORAGE_UNAVAILABLE`、`VERSION_MISMATCH`、`INVALID_INPUT` 供存储/版本/入参失败约定使用。

成功返回 `{ ok: true, tool, data, error: null }`；失败返回 `{ ok: false, tool, error: { code, message } }`。
日志字段：时间、工具、操作、参数摘要（含疑似密钥的键一律写 `[已删除]`）、结果、失败种类。

## 3. UI 装配约定

- 武器卡用 `data-weapon`；商店按钮用 `data-kind`（`skill`/`passive`）加 `data-id`；控件 `id` 见 `index.html`。
- 操作文案单一来源 `G.CONTROLS`（`js/util.js`），`G.controlsHtml()` / `G.controlsText()` 供开始界面与 HUD 共用。
- 背景音乐由 `G.BGM_TRACKS` 登记五首 `assets/bgm-1..5.m4a`，依次对应五关（迷茫/期待/澎湃/艰涩/曙光）；默认 `bgmAuto=true` 随关卡切换，`btnTrack` / `btnTrackMenu` 或 `B` 键循环手动选曲，第五首后回到自动；`Sfx.setMuted()` 同步静音。
- 音效由 `G.SFX_FILES` 登记 15 个 `assets/sfx/*.wav`（`shoot`/`bow`/`slash`/`heavy`/`magic`/`hit`/`kill`/`hurt`/`dash`/`levelup`/`boss`/`clear`/`select`/`deny`/`explode`）；`Sfx.initSfx()` 为每个事件准备 3 个 `Audio` 实例支持连发，优先播放外部文件，素材缺失或加载失败回退 WebAudio 合成音；`Sfx.setMuted()` 同步静音。
- 独立美术素材位于 `assets/art/`：`enemies/*.png`（32×32×6 帧）、`bosses/*.png`（96×96×6 帧）、`tiles/<主题>/*.png`（8×8）、`props/<主题>/*.png` 与 `blocks/pillar-*.png`（按世界尺寸绘制，另有 `@2x` 备用）、`weapons/*.png`（32×32，握持点 (10,16)，另有 `@4x` 备用）；`js/art.js`/`js/level.js` 优先加载图片，未就绪或失败回退程序化绘制，图片加载完成后重烘焙当前地图；`A.weapon` 的贴图同样带程序化回退，法杖呼吸光仍由 `A.glow` 叠加。
- 进度提示由 `questTxt` 承担：未进 Boss 房显示「清除小怪 n/N」，Boss 房显示首领名。
- 主角外观：`assets/hero.png`（男）与 `assets/hero-female.png`（女）均为 832×1344、13×64 × 21×64 网格；`Art.setHeroGender('male'|'female')` 切换，`A.heroGender()` 读取；开场按钮 `data-gender` 触发 `setGender()`，同时刷新立绘、档案文案与 4 张武器预览；女图未就绪或缺失时回退男角色，属性不受影响。
- WebKit 静态兼容：JS 无可选链/空值合并等新语法，`AudioContext` 有 `webkitAudioContext` 回退，`m4a`/`wav` 用 `window.Audio` 播放，CSS 模糊带 `-webkit-` 前缀；Safari/Firefox 仅静态审查，真机未测。
- 当前构建中门的状态以进度提示与流程切换表达，早期报告中的 `door_locked`/`door_open` 贴图尚未实现，不得据此写测试。
