/* 关卡：教学楼五层场景生成 */
(function () {
  const G = window.G;
  const L = (G.Level = {});
  const TS = 8;

  /* ---------------- 外部场景素材 ---------------- */
  // 图片异步加载：加载完成后重烘焙当前地图，未加载时继续用程序化绘制。
  const tileImg = Object.create(null);
  const propImg = Object.create(null);
  const blockImg = Object.create(null);
  let rebakeTimer = null;
  function scheduleRebake() {
    if (rebakeTimer) return;
    rebakeTimer = setTimeout(() => {
      rebakeTimer = null;
      if (L.cur) L.cur.canvas = bake(L.cur);
    }, 200);
  }
  function loadArt(key, file, bucket) {
    const img = new Image();
    img.src = 'assets/art/' + file;
    img.onload = () => {
      img.ready = true;
      scheduleRebake();
    };
    bucket[key] = img;
  }
  ['corridor', 'stair', 'classroom', 'toilet', 'canteen'].forEach((theme) => {
    ['floor-a', 'floor-b', 'wall-top', 'wall-side'].forEach((kind) => {
      loadArt(theme + '/' + kind, 'tiles/' + theme + '/' + kind + '.png', tileImg);
    });
  });
  const PROP_KINDS = {
    classroom: ['desk', 'chair', 'podium'],
    corridor: ['locker', 'bench', 'bin'],
    canteen: ['table', 'counter'],
    toilet: ['stall', 'sink'],
    stair: ['stairs', 'plant', 'vending'],
  };
  Object.keys(PROP_KINDS).forEach((theme) => {
    PROP_KINDS[theme].forEach((kind) => {
      loadArt(theme + '/' + kind, 'props/' + theme + '/' + kind + '.png', propImg);
    });
  });
  ['plain', 'fire', 'ice', 'wood', 'earth', 'water'].forEach((variant) => {
    loadArt(variant, 'blocks/pillar-' + variant + '.png', blockImg);
  });

  const THEMES = {
    corridor: {
      floorA: '#3c4557',
      floorB: '#364051',
      grout: '#2b3242',
      wall: '#212a3c',
      wallTop: '#3a4a66',
      wallSide: '#151c2b',
      accent: '#7d93b5',
      lampCol: '#ffcf8a',
      deco: ['litter', 'sign'],
    },
    stair: {
      floorA: '#545d6e',
      floorB: '#4e5767',
      grout: '#3d4553',
      wall: '#283246',
      wallTop: '#43526e',
      wallSide: '#1a2130',
      accent: '#8aa4c8',
      lampCol: '#ffd79c',
      deco: ['speck', 'litter'],
    },
    classroom: {
      floorA: '#6b5540',
      floorB: '#644f3a',
      grout: '#4a3826',
      wall: '#33281d',
      wallTop: '#4a3b2a',
      wallSide: '#221a11',
      accent: '#c9a86a',
      lampCol: '#ffe0a6',
      deco: ['paper', 'chalk'],
    },
    toilet: {
      floorA: '#8b9ba2',
      floorB: '#829298',
      grout: '#697880',
      wall: '#42525c',
      wallTop: '#5a6d78',
      wallSide: '#2e3b42',
      accent: '#9fd0d8',
      lampCol: '#d8f4ff',
      deco: ['puddle', 'paper'],
    },
    canteen: {
      floorA: '#9a7a58',
      floorB: '#8d6f4f',
      grout: '#72573c',
      wall: '#3d2e21',
      wallTop: '#54402b',
      wallSide: '#291d13',
      accent: '#e0b47a',
      lampCol: '#ffd58f',
      deco: ['litter', 'puddle'],
    },
  };

  L.LEVELS = [
    {
      stage: '一层 · 走廊',
      theme: 'corridor',
      story: '长走廊的应急灯一闪一灭，储物柜后传来黏滑的声响。',
      count: 10,
      types: ['slime', 'slime', 'skeleton'],
      mini: { type: 'slime', name: '史莱姆王' },
      boss: { kind: 'dragon', name: '恶龙', title: '走廊尽头的恶龙' },
    },
    {
      stage: '二层 · 楼层',
      theme: 'stair',
      story: '楼梯间回荡着骨头摩擦的声音，弓弦在黑暗里绷紧。',
      count: 13,
      types: ['skeleton', 'archer', 'slime', 'skeleton'],
      mini: { type: 'skeleton', name: '骷髅队长' },
      boss: { kind: 'demon', name: '魔物领主', title: '魔物领主' },
    },
    {
      stage: '三层 · 教室',
      theme: 'classroom',
      story: '课桌排得整整齐齐，黑板上的字还在自己往下写。',
      count: 16,
      types: ['archer', 'ghost', 'skeleton', 'zombie'],
      mini: { type: 'ghost', name: '幽灵教师' },
      boss: { kind: 'mage', name: '黑暗法师', title: '黑暗法师' },
    },
    {
      stage: '四层 · 厕所',
      theme: 'toilet',
      story: '水龙头全部开着，镜子里的人比你慢半拍。',
      count: 19,
      types: ['zombie', 'ghost', 'lich', 'archer'],
      mini: { type: 'zombie', name: '腐烂水箱怪' },
      boss: { kind: 'mech', name: '机械Boss', title: '机械守卫' },
    },
    {
      stage: '五层 · 食堂',
      theme: 'canteen',
      story: '餐盘还在冒热气，长桌尽头坐着这栋楼真正的主人。',
      count: 23,
      types: ['lich', 'ghost', 'zombie', 'archer', 'skeleton'],
      mini: { type: 'lich', name: '变异厨师' },
      boss: { kind: 'augment', name: '改造人', title: '改造人 · 零号' },
    },
  ];

  /* ---------------- 怪物房元素主题：一层烈焰 / 二层寒冰 / 三层荆木 / 四层裂土 / 五层潮水 ---------------- */
  const ELEMENT_ROOMS = {
    1: {
      name: '烈焰',
      floorA: '#4a2c22', floorB: '#41261d', grout: '#311d17',
      wall: '#2b1814', wallTop: '#4a2c22', wallSide: '#190d0a',
      accent: '#ff9a5a', lampCol: '#ffb066',
      deco: ['scorch', 'ember', 'speck'],
    },
    2: {
      name: '寒冰',
      floorA: '#2c4258', floorB: '#26394e', grout: '#1c2c3c',
      wall: '#18283a', wallTop: '#2c4258', wallSide: '#0d1826',
      accent: '#9fd8ff', lampCol: '#a8e4ff',
      deco: ['frost', 'ice', 'speck'],
    },
    3: {
      name: '荆木',
      floorA: '#3c4a2e', floorB: '#35422a', grout: '#25301c',
      wall: '#212b18', wallTop: '#3c4a2e', wallSide: '#131a0c',
      accent: '#a8d878', lampCol: '#c0f090',
      deco: ['moss', 'leaf', 'speck'],
    },
    4: {
      name: '裂土',
      floorA: '#54432e', floorB: '#4a3b28', grout: '#352a1c',
      wall: '#2c2216', wallTop: '#54432e', wallSide: '#1b140c',
      accent: '#d8b478', lampCol: '#e8c890',
      deco: ['rubble', 'crack', 'speck'],
    },
    5: {
      name: '潮水',
      floorA: '#27505c', floorB: '#224652', grout: '#162f38',
      wall: '#122e38', wallTop: '#27505c', wallSide: '#0a1d24',
      accent: '#7adcf0', lampCol: '#9ff0ff',
      deco: ['pool', 'wet', 'speck'],
    },
  };

  const idx = (x, y, w) => y * w + x;

  L.solidTile = (x, y) => {
    const cur = L.cur;
    if (!cur) return true;
    const tx = Math.floor(x / TS);
    const ty = Math.floor(y / TS);
    if (tx < 0 || ty < 0 || tx >= cur.w || ty >= cur.h) return true;
    return cur.tiles[idx(tx, ty, cur.w)] === 1;
  };

  L.circleHitsWall = (x, y, r) => {
    return (
      L.solidTile(x - r, y - r) ||
      L.solidTile(x + r, y - r) ||
      L.solidTile(x - r, y + r) ||
      L.solidTile(x + r, y + r) ||
      L.solidTile(x, y - r) ||
      L.solidTile(x, y + r)
    );
  };

  /**
   * 精确的圆形可站立判定：圆与所有实心格(含桌椅/石柱)都不相交。
   * circleHitsWall 只采样 6 个点，斜角处会漏判；刷怪与脱困都必须用这个，
   * 否则怪物一旦刷在桌椅边上就会与家具重叠、此后任何方向都走不动。
   */
  L.freeAt = (x, y, r) => {
    const cur = L.cur;
    if (!cur) return false;
    const rr = Math.max(0, r || 0);
    const tx0 = Math.floor((x - rr) / TS);
    const tx1 = Math.floor((x + rr) / TS);
    const ty0 = Math.floor((y - rr) / TS);
    const ty1 = Math.floor((y + rr) / TS);
    for (let ty = ty0; ty <= ty1; ty++) {
      for (let tx = tx0; tx <= tx1; tx++) {
        if (tx < 0 || ty < 0 || tx >= cur.w || ty >= cur.h) return false;
        if (cur.tiles[ty * cur.w + tx] !== 1) continue;
        const nx = G.clamp(x, tx * TS, tx * TS + TS);
        const ny = G.clamp(y, ty * TS, ty * TS + TS);
        const ddx = x - nx;
        const ddy = y - ny;
        if (ddx * ddx + ddy * ddy < rr * rr) return false;
      }
    }
    return true;
  };

  /** 从 (x,y) 向外按格中心找最近的、能容纳半径 r 的落脚点 */
  L.findFreeSpot = (x, y, r, ringMax) => {
    const cur = L.cur;
    if (!cur) return null;
    const maxRing = ringMax === undefined ? 3 : ringMax;
    const tx = Math.floor(x / TS);
    const ty = Math.floor(y / TS);
    for (let ring = 0; ring <= maxRing; ring++) {
      for (let dy = -ring; dy <= ring; dy++) {
        for (let dx = -ring; dx <= ring; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== ring) continue;
          const px = (tx + dx) * TS + 4;
          const py = (ty + dy) * TS + 4;
          if (!L.solidTile(px, py) && L.freeAt(px, py, r)) return { x: px, y: py };
        }
      }
    }
    return null;
  };

  /** 带滑动的移动：先 X 后 Y，撞墙就贴着墙滑 */
  L.move = (e, dx, dy, ghost) => {
    if (ghost) {
      e.x += dx;
      e.y += dy;
      // 穿墙怪也不能飘出地图，否则玩家永远看不到、打不到它
      const cur = L.cur;
      if (cur) {
        e.x = G.clamp(e.x, TS / 2, cur.w * TS - TS / 2);
        e.y = G.clamp(e.y, TS / 2, cur.h * TS - TS / 2);
      }
      return;
    }
    // 已经与实心格重叠（刷怪/击退/家具边缘造成）⇒ 先就近挪到空位，
    // 不然下面每个方向都会被判定为撞墙，怪物会永久卡死
    if (!L.freeAt(e.x, e.y, e.r)) {
      const spot = L.findFreeSpot(e.x, e.y, e.r, 3);
      if (spot) {
        e.x = spot.x;
        e.y = spot.y;
        return;
      }
    }
    if (dx) {
      if (L.freeAt(e.x + dx, e.y, e.r)) e.x += dx;
      else {
        const sub = Math.sign(dx);
        for (let i = 0; i < Math.abs(dx); i++) {
          if (!L.freeAt(e.x + sub, e.y, e.r)) break;
          e.x += sub;
        }
      }
    }
    if (dy) {
      if (L.freeAt(e.x, e.y + dy, e.r)) e.y += dy;
      else {
        const sub = Math.sign(dy);
        for (let i = 0; i < Math.abs(dy); i++) {
          if (!L.freeAt(e.x, e.y + sub, e.r)) break;
          e.y += sub;
        }
      }
    }
  };

  /** 视线检测 */
  L.los = (x1, y1, x2, y2) => {
    const d = Math.hypot(x2 - x1, y2 - y1);
    const steps = Math.ceil(d / 4);
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      if (L.solidTile(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t)) return false;
    }
    return true;
  };

  /* ---------------- 生成 ---------------- */
  function carveRect(cur, x, y, w, h, reserve) {
    for (let ty = y; ty < y + h; ty++) {
      for (let tx = x; tx < x + w; tx++) {
        if (tx <= 1 || ty <= 1 || tx >= cur.w - 2 || ty >= cur.h - 2) continue;
        cur.tiles[idx(tx, ty, cur.w)] = 0;
        if (reserve) cur.reserved.add(idx(tx, ty, cur.w));
      }
    }
  }

  function carveCorridor(cur, ax, ay, bx, by) {
    const wide = 2;
    const x0 = Math.min(ax, bx);
    const x1 = Math.max(ax, bx);
    for (let x = x0; x <= x1; x++) carveRect(cur, x, ay, 1, wide, true);
    const y0 = Math.min(ay, by);
    const y1 = Math.max(ay, by);
    for (let y = y0; y <= y1; y++) carveRect(cur, bx, y, wide, 1, true);
  }

  L.generate = (levelIdx) => {
    const conf = L.LEVELS[levelIdx - 1];
    const theme = THEMES[conf.theme];
    const W = 76;
    const H = 46;
    const cur = {
      w: W,
      h: H,
      theme,
      conf,
      tiles: new Uint8Array(W * H).fill(1),
      rooms: [],
      props: [],
      lamps: [],
      reserved: new Set(),
      stains: [],
    };

    // 房间
    let guard = 0;
    while (cur.rooms.length < 6 && guard++ < 400) {
      const rw = G.randInt(9, 17);
      const rh = G.randInt(7, 12);
      const rx = G.randInt(2, W - rw - 3);
      const ry = G.randInt(2, H - rh - 3);
      const overlap = cur.rooms.some(
        (r) => rx < r.x + r.w + 2 && rx + rw + 2 > r.x && ry < r.y + r.h + 2 && ry + rh + 2 > r.y
      );
      if (overlap) continue;
      const room = { x: rx, y: ry, w: rw, h: rh, cx: rx + (rw >> 1), cy: ry + (rh >> 1) };
      cur.rooms.push(room);
      carveRect(cur, rx, ry, rw, rh);
    }
    if (cur.rooms.length < 3) {
      // 保底：三个横向房间
      cur.rooms = [];
      cur.tiles.fill(1);
      for (let i = 0; i < 3; i++) {
        const room = { x: 6 + i * 22, y: 16, w: 16, h: 12, cx: 14 + i * 22, cy: 22 };
        cur.rooms.push(room);
        carveRect(cur, room.x, room.y, room.w, room.h);
      }
    }

    // 依次连接
    for (let i = 1; i < cur.rooms.length; i++) {
      carveCorridor(cur, cur.rooms[i - 1].cx, cur.rooms[i - 1].cy, cur.rooms[i].cx, cur.rooms[i].cy);
    }
    // 额外环路
    if (cur.rooms.length > 3) {
      carveCorridor(cur, cur.rooms[0].cx, cur.rooms[0].cy, cur.rooms[cur.rooms.length - 1].cx, cur.rooms[cur.rooms.length - 1].cy);
    }

    // 房间中心留空
    cur.rooms.forEach((r) => {
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const tx = r.cx + dx;
          const ty = r.cy + dy;
          if (tx > 0 && ty > 0 && tx < W - 1 && ty < H - 1) cur.reserved.add(idx(tx, ty, W));
        }
    });

    decorate(cur, theme);

    // 灯具
    cur.rooms.forEach((r) => {
      const n = Math.max(1, Math.floor((r.w * r.h) / 110));
      for (let i = 0; i < n; i++) {
        cur.lamps.push({
          x: (r.x + 1 + G.rand(0, r.w - 2)) * TS,
          y: (r.y + 1 + G.rand(0, r.h - 2)) * TS,
          col: theme.lampCol,
          r: G.rand(34, 52),
          flicker: theme === 'toilet' || theme === 'corridor' ? G.rand(0, TAU) : 0,
        });
      }
      // 走廊补灯
    });
    for (let i = 0; i < 6; i++) {
      cur.lamps.push({
        x: G.rand(20, W - 12) * TS,
        y: G.rand(8, H - 8) * TS,
        col: theme.lampCol,
        r: G.rand(26, 40),
        flicker: G.rand(0, TAU),
      });
    }

    // 出生点：第一个房间中心
    const spawnRoom = cur.rooms[0];
    cur.spawn = { x: spawnRoom.cx * TS + 4, y: spawnRoom.cy * TS + 4 };

    // 首领战场：最远的房间
    let far = cur.rooms[1] || spawnRoom;
    let best = -1;
    cur.rooms.forEach((r) => {
      const d = Math.hypot(r.cx - spawnRoom.cx, r.cy - spawnRoom.cy);
      if (d > best) {
        best = d;
        far = r;
      }
    });
    cur.bossSpot = { x: far.cx * TS + 4, y: far.cy * TS + 4 };

    cur.canvas = bake(cur);
    L.cur = cur;
    return cur;
  };

  /* ---------------- 怪物房：Boss 决斗的独立大场景 ---------------- */
  // 面积约为普通关卡地图的 4.6 倍（160×100 vs 76×46），清完小怪后
  // 玩家会被卷入这张封闭大殿与首领决斗，而不是在原地图上开战。
  // 每层怪物房带有对应元素主题：烈焰 / 寒冰 / 荆木 / 裂土 / 潮水
  L.generateBossRoom = (levelIdx) => {
    const conf = L.LEVELS[levelIdx - 1];
    const el = ELEMENT_ROOMS[levelIdx] || ELEMENT_ROOMS[1];
    const theme = {
      floorA: el.floorA,
      floorB: el.floorB,
      grout: el.grout,
      wall: el.wall,
      wallTop: el.wallTop,
      wallSide: el.wallSide,
      accent: el.accent,
      lampCol: el.lampCol,
      deco: el.deco,
    };
    const W = 160;
    const H = 100;
    const cur = {
      w: W,
      h: H,
      theme,
      conf,
      tiles: new Uint8Array(W * H).fill(1),
      rooms: [],
      props: [],
      lamps: [],
      reserved: new Set(),
      stains: [],
      isBossRoom: true,
    };

    // 挖出整个大殿（四周留 3 格厚外墙）
    carveRect(cur, 3, 3, W - 6, H - 6);
    const hall = { x: 3, y: 3, w: W - 6, h: H - 6, cx: W >> 1, cy: H >> 1 };
    cur.rooms = [hall];

    // Boss 出生区（大殿中心）周围留空
    for (let dy = -3; dy <= 3; dy++)
      for (let dx = -3; dx <= 3; dx++) cur.reserved.add(idx(hall.cx + dx, hall.cy + dy, W));

    // 玩家入场点（大殿南侧正中）周围留空
    const spawnTy = H - 8;
    for (let dy = -2; dy <= 2; dy++)
      for (let dx = -4; dx <= 4; dx++) cur.reserved.add(idx(hall.cx + dx, spawnTy + dy, W));

    // 石柱阵列：交错排布，留出走位空间，也是 Boss 战的掩体
    let row = 0;
    for (let gy = 7; gy < H - 8; gy += 11, row++) {
      const off = (row % 2) * 6;
      for (let gx = 7 + off; gx < W - 8; gx += 12) {
        if (Math.abs(gx - hall.cx) < 7 && Math.abs(gy - hall.cy) < 7) continue; // Boss 区
        if (Math.abs(gy - spawnTy) < 5 && Math.abs(gx - hall.cx) < 9) continue; // 入场区
        addProp(cur, gx, gy, 2, 2, 'block');
      }
    }

    // 边角装饰掩体
    addProp(cur, 6, 6, 2, 2, 'block');
    addProp(cur, W - 8, 6, 2, 2, 'block');
    addProp(cur, 6, H - 9, 2, 2, 'block');
    addProp(cur, W - 8, H - 9, 2, 2, 'block');
    addProp(cur, 10, 14, 1, 2, 'plant');
    addProp(cur, W - 11, 14, 1, 2, 'plant');
    addProp(cur, 10, H - 16, 2, 1, 'bench');
    addProp(cur, W - 12, H - 16, 2, 1, 'bench');

    // 随机小装饰
    const deco = theme.deco;
    for (let i = 0; i < 140; i++) {
      const rx = G.randInt(4, W - 5);
      const ry = G.randInt(4, H - 5);
      if (cur.tiles[idx(rx, ry, W)] !== 0) continue;
      cur.stains.push({
        x: rx * TS + G.rand(0, 7),
        y: ry * TS + G.rand(0, 7),
        r: G.rand(1.5, 5),
        kind: G.pick(deco),
        rot: G.rand(0, TAU),
      });
    }

    // 灯具：大殿顶部网格布灯
    for (let gy = 6; gy < H - 6; gy += 13) {
      for (let gx = 6; gx < W - 6; gx += 14) {
        cur.lamps.push({
          x: gx * TS + G.rand(0, 20),
          y: gy * TS + G.rand(0, 14),
          col: theme.lampCol,
          r: G.rand(46, 64),
          flicker: G.rand(0, TAU),
        });
      }
    }

    cur.spawn = { x: hall.cx * TS + 4, y: spawnTy * TS + 4 };
    cur.bossSpot = { x: hall.cx * TS + 4, y: hall.cy * TS + 4 };
    // 决斗活动范围（内缩到墙内侧）
    cur.arena = { x: 4 * TS, y: 4 * TS, w: (W - 8) * TS, h: (H - 8) * TS };

    cur.canvas = bake(cur);
    L.cur = cur;
    return cur;
  };

  /* ---------------- 摆放家具 ---------------- */
  function addProp(cur, tx, ty, tw, th, kind, solid = true) {
    const W = cur.w;
    for (let y = ty; y < ty + th; y++) {
      for (let x = tx; x < tx + tw; x++) {
        if (x <= 1 || y <= 1 || x >= W - 2 || y >= cur.h - 2) return false;
        if (cur.tiles[idx(x, y, W)] === 1) return false;
        if (cur.reserved.has(idx(x, y, W))) return false;
      }
    }
    cur.props.push({ x: tx * TS, y: ty * TS, w: tw * TS, h: th * TS, kind });
    if (solid) {
      for (let y = ty; y < ty + th; y++)
        for (let x = tx; x < tx + tw; x++) {
          cur.tiles[idx(x, y, W)] = 1;
          cur.reserved.add(idx(x, y, W));
        }
    }
    return true;
  }

  function decorate(cur, theme) {
    const W = cur.w;
    cur.rooms.forEach((r, ri) => {
      if (ri === 0) return; // 出生房间保持空旷
      const style = cur.conf.theme;
      if (style === 'classroom') {
        // 行距 4 格：桌椅只占上两行，下面留出 2 格宽过道——
        // 玩家半径 3.6、怪物半径 4.2~5，1 格缝隙怪物挤不进去，会形成死路
        for (let ty = r.y + 2; ty < r.y + r.h - 2; ty += 4) {
          for (let tx = r.x + 2; tx < r.x + r.w - 3; tx += 4) {
            addProp(cur, tx, ty, 2, 1, 'desk');
            addProp(cur, tx, ty + 1, 1, 1, 'chair');
          }
        }
        addProp(cur, r.x + 1, r.y + 1, 2, 1, 'podium');
      } else if (style === 'canteen') {
        for (let ty = r.y + 2; ty < r.y + r.h - 2; ty += 4) {
          for (let tx = r.x + 1; tx < r.x + r.w - 6; tx += 7) {
            addProp(cur, tx, ty, 5, 1, 'table');
          }
        }
        addProp(cur, r.x + 1, r.y + 1, 3, 1, 'counter');
      } else if (style === 'toilet') {
        for (let tx = r.x + 2; tx < r.x + r.w - 2; tx += 3) {
          addProp(cur, tx, r.y + 1, 2, 2, 'stall');
        }
        for (let tx = r.x + 2; tx < r.x + r.w - 1; tx += 3) {
          addProp(cur, tx, r.y + r.h - 2, 1, 1, 'sink');
        }
      } else if (style === 'corridor') {
        for (let tx = r.x + 1; tx < r.x + r.w - 1; tx += 3) {
          addProp(cur, tx, r.y + 1, 1, 2, 'locker');
        }
        addProp(cur, r.x + r.w - 2, r.y + r.h - 2, 1, 1, 'bin');
        addProp(cur, r.x + 2, r.y + r.h - 2, 2, 1, 'bench');
      } else {
        for (let tx = r.x + 2; tx < r.x + r.w - 2; tx += 5) {
          addProp(cur, tx, r.y + 1, 2, 2, 'stairs');
        }
        addProp(cur, r.x + r.w - 2, r.y + 2, 1, 1, 'plant');
        addProp(cur, r.x + 1, r.y + r.h - 2, 1, 1, 'vending');
      }
    });

    // 随机小装饰
    const deco = THEMES[cur.conf.theme].deco;
    for (let i = 0; i < 60; i++) {
      const rx = G.rand(2, W - 3);
      const ry = G.rand(2, cur.h - 3);
      if (cur.tiles[idx(rx, ry, W)] !== 0) continue;
      cur.stains.push({
        x: rx * TS + G.rand(0, 7),
        y: ry * TS + G.rand(0, 7),
        r: G.rand(1.5, 5),
        kind: G.pick(deco),
        rot: G.rand(0, TAU),
      });
    }
  }

  /* ---------------- 预渲染 ---------------- */
  function bake(cur) {
    const cv = document.createElement('canvas');
    cv.width = cur.w * TS;
    cv.height = cur.h * TS;
    const ctx = cv.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    const th = cur.theme;
    const W = cur.w;
    const H = cur.h;

    ctx.fillStyle = th.wall;
    ctx.fillRect(0, 0, cv.width, cv.height);

    // 地板
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        if (cur.tiles[idx(x, y, W)] === 1) continue;
        const px = x * TS;
        const py = y * TS;
        const alt = (x + y) % 2 === 0;
        const floorTile = tileImg[cur.conf.theme + '/floor-' + (alt ? 'a' : 'b')];
        if (floorTile && floorTile.ready) {
          ctx.drawImage(floorTile, px, py);
          continue;
        }
        let col = alt ? th.floorA : th.floorB;
        ctx.fillStyle = col;
        ctx.fillRect(px, py, TS, TS);
        // 纹理
        if (cur.conf.theme === 'classroom') {
          ctx.fillStyle = 'rgba(0,0,0,.16)';
          ctx.fillRect(px, py + 7, TS, 1);
          ctx.fillStyle = 'rgba(0,0,0,.22)';
          ctx.fillRect(px + G.randInt(0, 6), py, 1, TS);
          ctx.fillStyle = 'rgba(255,255,255,.03)';
          ctx.fillRect(px, py + 2, TS, 1);
        } else if (cur.conf.theme === 'toilet') {
          ctx.fillStyle = th.grout;
          ctx.fillRect(px, py, 1, TS);
          ctx.fillRect(px, py, TS, 1);
          ctx.fillRect(px + 4, py + 4, 1, 4);
          ctx.fillRect(px + 4, py + 4, 4, 1);
          ctx.fillStyle = 'rgba(255,255,255,.05)';
          ctx.fillRect(px + 1, py + 1, 3, 3);
        } else if (cur.conf.theme === 'canteen') {
          ctx.fillStyle = th.grout;
          ctx.fillRect(px, py, 1, TS);
          ctx.fillRect(px, py, TS, 1);
          ctx.fillStyle = 'rgba(255,255,255,.03)';
          ctx.fillRect(px + 1, py + 1, TS - 2, 1);
        } else if (cur.conf.theme === 'stair') {
          if ((x * 3 + y * 5) % 7 === 0) {
            ctx.fillStyle = 'rgba(255,255,255,.05)';
            ctx.fillRect(px + 2, py + 2, 1, 1);
            ctx.fillRect(px + 5, py + 4, 1, 1);
          }
          ctx.fillStyle = 'rgba(0,0,0,.1)';
          ctx.fillRect(px, py, 1, TS);
          ctx.fillRect(px, py, TS, 1);
        } else {
          ctx.fillStyle = th.grout;
          ctx.fillRect(px, py, 1, TS);
          ctx.fillRect(px, py, TS, 1);
          if ((x * 7 + y * 13) % 11 === 0) {
            ctx.fillStyle = 'rgba(0,0,0,.14)';
            ctx.fillRect(px + 2, py + 3, 3, 1);
          }
        }
      }
    }

    // 地板污渍
    cur.stains.forEach((s) => {
      if (s.kind === 'paper') {
        ctx.fillStyle = 'rgba(220,214,196,.5)';
        ctx.fillRect(s.x, s.y, 3, 2);
        ctx.fillStyle = 'rgba(0,0,0,.12)';
        ctx.fillRect(s.x, s.y + 2, 3, 1);
      } else if (s.kind === 'puddle') {
        ctx.fillStyle = 'rgba(90,150,165,.22)';
        ctx.beginPath();
        ctx.ellipse(s.x, s.y, s.r * 1.6, s.r, 0, 0, TAU);
        ctx.fill();
      } else if (s.kind === 'chalk') {
        ctx.fillStyle = 'rgba(230,230,220,.16)';
        ctx.fillRect(s.x, s.y, s.r * 2, 1);
      } else if (s.kind === 'litter') {
        ctx.fillStyle = 'rgba(180,170,150,.3)';
        ctx.fillRect(s.x, s.y, 2, 1);
      } else if (s.kind === 'scorch') {
        // 烈焰房：焦黑烧痕
        ctx.fillStyle = 'rgba(20,10,6,.5)';
        ctx.beginPath();
        ctx.ellipse(s.x, s.y, s.r * 1.5, s.r, 0, 0, TAU);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,120,60,.1)';
        ctx.beginPath();
        ctx.ellipse(s.x, s.y, s.r * 1.9, s.r * 1.3, 0, 0, TAU);
        ctx.fill();
      } else if (s.kind === 'ember') {
        // 烈焰房：余烬火星
        ctx.fillStyle = 'rgba(255,140,70,.4)';
        ctx.fillRect(s.x, s.y, 1.4, 1.4);
        ctx.fillStyle = 'rgba(255,200,120,.3)';
        ctx.fillRect(s.x + 2, s.y + 1, 1, 1);
      } else if (s.kind === 'frost') {
        // 寒冰房：霜纹
        ctx.fillStyle = 'rgba(190,230,255,.28)';
        ctx.beginPath();
        ctx.ellipse(s.x, s.y, s.r * 1.4, s.r, 0, 0, TAU);
        ctx.fill();
        ctx.strokeStyle = 'rgba(230,248,255,.4)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(s.x - s.r, s.y);
        ctx.lineTo(s.x + s.r, s.y);
        ctx.moveTo(s.x, s.y - s.r * 0.8);
        ctx.lineTo(s.x, s.y + s.r * 0.8);
        ctx.stroke();
      } else if (s.kind === 'ice') {
        // 寒冰房：碎冰碴
        ctx.fillStyle = 'rgba(210,240,255,.45)';
        ctx.fillRect(s.x, s.y, 2, 1);
        ctx.fillRect(s.x + 1, s.y + 2, 1, 2);
        ctx.fillStyle = 'rgba(160,220,250,.3)';
        ctx.fillRect(s.x - 1, s.y + 1, 1, 1);
      } else if (s.kind === 'moss') {
        // 荆木房：苔藓
        ctx.fillStyle = 'rgba(110,180,80,.35)';
        ctx.beginPath();
        ctx.ellipse(s.x, s.y, s.r * 1.5, s.r * 1.1, 0, 0, TAU);
        ctx.fill();
        ctx.fillStyle = 'rgba(150,210,110,.25)';
        ctx.beginPath();
        ctx.ellipse(s.x + 1, s.y - 1, s.r * 0.8, s.r * 0.6, 0, 0, TAU);
        ctx.fill();
      } else if (s.kind === 'leaf') {
        // 荆木房：落叶
        ctx.fillStyle = 'rgba(180,200,90,.5)';
        ctx.fillRect(s.x, s.y, 2, 1);
        ctx.fillStyle = 'rgba(140,170,60,.45)';
        ctx.fillRect(s.x + 2, s.y + 2, 2, 1);
      } else if (s.kind === 'rubble') {
        // 裂土房：碎石
        ctx.fillStyle = 'rgba(90,72,48,.55)';
        ctx.fillRect(s.x, s.y, 2, 2);
        ctx.fillStyle = 'rgba(140,112,72,.4)';
        ctx.fillRect(s.x + 2, s.y + 1, 1.6, 1.6);
        ctx.fillStyle = 'rgba(60,46,30,.45)';
        ctx.fillRect(s.x - 1, s.y + 2, 1.4, 1.4);
      } else if (s.kind === 'crack') {
        // 裂土房：地裂
        ctx.strokeStyle = 'rgba(30,20,10,.55)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(s.x - s.r, s.y);
        ctx.lineTo(s.x, s.y + 1);
        ctx.lineTo(s.x + s.r, s.y - 1);
        ctx.stroke();
      } else if (s.kind === 'pool') {
        // 潮水房：积水
        ctx.fillStyle = 'rgba(80,200,230,.22)';
        ctx.beginPath();
        ctx.ellipse(s.x, s.y, s.r * 1.8, s.r * 1.1, 0, 0, TAU);
        ctx.fill();
        ctx.fillStyle = 'rgba(180,240,255,.18)';
        ctx.beginPath();
        ctx.ellipse(s.x - 1, s.y - 1, s.r * 0.9, s.r * 0.5, 0, 0, TAU);
        ctx.fill();
      } else if (s.kind === 'wet') {
        // 潮水房：湿痕
        ctx.fillStyle = 'rgba(120,210,240,.2)';
        ctx.fillRect(s.x, s.y, s.r * 1.6, 1);
        ctx.fillStyle = 'rgba(150,230,250,.15)';
        ctx.fillRect(s.x + 1, s.y + 2, s.r, 1);
      } else {
        ctx.fillStyle = 'rgba(0,0,0,.14)';
        ctx.fillRect(s.x, s.y, s.r, s.r);
      }
    });

    // 墙体的立体面
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        if (cur.tiles[idx(x, y, W)] !== 1) continue;
        const px = x * TS;
        const py = y * TS;
        const openBelow = y + 1 < H && cur.tiles[idx(x, y + 1, W)] === 0;
        const openAbove = y > 0 && cur.tiles[idx(x, y - 1, W)] === 0;
        const openLeft = x > 0 && cur.tiles[idx(x - 1, y, W)] === 0;
        const openRight = x + 1 < W && cur.tiles[idx(x + 1, y, W)] === 0;
        const topTile = tileImg[cur.conf.theme + '/wall-top'];
        const sideTile = tileImg[cur.conf.theme + '/wall-side'];
        ctx.fillStyle = th.wall;
        ctx.fillRect(px, py, TS, TS);
        if (openBelow || openLeft || openRight) {
          if (topTile && topTile.ready) {
            ctx.drawImage(topTile, 0, 0, TS, 3, px, py, TS, 3);
          } else {
            ctx.fillStyle = th.wallTop;
            ctx.fillRect(px, py, TS, 3);
            ctx.fillStyle = 'rgba(255,255,255,.05)';
            ctx.fillRect(px, py, TS, 1);
          }
        }
        if (openBelow) {
          if (sideTile && sideTile.ready) {
            ctx.drawImage(sideTile, 0, 5, TS, 3, px, py + 5, TS, 3);
          } else {
            ctx.fillStyle = th.wallSide;
            ctx.fillRect(px, py + 5, TS, 3);
            ctx.fillStyle = 'rgba(0,0,0,.4)';
            ctx.fillRect(px, py + 7, TS, 2);
          }
          ctx.fillStyle = 'rgba(0,0,0,.22)';
          ctx.fillRect(px, py + 9, TS, 4);
        }
        if (openAbove) {
          ctx.fillStyle = 'rgba(0,0,0,.18)';
          ctx.fillRect(px, py + TS - 2, TS, 2);
        }
        if (openLeft) {
          ctx.fillStyle = 'rgba(0,0,0,.2)';
          ctx.fillRect(px, py, 2, TS);
        }
        if (openRight) {
          ctx.fillStyle = 'rgba(0,0,0,.2)';
          ctx.fillRect(px + TS - 2, py, 2, TS);
        }
      }
    }

    // 教室里墙上的黑板
    if (cur.conf.theme === 'classroom') {
      cur.rooms.forEach((r) => {
        if (r.w < 8) return;
        const bx = (r.x + 2) * TS;
        const by = (r.y - 1) * TS;
        ctx.fillStyle = '#1f3a2b';
        ctx.fillRect(bx, by + 2, (r.w - 4) * TS, 10);
        ctx.fillStyle = '#33553f';
        ctx.fillRect(bx + 1, by + 3, (r.w - 4) * TS - 2, 8);
        ctx.fillStyle = 'rgba(230,240,225,.35)';
        for (let i = 0; i < 4; i++) ctx.fillRect(bx + 6 + i * 14, by + 5 + (i % 2) * 2, 10, 1);
        ctx.fillStyle = '#8a6a3a';
        ctx.fillRect(bx, by + 12, (r.w - 4) * TS, 2);
      });
    }

    // 家具
    cur.props.forEach((p) => drawProp(ctx, p, cur));

    // 灯光
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    cur.lamps.forEach((l) => {
      const g = ctx.createRadialGradient(l.x, l.y, 2, l.x, l.y, l.r);
      g.addColorStop(0, hexA(l.col, 0.36));
      g.addColorStop(0.5, hexA(l.col, 0.16));
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(l.x, l.y, l.r, 0, TAU);
      ctx.fill();
      // 灯具本体
      ctx.fillStyle = hexA(l.col, 0.9);
      ctx.fillRect(l.x - 3, l.y - 1, 6, 2);
    });
    ctx.restore();

    // 整体压暗
    ctx.fillStyle = 'rgba(6,9,16,.14)';
    ctx.fillRect(0, 0, cv.width, cv.height);

    return cv;
  }

  function hexA(hex, a) {
    const n = parseInt(hex.slice(1), 16);
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
  }

  function drawProp(ctx, p, cur) {
    const { x, y, w, h, kind } = p;
    const style = cur.conf.theme;
    // 阴影
    ctx.fillStyle = 'rgba(0,0,0,.3)';
    ctx.fillRect(x + 2, y + h - 3, w, 4);

    if (kind === 'block') {
      const variants = ['fire', 'ice', 'wood', 'earth', 'water'];
      const idx = L.LEVELS.indexOf(cur.conf);
      const variant = cur.isBossRoom ? variants[idx] || 'plain' : 'plain';
      const img = blockImg[variant];
      if (img && img.ready) {
        ctx.drawImage(img, x, y, w, h);
        return;
      }
    } else {
      const img = propImg[style + '/' + kind];
      if (img && img.ready) {
        ctx.drawImage(img, x, y, w, h);
        return;
      }
    }

    if (kind === 'desk') {
      ctx.fillStyle = '#8a6437';
      ctx.fillRect(x, y, w, 5);
      ctx.fillStyle = '#a67c45';
      ctx.fillRect(x + 1, y, w - 2, 3);
      ctx.fillStyle = '#5f4425';
      ctx.fillRect(x + 2, y + 5, 2, 3);
      ctx.fillRect(x + w - 4, y + 5, 2, 3);
      ctx.fillStyle = 'rgba(0,0,0,.18)';
      ctx.fillRect(x, y + 4, w, 1);
    } else if (kind === 'block') {
      // 石墩掩体：怪物房立柱与障碍
      ctx.fillStyle = '#2c333f';
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = '#49536a';
      ctx.fillRect(x + 1, y + 1, w - 2, h - 3);
      ctx.fillStyle = '#5d6980';
      ctx.fillRect(x + 1, y + 1, w - 2, 2);
      ctx.fillStyle = '#232935';
      ctx.fillRect(x + 2, y + h - 4, w - 4, 3);
      ctx.fillStyle = 'rgba(255,255,255,.08)';
      ctx.fillRect(x + 2, y + 4, 2, h - 8);
    } else if (kind === 'chair') {
      ctx.fillStyle = '#6b4b2a';
      ctx.fillRect(x + 1, y + 1, 5, 3);
      ctx.fillStyle = '#8a6238';
      ctx.fillRect(x + 1, y + 1, 5, 1);
      ctx.fillStyle = '#4a3320';
      ctx.fillRect(x + 2, y + 4, 1, 3);
      ctx.fillRect(x + 4, y + 4, 1, 3);
    } else if (kind === 'podium') {
      ctx.fillStyle = '#7a5730';
      ctx.fillRect(x + 1, y, w - 2, h - 2);
      ctx.fillStyle = '#9a7240';
      ctx.fillRect(x + 1, y, w - 2, 3);
      ctx.fillStyle = 'rgba(0,0,0,.25)';
      ctx.fillRect(x + 2, y + 4, w - 4, 1);
    } else if (kind === 'locker') {
      ctx.fillStyle = '#33485c';
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = '#40596f';
      ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
      ctx.fillStyle = '#22323f';
      ctx.fillRect(x + 3, y + 2, 1, h - 5);
      ctx.fillStyle = 'rgba(180,205,225,.25)';
      for (let i = 0; i < 3; i++) ctx.fillRect(x + 5, y + 3 + i * 3, 2, 1);
      ctx.fillStyle = '#c9a86a';
      ctx.fillRect(x + 6, y + h - 7, 1, 2);
    } else if (kind === 'bench') {
      ctx.fillStyle = '#5b4128';
      ctx.fillRect(x, y + 2, w, 4);
      ctx.fillStyle = '#7d5a38';
      ctx.fillRect(x, y + 2, w, 2);
      ctx.fillStyle = '#3b2a19';
      ctx.fillRect(x + 1, y + 6, 2, 2);
      ctx.fillRect(x + w - 3, y + 6, 2, 2);
    } else if (kind === 'bin') {
      ctx.fillStyle = '#3d4a54';
      ctx.fillRect(x + 1, y + 1, 6, 7);
      ctx.fillStyle = '#55646f';
      ctx.fillRect(x + 2, y + 2, 4, 5);
      ctx.fillStyle = '#8fa0a8';
      ctx.fillRect(x + 1, y + 1, 6, 1);
    } else if (kind === 'vending') {
      ctx.fillStyle = '#2f3a48';
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = '#46607a';
      ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
      ctx.fillStyle = 'rgba(120,210,255,.5)';
      ctx.fillRect(x + 3, y + 3, w - 6, h - 10);
      ctx.fillStyle = 'rgba(255,255,255,.35)';
      for (let i = 0; i < 3; i++) ctx.fillRect(x + 4, y + 4 + i * 2, 3, 1);
      ctx.fillStyle = '#1b232c';
      ctx.fillRect(x + 3, y + h - 5, w - 6, 2);
    } else if (kind === 'plant') {
      ctx.fillStyle = '#5a4632';
      ctx.fillRect(x + 1, y + 5, 6, 3);
      ctx.fillStyle = '#7d6444';
      ctx.fillRect(x + 1, y + 5, 6, 1);
      ctx.fillStyle = '#3f7a4a';
      ctx.fillRect(x + 2, y + 1, 4, 5);
      ctx.fillRect(x, y + 2, 2, 3);
      ctx.fillRect(x + 6, y + 2, 2, 3);
      ctx.fillStyle = '#5ba165';
      ctx.fillRect(x + 3, y, 2, 3);
    } else if (kind === 'stairs') {
      ctx.fillStyle = '#5c6470';
      ctx.fillRect(x, y, w, h);
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = i % 2 ? '#6e7784' : '#565e69';
        ctx.fillRect(x + 1, y + 2 + i * 3, w - 2, 2);
        ctx.fillStyle = 'rgba(255,255,255,.06)';
        ctx.fillRect(x + 1, y + 2 + i * 3, w - 2, 1);
      }
      ctx.fillStyle = 'rgba(0,0,0,.3)';
      ctx.fillRect(x, y, w, 2);
    } else if (kind === 'stall') {
      // 隔间：三面挡板 + 马桶
      ctx.fillStyle = '#4e6a6f';
      ctx.fillRect(x, y, w, 3);
      ctx.fillRect(x, y, 3, h);
      ctx.fillRect(x + w - 3, y, 3, h);
      ctx.fillStyle = 'rgba(0,0,0,.2)';
      ctx.fillRect(x + 3, y + h - 2, w - 6, 2);
      ctx.fillStyle = '#7d9ba1';
      ctx.fillRect(x + 3, y + 3, w - 6, h - 6);
      ctx.fillStyle = '#6b8b92';
      ctx.fillRect(x + 3, y + 3, w - 6, 2);
      // 马桶
      ctx.fillStyle = '#e8f0f2';
      ctx.fillRect(x + w / 2 - 2, y + h - 8, 5, 4);
      ctx.fillStyle = '#c4d4d8';
      ctx.fillRect(x + w / 2 - 1, y + h - 9, 3, 2);
    } else if (kind === 'sink') {
      ctx.fillStyle = '#c8d6da';
      ctx.fillRect(x + 1, y + 3, 6, 4);
      ctx.fillStyle = '#eef6f8';
      ctx.fillRect(x + 2, y + 3, 4, 2);
      ctx.fillStyle = '#8fa3a8';
      ctx.fillRect(x + 3, y + 1, 2, 2);
      ctx.fillStyle = 'rgba(120,190,200,.4)';
      ctx.fillRect(x + 3, y + 7, 2, 1);
    } else if (kind === 'table') {
      ctx.fillStyle = '#6b4a2c';
      ctx.fillRect(x, y + 2, w, 6);
      ctx.fillStyle = '#8d6439';
      ctx.fillRect(x, y + 2, w, 3);
      ctx.fillStyle = '#4c3320';
      ctx.fillRect(x + 2, y + 8, 2, 2);
      ctx.fillRect(x + w - 4, y + 8, 2, 2);
      ctx.fillStyle = 'rgba(255,255,255,.07)';
      ctx.fillRect(x + 1, y + 2, w - 2, 1);
      // 托盘
      ctx.fillStyle = '#c7b58f';
      ctx.fillRect(x + 6, y + 3, 4, 2);
    } else if (kind === 'counter') {
      ctx.fillStyle = '#6d7b86';
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = '#95a5b2';
      ctx.fillRect(x, y, w, 2);
      ctx.fillStyle = '#48545d';
      ctx.fillRect(x + 2, y + 4, w - 4, 2);
      ctx.fillStyle = 'rgba(255,255,255,.1)';
      ctx.fillRect(x + 2, y + 2, w - 4, 1);
    } else {
      ctx.fillStyle = '#4a5460';
      ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
    }
  }

  const TAU = Math.PI * 2;
})();
