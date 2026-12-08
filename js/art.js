/* 像素美术：全部用矩形/扫描线绘制，保证像素风 */
(function () {
  const G = window.G;
  const A = (G.Art = {});
  const TAU = Math.PI * 2;

  const R = (ctx, x, y, w, h, c, a) => {
    if (!w || !h) return;
    if (a !== undefined) ctx.globalAlpha = a;
    ctx.fillStyle = c;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
    if (a !== undefined) ctx.globalAlpha = 1;
  };
  A.R = R;

  /** 扫描线椭圆，边缘像素硬朗 */
  A.ell = (ctx, cx, cy, rx, ry, c, a) => {
    if (rx <= 0 || ry <= 0) return;
    if (a !== undefined) ctx.globalAlpha = a;
    ctx.fillStyle = c;
    const top = Math.round(cy - ry);
    const bot = Math.round(cy + ry);
    for (let y = top; y < bot; y++) {
      const dy = (y + 0.5 - cy) / ry;
      if (Math.abs(dy) > 1) continue;
      const w = rx * Math.sqrt(1 - dy * dy);
      if (w < 0.5) continue;
      ctx.fillRect(Math.round(cx - w), y, Math.max(1, Math.round(w * 2)), 1);
    }
    if (a !== undefined) ctx.globalAlpha = 1;
  };

  A.shadow = (ctx, x, y, rx, ry, a = 0.4) => {
    A.ell(ctx, x, y, rx, ry, '#000000', a);
  };

  A.glow = (ctx, x, y, r, color, a) => {
    if (r <= 1 || a <= 0.005) return;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = a;
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
    ctx.restore();
  };

  A.line = (ctx, x1, y1, x2, y2, c, w = 1) => {
    ctx.strokeStyle = c;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  };

  /* ---------------- 武器（本地坐标，朝 +x） ---------------- */
  const weaponColors = {
    bow: '#8a6238',
    sword: '#dbe4f2',
    axe: '#ccd6e4',
    staff: '#7a5a3a',
  };

  // 外部武器贴图：32×32，握持点固定在 (10,16)；未加载或失败时回退下面的程序化绘制。
  const WEAPON_ORIGIN = { x: 10, y: 16 };
  const weaponSheets = Object.create(null);
  ['bow', 'sword', 'axe', 'staff'].forEach((id) => {
    const img = new Image();
    img.src = 'assets/art/weapons/' + id + '.png';
    img.onload = () => { img.ready = true; };
    weaponSheets[id] = img;
  });

  A.weapon = (ctx, id, t) => {
    const img = weaponSheets[id];
    if (img && img.ready) {
      if (id === 'staff') {
        const p = 1 + Math.sin((t || 0) * 4) * 0.2;
        A.glow(ctx, 9, 0, 7 * p, 'rgba(120,200,255,.5)', 0.4);
      }
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, -WEAPON_ORIGIN.x, -WEAPON_ORIGIN.y);
      ctx.restore();
      return;
    }
    if (id === 'sword') {
      R(ctx, -3, -1, 5, 2, '#43301f');
      R(ctx, 2, -4, 2, 8, '#b9863f');
      R(ctx, 3, -3, 1, 6, '#7c5726');
      R(ctx, 4, -1.5, 12, 3, '#c9d6e8');
      R(ctx, 4, -1.5, 12, 1, '#f4f9ff');
      R(ctx, 14, -1.5, 2, 3, '#8fa2bd');
      R(ctx, 4, 0.5, 11, 1, '#8496ae');
    } else if (id === 'axe') {
      R(ctx, -3, -1, 17, 2, '#6a4a2a');
      R(ctx, -3, -1, 17, 1, '#8a6338');
      R(ctx, 10, -6, 4, 12, '#9fb0c4');
      R(ctx, 14, -5, 3, 10, '#d5e0ee');
      R(ctx, 14, -5, 1, 10, '#f4f9ff');
      R(ctx, 9, -6, 2, 12, '#65788f');
      R(ctx, 16, -3, 1, 6, '#b7c6d8');
    } else if (id === 'bow') {
      ctx.strokeStyle = '#8a6238';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(4, 0, 8, -1.15, 1.15);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(235,240,255,.6)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(7.2, -7.2);
      ctx.lineTo(2, 0);
      ctx.lineTo(7.2, 7.2);
      ctx.stroke();
      R(ctx, 0, -0.5, 12, 1, '#c9a06a');
      R(ctx, 11, -1.5, 2, 3, '#e6eefb');
      R(ctx, -2, -1.5, 3, 3, '#c9d6e8');
    } else if (id === 'staff') {
      R(ctx, -3, -1, 15, 2, '#6b4b31');
      R(ctx, -3, -1, 15, 1, '#8e6742');
      const p = 1 + Math.sin(t * 4) * 0.2;
      A.glow(ctx, 15, 0, 9, 'rgba(120,200,255,.55)', 0.5);
      A.ell(ctx, 15, 0, 3.2 * p, 3.2 * p, '#63c6f0');
      A.ell(ctx, 14.4, -0.8, 1.8, 1.8, '#d9f6ff');
    }
  };

  /* ---------------- 玩家 ---------------- */
  const P = {
    skin: '#e8bb92',
    skinD: '#c1906a',
    armor: '#546c8c',
    armorD: '#33445f',
    armorL: '#7f96b4',
    cape: '#8f3a3d',
    capeD: '#66262a',
    boot: '#222b3d',
    gold: '#d9b268',
  };

  /* ---------------- 角色立绘：外部 sprite sheet ---------------- */
  // 两张 64×64 网格表（13 列 × 21 行）；每 4 行一组，行序：背面(上) / 左 / 正面(下) / 右
  // male = assets/hero.png，female = assets/hero-female.png；缺图或未就绪时回退男角色。
  const heroSheets = { male: new Image(), female: new Image() };
  heroSheets.male.src = 'assets/hero.png';
  heroSheets.female.src = 'assets/hero-female.png';
  Object.keys(heroSheets).forEach((k) => {
    const img = heroSheets[k];
    img.onload = () => { img.ready = true; };
  });
  let heroGender = 'male';
  const heroSheet = () => (heroSheets[heroGender].ready ? heroSheets[heroGender] : heroSheets.male);
  A.heroGender = () => heroGender;
  A.setHeroGender = (g) => {
    heroGender = g === 'female' ? 'female' : 'male';
    return heroGender;
  };
  A.heroReady = () => heroSheet().ready;

  const HERO_SET = {
    idle: { rows: [0, 1, 2, 3], frames: 7 },
    walk: { rows: [4, 5, 6, 7], frames: 8 },
    swing: { rows: [16, 17, 18, 19], frames: 13 },
  };
  // 行索引：0 背面 / 1 朝左 / 2 正面 / 3 朝右
  const HERO_FRONT = 2;
  const HERO_BACK = 0;
  const HERO_LEFT = 1;
  const HERO_RIGHT = 3;
  const HERO_SCALE = 0.36;

  /* ---------------- 外部小怪 / 首领精灵表 ---------------- */
  // 每种一张横向 6 帧表：0–3 行走/漂浮，4–5 攻击；单帧底部对齐、朝右。
  const ENEMY_CELL = 32;
  const BOSS_CELL = 96;
  const enemySheets = Object.create(null);
  const bossSheets = Object.create(null);
  ['slime', 'skeleton', 'archer', 'zombie', 'ghost', 'lich'].forEach((type) => {
    const img = new Image();
    img.src = 'assets/art/enemies/' + type + '.png';
    img.onload = () => { img.ready = true; };
    enemySheets[type] = img;
  });
  ['dragon', 'demon', 'mage', 'mech', 'augment'].forEach((kind) => {
    const img = new Image();
    img.src = 'assets/art/bosses/' + kind + '.png';
    img.onload = () => { img.ready = true; };
    bossSheets[kind] = img;
  });
  const enemyFrame = (e) =>
    e.atkCd > 1.6 ? 4 + (Math.floor(e.t * 8) % 2) : Math.floor(e.t * 8) % 4;
  const bossFrame = (e) =>
    e.act ? 4 + (Math.floor(e.t * 6) % 2) : Math.floor(e.t * 4) % 4;
  const drawSheet = (ctx, img, cell, frame, face) => {
    if (!img || !img.ready) return false;
    ctx.save();
    if (face < 0) ctx.scale(-1, 1);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, frame * cell, 0, cell, cell, -cell / 2, -cell + 1, cell, cell);
    ctx.restore();
    return true;
  };

  function heroDir(p) {
    const ax = p.aimX === undefined ? Math.cos(p.aim || 0) : p.aimX;
    const ay = p.aimY === undefined ? Math.sin(p.aim || 0) : p.aimY;
    if (ay < -0.45) return HERO_BACK;
    if (ax > 0.45) return HERO_RIGHT;
    if (ax < -0.45) return HERO_LEFT;
    return HERO_FRONT;
  }

  function heroFrame(p) {
    let set = HERO_SET.idle;
    let col = 0;
    if (p.swing > 0 && p.swingMax > 0) {
      set = HERO_SET.swing;
      const t = 1 - p.swing / p.swingMax;
      col = Math.min(set.frames - 1, Math.floor(t * set.frames));
    } else if (p.moving) {
      set = HERO_SET.walk;
      col = Math.floor((p.walkT || 0) * 9) % set.frames;
    }
    return { row: set.rows[heroDir(p)], col, set };
  }

  /** 图片尚未载入时的后备像素小人 */
  const fallbackPlayer = (ctx, p) => {
    const x = Math.round(p.x);
    const y = Math.round(p.y);
    const walk = p.moving ? Math.sin(p.walkT * 14) : 0;
    const bob = p.moving ? Math.abs(Math.cos(p.walkT * 14)) * 0.9 : 0;
    const face = p.aimX < -0.2 ? -1 : 1;
    const by = y - bob;

    A.shadow(ctx, x, y + 0.5, 5, 2, 0.42);

    // 披风
    const sway = Math.sin(p.walkT * 7 + 1) * 1.2;
    R(ctx, x - 4, by - 12, 8, 8, P.capeD);
    R(ctx, x - 4 + sway, by - 8, 8, 4, P.capeD);
    R(ctx, x - 3, by - 12, 6, 5, P.cape);

    // 腿
    const l1 = walk * 1.6;
    const l2 = -walk * 1.6;
    R(ctx, x - 3 + l1, y - 4, 2, 4, P.armorD);
    R(ctx, x + 1 + l2, y - 4, 2, 4, P.armorD);
    R(ctx, x - 3.5 + l1, y - 1, 3, 2, P.boot);
    R(ctx, x + 0.8 + l2, y - 1, 3, 2, P.boot);

    // 躯干
    R(ctx, x - 3.5, by - 11, 7, 7, P.armorD);
    R(ctx, x - 3, by - 11, 6, 6, P.armor);
    R(ctx, x - 3, by - 11, 6, 2, P.armorL);
    R(ctx, x - 3.5, by - 6, 7, 1.5, P.gold);
    R(ctx, x - 1.5, by - 6, 3, 1.5, '#a97c33');
    // 肩甲
    R(ctx, x - 5, by - 11.5, 2.5, 3.5, P.armorL);
    R(ctx, x + 2.5, by - 11.5, 2.5, 3.5, P.armorL);

    // 头
    R(ctx, x - 2, by - 16.5, 4.5, 5, P.skin);
    R(ctx, x - 2, by - 16.5, 4.5, 2, P.armorL);
    R(ctx, x - 2.5, by - 15.5, 5.5, 1, P.armorD);
    R(ctx, x + (face > 0 ? 1 : -1.8), by - 14, 1.2, 1.2, '#1a2233'); // 眼
    R(ctx, x - 2.2, by - 12, 4.6, 1, P.skinD);
    // 头盔顶冠
    R(ctx, x - 0.8, by - 18, 2, 2, P.gold);

    // 武器
    ctx.save();
    ctx.translate(x, by - 8.5);
    ctx.rotate(p.aim);
    A.weapon(ctx, p.weapon, p.walkT);
    ctx.restore();
  };

  /** 玩家角色：使用 sprite sheet 的待机 / 行走 / 挥砍帧 */
  A.player = (ctx, p) => {
    const sheet = heroSheet();
    if (!sheet.ready) return fallbackPlayer(ctx, p);
    const x = Math.round(p.x);
    const y = Math.round(p.y);
    const f = heroFrame(p);
    const s = HERO_SCALE;

    A.shadow(ctx, x, y + 0.5, 5, 2, 0.42);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    // 图内脚底约在 y=63，令其对齐世界坐标 (x, y)
    ctx.drawImage(sheet, f.col * 64, f.row * 64, 64, 64, x - 32 * s, y - 63 * s, 64 * s, 64 * s);
    ctx.restore();

    // 弓 / 法杖仍需叠加显示以区分武器；挥砍帧自带剑，近战挥砍时不叠加
    const swinging = f.set === HERO_SET.swing && (p.weapon === 'sword' || p.weapon === 'axe');
    if (!swinging) {
      ctx.save();
      // 叠画在腰间，避免挡住脸部
      ctx.translate(x, y - 6.5);
      ctx.rotate(p.aim || 0);
      A.weapon(ctx, p.weapon, p.walkT || 0);
      ctx.restore();
    }
  };

  /** 菜单角色档案立绘 */
  A.heroPortrait = (canvas) => {
    if (!canvas) return;
    const draw = () => {
      const sheet = heroSheet();
      if (!sheet.ready) return;
      const c = canvas.getContext('2d');
      const w = canvas.width;
      const h = canvas.height;
      c.clearRect(0, 0, w, h);
      c.imageSmoothingEnabled = false;
      const g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#1b2432');
      g.addColorStop(1, '#0a0e15');
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      // 正面待机帧（第 3 行第 1 格），保证立绘露出双眼
      c.drawImage(sheet, 0, HERO_FRONT * 64, 64, 64, 0, 0, w, h);
    };
    draw();
    if (!heroSheet().ready) heroSheet().addEventListener('load', draw, { once: true });
  };

  /* ---------------- 小怪（本地坐标：脚底为 0,0） ---------------- */
  const slime = (ctx, t, s, pal) => {
    const sq = Math.sin(t * 7) * 0.7;
    const hop = Math.max(0, Math.sin(t * 3.2)) * 1.6;
    ctx.translate(0, -hop);
    A.shadow(ctx, 0, hop + 0.5, 5.5 * s, 1.8, 0.35);
    A.ell(ctx, 0, -3.6 * s, 6 * s, (4 * s - sq * 0.4), pal.d);
    A.ell(ctx, 0, -4.2 * s, 5.2 * s, (3.6 * s - sq * 0.4), pal.m);
    A.ell(ctx, -1.6 * s, -5.4 * s, 2.2 * s, 1.4 * s, pal.l);
    R(ctx, -2.2 * s, -4.4 * s, 1.4, 1.6, '#131a26');
    R(ctx, 1 * s, -4.4 * s, 1.4, 1.6, '#131a26');
    R(ctx, -1.9 * s, -4.1 * s, 0.7, 0.7, '#ffffff');
    R(ctx, 1.3 * s, -4.1 * s, 0.7, 0.7, '#ffffff');
    R(ctx, -1 * s, -2.4 * s, 2, 0.9, pal.d);
  };

  const skeleton = (ctx, t, s, pal, archer, hood) => {
    const walk = Math.sin(t * 8) * 1.4;
    A.shadow(ctx, 0, 0.5, 4.6 * s, 1.6, 0.35);
    // 腿
    R(ctx, -2.4 + walk, -4, 1.4, 4, pal.bone);
    R(ctx, 1 + -walk, -4, 1.4, 4, pal.bone);
    R(ctx, -3 + walk, -0.6, 2.4, 1.2, pal.boneD);
    R(ctx, 0.8 - walk, -0.6, 2.4, 1.2, pal.boneD);
    // 骨盆 / 肋骨
    R(ctx, -2.4, -5.6, 4.8, 1.6, pal.boneD);
    R(ctx, -2.8, -10, 5.6, 4.6, pal.boneD);
    R(ctx, -2.4, -9.8, 4.8, 3.8, pal.bone);
    R(ctx, -2.4, -8.8, 4.8, 0.8, pal.boneD);
    R(ctx, -2.4, -7.6, 4.2, 0.7, pal.boneD);
    // 手臂
    R(ctx, -3.6, -9.6, 1.4, 4, pal.bone);
    R(ctx, 2.4, -9.6, 1.4, 4, pal.bone);
    // 头骨
    R(ctx, -2.4, -15.4, 4.8, 4.6, pal.bone);
    R(ctx, -2.4, -15.4, 4.8, 1.2, '#f2efe0');
    R(ctx, -1.8, -14, 1.6, 1.6, '#16202c');
    R(ctx, 0.4, -14, 1.6, 1.6, '#16202c');
    R(ctx, -0.8, -12.4, 1.6, 0.8, '#8d8574');
    if (hood) {
      R(ctx, -3.2, -16.6, 6.4, 3, hood);
      R(ctx, -3.8, -14.4, 1.6, 5, hood);
      R(ctx, 2.4, -14.4, 1.6, 5, hood);
    }
    if (archer) {
      ctx.strokeStyle = '#8a6238';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(3.2, -7, 5.4, -1.2, 1.2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(230,240,255,.55)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(5.2, -11.6);
      ctx.lineTo(1.4, -7);
      ctx.lineTo(5.2, -2.4);
      ctx.stroke();
    } else {
      R(ctx, 2.6, -8.4, 1.2, 8, '#9aa7b8');
      R(ctx, 1.4, -2.4, 3.4, 1, '#7f5a2c');
    }
  };

  const zombie = (ctx, t, s, pal) => {
    const walk = Math.sin(t * 4) * 1.2;
    A.shadow(ctx, 0, 0.5, 5 * s, 1.8, 0.35);
    R(ctx, -3 + walk, -4, 2, 4, pal.d);
    R(ctx, 1.2 - walk, -4, 2, 4, pal.d);
    R(ctx, -3.6, -11, 7.2, 7.4, pal.shirt);
    R(ctx, -3, -10.6, 6, 6, pal.m);
    R(ctx, -3, -4.6, 6, 1.2, '#3d4657');
    // 破洞
    R(ctx, 0.8, -9, 1.6, 2.2, pal.shirt);
    R(ctx, -2.2, -6.6, 1.4, 1.4, pal.shirt);
    // 前伸的手臂
    R(ctx, 2.4, -9.6, 5.4, 2, pal.m);
    R(ctx, 6.6, -9.8, 2, 2.4, pal.d);
    R(ctx, -4.6, -9.2, 2.2, 2, pal.m);
    // 头
    R(ctx, -2.2, -16, 4.6, 5, pal.m);
    R(ctx, -2.2, -16, 4.6, 1.2, pal.l);
    R(ctx, -1.6, -14.4, 1.2, 1.2, '#1c2320');
    R(ctx, 0.8, -14.4, 1.2, 1.2, '#1c2320');
    R(ctx, -1.4, -12.4, 3, 1, '#2a3128');
    R(ctx, -0.4, -11.8, 1.2, 1.6, '#c0392b');
  };

  const ghost = (ctx, t, s, pal) => {
    const bob = Math.sin(t * 2.6) * 1.6;
    ctx.translate(0, -2 + bob);
    A.ell(ctx, 0, 5, 4.6, 1.6, '#000', 0.22);
    ctx.globalAlpha = 0.86;
    A.ell(ctx, 0, -6, 5 * s, 5.4 * s, pal.m);
    A.ell(ctx, 0, -4.4, 4.6 * s, 4.6 * s, pal.m);
    // 波浪下摆
    for (let i = 0; i < 3; i++) {
      const ox = -3.6 + i * 3.1 + Math.sin(t * 4 + i) * 0.8;
      R(ctx, ox, -1.4 + Math.sin(t * 5 + i) * 0.8, 2.4, 3.4, pal.m);
    }
    A.ell(ctx, -1.6, -8.4, 1.6, 1.8, '#101820');
    A.ell(ctx, 1.6, -8.4, 1.6, 1.8, '#101820');
    R(ctx, -1.6, -8.8, 1, 1, pal.eye);
    R(ctx, 1.2, -8.8, 1, 1, pal.eye);
    R(ctx, -1.2, -4.8, 2.4, 1, '#7f96a3');
    // 兜帽
    R(ctx, -4.6, -12.6, 9.2, 1.6, pal.d);
    R(ctx, -5, -12, 1.4, 4, pal.d);
    R(ctx, 3.6, -12, 1.4, 4, pal.d);
    ctx.globalAlpha = 1;
  };

  const lich = (ctx, t, s, pal) => {
    const bob = Math.sin(t * 2.2) * 1.4;
    ctx.translate(0, -2.4 + bob);
    A.ell(ctx, 0, 6, 5.4, 1.8, '#000', 0.28);
    A.glow(ctx, 0, -6, 16, pal.glow, 0.14);
    // 长袍
    R(ctx, -3.4, -12, 6.8, 4, pal.m);
    R(ctx, -4.6, -9, 9.2, 4, pal.m);
    R(ctx, -5.6, -5, 11.2, 4, pal.d);
    R(ctx, -6.2, -2.4, 12.4, 2, pal.d);
    R(ctx, -3.4, -12, 6.8, 1, pal.l);
    // 兜帽 + 骷髅脸
    R(ctx, -3.2, -16.6, 6.4, 5.4, pal.m);
    R(ctx, -3.8, -16.2, 1.6, 5, pal.d);
    R(ctx, 2.2, -16.2, 1.6, 5, pal.d);
    A.ell(ctx, 0, -14.2, 2.2, 2.4, '#e8e2cf');
    R(ctx, -1.6, -14.6, 1.2, 1.2, pal.glow);
    R(ctx, 0.5, -14.6, 1.2, 1.2, pal.glow);
    R(ctx, -0.6, -12.8, 1.2, 0.8, '#8b8574');
    // 法杖
    R(ctx, 4.6, -13, 1.4, 14, '#5b4230');
    A.glow(ctx, 5.2, -14.4, 7, pal.glow, 0.5);
    A.ell(ctx, 5.2, -14.4, 2.2, 2.2, pal.glow);
    A.ell(ctx, 4.6, -15, 1, 1, '#ffffff');
  };

  const PAL = {
    slime: { m: '#5fb36a', d: '#3c7f4e', l: '#a8e6a4' },
    skeleton: { bone: '#e9e4d2', boneD: '#b3ab92' },
    archer: { bone: '#e9e4d2', boneD: '#b3ab92' },
    zombie: { m: '#7e9a63', d: '#4d6440', l: '#a3c085', shirt: '#586274' },
    ghost: { m: '#bcd6e2', d: '#7b98a8', eye: '#8ff5e0' },
    lich: { m: '#3a2d54', d: '#241a38', l: '#5b477e', glow: '#7dffb4' },
  };

  A.enemyBody = (ctx, e, t) => {
    if (drawSheet(ctx, enemySheets[e.type], ENEMY_CELL, enemyFrame(e), e.faceX || 1)) return;
    switch (e.type) {
      case 'slime':
        return slime(ctx, t + e.seed, 1, PAL.slime);
      case 'skeleton':
        return skeleton(ctx, t + e.seed, 1, PAL.skeleton, false);
      case 'archer':
        return skeleton(ctx, t + e.seed, 1, PAL.archer, true, '#46587a');
      case 'zombie':
        return zombie(ctx, t + e.seed, 1, PAL.zombie);
      case 'ghost':
        return ghost(ctx, t + e.seed, 1, PAL.ghost);
      case 'lich':
        return lich(ctx, t + e.seed, 1, PAL.lich);
    }
  };

  /* ---------------- 首领 ---------------- */
  const bossArt = {
    dragon(ctx, t, e) {
      const flap = Math.sin(t * 3) * 0.25;
      const breathe = Math.sin(t * 1.6) * 1.2;
      A.ell(ctx, 0, 2, 17, 4, '#000', 0.32);
      // 尾巴
      for (let i = 0; i < 6; i++) {
        const tx = -10 - i * 3.2;
        R(ctx, tx, -6 + Math.sin(t * 2 - i * 0.6) * 2 - i * 0.4, 3.6, 3.6 - i * 0.3, i % 2 ? '#7e2d28' : '#63201d');
      }
      // 翅膀
      ctx.save();
      ctx.translate(-2, -18);
      ctx.rotate(-0.25 + flap);
      R(ctx, -18, -2, 18, 8, '#4b1a1a');
      R(ctx, -16, -6, 12, 5, '#63231f');
      R(ctx, -12, 2, 8, 6, '#3d1414');
      ctx.restore();
      ctx.save();
      ctx.translate(4, -19);
      ctx.rotate(0.25 - flap);
      R(ctx, 0, -2, 18, 8, '#4b1a1a');
      R(ctx, 4, -6, 12, 5, '#63231f');
      R(ctx, 4, 2, 8, 6, '#3d1414');
      ctx.restore();
      // 身体
      A.ell(ctx, -2, -12, 11, 8.5, '#7e2d28');
      A.ell(ctx, -1, -13.5, 9, 6, '#9c3b32');
      A.ell(ctx, 2, -8.5, 6, 4.4, '#c98a5a');
      for (let i = 0; i < 4; i++) R(ctx, -1 + i * 2.4, -9 - i * 0.4, 1.6, 1.6 - i * 0.2, '#e0b083');
      // 腿
      R(ctx, -8, -4, 4, 4.6, '#63201d');
      R(ctx, 4, -4, 4, 4.6, '#63201d');
      R(ctx, -9, -1.4, 6, 1.6, '#4a1717');
      R(ctx, 4, -1.4, 6, 1.6, '#4a1717');
      // 脖子 + 头
      R(ctx, 6, -22, 7, 8, '#8a3229');
      R(ctx, 9, -26 - breathe * 0.3, 10, 8, '#9c3b32');
      R(ctx, 10, -27 - breathe * 0.3, 8, 3, '#b0483a');
      R(ctx, 16, -24, 5, 4, '#9c3b32');
      R(ctx, 20, -23, 2, 2, '#3a1212');
      // 角
      R(ctx, 10, -30, 2, 4, '#e6dcc0');
      R(ctx, 8, -31, 2, 4, '#c9bd9e');
      // 眼
      R(ctx, 13, -24, 2.4, 1.6, '#ffe06a');
      R(ctx, 13.6, -24, 1.2, 1.6, '#ff7a2a');
      // 背刺
      for (let i = 0; i < 4; i++) R(ctx, -8 + i * 4, -20 + i * 0.6, 2, 3, '#e6dcc0');
      A.glow(ctx, 13, -25, 20, 'rgba(255,150,60,.5)', 0.16);
    },

    demon(ctx, t, e) {
      const flap = Math.sin(t * 2.4) * 0.3;
      A.ell(ctx, 0, 2, 15, 4, '#000', 0.35);
      ctx.save();
      ctx.translate(-3, -20);
      ctx.rotate(-0.4 + flap);
      R(ctx, -16, 0, 16, 9, '#3a1530');
      R(ctx, -13, 3, 10, 8, '#4d1c40');
      ctx.restore();
      ctx.save();
      ctx.translate(4, -21);
      ctx.rotate(0.4 - flap);
      R(ctx, 0, 0, 16, 9, '#3a1530');
      R(ctx, 3, 3, 10, 8, '#4d1c40');
      ctx.restore();
      // 身体
      A.ell(ctx, 0, -13, 9, 9, '#5c1f4a');
      A.ell(ctx, 0, -14, 7, 7.4, '#7a2b60');
      R(ctx, -6, -10, 12, 4, '#3f1533');
      R(ctx, -2.5, -13, 5, 5, '#a8457f');
      A.ell(ctx, 0, -11.5, 2.2, 2.2, '#ffb347');
      // 手臂 / 爪
      R(ctx, -12, -16, 4, 9, '#5c1f4a');
      R(ctx, 8, -16, 4, 9, '#5c1f4a');
      R(ctx, -13.5, -8, 6, 2, '#3f1533');
      R(ctx, 7.5, -8, 6, 2, '#3f1533');
      for (let i = 0; i < 3; i++) {
        R(ctx, -15 + i * 2, -6.6, 1, 2.4, '#e8dcc0');
        R(ctx, 9 + i * 2, -6.6, 1, 2.4, '#e8dcc0');
      }
      // 头 + 角
      A.ell(ctx, 0, -21, 4.6, 4.4, '#7a2b60');
      R(ctx, -4, -25, 2, 4, '#e8dcc0');
      R(ctx, 2, -25, 2, 4, '#e8dcc0');
      R(ctx, -3.6, -27, 1.6, 3, '#c9bd9e');
      R(ctx, 2, -27, 1.6, 3, '#c9bd9e');
      R(ctx, -2.4, -22, 2, 1.6, '#ffde6a');
      R(ctx, 0.8, -22, 2, 1.6, '#ffde6a');
      R(ctx, -1.6, -18.6, 3.2, 1, '#2a0f22');
      A.glow(ctx, 0, -20, 26, 'rgba(255,90,120,.45)', 0.16);
    },

    mage(ctx, t, e) {
      const bob = Math.sin(t * 1.8) * 1.6;
      ctx.translate(0, -bob);
      A.ell(ctx, 0, 4, 12, 3, '#000', 0.3);
      A.glow(ctx, 0, -14, 34, 'rgba(150,120,255,.45)', 0.14);
      // 袍
      R(ctx, -6, -24, 12, 6, '#2f2450');
      R(ctx, -8, -18, 16, 8, '#3b2d63');
      R(ctx, -10, -10, 20, 7, '#2a1f4a');
      R(ctx, -11, -4, 22, 3, '#1e1638');
      R(ctx, -6, -24, 12, 1.4, '#6e5aa8');
      R(ctx, 0, -24, 1.4, 18, '#5a4790');
      // 兜帽
      R(ctx, -5, -32, 10, 8, '#33275a');
      R(ctx, -6, -31, 2, 8, '#241a44');
      R(ctx, 4, -31, 2, 8, '#241a44');
      A.ell(ctx, 0, -28, 3, 3, '#0d0a18');
      R(ctx, -2, -29, 1.6, 1.6, '#b18cff');
      R(ctx, 1, -29, 1.6, 1.6, '#b18cff');
      // 法杖
      R(ctx, 10, -30, 2, 30, '#4a3423');
      A.glow(ctx, 11, -32, 16, 'rgba(170,120,255,.7)', 0.5);
      A.ell(ctx, 11, -32, 3.4, 3.4, '#9d7bff');
      A.ell(ctx, 10, -33, 1.4, 1.4, '#efe6ff');
      // 环绕符文
      for (let i = 0; i < 3; i++) {
        const a = t * 1.4 + (i * TAU) / 3;
        const rx = Math.cos(a) * 16;
        const ry = -16 + Math.sin(a) * 5;
        R(ctx, rx, ry, 2, 2, '#b18cff', 0.8);
        A.glow(ctx, rx + 1, ry + 1, 6, 'rgba(150,110,255,.8)', 0.3);
      }
    },

    mech(ctx, t, e) {
      const s = 1;
      A.ell(ctx, 0, 2, 16, 4, '#000', 0.35);
      // 履带
      R(ctx, -13, -6, 26, 6, '#2c343f');
      for (let i = 0; i < 5; i++) R(ctx, -12 + i * 5, -5, 3, 4, '#414c5a');
      // 机身
      R(ctx, -11, -22, 22, 17, '#59687a');
      R(ctx, -9, -21, 18, 15, '#728296');
      R(ctx, -9, -21, 18, 3, '#98a8bb');
      R(ctx, -11, -10, 22, 4, '#3d4a59');
      R(ctx, -2, -18, 4, 10, '#3d4a59');
      R(ctx, -1, -17, 2, 8, '#8fd8ff');
      // 炮管
      R(ctx, 8, -18, 12, 5, '#4b5765');
      R(ctx, 19, -17, 3, 3, '#2b333d');
      R(ctx, -19, -17, 9, 5, '#4b5765');
      // 红眼
      R(ctx, -4, -27, 8, 5, '#333c47');
      R(ctx, -2, -26, 5, 3, '#ff4d4d');
      A.glow(ctx, 0.5, -24, 12, 'rgba(255,70,70,.8)', 0.45);
      // 天线
      R(ctx, -7, -31, 1.4, 5, '#8b98a8');
      R(ctx, -8, -32, 3.4, 2, '#ff5c5c');
      // 指示灯
      for (let i = 0; i < 3; i++) {
        const on = Math.floor(t * 3 + i) % 3 === 0;
        R(ctx, -7 + i * 3, -8.5, 1.6, 1.6, on ? '#7dffb0' : '#2f5a44');
      }
      // 蒸汽
      if (Math.sin(t * 3) > 0.6) A.ell(ctx, 6, -31, 2.4, 1.8, 'rgba(200,215,230,.35)');
    },

    augment(ctx, t, e) {
      const walk = Math.sin(t * 6) * 1.2;
      A.ell(ctx, 0, 2, 11, 3.6, '#000', 0.35);
      // 腿
      R(ctx, -5 + walk, -10, 4, 10, '#3f4a5b');
      R(ctx, 1 - walk, -10, 4, 10, '#3f4a5b');
      R(ctx, -6 + walk, -1.5, 6, 2, '#242c38');
      R(ctx, 1 - walk, -1.5, 6, 2, '#242c38');
      // 躯干
      R(ctx, -7, -24, 14, 15, '#4a576a');
      R(ctx, -5, -23, 10, 13, '#5d6d82');
      R(ctx, -2, -23, 4, 6, '#26303d');
      // 发光核心
      A.ell(ctx, 0, -18, 3, 3, '#4fd6c4');
      A.ell(ctx, 0, -18, 1.6, 1.6, '#d9fffb');
      A.glow(ctx, 0, -18, 16, 'rgba(79,214,196,.8)', 0.35);
      // 机械臂
      R(ctx, -12, -23, 5, 12, '#3f4a5b');
      R(ctx, 7, -23, 5, 12, '#3f4a5b');
      R(ctx, -13, -12, 7, 4, '#59687a');
      R(ctx, 6, -12, 7, 4, '#59687a');
      R(ctx, -14, -14, 2, 8, '#8fd8ff');
      R(ctx, 12, -14, 2, 8, '#8fd8ff');
      // 头
      R(ctx, -4, -32, 8, 8, '#4a576a');
      R(ctx, -3, -31, 6, 6, '#728296');
      R(ctx, -3, -29, 6, 2, '#ff5252');
      A.glow(ctx, 0, -28, 10, 'rgba(255,70,70,.6)', 0.3);
      R(ctx, -3, -36, 6, 2, '#3f4a5b');
      // 背管
      R(ctx, -9, -27, 2, 8, '#2f3a47');
      R(ctx, 7, -27, 2, 8, '#2f3a47');
    },
  };

  A.boss = (ctx, e, t) => {
    const fn = bossArt[e.kind] || bossArt.dragon;
    const scale = e.scale || 1;
    ctx.save();
    ctx.translate(Math.round(e.x), Math.round(e.y));
    ctx.scale(scale, scale);
    if (!drawSheet(ctx, bossSheets[e.kind] || bossSheets.dragon, BOSS_CELL, bossFrame(e), e.faceX || 1)) {
      fn(ctx, t + e.seed, e);
    }
    ctx.restore();
  };

  A.enemy = (ctx, e, t) => {
    const scale = e.mini ? 1.8 : 1;
    ctx.save();
    ctx.translate(Math.round(e.x), Math.round(e.y));
    if (e.mini) {
      A.ell(ctx, 0, 0.5, 8, 2.6, 'rgba(160,40,50,.35)');
      A.glow(ctx, 0, -14, 30, 'rgba(220,80,70,.5)', 0.12 + Math.sin(t * 4) * 0.04);
    }
    ctx.scale(scale, scale);
    A.enemyBody(ctx, e, t);
    ctx.restore();
    if (e.mini) {
      // 王冠
      const cy = e.y - (e.type === 'zombie' ? 30 : 29);
      R(ctx, e.x - 5, cy, 10, 2, '#e6c063');
      R(ctx, e.x - 5, cy - 2, 2, 2, '#f5dc94');
      R(ctx, e.x - 1, cy - 3, 2, 3, '#f5dc94');
      R(ctx, e.x + 3, cy - 2, 2, 2, '#f5dc94');
      A.glow(ctx, e.x, cy, 12, 'rgba(240,200,100,.6)', 0.25);
    }
  };

  /** 菜单里的武器预览小图 */
  A.preview = (canvas, weapon) => {
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#18202c');
    g.addColorStop(1, '#0b0f16');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    // 地面
    ctx.fillStyle = 'rgba(255,255,255,.05)';
    ctx.fillRect(0, h - 12, w, 1);
    for (let i = 0; i < w; i += 8) ctx.fillRect(i, h - 12, 1, 12);
    ctx.save();
    ctx.translate(w / 2 - 6, h - 12);
    ctx.scale(1.5, 1.5);
    const p = {
      x: 0,
      y: 0,
      aim: weapon === 'bow' ? -0.62 : weapon === 'staff' ? -0.5 : -0.35,
      // 面向镜头（正面帧），武器仍按 aim 角度叠画
      aimX: 0.28,
      aimY: 0.96,
      walkT: 0,
      moving: false,
      weapon,
    };
    A.player(ctx, p);
    ctx.restore();
    // 武器说明点光
    A.glow(ctx, w - 16, 14, 18, 'rgba(242,200,121,.35)', 0.35);
  };

  A.weaponColors = weaponColors;
  A.PAL = PAL;
  A.bossArtNames = Object.keys(bossArt);
})();
