# assets/art — 独立美术素材

> 生成日期：2026-12-08
> 状态：**已接入游戏**。`js/art.js`、`js/level.js`、`js/game.js` 已加载这些图片；素材未就绪或加载失败时自动回退原程序化绘制。
> 素材全部按原代码里的造型与调色板重画：怪物取 `js/art.js` 的 `A.PAL` 与 `bossArt`，场景取 `js/level.js` 的 `THEMES` 与 `ELEMENT_ROOMS`。

## 目录

```
assets/art/
├── enemies/   6 种小怪（32×32 × 6 帧）
├── bosses/    5 个首领（96×96 × 6 帧）
├── tiles/     5 个关卡主题的地板 / 墙体瓦片（8×8）
├── props/     5 个主题的家具道具（1 倍世界尺寸 + @2x）
├── blocks/    首领房石墩（16×16 + @2x，六种配色）
├── weapons/   4 把武器（32×32，握持点 (10,16) + @4x）
├── source/    主角精灵表原始生成图（女角色 669×1080）
├── preview/   放大预览图
└── README.md
```

## 一、小怪与首领

| 文件 | 图幅 | 单帧 | 帧数 | 内容高度 |
|---|---|---|---|---|
| `enemies/slime.png` | 192×32 | 32×32 | 6 | 18–22px |
| `enemies/skeleton.png` | 192×32 | 32×32 | 6 | 22px |
| `enemies/archer.png` | 192×32 | 32×32 | 6 | 22px |
| `enemies/zombie.png` | 192×32 | 32×32 | 6 | 22px |
| `enemies/ghost.png` | 192×32 | 32×32 | 6 | 18–22px |
| `enemies/lich.png` | 192×32 | 32×32 | 6 | 22px |
| `bosses/dragon.png` | 576×96 | 96×96 | 6 | 68–72px |
| `bosses/demon.png` | 576×96 | 96×96 | 6 | 68–72px |
| `bosses/mage.png` | 576×96 | 96×96 | 6 | 70–72px |
| `bosses/mech.png` | 576×96 | 96×96 | 6 | 64–71px |
| `bosses/augment.png` | 576×96 | 96×96 | 6 | 72px |

- 横向排列，第 0–5 帧；**0–3 帧行走/漂浮循环，4–5 帧攻击或施法**。
- 脚底对齐格子最后一行（敌人 y=31、首领 y=95），水平居中；只做**朝右**，按移动方向水平镜像。
- 透明 PNG，硬边像素，量化到 18–24 色，无半透明毛边。

## 二、场景瓦片（8×8）

每个主题 4 张，尺寸统一 **8×8、不透明**，可直接按 `TS = 8` 平铺：

| 文件 | 用途 | 取色 |
|---|---|---|
| `tiles/<主题>/floor-a.png` | 地板 A | `theme.floorA` 为主体，`floorB` 做暗斑，`grout` 做缝隙 |
| `tiles/<主题>/floor-b.png` | 地板 B（与 A 交错铺） | `theme.floorB` 为主体，`floorA` 做暗斑 |
| `tiles/<主题>/wall-top.png` | 墙体顶面 | `theme.wallTop` 为主体，`wall` 做斑 |
| `tiles/<主题>/wall-side.png` | 墙体侧面/前沿 | `theme.wallSide` 为主体，`wall` 做斑 |

主题目录：`corridor`（走廊）、`stair`（楼层）、`classroom`（教室）、`toilet`（厕所）、`canteen`（食堂）。

## 三、道具

`<kind>.png` 与世界尺寸一致（如课桌 16×8），同目录的 `<kind>@2x.png` 是 2 倍尺寸备用；游戏当前使用 1 倍图，按世界 w×h 绘制。全部透明 PNG、底部对齐、居中。

| 主题 | 文件 | 世界尺寸 | 对应 `kind` |
|---|---|---|---|
| 教室 | `props/classroom/desk.png` | 16×8 | `desk` |
| 教室 | `props/classroom/chair.png` | 8×8 | `chair` |
| 教室 | `props/classroom/podium.png` | 16×8 | `podium` |
| 走廊 | `props/corridor/locker.png` | 8×16 | `locker` |
| 走廊 | `props/corridor/bench.png` | 16×8 | `bench` |
| 走廊 | `props/corridor/bin.png` | 8×8 | `bin` |
| 食堂 | `props/canteen/table.png` | 40×8 | `table` |
| 食堂 | `props/canteen/counter.png` | 24×8 | `counter` |
| 厕所 | `props/toilet/stall.png` | 16×16 | `stall` |
| 厕所 | `props/toilet/sink.png` | 8×8 | `sink` |
| 楼层 | `props/stair/stairs.png` | 16×16 | `stairs` |
| 楼层 | `props/stair/plant.png` | 8×8 | `plant` |
| 楼层 | `props/stair/vending.png` | 8×16 | `vending` |

