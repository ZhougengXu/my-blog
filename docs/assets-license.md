# VC09 教学楼地牢 · 素材与音频来源清单

> 说明：本游戏所有美术与音频素材均为本地离线文件，仅用于课程作业演示，无外链依赖。加载失败时代码内置程序化绘制与 WebAudio 合成音回退，保证不白屏、不报错。

## 1. 主角精灵表

| 文件 | 规格 | 用途 | 来源与说明 |
| --- | --- | --- | --- |
| `assets/hero.png` | 832×1344（13×21 格，64px） | 男主角（银发剑士）行走与攻击动画 | 课程开源像素精灵表整理自配 |
| `assets/hero-female.png` | 832×1344（13×21 格，64px） | 女主角（绯红见习生）行走与攻击动画 | 由 `assets/art/build-hero.py` 基于 `assets/art/source/hero-female-raw.png` 程序重绘与 23px 采样网格像素眼精修 |

## 2. 怪物、首领、场景与武器贴图（`assets/art/`，共 54 个核心图）

| 目录 | 数量与内容 | 规格 | 来源与说明 |
| --- | --- | --- | --- |
| `assets/art/enemies/` | 6 种小怪（`slime`/`skeleton`/`archer`/`zombie`/`ghost`/`lich`） | 32×32×6 帧 | 本组 AI 辅助生成后像素化修整，含程序化绘制回退 |
| `assets/art/bosses/` | 5 个首领（`dragon`/`demon`/`mage`/`mech`/`augment`） | 96×96×6 帧 | 本组 AI 辅助生成后像素化修整，含程序化绘制回退 |
| `assets/art/tiles/` | 5 套主题（走廊/楼层/教室/厕所/食堂），各 4 张瓦片 | 8×8 基准 | 本组按五层配色表绘制，配合 `js/level.js` 烘焙 |
| `assets/art/props/` | 12 件场景家具（课桌、储物柜、餐桌、贩卖机等） | 像素风独立图 | 本组自制与修整 |
| `assets/art/blocks/` | 6 种障碍石墩（普通 + 五元素） | 像素风独立图 | 本组按五层元素主题自制 |
| `assets/art/weapons/` | 4 把武器（`bow`/`sword`/`axe`/`staff`） | 32×32，握持点 `(10,16)` | 本组像素化自制，保留 `A.weapon` 程序回退 |

## 3. 背景音乐与音效

| 目录 / 文件 | 数量与内容 | 来源与说明 |
| --- | --- | --- |
| `assets/bgm-1.m4a` ～ `assets/bgm-5.m4a` | 5 首本地纯音乐（迷茫/期待/澎湃/艰涩/曙光），随五关自动切换或 `B` 键手选 | 课程无版权/自制纯音乐剪辑转码为本地 `.m4a` |
| `assets/sfx/*.wav` | 15 个战斗与交互音效（`shoot`/`bow`/`slash`/`heavy`/`magic`/`hit`/`kill`/`hurt`/`dash`/`levelup`/`boss`/`clear`/`select`/`deny`/`explode`） | 免费商用像素音效裁剪与本地合成，缺失时自动回退 WebAudio 合成音 |

## 4. 字体

- 界面全部使用浏览器本地系统无衬线与等宽字体栈（`css/style.css`），未引入任何外部网络字体。