## 四、石墩（首领房立柱与掩体）

`blocks/pillar-<元素>.png` 为世界尺寸 16×16，`@2x` 为 32×32 备用。元素与 `js/level.js` 的 `ELEMENT_ROOMS` 配色一致：

| 文件 | 元素 | 主体色系 |
|---|---|---|
| `pillar-fire.png` | 烈焰 | 暗红棕 |
| `pillar-ice.png` | 寒冰 | 冰蓝 |
| `pillar-wood.png` | 荆木 | 苔绿 |
| `pillar-earth.png` | 裂土 | 土褐 |
| `pillar-water.png` | 潮水 | 深青 |
| `pillar-plain.png` | 通用石墩（原 `block` 的灰蓝） | 蓝灰 |

## 五、武器（32×32，握持点 (10,16)）

| 文件 | 内容 | 刃/头方向 |
|---|---|---|
| `weapons/sword.png` | 金护手直剑 | +x |
| `weapons/axe.png` | 木柄阔刃斧 | +x |
| `weapons/bow.png` | 弓臂 + 弓弦 + 握把 | +x |
| `weapons/staff.png` | 木杖 + 蓝色宝石 | +x |

- 32×32 透明 PNG，握持点固定在 (10,16)，绘制时 `drawImage(img, -10, -16)`；另存 `@4x` 备用与 `preview/weapons-preview.png` 四联预览。
- 全部朝 +x，游戏按 `p.aim` 旋转、按朝向镜像，因此只需一个方向。
- `js/art.js` 的 `A.weapon` 优先用贴图；图片未就绪或失败时回退原程序化绘制（剑/斧/弓/杖四段矩形与弧线）。
- 法杖宝石呼吸光仍由代码叠加：贴图只提供静态杖身与宝石，`A.glow` 在本地坐标 (9,0) 做脉动。

## 六、接入方式（已执行）

1. 小怪：`js/art.js` 的 `A.enemyBody` 先查 `enemies/<type>.png`，取帧 `sx = 帧 * 32, sy = 0`，绘制 `x - 16, y - 31`；按 `e.faceX` 水平镜像；无图回落原绘制。
2. 首领：`A.boss` 先查 `bosses/<kind>.png`，`cell = 96`，取帧与镜像同上；无图回落原绘制。
3. 地板：`floor-a` / `floor-b` 按 `(tx + ty) % 2` 交错；墙体按“上方是否实心”取 `wall-top` / `wall-side` 的顶部 3 像素；未加载时用原色块。
4. 道具与石墩：`drawProp` 按 `kind` 取图，`ctx.drawImage(img, x, y, w, h)` 缩放到世界尺寸；Boss 房石墩按关卡元素取 `pillar-fire/ice/wood/earth/water.png`，普通房用 `pillar-plain.png`。
5. 武器：`A.weapon` 先查 `weapons/<id>.png`，未就绪时回退原程序化绘制；法杖额外叠加呼吸光。
6. 图片异步加载完成后会重烘焙当前地图；未提供的类别（浮尘、纸屑、水渍等贴花）继续用代码绘制，不破坏现有版本。

## 七、生成与处理

- `build-sprites.py`：把一张横向 6 帧的生成图切成 6 帧（按 alpha 列投影，处理人物跨格），等比缩放到目标内容高度，alpha 阈值去毛边，中位切分量化，底部对齐居中贴格。

```bash
python3 build-sprites.py <6帧原图.png> <输出.png> <内容高度> <单帧边长> <颜色数>
```

- 场景瓦片：先按主题取一张“地板+墙面”材质图，再按各主题的 `THEMES` 配色重新上色成 8×8：主体色 + 由材质明暗分布决定的暗斑，因此每块瓦片既有材质颗粒，又严格落在原调色板里。
- 道具与石墩：按包围盒裁切 → 等比缩放到目标尺寸 → 12 色量化；石墩按元素色系重映射。
- 武器：`build-weapons.py` 用整数像素坐标直接绘制四把武器并写 PNG（不依赖 PIL），同时输出 `@4x` 与四联预览；造型参考课程提供的持械主角精灵表，比例按“武器长度约为角色身高一半”对齐。

```bash
python3 build-weapons.py
```

- 主角精灵表：`build-hero.py` 把 13×21 的原始生成图（`source/hero-female-raw.png`，669×1080）切格、去碎屑、等比缩放到内容高 48，脚底对齐格底，输出与 `assets/hero.png` 同规格的 832×1344 表（13 列 × 21 行、每格 64）。行序与男角色一致：0–3 待机、4–7 行走、16–19 挥砍，动作用帧数 7 / 8 / 13。最后按游戏 23 像素的采样网格重画正面/左/右三种朝向的眼睛（睫毛 + 眼白/青虹膜/深色瞳孔），避免缩到游戏尺寸后糊成一条。

```bash
python3 build-hero.py source/hero-female-raw.png ../../assets/hero-female.png
```
