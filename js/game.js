/* 教学楼地牢：核心玩法 */
(function () {
  const G = window.G;
  const Art = G.Art;
  const Level = G.Level;
  const Input = G.Input;
  const Sfx = G.Sfx;
  const TAU = Math.PI * 2;

  const cv = document.getElementById('game');
  const ctx = cv.getContext('2d');
  const VW = cv.width;
  const VH = cv.height;

  const $ = (id) => document.getElementById(id);

  /* ================= 数据 ================= */

  const WEAPONS = {
    bow: {
      name: '弓箭',
      type: 'ranged',
      dmg: 11,
      rate: 0.3,
      speed: 250,
      color: '#ffe4a8',
      tip: '远程点射 · 保持距离',
      sub: { name: '箭雨', cost: 20, cd: 5 }, 
    },
    sword: {
      name: '刀剑',
      type: 'melee',
      dmg: 19,
      rate: 0.33,
      range: 25,
      arc: 1.7,
      swing: 0.24,
      knock: 7,
      color: '#d6e6ff',
      tip: '挥砍命中 · 剑刃扫过才造成伤害',
      sub: { name: '旋风斩', cost: 22, cd: 5 },
    },
    axe: {
      name: '斧头',
      type: 'melee',
      dmg: 33,
      rate: 0.62,
      range: 27,
      arc: 2.1,
      swing: 0.33,
      knock: 14,
      color: '#ffd7a0',
      tip: '重劈命中 · 斧刃扫过才造成伤害',
      sub: { name: '震地', cost: 26, cd: 6 },
    },
    staff: {
      name: '法杖',
      type: 'ranged',
      dmg: 17,
      rate: 0.48,
      speed: 175,
      splash: 17,
      color: '#a9d8ff',
      tip: '奥术溅射 · 清理成群',
      sub: { name: '奥术洪流', cost: 24, cd: 5.5 },
    },
  };

  // 可选主角：仅影响外观与档案文案，属性与玩法完全一致
  const HEROES = {
    male: {
      name: '银发剑士',
      en: 'SILVER VANGUARD',
      desc: '持剑闯入深夜教学楼的转学生。近战挥砍时，剑刃逐帧扫过敌人才会命中；空挥只有动作与风声。',
    },
    female: {
      name: '红帽学徒',
      en: 'CRIMSON APPRENTICE',
      desc: '戴红帽溜进教学楼的见习法师。身形轻、出手快；不论换什么武器，帽子都不会掉。',
    },
  };

  const SKILLS = [
    { id: 'heal', name: '治疗术', cat: '治疗', cost: 45, cd: 8, desc: '立刻回复 34 点生命，并在 2 秒内继续回血。' },
    { id: 'regen', name: '回春术', cat: '治疗', cost: 65, cd: 21, desc: '持续 8 秒，每秒回复 5 点生命；期间受到伤害会立即打断，重复释放仅刷新时长。' },
    { id: 'bolt', name: '燃火弹', cat: '攻击', cost: 24, cd: 3.6, desc: '发射穿透的火球，命中后炸开一片火焰。' },
    { id: 'nova', name: '奥术新星', cat: '攻击', cost: 40, cd: 6, desc: '以自身为中心炸开，范围伤害并击退敌人。' },
    { id: 'shield', name: '守护屏障', cat: '防御', cost: 25, cd: 11, desc: '获得 6 秒护盾，最多吸收 50 点伤害。' },
    { id: 'slow', name: '缓时领域', cat: '防御', cost: 30, cd: 12, desc: '4.5 秒内敌人与敌弹大幅减速。' },
  ];

  const ENEMY_DEF = {
    slime: { name: '史莱姆', hp: 26, spd: 30, dmg: 7, xp: 7, r: 4.6 },
    skeleton: { name: '骷髅兵', hp: 42, spd: 44, dmg: 10, xp: 9, r: 4.2 },
    archer: { name: '骷髅弓手', hp: 32, spd: 34, dmg: 8, xp: 11, r: 4.2 },
    zombie: { name: '僵尸', hp: 64, spd: 24, dmg: 13, xp: 12, r: 5 },
    ghost: { name: '幽灵', hp: 38, spd: 46, dmg: 9, xp: 12, r: 4.6 },
    lich: { name: '巫妖', hp: 52, spd: 28, dmg: 11, xp: 15, r: 4.6 },
  };

  const BOSS_DEF = {
    dragon: { name: '恶龙', hp: 640, dmg: 18, spd: 34, r: 15, scale: 1, acts: ['cone', 'ring', 'charge'], color: '#ff8a3a' },
    demon: { name: '魔物领主', hp: 860, dmg: 20, spd: 32, r: 14, scale: 1, acts: ['summon', 'slam', 'ring'], color: '#ff5a8a' },
    mage: { name: '黑暗法师', hp: 780, dmg: 19, spd: 26, r: 12, scale: 1, acts: ['meteor', 'ring', 'blink'], color: '#b18cff' },
    mech: { name: '机械Boss', hp: 1000, dmg: 22, spd: 30, r: 15, scale: 1, acts: ['laser', 'missile', 'slam'], color: '#ff5252' },
    augment: { name: '改造人', hp: 1150, dmg: 24, spd: 46, r: 12, scale: 1, acts: ['charge', 'slam', 'summon'], color: '#4fd6c4' },
  };

  const ACT_DUR = { cone: 2.2, ring: 1.5, charge: 1.7, slam: 1.7, summon: 1.6, meteor: 2.8, laser: 2.6, missile: 1.9, blink: 1.9 };

  /* ================= 金币经济 + 被动技能 ================= */

  // 关卡金币难度系数：怪物越深越强，单只产出的金币也越多
  const GOLD_LEVEL_MULT = [1, 1.3, 1.6, 2.0, 2.5];
  // 小怪基础金币（×关卡系数）；小 Boss 30×系数；大 Boss 100×系数
  const ENEMY_GOLD = { slime: 4, skeleton: 5, archer: 6, zombie: 7, ghost: 7, lich: 9 };

  // 技能/被动价格表：PASSIVE_COSTS[lv] 是升到第 lv+1 级的花费（Lv1=90，Lv5=410）
  const PASSIVE_COSTS = [90, 140, 210, 300, 410];
  const PASSIVE_MAX = 5;

  // 主技能：使用时消耗能量；获得（购买）与升级消耗金币。
  // unlock 为解锁价格（heal 出生自带，unlock=0）；等级上限 PASSIVE_MAX，每级效果 +15%
  const SKILL_UNLOCK = { heal: 0, regen: 150, bolt: 140, nova: 170, shield: 130, slow: 150 };
  const SKILL_SCALE = 0.15; // 每升 1 级，技能核心效果 +15%

  // 每个职业 3 条专属被动，最高 5 级——形成职业间明确的差异化定位
  const PASSIVES = {
    bow: [
      { id: 'bow_speed', name: '稳固箭袋', per: 0.04, fmt: (v) => '攻速 +' + v + '%', tip: '快速上弦：每级提升 4% 攻击速度。' },
      { id: 'bow_pierce', name: '穿透箭矢', per: 1, fmt: (v) => '箭矢穿透 ' + v + ' 个目标', tip: '每级让箭矢多穿透 1 名敌人。' },
      { id: 'bow_energy', name: '猎手本能', per: 2, fmt: (v) => '击杀额外回复 ' + v + ' 能量', tip: '每级让每次击杀额外回复 2 点能量。' },
    ],
    sword: [
      { id: 'sword_dmg', name: '剑术精通', per: 0.08, fmt: (v) => '近战伤害 +' + v + '%', tip: '每级提升 8% 武器伤害。' },
      { id: 'sword_speed', name: '迅捷步法', per: 0.04, fmt: (v) => '移动速度 +' + v + '%', tip: '每级提升 4% 移动速度，走位更灵活。' },
      { id: 'sword_frenzy', name: '战意沸腾', per: 0.07, fmt: (v) => '击杀后 2 秒攻速 +' + v + '%', tip: '击杀敌人后短暂进入狂热，连续斩击更快。' },
    ],
    axe: [
      { id: 'axe_dmg', name: '蛮力觉醒', per: 0.1, fmt: (v) => '武器伤害 +' + v + '%', tip: '每级提升 10% 武器伤害，斧斧到肉。' },
      { id: 'axe_blood', name: '血怒', per: 0.08, fmt: (v) => '生命低于 40% 时伤害 +' + v + '%', tip: '越危险越狂暴：濒死时爆发出更高攻击力。' },
      { id: 'axe_knock', name: '震慑重压', per: 0.15, fmt: (v) => '击退距离 +' + v + '%', tip: '每级提升 15% 近战击退力度，控场更稳。' },
    ],
    staff: [
      { id: 'staff_regen', name: '奥术亲和', per: 0.12, fmt: (v) => '能量回复 +' + v + '%', tip: '每级提升 12% 能量自然回复速度。' },
      { id: 'staff_splash', name: '溅射扩散', per: 0.12, fmt: (v) => '奥术溅射范围 +' + v + '%', tip: '每级扩大 12% 奥术球的爆炸溅射范围。' },
      { id: 'staff_cd', name: '凝神咒印', per: 0.04, fmt: (v) => '技能冷却 -' + v + '%', tip: '每级缩短 4% 主/副技能冷却时间。' },
    ],
  };

  /* ================= 怪物房元素灾害 ================= */
  // 每层怪物房有对应元素灾害随时降临，落点先出现预警圈
  const ROOM_ELEMENTS = {
    1: { label: '烈焰', kind: 'fall', color: '#ff7a4a', warn: '#ffb066', streak: '#ffcf8a', dmgMul: 0.42, shake: 2.5, sfx: 'heavy', interval: [0.5, 1.3], hint: '恶龙的怒火点燃了天花板 · 火焰随时从天而降' },
    2: { label: '寒冰', kind: 'fall', color: '#7ad0ff', warn: '#9fe0ff', streak: '#e0f6ff', dmgMul: 0.4, shake: 2, sfx: 'magic', chill: 1.4, interval: [0.55, 1.4], hint: '寒气撕开了天花板 · 冰锥随时坠落，被砸中会冻伤减速' },
    3: { label: '荆木', kind: 'burst', color: '#8fd66a', warn: '#b0e890', dmgMul: 0.44, shake: 3, sfx: 'slash', interval: [0.5, 1.3], hint: '荆棘在地下躁动 · 随时破土喷发' },
    4: { label: '裂土', kind: 'burst', color: '#d8a35c', warn: '#f0c890', dmgMul: 0.48, shake: 5, sfx: 'explode', interval: [0.55, 1.4], hint: '大殿地基在震颤 · 岩刺随时崩出地面' },
    5: { label: '潮水', kind: 'burst', color: '#4fc3d9', warn: '#8ae8f8', dmgMul: 0.4, shake: 2.5, sfx: 'bow', interval: [0.5, 1.3], hint: '地下水脉被引爆 · 水柱随时喷涌而出' },
  };

  /* ================= 状态 ================= */

  const Game = (G.Game = {
    state: 'menu',
    level: 1,
    weapon: 'bow',
    gender: 'male',
    player: null,
    enemies: [],
    projectiles: [],
    particles: [],
    texts: [],
    slashes: [],
    rings: [],
    ghosts: [],
    meteors: [],
    world: null,
    cam: { x: 0, y: 0 },
    shake: 0,
    hitstop: 0,
    flash: 0,
    slowT: 0,
    kills: 0,
    gold: 0,
    passives: {},
    skillOwned: { heal: true },
    skillLv: {},
    runTime: 0,
    bossSpawned: false,
    boss: null,
    pendingBoss: 0,
    bossRoomActive: false,
    hazards: [],
    hazardT: 0,
    flowT: 0,
    clearT: 0,
    started: false,
    scoreSaved: false,
    lastRunId: null,
    boardFrom: 's-menu',
  });

  /* ================= 常用 ================= */

  let els = {};
  function cacheEls() {
    els = {
      hud: $('hud'),
      hpFill: $('hpFill'),
      hpTrail: $('hpTrail'),
      hpTxt: $('hpTxt'),
      enFill: $('enFill'),
      enTxt: $('enTxt'),
      xpFill: $('xpFill'),
      xpTxt: $('xpTxt'),
      lvTxt: $('lvTxt'),
      stageName: $('stageName'),
      questTxt: $('questTxt'),
      killTxt: $('killTxt'),
      goldTxt: $('goldTxt'),
      timeTxt: $('timeTxt'),
      sk1Name: $('sk1Name'),
      sk1Cost: $('sk1Cost'),
      sk1Cd: $('sk1Cd'),
      slotQ: $('slotQ'),
      sk2Name: $('sk2Name'),
      sk2Cost: $('sk2Cost'),
      sk2Cd: $('sk2Cd'),
      slotE: $('slotE'),
      sk3Cd: $('sk3Cd'),
      slotSpace: $('slotSpace'),
      hintTxt: $('hintTxt'),
      keysLine: $('keysLine'),
      skillList: $('skillList'),
      curSkillName: $('curSkillName'),
      passiveHud: $('passiveHud'),
      shopGold: $('shopGold'),
      passiveList: $('passiveList'),
      toasts: $('toasts'),
      banner: $('banner'),
      bannerText: $('bannerText'),
      bossBar: $('bossBar'),
      bossName: $('bossName'),
      bossFill: $('bossFill'),
      bossHpTxt: $('bossHpTxt'),
      minimap: $('minimap'),
      minimapCv: $('minimapCv'),
      mmStage: $('mmStage'),
      btnMapHide: $('btnMapHide'),
      btnMapShow: $('btnMapShow'),
      menuBest: $('menuBest'),
      endScore: $('endScore'),
      endRank: $('endRank'),
      boardBest: $('boardBest'),
      boardCount: $('boardCount'),
      boardWins: $('boardWins'),
      boardRule: $('boardRule'),
      boardList: $('boardList'),
    };
  }

  function toast(msg, kind) {
    const d = document.createElement('div');
    d.className = 'toast' + (kind ? ' ' + kind : '');
    d.textContent = msg;
    els.toasts.appendChild(d);
    setTimeout(() => d.remove(), 1900);
  }

  let bannerTimer = null;
  function banner(msg, time = 1800) {
    els.bannerText.textContent = msg;
    els.banner.classList.remove('hidden');
    clearTimeout(bannerTimer);
    bannerTimer = setTimeout(() => els.banner.classList.add('hidden'), time);
  }

  const countMinions = () => Game.enemies.filter((e) => !e.boss && !e.dying).length;

  // 调试 / 测试钩子
  Game.startLevel = startLevel;
  Game.spawnBigBoss = spawnBigBoss;
  Game.debugKillMinions = () => Game.enemies.filter((e) => !e.boss).forEach((e) => hurtEnemy(e, 99999, {}));
  Game.debugHurt = (n) => { const p = Game.player; if (p && p.alive) hurtPlayer(n || 5, p.x + 10, p.y); };
  Game.debugKillBoss = () => {
    if (Game.boss) hurtEnemy(Game.boss, 99999, {});
  };

  function skillById(id) {
    return SKILLS.find((s) => s.id === id) || SKILLS[0];
  }

  /* ================= 粒子 / 文字 ================= */

  function particle(x, y, vx, vy, life, color, size, type, grav) {
    if (Game.particles.length > 520) Game.particles.shift();
    Game.particles.push({ x, y, vx, vy, life, max: life, color, size: size || 1, type: type || 'dot', grav: grav === undefined ? 0 : grav });
  }

  function burst(x, y, color, n, spd, type) {
    for (let i = 0; i < n; i++) {
      const a = G.rand(0, TAU);
      const s = G.rand(spd * 0.3, spd);
      particle(x, y, Math.cos(a) * s, Math.sin(a) * s, G.rand(0.16, 0.42), color, G.rand(0.8, 1.8), type || 'spark', 60);
    }
  }

  function smokeFx(x, y, n, color) {
    for (let i = 0; i < n; i++) {
      particle(x + G.rand(-3, 3), y + G.rand(-3, 3), G.rand(-10, 10), G.rand(-22, -6), G.rand(0.5, 1.1), color || 'rgba(120,120,135,.6)', G.rand(2, 4), 'smoke', -10);
    }
  }

  function addText(x, y, val, color, big, prefix) {
    Game.texts.push({
      x: x + G.rand(-2, 2),
      y,
      vy: -26,
      life: 0.85,
      max: 0.85,
      text: (prefix || '') + val,
      color: color || '#ffe9a8',
      big: !!big,
    });
  }

  function ringFx(x, y, r, color, life, width) {
    Game.rings.push({ x, y, r: 2, max: r, life: life || 0.4, maxLife: life || 0.4, color, width: width || 2 });
  }

  /* ================= 玩家 ================= */

  function makePlayer(weapon) {
    return {
      x: 0,
      y: 0,
      r: 3.6,
      vx: 0,
      vy: 0,
      hp: 100,
      maxHp: 100,
      en: 100,
      maxEn: 100,
      xp: 0,
      next: 26,
      lv: 1,
      weapon,
      aim: 0,
      aimX: 1,
      aimY: 0,
      atkCd: 0,
      swing: 0,
      swingMax: 1,
      swingWeapon: 'bow',
      dashCd: 0,
      dashT: 0,
      dashX: 0,
      dashY: 0,
      inv: 0,
      hitFlash: 0,
      walkT: 0,
      moving: false,
      skill1: 'heal',
      s1cd: 0,
      s2cd: 0,
      shield: 0,
      shieldT: 0,
      regenT: 0,
      regenRate: 0,
      faceX: 1,
      faceY: 0,
      chill: 0,
      dmgGrowth: 1,
      frenzyT: 0,
      pierceBonus: 0,
      killEnBonus: 0,
      bloodBonus: 0,
      knockMul: 1,
      enRegenMul: 1,
      splashMul: 1,
      cdBonus: 0,
      frenzyBonus: 0,
      dmgMul: 1,
      rateMul: 1,
      speedMul: 1,
      alive: true,
    };
  }

  /** 被动技能等级（当前局内） */
  function pLv(id) {
    return (Game.passives && Game.passives[id]) || 0;
  }

  /** 主技能等级 / 是否拥有 / 效果倍率：升级用金币，最高 5 级 */
  function skillLv(id) {
    return (Game.skillLv && Game.skillLv[id]) || 1;
  }
  function skillOwned(id) {
    return !!(Game.skillOwned && Game.skillOwned[id]);
  }
  function skillMul(id) {
    return 1 + SKILL_SCALE * (skillLv(id) - 1);
  }

  /** 玩家被动投入度：0~1（被动总等级 / 15）。
   *  敌方强度按此动态补偿：玩家越强，敌人 HP / 伤害 / 速度同步提升，保持难度稳定 */
  function passivePower() {
    let n = 0;
    const ps = Game.passives || {};
    for (const k in ps) n += ps[k] || 0;
    return Math.min(1, n / 15);
  }

  /** 按被动等级重算玩家的派生属性：购买/升级后调用 */
  function recomputePassives() {
    const p = Game.player;
    if (!p) return;
    const w = p.weapon;
    p.rateMul = 1 + pLv('bow_speed') * PASSIVES.bow[0].per;
    p.pierceBonus = pLv('bow_pierce');
    p.killEnBonus = pLv('bow_energy') * PASSIVES.bow[2].per;
    p.speedMul = 1 + pLv('sword_speed') * PASSIVES.sword[1].per;
    p.frenzyBonus = pLv('sword_frenzy') * PASSIVES.sword[2].per;
    p.knockMul = 1 + pLv('axe_knock') * PASSIVES.axe[2].per;
    p.bloodBonus = pLv('axe_blood') * PASSIVES.axe[1].per;
    p.enRegenMul = 1 + pLv('staff_regen') * PASSIVES.staff[0].per;
    p.splashMul = 1 + pLv('staff_splash') * PASSIVES.staff[1].per;
    p.cdBonus = Math.min(0.2, pLv('staff_cd') * PASSIVES.staff[2].per);
    // 伤害 = 升级成长 + 职业被动（剑 +8%/级，斧 +10%/级）
    let dmg = p.dmgGrowth;
    if (w === 'sword') dmg += pLv('sword_dmg') * PASSIVES.sword[0].per;
    if (w === 'axe') dmg += pLv('axe_dmg') * PASSIVES.axe[0].per;
    p.dmgMul = dmg;
  }

  Game.startRun = (weapon) => {
    Game.weapon = weapon;
    Game.level = 1;
    Game.kills = 0;
    Game.gold = 0;
    Game.passives = {};
    Game.skillOwned = { heal: true };
    Game.skillLv = {};
    Game.runTime = 0;
    Game.player = makePlayer(weapon);
    Game.player.skill1 = 'heal';
    recomputePassives();
    Game.started = true;
    Game.scoreSaved = false;
    Game.lastRunId = null;
    startLevel(1);
  };

  function startLevel(n) {
    const conf = Level.LEVELS[n - 1];
    Game.level = n;
    Sfx.selectBgmForLevel(n);
    refreshTrackButtons();
    Game.enemies = [];
    Game.projectiles = [];
    Game.particles = [];
    Game.texts = [];
    Game.slashes = [];
    Game.rings = [];
    Game.ghosts = [];
    Game.meteors = [];
    Game.boss = null;
    Game.bossSpawned = false;
    Game.pendingBoss = 0;
    Game.bossRoomActive = false;
    Game.hazards = [];
    Game.hazardT = 0;
    Game.clearT = 0;
    Game.shake = 0;
    Game.flash = 0;
    Game.slowT = 0;

    const world = Level.generate(n);
    Game.world = world;

    const p = Game.player;
    p.x = world.spawn.x;
    p.y = world.spawn.y;
    p.vx = p.vy = 0;
    p.inv = 1.2;
    p.hp = Math.min(p.maxHp, p.hp + 22);
    p.en = p.maxEn;
    p.shield = 0;
    p.shieldT = 0;
    p.regenT = 0;

    Game.cam.x = G.clamp(p.x - VW / 2, 0, world.w * 8 - VW);
    Game.cam.y = G.clamp(p.y - VH / 2, 0, world.h * 8 - VH);

    // 敌人
    const diff = 1 + (n - 1) * 0.40;
    const dmgDiff = 1 + (n - 1) * 0.15;
    const total = conf.count + (n - 1) * 2;
    for (let i = 0; i < total; i++) {
      const type = G.pick(conf.types);
      const pos = findSpawn(110 + i * 2, true);
      spawnEnemy(type, pos.x, pos.y, i === 0 ? 0 : G.rand(0, 0.8));
    }
    // 小 Boss
    const miniPos = findSpawn(180, true, 9);
    spawnMiniBoss(conf.mini, miniPos.x, miniPos.y);

    Game.state = 'playing';
    hideScreens();
    els.hud.classList.remove('hidden');
    els.bossBar.classList.add('hidden');
    updateStageHud();
    banner(conf.stage, 1600);
    toast(conf.story, '');
    Sfx.play('select');
  }

  function findSpawn(minDist, avoidStart, radius) {
    const w = Game.world;
    const p = Game.player;
    // 刷怪必须留出半径余量，否则怪物会与桌椅/石柱重叠，一出生就动不了
    const rr = Math.max(6.5, radius || 0);
    const alive = Game.enemies.filter((e) => !e.dying);
    for (let i = 0; i < 400; i++) {
      const room = G.pick(w.rooms);
      const tx = G.randInt(room.x + 1, room.x + room.w - 2);
      const ty = G.randInt(room.y + 1, room.y + room.h - 2);
      const x = tx * 8 + 4;
      const y = ty * 8 + 4;
      if (Level.solidTile(x, y)) continue;
      if (!Level.freeAt(x, y, rr)) continue;
      if (avoidStart && Math.hypot(x - p.x, y - p.y) < minDist) continue;
      if (alive.some((e) => Math.hypot(x - e.x, y - e.y) < e.r + rr + 4)) continue;
      return { x, y };
    }
    // 兜底：在首领出生点附近找一块真正能站的地方
    const spot = Level.findFreeSpot(w.bossSpot.x, w.bossSpot.y, rr, 6);
    return spot || { x: w.bossSpot.x, y: w.bossSpot.y };
  }

  /* ================= 敌人 ================= */

  function spawnEnemy(type, x, y, delay) {
    const def = ENEMY_DEF[type];
    const n = Game.level;
    // 动态补偿：玩家被动投入度越高，敌方 HP/伤害/速度相应提升（满投入 +45%/+18%/+4%）
    const comp = passivePower();
    const hpMul = (1 + (n - 1) * 0.40) * (1 + 0.45 * comp);
    const dmgMul = (1 + (n - 1) * 0.15) * (1 + 0.18 * comp);
    const e = {
      type,
      x,
      y,
      r: def.r,
      hp: def.hp * hpMul,
      maxHp: def.hp * hpMul,
      spd: def.spd * (1 + (n - 1) * 0.035) * (1 + 0.04 * comp),
      dmg: def.dmg * dmgMul,
      xp: def.xp * (1 + (n - 1) * 0.16),
      t: G.rand(0, 10),
      seed: G.rand(0, 20),
      awake: false,
      flash: 0,
      hitCd: 0,
      atkCd: G.rand(0.4, 1.4),
      windup: 0,
      kx: 0,
      ky: 0,
      dying: 0,
      spawnT: delay === undefined ? 0 : delay,
      isNew: true,
    };
    Game.enemies.push(e);
    return e;
  }

  function spawnMiniBoss(conf, x, y) {
    const base = ENEMY_DEF[conf.type];
    const n = Game.level;
    const comp = passivePower();
    const mhp = (180 + n * 90) * (1 + 0.5 * comp);
    const e = {
      type: conf.type,
      mini: true,
      boss: false,
      name: conf.name,
      x,
      y,
      r: 7,
      hp: mhp,
      maxHp: mhp,
      spd: base.spd * 0.85,
      dmg: base.dmg * 1.5 * (1 + (n - 1) * 0.12) * (1 + 0.18 * comp),
      xp: 60 + n * 20,
      t: 0,
      seed: G.rand(0, 20),
      awake: true,
      flash: 0,
      hitCd: 0,
      atkCd: 2,
      kx: 0,
      ky: 0,
      dying: 0,
      spawnT: 0.5,
      isNew: true,
      ringCd: 4,
    };
    Game.enemies.push(e);
    return e;
  }

  /* ================= 怪物房：Boss 决斗的独立场景 ================= */

  /** 清完小怪后触发：把玩家卷入封闭的元素怪物房大殿，与首领决斗 */
  function enterBossRoom() {
    const conf = Level.LEVELS[Game.level - 1];
    const el = ROOM_ELEMENTS[Game.level];
    const world = Level.generateBossRoom(Game.level);
    Game.world = world;
    Game.projectiles.length = 0;
    Game.ghosts.length = 0;
    Game.slashes.length = 0;
    Game.hazards.length = 0;
    Game.bossRoomActive = true;

    const p = Game.player;
    p.x = world.spawn.x;
    p.y = world.spawn.y;
    p.vx = 0;
    p.vy = 0;
    Game.cam.x = G.clamp(p.x - VW / 2, 0, world.w * 8 - VW);
    Game.cam.y = G.clamp(p.y - VH / 2, 0, world.h * 8 - VH);
    Game.flash = 0.3;
    Game.shake = 6;
    banner('卷入' + el.label + '怪物房 · ' + conf.boss.name + ' 在深处等你', 2200);
    toast('怪物房入口已封死 · 击败首领才能离开', 'bad');
    Sfx.play('boss');
    spawnBigBoss();

    Game.hazardT = 1.4;
    toast(el.hint, 'bad');
  }

  /** 元素灾害：随机位置爆发，落点先出现预警圈（大部分砸向玩家附近） */
  function spawnHazard(el) {
    const a = Game.world.arena;
    const p = Game.player;
    let x;
    let y;
    if (p && Math.random() < 0.55) {
      x = p.x + G.rand(-85, 85);
      y = p.y + G.rand(-65, 65);
    } else {
      x = a.x + Math.random() * a.w;
      y = a.y + Math.random() * a.h;
    }
    x = G.clamp(x, a.x + 10, a.x + a.w - 10);
    y = G.clamp(y, a.y + 10, a.y + a.h - 10);
    const t = G.rand(0.75, 1.2);
    Game.hazards.push({ x, y, t, max: t, r: G.rand(20, 30), el });
    Sfx.play(el.sfx);
  }

  function updateHazards(dt) {
    const p = Game.player;
    for (let i = Game.hazards.length - 1; i >= 0; i--) {
      const f = Game.hazards[i];
      const el = f.el;
      f.t -= dt;
      if (f.t > 0) continue;
      Game.hazards.splice(i, 1);
      // 元素爆发：对玩家造成伤害（explodeAt friendly=false 只伤玩家）
      explodeAt(f.x, f.y, f.r, BOSS_DEF[Game.boss.kind].dmg * el.dmgMul, el.color, false);
      Game.shake = Math.max(Game.shake, el.shake);
      // 寒冰房：被冰锥砸中会冻伤减速
      if (el.chill && p && p.alive && p.inv <= 0 && Math.hypot(p.x - f.x, p.y - f.y) < f.r + p.r + 2) {
        p.chill = el.chill;
        addText(p.x, p.y - 30, '冻伤减速', '#a8e4ff');
      }
    }
  }

  /** 怪物房每帧逻辑：元素灾害随战况降临，Boss 血量越低越密集 */
  function updateBossRoom(dt) {
    // BFS 流场以玩家为源定期重算（贴边试探长时间无进展时的兜底导航）
    Game.flowT -= dt;
    if (Game.flowT <= 0 && Game.player) {
      Game.flowT = 0.35;
      if (G.Flow && G.Flow.computeFlow) G.Flow.computeFlow(Game.player.x, Game.player.y);
    }
    if (!Game.bossRoomActive || Game.state !== 'playing') return;
    updateHazards(dt);

    const el = ROOM_ELEMENTS[Game.level];
    if (el && Game.boss && !Game.boss.dying && Game.player.alive) {
      Game.hazardT -= dt;
      if (Game.hazardT <= 0) {
        spawnHazard(el);
        const rush = Game.boss.hp / Game.boss.maxHp;
        Game.hazardT = G.rand(el.interval[0], el.interval[1]) * (0.55 + rush * 0.85);
      }
    }
  }

  function spawnBigBoss() {
    const conf = Level.LEVELS[Game.level - 1];
    const def = BOSS_DEF[conf.boss.kind];
    const n = Game.level;
    const spot = Game.world.bossSpot;
    const comp = passivePower();
    const hp = def.hp * (1 + (n - 1) * 0.10) * (1 + 0.4 * comp);
    const e = {
      kind: conf.boss.kind,
      name: conf.boss.name,
      boss: true,
      x: spot.x,
      y: spot.y,
      r: def.r,
      hp,
      maxHp: hp,
      spd: def.spd,
      dmg: def.dmg * (1 + (n - 1) * 0.08) * (1 + 0.15 * comp),
      xp: 220,
      t: 0,
      seed: G.rand(0, 20),
      awake: true,
      flash: 0,
      hitCd: 0,
      acts: def.acts,
      actIdx: 0,
      act: null,
      rest: 1.2,
      scale: def.scale,
      spawnT: 1.1,
      dying: 0,
      charge: 0,
      chargeX: 0,
      chargeY: 0,
    };
    Game.enemies.push(e);
    Game.boss = e;
    Game.bossSpawned = true;
    banner('首领出现 · ' + conf.boss.name, 2200);
    toast(conf.boss.title, 'bad');
    Sfx.play('boss');
    Game.shake = 7;
    Game.flash = 0.25;
    els.bossBar.classList.remove('hidden');
    els.bossName.textContent = conf.boss.name;
    for (let i = 0; i < 40; i++) {
      const a = G.rand(0, TAU);
      particle(spot.x + Math.cos(a) * G.rand(4, 26), spot.y + Math.sin(a) * G.rand(2, 16), Math.cos(a) * G.rand(10, 70), -G.rand(10, 90), G.rand(0.4, 1), '#ff7a5a', 2, 'ember', 40);
    }
    ringFx(spot.x, spot.y, 70, 'rgba(255,110,80,.9)', 0.6, 3);
  }

  function hurtEnemy(e, dmg, opts) {
    if (!e || e.dying) return;
    opts = opts || {};
    let d = dmg * (0.92 + Math.random() * 0.16);
    d = Math.max(1, Math.round(d));
    e.hp -= d;
    e.flash = 0.09;
    const big = opts.crit || e.boss;
    addText(e.x, e.y - (e.boss ? 40 : e.mini ? 26 : 15), d, opts.color || (opts.crit ? '#ffd35c' : '#fff0c0'), big || opts.crit);
    if (!e.boss) {
      const a = opts.ang === undefined ? G.rand(0, TAU) : opts.ang;
      const power = (opts.knock || 4) / (e.mini ? 3 : 1);
      e.kx += Math.cos(a) * power;
      e.ky += Math.sin(a) * power;
    }
    if (opts.spot) {
      burst(opts.spot.x, opts.spot.y, opts.color || '#ffe08a', 5, 60);
    }
    if (e.hp <= 0) {
      killEnemy(e);
    } else {
      Sfx.play('hit');
    }
  }

  function killEnemy(e) {
    e.hp = 0;
    e.dying = 0.34;
    const p = Game.player;
    const col = e.boss ? '#ffb066' : e.mini ? '#ffd27a' : e.type === 'ghost' ? '#bfe9f5' : e.type === 'slime' ? '#9fe08a' : '#e8ddc4';
    burst(e.x, e.y - 6, col, e.boss ? 50 : e.mini ? 22 : 10, e.boss ? 130 : 70);
    smokeFx(e.x, e.y - 4, e.boss ? 16 : 4, 'rgba(90,90,100,.45)');
    ringFx(e.x, e.y - 4, e.boss ? 90 : e.mini ? 34 : 16, e.boss ? 'rgba(255,160,90,.9)' : 'rgba(255,230,180,.55)', e.boss ? 0.8 : 0.35);
    Sfx.play('kill');

    if (e.summoned) {
      // 首领召唤物：不产出金币 / 经验 / 能量 / 击杀数，堵死反复刷级的漏洞
      addText(e.x, e.y - 14, '无收益', '#9aa5b5');
    } else {
      Game.kills++;
      p.en = Math.min(p.maxEn, p.en + 6 + p.killEnBonus);
      p.xp += Math.round(e.xp);
      // 金币产出：小怪按类型基础值 × 关卡难度系数；Boss 大额奖励
      const mult = GOLD_LEVEL_MULT[Game.level - 1] || 1;
      const g = e.boss ? Math.round(100 * mult) : e.mini ? Math.round(30 * mult) : Math.round((ENEMY_GOLD[e.type] || 5) * mult);
      Game.gold += g;
      addText(e.x, e.y - (e.boss ? 44 : 16), '+' + g, '#ffd27a');
      if (e.boss) toast('首领被击倒 · 获得 ' + g + ' 金币', 'good');
    }
    // 剑士被动「战意沸腾」：任意击杀触发短时攻速提升
    if (p.frenzyBonus > 0) p.frenzyT = 2;

    if (e.boss) {
      Game.shake = 14;
      for (let i = 0; i < 5; i++) {
        setTimeout(() => {
          if (Game.state !== 'playing') return;
          const x = e.x + G.rand(-26, 26);
          const y = e.y + G.rand(-20, 10);
          burst(x, y, '#ffb066', 18, 100);
          ringFx(x, y, 26, 'rgba(255,170,110,.8)', 0.4);
        }, i * 130);
      }
      els.bossBar.classList.add('hidden');
      Game.bossRoomActive = false;
      Game.hazards.length = 0;
      // 首领死亡：场上所有残留的召唤物同步消散，避免战后残留单位产生额外收益
      Game.enemies.forEach((o) => {
        if (o.summoned && !o.dying) {
          o.dying = 0.3;
          burst(o.x, o.y - 6, '#c58bff', 8, 40);
          smokeFx(o.x, o.y - 4, 2, 'rgba(150,120,180,.4)');
        }
      });
      toast('怪物房结界崩溃 · 大门敞开', 'good');
      Game.clearT = 1.9;
      Game.slowT = 0;
      Game.hitstop = 0.16;
    } else if (e.mini) {
      Game.shake = 5;
      toast('小Boss 被击倒：' + (e.name || ''), 'good');
      if (countMinions() === 0 && !Game.bossSpawned && Game.pendingBoss <= 0) {
        Game.pendingBoss = 1.3;
        toast('小怪已清空 · 大Boss 即将出现', 'bad');
      }
    } else if (countMinions() === 0 && !Game.bossSpawned && Game.pendingBoss <= 0) {
      Game.pendingBoss = 1.3;
      toast('小怪已清空 · 大Boss 即将出现', 'bad');
    }

    checkLevelUp();
  }

  function checkLevelUp() {
    const p = Game.player;
    while (p.xp >= p.next) {
      p.xp -= p.next;
      p.lv++;
      p.next = Math.round(26 + (p.lv - 1) * 19);
      p.maxHp += 10;
      p.maxEn += 8;
      p.hp = Math.min(p.maxHp, p.hp + 28);
      p.en = p.maxEn;
      p.dmgGrowth += 0.03;
      recomputePassives();
      ringFx(p.x, p.y - 8, 46, 'rgba(255,220,130,.9)', 0.7);
      burst(p.x, p.y - 10, '#ffe28a', 22, 80);
      addText(p.x, p.y - 24, 'LEVEL UP', '#ffe28a', true);
      toast('等级提升！生命上限 +10 · 能量上限 +8', 'good');
      Sfx.play('levelup');
    }
  }

  function hurtPlayer(dmg, sx, sy, opts) {
    const p = Game.player;
    if (!p || !p.alive || Game.state !== 'playing') return;
    if (p.inv > 0) return;
    opts = opts || {};
    if (p.shield > 0) {
      const absorb = Math.min(p.shield, dmg);
      p.shield -= absorb;
      dmg -= absorb;
      addText(p.x, p.y - 22, '护盾 -' + Math.round(absorb), '#8fb4f0');
      ringFx(p.x, p.y - 8, 20, 'rgba(140,180,255,.8)', 0.3);
      Sfx.play('hit');
      if (dmg <= 0) {
        p.inv = 0.25;
        return;
      }
    }
    p.hp -= dmg;
    p.inv = 0.6;
    p.hitFlash = 0.25;
    Game.shake = Math.max(Game.shake, 5);
    Game.flash = Math.max(Game.flash, 0.22);
    addText(p.x, p.y - 22, '-' + Math.round(dmg), '#ff9a8a', true);
    burst(p.x, p.y - 7, '#ff8a7a', 10, 70);
    // 回春机制限制：持续回复期间受到任意伤害立即打断，需重新释放技能
    if (p.regenT > 0) {
      p.regenT = 0;
      p.regenRate = 0;
      addText(p.x, p.y - 36, '回复被打断', '#ff9a8a');
    }
    Sfx.play('hurt');
    Game.hitstop = 0.06;
    // 击退
    if (sx !== undefined && !opts.noKnock) {
      const a = Math.atan2(p.y - sy, p.x - sx);
      p.vx += Math.cos(a) * 60;
      p.vy += Math.sin(a) * 60;
    }
    if (p.hp <= 0) {
      p.hp = 0;
      playerDie();
    }
  }

  function playerDie() {
    const p = Game.player;
    p.alive = false;
    Game.state = 'dying';
    Game.shake = 12;
    Game.flash = 0.5;
    burst(p.x, p.y - 8, '#ff9a8a', 30, 110);
    smokeFx(p.x, p.y - 6, 8, 'rgba(80,80,90,.5)');
    Sfx.play('explode');
    setTimeout(() => {
      if (!Game.started) return;
      showEnd(false);
    }, 1100);
  }

  /* ================= 玩家更新 ================= */

  function updatePlayer(dt) {
    const p = Game.player;
    p.swing = Math.max(0, p.swing - dt); // 挥砍动画进度与 slash.life 使用同一 dt
    if (!p.alive) {
      p.walkT += dt;
      return;
    }
    const w = Game.world;
    const mw = Input.mouse.x + Game.cam.x;
    const mh = Input.mouse.y + Game.cam.y;
    p.aim = Math.atan2(mh - (p.y - 8), mw - p.x);
    p.aimX = Math.cos(p.aim);
    p.aimY = Math.sin(p.aim);

    p.atkCd = Math.max(0, p.atkCd - dt);
    p.s1cd = Math.max(0, p.s1cd - dt);
    p.s2cd = Math.max(0, p.s2cd - dt);
    p.dashCd = Math.max(0, p.dashCd - dt);
    p.inv = Math.max(0, p.inv - dt);
    p.hitFlash = Math.max(0, p.hitFlash - dt);
    if (p.chill > 0) {
      p.chill -= dt;
      if (Math.random() < 0.15) particle(p.x + G.rand(-5, 5), p.y - G.rand(2, 12), 0, G.rand(4, 10), 0.4, 'rgba(168,228,255,.6)', 1.4, 'dot', 0);
    }
    // 能量自然回复：降为原来的六分之一（6.2 → ≈1.03/秒），
    // 技能使用要精打细算能量，额外回复只能靠击杀与被动加成
    p.en = Math.min(p.maxEn, p.en + (6.2 / 6) * (p.enRegenMul || 1) * dt);

    if (p.shieldT > 0) {
      p.shieldT -= dt;
      if (p.shieldT <= 0) {
        p.shield = 0;
        toast('护盾消散');
      }
    }
    if (p.regenT > 0) {
      p.regenT -= dt;
      p.hp = Math.min(p.maxHp, p.hp + p.regenRate * dt);
    }

    // 移动输入（冲刺方向判定与移动共用同一套输入）
    let ix = (Input.down('KeyD') || Input.down('ArrowRight') ? 1 : 0) - (Input.down('KeyA') || Input.down('ArrowLeft') ? 1 : 0);
    let iy = (Input.down('KeyS') || Input.down('ArrowDown') ? 1 : 0) - (Input.down('KeyW') || Input.down('ArrowUp') ? 1 : 0);
    const len = Math.hypot(ix, iy);
    if (len > 0) {
      ix /= len;
      iy /= len;
      // 记录面朝方向：静止站立时释放冲刺沿该方向
      p.faceX = ix;
      p.faceY = iy;
    }

    // 冲刺
    if (p.dashT > 0) {
      p.dashT -= dt;
      const sp = 430;
      Level.move(p, p.dashX * sp * dt, p.dashY * sp * dt);
      p.walkT += dt * 2.2;
      p.moving = true;
      p.inv = Math.max(p.inv, 0.06);
      if (Game.ghosts.length < 14) {
        Game.ghosts.push({ x: p.x, y: p.y, aim: p.aim, aimX: p.aimX, weapon: p.weapon, life: 0.24, max: 0.24 });
      }
      if (Math.random() < 0.7) particle(p.x, p.y - 4, G.rand(-8, 8), G.rand(-14, 2), 0.3, 'rgba(180,210,255,.55)', 2, 'smoke', 0);
      return;
    }

    if (Input.hit('Space') && p.dashCd <= 0) {
      p.dashT = 0.16;
      p.dashCd = 1.45;
      // 冲刺方向：有移动输入时沿当前移动方向；静止站立时沿角色面朝方向
      if (len > 0) {
        p.dashX = ix;
        p.dashY = iy;
      } else if (p.faceX !== undefined) {
        p.dashX = p.faceX;
        p.dashY = p.faceY;
      } else {
        p.dashX = Math.cos(p.aim);
        p.dashY = Math.sin(p.aim);
      }
      Sfx.play('dash');
      ringFx(p.x, p.y - 5, 18, 'rgba(180,220,255,.8)', 0.3);
      for (let i = 0; i < 8; i++) particle(p.x, p.y - 3, G.rand(-30, 30), G.rand(-20, 10), 0.3, 'rgba(200,225,255,.7)', 1.6, 'dot', 0);
      return;
    }

    // 移动
    const speed = 84 * p.speedMul * (p.chill > 0 ? 0.6 : 1);
    const acc = 1000;
    p.vx = G.approach(p.vx, ix * speed, acc * dt);
    p.vy = G.approach(p.vy, iy * speed, acc * dt);
    if (len === 0) {
      p.vx *= Math.pow(0.0016, dt);
      p.vy *= Math.pow(0.0016, dt);
    }
    p.moving = Math.hypot(p.vx, p.vy) > 12;
    if (p.moving) {
      p.walkT += dt;
      if (Math.random() < 0.06) {
        particle(p.x, p.y - 1, G.rand(-4, 4), G.rand(-8, -2), 0.35, 'rgba(160,170,185,.25)', 1.4, 'smoke', 0);
      }
    }
    Level.move(p, p.vx * dt, p.vy * dt);

    // 攻击
    if (Input.mouse.down && p.atkCd <= 0) playerAttack();

    // 技能
    if (Input.hit('KeyQ') || Input.mouse.rdown) {
      Input.mouse.rdown = false;
      useSkill(1);
    }
    if (Input.hit('KeyE')) useSkill(2);
  }

  /* ================= 武器 ================= */

  function playerAttack() {
    const p = Game.player;
    const w = WEAPONS[p.weapon];
    // 攻速：基础 ×（战意沸腾加成）
    const effRate = p.rateMul * (p.frenzyT > 0 ? 1 + p.frenzyBonus : 1);
    p.atkCd = w.rate / effRate;
    p.walkT += 0.01;
    // 伤害：基础 ×（斧头血怒：生命低于 40% 时的额外加成）
    let effDmg = p.dmgMul;
    if (p.weapon === 'axe' && p.hp < p.maxHp * 0.4) effDmg += p.bloodBonus;

    if (w.type === 'melee') {
      // 刀剑 / 斧头共用同一套「剑刃扫掠」：挥砍轨迹与命中判定逐帧同步
      const ang = p.aim;
      const dur = w.swing || 0.24;
      Game.slashes.push({
        x: p.x,
        y: p.y - 7,
        ang,
        range: w.range,
        arc: w.arc,
        life: dur,
        max: dur,
        color: w.color,
        weapon: p.weapon,
        dmg: w.dmg * effDmg,
        knock: w.knock * (p.knockMul || 1),
        crit: G.chance(0.12),
        blade: ang - w.arc / 2,
        hits: new Set(),
        hitCount: 0,
      });
      p.swing = dur;
      p.swingMax = dur;
      p.swingWeapon = p.weapon;
      // 挥砍动作音：空挥时只保留动作与这一声音效
      Sfx.play(p.weapon === 'axe' ? 'heavy' : 'slash');
    } else if (p.weapon === 'bow') {
      const a = p.aim + G.rand(-0.035, 0.035);
      spawnProjectile({
        x: p.x + Math.cos(a) * 8,
        y: p.y - 8 + Math.sin(a) * 8,
        ang: a,
        speed: w.speed,
        dmg: w.dmg * effDmg,
        friendly: true,
        kind: 'arrow',
        color: w.color,
        pierce: p.pierceBonus || 0,
      });
      Sfx.play('bow');
    } else if (p.weapon === 'staff') {
      const a = p.aim + G.rand(-0.03, 0.03);
      spawnProjectile({
        x: p.x + Math.cos(a) * 8,
        y: p.y - 8 + Math.sin(a) * 8,
        ang: a,
        speed: w.speed,
        dmg: w.dmg * effDmg,
        friendly: true,
        kind: 'orb',
        color: w.color,
        splash: w.splash * (p.splashMul || 1),
      });
      Sfx.play('magic');
    }
  }

  /** 近战挥砍：剑刃从起手角扫到收招角，只有真的扫过敌人才结算伤害 */
  function updateSlash(s, dt) {
    const prev = 1 - Math.max(0, s.life) / s.max;
    s.life -= dt;
    const now = 1 - Math.max(0, s.life) / s.max;
    const a0 = s.ang - s.arc / 2;
    const bladeNow = a0 + s.arc * now;
    s.blade = bladeNow; // drawSlash 用同一个角度绘制剑刃，视觉与判定严格一致
    const p0 = s.arc * prev;
    const p1 = s.arc * now;
    if (p1 <= p0) return;

    Game.enemies.forEach((e) => {
      if (e.dying || e.spawnT > 0 || s.hits.has(e)) return;
      const dx = e.x - s.x;
      const dy = e.y - (s.y + 4);
      const d = Math.hypot(dx, dy);
      if (d > s.range + e.r) return;
      // 敌人相对起手角的偏转角；换算到 [-π, π] 以处理 ±π 跨边界
      const rel = ((Math.atan2(dy, dx) - a0) % TAU + TAU) % TAU;
      const relAng = rel > Math.PI ? rel - TAU : rel;
      const pad = Math.atan2(e.r + 1.5, Math.max(6, d));
      // 剑刃在本帧扫过 [p0, p1]，敌人所占角度与之相交才算命中
      if (relAng + pad < p0 || relAng - pad > p1) return;

      s.hits.add(e); // 一次挥砍对同一敌人只结算一次
      s.hitCount++;
      const hitAng = Math.atan2(dy, dx);
      hurtEnemy(e, s.dmg, {
        ang: hitAng,
        knock: s.knock,
        color: s.color,
        crit: s.crit,
        spot: { x: e.x, y: e.y - 6 },
      });
      meleeHitFx(e, s, hitAng);
    });
  }

  /** 打击反馈：仅在剑刃真的击中敌人时触发，空挥不产生任何命中表现 */
  function meleeHitFx(e, s, ang) {
    Game.shake = Math.max(Game.shake, s.weapon === 'axe' ? 4.4 : 2.6);
    Game.hitstop = Math.max(Game.hitstop, s.weapon === 'axe' ? 0.07 : 0.04);
    ringFx(e.x, e.y - 6, s.weapon === 'axe' ? 17 : 12, 'rgba(255,255,255,.9)', 0.22, 1.6);
    for (let i = 0; i < 8; i++) {
      const a = ang + Math.PI + G.rand(-1, 1);
      const sp = G.rand(40, 110);
      particle(e.x, e.y - 6, Math.cos(a) * sp, Math.sin(a) * sp,
        G.rand(0.15, 0.3), i % 2 ? '#ffffff' : s.color, G.rand(1, 1.8), 'spark', 30);
    }
  }

  function useSkill(which) {
    const p = Game.player;
    if (!p.alive) return;
    if (which === 1) {
      const sk = skillById(p.skill1);
      if (!skillOwned(sk.id)) return; // 未购买的技能无法使用
      if (p.s1cd > 0) return;
      if (p.en < sk.cost) {
        denyEnergy(sk.cost);
        return;
      }
      p.en -= sk.cost;
      p.s1cd = sk.cd * (1 - (p.cdBonus || 0));
      castSkill(sk.id);
      Sfx.play('magic');
    } else {
      const w = WEAPONS[p.weapon];
      const sub = w.sub;
      if (p.s2cd > 0) return;
      if (p.en < sub.cost) {
        denyEnergy(sub.cost);
        return;
      }
      p.en -= sub.cost;
      p.s2cd = sub.cd * (1 - (p.cdBonus || 0));
      castWeaponSkill(p.weapon);
    }
  }

  function denyEnergy(cost) {
    Sfx.play('deny');
    toast('能量不足：需要 ' + cost + ' 点', 'bad');
    els.enTxt.style.color = '#ff9a8a';
    setTimeout(() => (els.enTxt.style.color = ''), 320);
  }

  function castSkill(id) {
    const p = Game.player;
    // 技能等级影响核心效果：每级 +15%（升级消耗金币，上限 5 级）
    const m = skillMul(id);
    if (id === 'heal') {
      const heal = Math.round(34 * m);
      p.hp = Math.min(p.maxHp, p.hp + heal);
      p.regenT = 2;
      p.regenRate = 8 * m;
      ringFx(p.x, p.y - 8, 34, 'rgba(120,255,180,.9)', 0.6);
      burst(p.x, p.y - 8, '#8fffc0', 16, 50);
      addText(p.x, p.y - 24, '+' + heal, '#8fffc0', true);
      Sfx.play('levelup');
    } else if (id === 'regen') {
      // 回春术：不可叠加——重复释放只刷新持续时长，不叠加治疗量；
      // 等级提升每秒回复量
      p.regenT = 8;
      p.regenRate = 5.2 * m;
      ringFx(p.x, p.y - 8, 40, 'rgba(120,255,180,.7)', 0.8);
      toast('回春：8 秒内持续回复生命（受击会打断）', 'good');
    } else if (id === 'bolt') {
      const a = p.aim;
      spawnProjectile({
        x: p.x + Math.cos(a) * 8,
        y: p.y - 8 + Math.sin(a) * 8,
        ang: a,
        speed: 210,
        dmg: 42 * m * p.dmgMul,
        friendly: true,
        kind: 'fire',
        color: '#ffb35c',
        pierce: 2,
        splash: 26,
        big: true,
      });
      Sfx.play('heavy');
    } else if (id === 'nova') {
      ringFx(p.x, p.y - 6, 62, 'rgba(150,210,255,.95)', 0.6, 3);
      Game.enemies.forEach((e) => {
        if (e.dying) return;
        const d = Math.hypot(e.x - p.x, e.y - p.y);
        if (d < 62 + e.r) {
          const a = Math.atan2(e.y - p.y, e.x - p.x);
          hurtEnemy(e, 38 * m * p.dmgMul, { ang: a, knock: 14, color: '#bfe6ff', spot: { x: e.x, y: e.y - 6 } });
        }
      });
      for (let i = 0; i < 26; i++) {
        const a = (i / 26) * TAU;
        particle(p.x, p.y - 6, Math.cos(a) * G.rand(60, 140), Math.sin(a) * G.rand(60, 140), 0.42, '#bfe6ff', 1.8, 'spark', 0);
      }
      Game.shake = 5;
      Sfx.play('explode');
    } else if (id === 'shield') {
      p.shield = Math.round(50 * m);
      p.shieldT = 6;
      ringFx(p.x, p.y - 8, 30, 'rgba(140,180,255,.9)', 0.5);
      addText(p.x, p.y - 24, '护盾 ' + p.shield, '#8fb4f0');
    } else if (id === 'slow') {
      Game.slowT = 4.5 * m;
      ringFx(p.x, p.y - 6, 80, 'rgba(140,230,255,.8)', 0.9, 3);
      toast('缓时领域展开', 'good');
    }
  }

  function castWeaponSkill(weapon) {
    const p = Game.player;
    const a = p.aim;
    if (weapon === 'bow') {
      for (let i = 0; i < 7; i++) {
        const ang = a + (i - 3) * 0.13;
        spawnProjectile({
          x: p.x + Math.cos(ang) * 6,
          y: p.y - 8 + Math.sin(ang) * 6,
          ang,
          speed: 260,
          dmg: 12 * p.dmgMul,
          friendly: true,
          kind: 'arrow',
          color: '#ffe4a8',
        });
      }
      Sfx.play('bow');
      Game.shake = 2;
      toast('箭雨', 'good');
    } else if (weapon === 'sword') {
      ringFx(p.x, p.y - 6, 42, 'rgba(210,235,255,.9)', 0.45);
      let hits = 0;
      Game.enemies.forEach((e) => {
        if (e.dying) return;
        const d = Math.hypot(e.x - p.x, e.y - p.y);
        if (d < 42 + e.r) {
          const ang = Math.atan2(e.y - p.y, e.x - p.x);
          hurtEnemy(e, 26 * p.dmgMul, { ang, knock: 12, color: '#d6e6ff', spot: { x: e.x, y: e.y - 6 } });
          hits++;
        }
      });
      for (let i = 0; i < 20; i++) {
        const ang = (i / 20) * TAU;
        particle(p.x, p.y - 6, Math.cos(ang) * 90, Math.sin(ang) * 90, 0.3, '#d6e6ff', 1.4, 'spark', 0);
      }
      if (hits > 0) {
        Game.shake = 4;
        Game.hitstop = Math.max(Game.hitstop, 0.06);
      }
      Sfx.play('slash');
    } else if (weapon === 'axe') {
      ringFx(p.x, p.y - 3, 70, 'rgba(255,200,130,.9)', 0.6, 3);
      let hits = 0;
      Game.enemies.forEach((e) => {
        if (e.dying) return;
        const d = Math.hypot(e.x - p.x, e.y - p.y);
        if (d < 70 + e.r) {
          const ang = Math.atan2(e.y - p.y, e.x - p.x);
          hurtEnemy(e, 38 * p.dmgMul, { ang, knock: 20, color: '#ffd7a0', spot: { x: e.x, y: e.y - 6 } });
          hits++;
        }
      });
      for (let i = 0; i < 22; i++) {
        const ang = (i / 22) * TAU;
        particle(p.x, p.y, Math.cos(ang) * G.rand(40, 120), Math.sin(ang) * G.rand(20, 50), 0.5, '#ffd7a0', 2, 'dot', 80);
      }
      if (hits > 0) {
        Game.shake = 7;
        Game.hitstop = Math.max(Game.hitstop, 0.08);
      }
      Sfx.play('explode');
    } else if (weapon === 'staff') {
      for (let i = 0; i < 5; i++) {
        const ang = a + (i - 2) * 0.16;
        spawnProjectile({
          x: p.x + Math.cos(ang) * 6,
          y: p.y - 8 + Math.sin(ang) * 6,
          ang,
          speed: 170,
          dmg: 20 * p.dmgMul,
          friendly: true,
          kind: 'orb',
          color: '#a9d8ff',
          splash: 20,
          homing: 1.1,
        });
      }
      Sfx.play('magic');
      toast('奥术洪流', 'good');
    }
  }

  /* ================= 弹道 ================= */

  function spawnProjectile(o) {
    const sp = o.speed;
    Game.projectiles.push({
      x: o.x,
      y: o.y,
      vx: Math.cos(o.ang) * sp,
      vy: Math.sin(o.ang) * sp,
      ang: o.ang,
      r: o.kind === 'orb' ? 3 : o.kind === 'fire' ? 4.5 : 2.2,
      dmg: o.dmg,
      friendly: !!o.friendly,
      kind: o.kind,
      color: o.color || '#ffe4a8',
      life: o.life || 2.6,
      pierce: o.pierce || 0,
      splash: o.splash || 0,
      homing: o.homing || 0,
      big: !!o.big,
      hitSet: new Set(),
      trailT: 0,
    });
  }

  function enemyShot(x, y, ang, speed, dmg, color, kind, extra) {
    const o = {
      x,
      y,
      vx: Math.cos(ang) * speed,
      vy: Math.sin(ang) * speed,
      ang,
      r: kind === 'big' ? 4.5 : 2.6,
      dmg,
      friendly: false,
      kind: kind || 'orb',
      color: color || '#ff8a8a',
      life: 4,
      trailT: 0,
      hitSet: new Set(),
    };
    if (extra) Object.assign(o, extra);
    Game.projectiles.push(o);
  }

  function updateProjectiles(dt) {
    const p = Game.player;
    const slowF = Game.slowT > 0 ? 0.45 : 1;
    for (let i = Game.projectiles.length - 1; i >= 0; i--) {
      const b = Game.projectiles[i];
      const factor = b.friendly ? 1 : slowF;
      if (b.homing) {
        const target = b.friendly ? nearestEnemy(b.x, b.y, 160) : p;
        if (target) {
          const want = Math.atan2((b.friendly ? target.y - 6 : target.y - 6) - b.y, target.x - b.x);
          const cur = Math.atan2(b.vy, b.vx);
          const na = cur + G.clamp(G.angDiff(cur, want), -b.homing * dt, b.homing * dt);
          const sp = Math.hypot(b.vx, b.vy);
          b.vx = Math.cos(na) * sp;
          b.vy = Math.sin(na) * sp;
          b.ang = na;
        }
      }
      b.x += b.vx * dt * factor;
      b.y += b.vy * dt * factor;
      b.life -= dt;
      b.trailT -= dt;

      // 拖尾
      if (b.trailT <= 0) {
        b.trailT = 0.03;
        if (b.kind === 'fire') {
          particle(b.x, b.y, G.rand(-8, 8), G.rand(-10, 2), 0.28, b.color, G.rand(1.5, 3), 'smoke', -20);
        } else if (b.kind === 'orb' || b.kind === 'big') {
          particle(b.x, b.y, G.rand(-4, 4), G.rand(-4, 4), 0.22, b.color, 1.4, 'dot', 0);
        }
      }

      // 撞墙
      if (Level.solidTile(b.x, b.y)) {
        if (b.splash) explodeAt(b.x, b.y, b.splash, b.dmg, b.color, b.friendly);
        else burst(b.x, b.y, b.color, 4, 40);
        Game.projectiles.splice(i, 1);
        continue;
      }
      if (b.life <= 0 || b.x < 0 || b.y < 0 || b.x > Game.world.w * 8 || b.y > Game.world.h * 8) {
        Game.projectiles.splice(i, 1);
        continue;
      }

      if (b.friendly) {
        let hitSomething = false;
        for (const e of Game.enemies) {
          if (e.dying || e.spawnT > 0) continue;
          if (b.hitSet.has(e)) continue;
          const d = Math.hypot(e.x - b.x, e.y - 8 - b.y);
          if (d < e.r + b.r + 2) {
            b.hitSet.add(e);
            hurtEnemy(e, b.dmg, {
              ang: Math.atan2(b.vy, b.vx),
              knock: b.kind === 'arrow' ? 4 : 8,
              color: b.color,
              spot: { x: b.x, y: b.y },
              crit: b.kind === 'fire',
            });
            if (b.splash) explodeAt(b.x, b.y, b.splash, b.dmg * 0.55, b.color, true);
            burst(b.x, b.y, b.color, 6, 55);
            hitSomething = true;
            if (b.pierce > 0) {
              b.pierce--;
            } else {
              Game.projectiles.splice(i, 1);
              break;
            }
          }
        }
        if (!hitSomething) continue;
      } else {
        // 命中玩家
        const d = Math.hypot(p.x - b.x, p.y - 7 - b.y);
        if (d < p.r + b.r + 2.5 && p.inv <= 0) {
          hurtPlayer(b.dmg, b.x, b.y);
          burst(b.x, b.y, b.color, 6, 50);
          Game.projectiles.splice(i, 1);
        }
      }
    }
  }

  function nearestEnemy(x, y, max) {
    let best = null;
    let bd = max;
    for (const e of Game.enemies) {
      if (e.dying) continue;
      const d = Math.hypot(e.x - x, e.y - 8 - y);
      if (d < bd) {
        bd = d;
        best = e;
      }
    }
    return best;
  }

  function explodeAt(x, y, r, dmg, color, friendly) {
    ringFx(x, y, r * 1.6, color || 'rgba(255,190,110,.8)', 0.4, 3);
    for (let i = 0; i < 16; i++) {
      const a = G.rand(0, TAU);
      const s = G.rand(20, r * 3);
      particle(x, y, Math.cos(a) * s, Math.sin(a) * s, G.rand(0.25, 0.55), color, G.rand(1.2, 2.6), 'spark', 30);
    }
    smokeFx(x, y, 4, 'rgba(90,80,80,.4)');
    if (friendly) {
      Game.enemies.forEach((e) => {
        if (e.dying) return;
        const d = Math.hypot(e.x - x, e.y - 8 - y);
        if (d < r + e.r) {
          hurtEnemy(e, dmg, { ang: Math.atan2(e.y - 8 - y, e.x - x), knock: 8, color, spot: { x: e.x, y: e.y - 6 } });
        }
      });
    } else {
      const p = Game.player;
      if (Math.hypot(p.x - x, p.y - 7 - y) < r + p.r) hurtPlayer(dmg, x, y);
    }
    Game.shake = Math.max(Game.shake, 3);
    Sfx.play('explode');
  }

  /* ================= 敌人更新 ================= */

  function updateEnemies(dt) {
    const p = Game.player;
    const slow = Game.slowT > 0 ? 0.4 : 1;
    const list = Game.enemies;

    for (let i = list.length - 1; i >= 0; i--) {
      const e = list[i];
      if (e.dying > 0) {
        e.dying -= dt;
        e.t += dt;
        if (e.dying <= 0) list.splice(i, 1);
        continue;
      }
      if (e.spawnT > 0) {
        e.spawnT -= dt;
        if (Math.random() < 0.4) particle(e.x + G.rand(-6, 6), e.y - G.rand(0, 10), 0, -G.rand(10, 30), 0.4, 'rgba(180,180,190,.5)', 2, 'smoke', -20);
        continue;
      }
      e.t += dt;
      e.flash = Math.max(0, e.flash - dt);
      e.hitCd = Math.max(0, e.hitCd - dt);
      e.atkCd = Math.max(0, e.atkCd - dt);

      // 无论是否苏醒：只要与实心格重叠（刷怪 / 击退 / 家具边缘）就先挪出，
      // 否则每个方向都会被判成撞墙，怪物会永久卡死。幽灵本身穿墙，不处理。
      if (!(e.type === 'ghost' && !e.mini && !e.boss) && !Level.freeAt(e.x, e.y, e.r)) resolveOverlap(e);

      const dx = p.x - e.x;
      const dy = p.y - e.y;
      const d = Math.hypot(dx, dy) || 1;
      if (!e.awake) {
        // 放弃过追击的怪需要玩家靠得更近才会重启追击
        if (d < (e.gaveUp ? 130 : 190) || e.boss) {
          e.awake = true;
          e.gaveUp = false;
          e.bestD = undefined;
          e.noProgT = 0; // 玩家重新进入探测范围，重启追击
        } else {
          // 放弃追击后的巡逻行为：在驻点附近缓慢游走，而不是原地站桩
          if (e.gaveUp) {
            e.wanderT = (e.wanderT || 0) - dt;
            if ((e.wanderT || 0) <= 0) {
              e.wanderT = G.rand(0.8, 1.8);
              const a = G.rand(0, TAU);
              e.wx = Math.cos(a);
              e.wy = Math.sin(a);
            }
            if (e.wx !== undefined) Level.move(e, e.wx * e.spd * 0.22 * dt, e.wy * e.spd * 0.22 * dt);
          }
          continue;
        }
      }
      if (!p.alive) continue;

      // 防卡死看门狗：长时间既无法靠近玩家、也打不到玩家 ⇒ 视为卡死并重新投放
      guardEnemyStuck(e, dt, d);

      // 击退
      if (Math.abs(e.kx) > 0.01 || Math.abs(e.ky) > 0.01) {
        Level.move(e, e.kx * dt * 60, e.ky * dt * 60, e.type === 'ghost');
        e.kx *= Math.pow(0.001, dt);
        e.ky *= Math.pow(0.001, dt);
      }

      if (e.boss) {
        updateBoss(e, dt, d, dx, dy);
        continue;
      }
      if (e.mini) {
        updateMini(e, dt, d, dx, dy);
        continue;
      }

      switch (e.type) {
        case 'slime': {
          // 一跳一跳地靠近
          const hop = (e.t % 1.2) / 1.2;
          const mv = hop < 0.55 ? 1.5 : 0.2;
          moveToward(e, dx, dy, e.spd * mv * slow, dt);
          break;
        }
        case 'skeleton':
          moveToward(e, dx, dy, e.spd * slow, dt);
          break;
        case 'zombie':
          moveToward(e, dx, dy, e.spd * slow, dt);
          break;
        case 'ghost': {
          const wob = Math.sin(e.t * 3) * 0.4;
          moveToward(e, dx, dy, e.spd * slow, dt, wob, true);
          break;
        }
        case 'archer': {
          if (d > 96) moveToward(e, dx, dy, e.spd * slow, dt);
          else if (d < 62) moveToward(e, -dx, -dy, e.spd * 0.8 * slow, dt, 0, false, false);
          else {
            const ang = Math.atan2(dy, dx) + Math.PI / 2;
            moveToward(e, Math.cos(ang) * 20, Math.sin(ang) * 20, e.spd * 0.45 * slow, dt, 0, false, false);
          }
          if (e.atkCd <= 0 && d < 170 && Level.los(e.x, e.y - 8, p.x, p.y - 8)) {
            e.atkCd = 1.85;
            e.windup = 0.45;
            setTimeout(() => {
              if (e.dying || Game.state !== 'playing') return;
              const ang = Math.atan2(p.y - 8 - (e.y - 8), p.x - e.x);
              enemyShot(e.x, e.y - 8, ang, 120, e.dmg, '#ffd9a0', 'arrow');
              Sfx.play('bow');
            }, 430);
          }
          break;
        }
        case 'lich': {
          if (d > 120) moveToward(e, dx, dy, e.spd * slow, dt);
          else if (d < 80) moveToward(e, -dx, -dy, e.spd * slow, dt, 0, false, false);
          if (e.atkCd <= 0 && d < 190 && Level.los(e.x, e.y - 8, p.x, p.y - 8)) {
            e.atkCd = 2.4;
            const base = Math.atan2(p.y - 8 - (e.y - 10), p.x - e.x);
            for (let k = -1; k <= 1; k++) enemyShot(e.x, e.y - 10, base + k * 0.16, 95, e.dmg, '#9cffc4', 'orb');
            Sfx.play('magic');
          }
          // 靠近时瞬移
          if (d < 46 && e.hitCd <= 0) {
            e.hitCd = 6;
            const pos = findSpawn(60, true, e.r + 2);
            burst(e.x, e.y - 8, '#9cffc4', 14, 60);
            e.x = pos.x;
            e.y = pos.y;
            burst(e.x, e.y - 8, '#9cffc4', 14, 60);
          }
          break;
        }
      }

      // 接触伤害
      if (d < e.r + p.r + 3 && e.hitCd <= 0 && p.inv <= 0) {
        e.hitCd = 0.85;
        e.guardT = 0; // 能打到玩家 ⇒ 明确没卡死
        e.guardD = d;
        e.frozenT = 0;
        hurtPlayer(e.dmg, e.x, e.y);
      }
    }

    // 大Boss 触发：卷入怪物房决斗
    if (Game.pendingBoss > 0) {
      Game.pendingBoss -= dt;
      if (Game.pendingBoss <= 0) enterBossRoom();
    }

    // 过关
    if (Game.clearT > 0) {
      Game.clearT -= dt;
      if (Game.clearT <= 0) openSkillScreen();
    }
  }

  /** 把与实心格重叠的怪物就近挪到空位，返回是否成功 */
  function resolveOverlap(e) {
    const spot = Level.findFreeSpot(e.x, e.y, e.r + 0.5, e.r > 8 ? 7 : 4);
    if (!spot) return false;
    burst(e.x, e.y - 6, '#cfd8ff', 8, 40);
    e.x = spot.x;
    e.y = spot.y;
    e.kx = 0;
    e.ky = 0;
    e.guardT = 0;
    e.guardD = undefined;
    e.guardX = e.x;
    e.guardY = e.y;
    return true;
  }

  /* 防卡死看门狗：怪物被桌椅/墙角夹住、或与玩家隔着障碍互相够不到时，
     在确认「既不接近也打不到」后把它重新投放到玩家附近的可站立位置，
     保证任何一层都不会出现无法清怪、无法结束的僵局 */
  function guardEnemyStuck(e, dt, d) {
    const p = Game.player;
    if (e.boss || !p || !p.alive) return;

    // 距离刷新纪录 ⇒ 仍在接近，正常
    if (e.guardD === undefined || d < e.guardD - 8) {
      e.guardD = d;
      e.guardT = 0;
    } else {
      e.guardT = (e.guardT || 0) + dt;
    }

    // 与实心格重叠（刷怪 / 击退 / 家具边缘）⇒ 立刻就近挪出空位
    if (!Level.freeAt(e.x, e.y, e.r) && resolveOverlap(e)) return;

    // 远程怪只要能看见玩家就能开火；小 Boss 只要能看见玩家就能冲锋 / 弹环
    if ((e.type === 'archer' || e.type === 'lich') && d < 190 && Level.los(e.x, e.y - 8, p.x, p.y - 7)) {
      e.guardD = d;
      e.guardT = 0;
      return;
    }
    if (e.mini && d < 130 && Level.los(e.x, e.y - 6, p.x, p.y - 7)) {
      e.guardD = d;
      e.guardT = 0;
      return;
    }

    // 每 0.5 秒统计净位移：原地反复蹭墙也算卡死
    e.guardTick = (e.guardTick || 0) + dt;
    if (e.guardTick >= 0.5) {
      const moved = Math.hypot(
        e.x - (e.guardX === undefined ? e.x : e.guardX),
        e.y - (e.guardY === undefined ? e.y : e.guardY)
      );
      e.frozenT = moved < 2.5 ? (e.frozenT || 0) + e.guardTick : 0;
      e.guardX = e.x;
      e.guardY = e.y;
      e.guardTick = 0;
    }

    const hard = e.mini ? 10 : 8;
    // 三种才算"卡死"：原地蹭墙 / 隔着障碍看不到也够不到 / 长时间毫无进展
    const frozen = e.guardT > hard && (e.frozenT || 0) > 2.4;
    const blind = e.guardT > hard + 2 && d > 44 && !Level.los(e.x, e.y - 8, p.x, p.y - 7);
    if (frozen || blind || e.guardT > hard + 12) {
      // 找不到合适落点时留到下一秒再试，避免每帧空跑 60 次随机
      if (!relocateEnemy(e)) e.guardT = hard - 1;
    }
  }

  /** 把卡死的敌人重新放到玩家附近：可站立、能互相看见、且与玩家连通 */
  function relocateEnemy(e) {
    const p = Game.player;
    const w = Game.world;
    if (!p || !p.alive || !w) return false;
    const minGap = p.r + e.r + 10;
    let spot = null;
    for (let i = 0; i < 60 && !spot; i++) {
      const a = G.rand(0, TAU);
      const dist = G.rand(44, 96);
      const x = p.x + Math.cos(a) * dist;
      const y = p.y + Math.sin(a) * dist;
      if (x < 10 || y < 10 || x > w.w * 8 - 10 || y > w.h * 8 - 10) continue;
      if (!Level.freeAt(x, y, e.r + 1)) continue;
      if (!Level.los(x, y - 6, p.x, p.y - 7)) continue;
      if (G.Flow && G.Flow.flowDir && !G.Flow.flowDir(x, y)) continue;
      spot = { x, y };
    }
    // 放宽条件再找一次：不要求视线与连通，但仍不能贴脸落在玩家身上
    for (let i = 0; i < 80 && !spot; i++) {
      const a = G.rand(0, TAU);
      const dist = G.rand(38, 110);
      const x = p.x + Math.cos(a) * dist;
      const y = p.y + Math.sin(a) * dist;
      if (x < 10 || y < 10 || x > w.w * 8 - 10 || y > w.h * 8 - 10) continue;
      if (Math.hypot(x - p.x, y - p.y) < minGap) continue;
      if (!Level.freeAt(x, y, e.r + 1)) continue;
      spot = { x, y };
    }
    if (!spot) {
      const cand = Level.findFreeSpot(p.x, p.y, e.r + 1, 6);
      if (cand && Math.hypot(cand.x - p.x, cand.y - p.y) >= minGap * 0.7) spot = cand;
    }
    if (!spot) return false;
    if (Math.hypot(spot.x - p.x, spot.y - p.y) < p.r + e.r + 4) return false;

    burst(e.x, e.y - 6, '#b18cff', 14, 60);
    ringFx(e.x, e.y - 6, 22, 'rgba(177,140,255,.55)', 0.32);
    e.x = spot.x;
    e.y = spot.y;
    e.kx = 0;
    e.ky = 0;
    e.stuckT = 0;
    e.noProgT = 0;
    e.hugT = 0;
    e.flankT = 0;
    e.oscT = 0;
    e.guardT = 0;
    e.frozenT = 0;
    e.guardTick = 0;
    e.guardX = e.x;
    e.guardY = e.y;
    e.awake = true;
    e.gaveUp = false;
    e.bestD = Math.hypot(p.x - e.x, p.y - e.y);
    e.guardD = e.bestD;
    burst(e.x, e.y - 6, '#b18cff', 14, 60);
    ringFx(e.x, e.y - 6, 22, 'rgba(177,140,255,.55)', 0.32);
    return true;
  }

  function moveToward(e, dx, dy, spd, dt, wobble, ghost, allowFlow) {
    const px0 = e.x;
    const py0 = e.y;
    const d = Math.hypot(dx, dy) || 1;
    // 侧翼绕行：追击长时间无进展 ⇒ 目标方向向侧翼偏转，
    // 主动调整站位从障碍侧面绕过去，而不是在正面原地蹭墙
    if ((e.flankT || 0) > 0) {
      e.flankT -= dt;
      const a0 = Math.atan2(dy, dx);
      const off = (e.flankSide || 1) * (0.95 + Math.sin(e.t * 1.4 + e.seed) * 0.3);
      const a = a0 + off;
      dx = Math.cos(a) * d;
      dy = Math.sin(a) * d;
    }
    let ux = dx / d;
    let uy = dy / d;
    if (wobble) {
      const a = Math.atan2(uy, ux) + Math.sin(e.t * 2.4 + e.seed) * wobble;
      ux = Math.cos(a);
      uy = Math.sin(a);
    }
    // 简单分离，避免叠在一起
    let sepX = 0;
    let sepY = 0;
    for (const o of Game.enemies) {
      if (o === e || o.dying) continue;
      const ddx = e.x - o.x;
      const ddy = e.y - o.y;
      const dd = Math.hypot(ddx, ddy);
      if (dd > 0.01 && dd < e.r + o.r) {
        sepX += (ddx / dd) * (e.r + o.r - dd) * 2;
        sepY += (ddy / dd) * (e.r + o.r - dd) * 2;
      }
    }
    const want = spd * dt;
    // BFS 流场导航（在位移之前应用，方向才会真正生效）：
    // 与目标之间没有直线视线 ⇒ 直接沿全局最短路径方向走；
    // 有视线但完全卡住 / 长时间无进展（贴边绕圈也算）⇒ 同样交由流场兜底。
    // 拉扯 / 侧移（allowFlow=false）不受流场干扰，保持原意图
    let flowSteer = false;
    if (
      !ghost &&
      allowFlow !== false &&
      (((e.stuckT || 0) > 0.9 || (e.noProgT || 0) > 2.0) || !Level.los(e.x, e.y, e.x + dx, e.y + dy)) &&
      G.Flow && G.Flow.flowDir
    ) {
      const f = G.Flow.flowDir(e.x, e.y);
      if (f) {
        ux = f.x;
        uy = f.y;
        e.hugT = 0;
        e.flankT = 0; // 流场方向优先于侧翼偏转
        flowSteer = true;
      }
    }
    Level.move(e, ux * want + sepX * dt * 4, uy * want + sepY * dt * 4, ghost);
    if (ghost) return; // 幽灵穿墙，无需避障

    // 触障检测：实际位移远小于期望 ⇒ 移动方向撞上障碍。
    // 避障修正：沿障碍边缘做贴边试探——记住可行方向短暂承诺沿边走，
    // 转角处朝同一侧加深旋转绕过去，持续贴边绕行寻找通路
    const got = Math.hypot(e.x - px0, e.y - py0);
    const blocked = want > 0.01 && got < want * 0.4;
    if (blocked) {
      if (flowSteer) e.stuckT = Math.max(0, (e.stuckT || 0) - dt); // 流场引导中不算深卡
      let moved = false;
      if ((e.hugT || 0) > 0) {
        // 贴边承诺中：沿记忆方向继续摸墙
        e.hugT -= dt;
        const bx = e.x;
        const by = e.y;
        Level.move(e, Math.cos(e.hugAng) * want, Math.sin(e.hugAng) * want, ghost);
        if (Math.hypot(e.x - bx, e.y - by) > want * 0.4) {
          moved = true;
          e.hugT = Math.min(e.hugT + dt, 1.3); // 走得动就延长贴边，绕过整个障碍
          e.lastSide = e.hugSide;
        } else {
          e.x = bx;
          e.y = by;
          e.hugAng += (e.hugSide || 1) * 0.7; // 撞到转角 ⇒ 同侧继续旋转绕过去
        }
      }
      if (!moved) {
        // 初次触障 / 承诺失效：垂直方向起，同侧逐级加深试探（±50°→±90°→±130°→±165°）
        const base = Math.atan2(uy, ux);
        const side = e.lastSide || (Math.random() < 0.5 ? 1 : -1);
        for (const off of [0.5, 0.85, 1.55, 2.25, 2.9]) {
          const ang = base + side * off;
          const bx = e.x;
          const by = e.y;
          Level.move(e, Math.cos(ang) * want, Math.sin(ang) * want, ghost);
          if (Math.hypot(e.x - bx, e.y - by) > want * 0.45) {
            e.hugSide = side;
            e.lastSide = side;
            e.hugAng = ang;
            e.hugT = 0.4;
            moved = true;
            break;
          }
          e.x = bx; // 该方向被挡，回退后试下一个
          e.y = by;
        }
        if (!moved) {
          // 全方向被挡也不站桩：先反向退一小步腾出空间，
          // 再把探索方向同侧旋转，下一帧以新角度继续贴边试探
          const backA = base + Math.PI + G.rand(-0.5, 0.5);
          Level.move(e, Math.cos(backA) * want * 0.8, Math.sin(backA) * want * 0.8, ghost);
          e.hugSide = side;
          e.lastSide = side;
          e.hugAng = base + side * 1.6;
          e.hugT = 0.3;
        }
      }
      e.stuckT = moved ? Math.max(0, (e.stuckT || 0) - dt) : (e.stuckT || 0) + dt;

      // 原地震荡逃逸：短窗口内净位移极小（在墙角来回蹭）⇒ 换一边重新贴边
      e.oscT = (e.oscT || 0) + dt;
      if (e.oscT > 1.2) {
        const net = Math.hypot(e.x - (e.oscX === undefined ? e.x : e.oscX), e.y - (e.oscY === undefined ? e.y : e.oscY));
        if (net < 6) {
          e.lastSide = -(e.lastSide || 1);
          e.hugT = 0;
        }
        e.oscX = e.x;
        e.oscY = e.y;
        e.oscT = 0;
      }
    } else {
      e.stuckT = Math.max(0, (e.stuckT || 0) - dt * 1.6);
    }

    // 进度追踪（以到目标的直线距离为准）：长时间没有拉近 ⇒ 保持追击但切换侧翼绕行；
    // 只有持续 12 秒无进展且 BFS 流场确认不可达（被完全封死）才恢复巡逻
    const dist = d;
    if (e.bestD === undefined || dist < e.bestD - 12) {
      e.bestD = dist;
      e.noProgT = 0;
      e.flankT = 0;
    } else {
      e.noProgT = (e.noProgT || 0) + dt;
      if ((e.noProgT || 0) > 4.5 && !e.boss && !e.mini) {
        if (!(e.flankT > 0)) {
          e.flankT = 2.6;
          e.flankSide = Math.random() < 0.5 ? 1 : -1;
          e.hugT = 0;
        }
        if ((e.noProgT || 0) > 12) {
          const f = G.Flow && G.Flow.flowDir ? G.Flow.flowDir(e.x, e.y) : null;
          if (!f) {
            // 确认无路可走 ⇒ 退出追击恢复巡逻；玩家重新靠近后再次启动
            e.awake = false;
            e.gaveUp = true;
            e.noProgT = 0;
            e.bestD = undefined;
            e.hugT = 0;
            e.flankT = 0;
            e.wx = undefined;
            e.wanderT = 0;
          } else {
            e.noProgT = 8; // 路径存在但还没绕到 ⇒ 维持侧翼绕行压力，不放弃
          }
        }
      }
    }
  }

  /* ================= 小 Boss ================= */

  function updateMini(e, dt, d, dx, dy) {
    const p = Game.player;
    e.ringCd = Math.max(0, e.ringCd - dt);
    if (e.atkCd > 0) {
      const sp = e.spd * (Game.slowT > 0 ? 0.4 : 1);
      if (d > 30) moveToward(e, dx, dy, sp, dt);
      return;
    }
    e.atkCd = G.rand(2.6, 3.6);
    const roll = Math.random();
    if (roll < 0.45) {
      // 冲锋
      const ang = Math.atan2(dy, dx);
      const sx = Math.cos(ang);
      const sy = Math.sin(ang);
      for (let k = 0; k < 9; k++) {
        setTimeout(() => {
          if (e.dying || Game.state !== 'playing') return;
          Level.move(e, sx * 16, sy * 16);
          particle(e.x, e.y - 6, G.rand(-10, 10), G.rand(-16, 0), 0.3, 'rgba(255,150,120,.5)', 2, 'smoke', 0);
          if (Math.hypot(p.x - e.x, p.y - e.y) < e.r + p.r + 4) hurtPlayer(e.dmg, e.x, e.y);
        }, k * 36);
      }
      ringFx(e.x, e.y - 6, 26, 'rgba(255,140,110,.7)', 0.3);
    } else if (roll < 0.75) {
      // 弹环
      const base = G.rand(0, TAU);
      for (let k = 0; k < 8; k++) enemyShot(e.x, e.y - 8, base + (k / 8) * TAU, 80, e.dmg * 0.8, '#ffb08a', 'orb');
      Sfx.play('magic');
      ringFx(e.x, e.y - 8, 26, 'rgba(255,150,110,.8)', 0.4);
    } else {
      // 砸地
      ringFx(e.x, e.y - 2, 44, 'rgba(255,190,120,.85)', 0.45, 3);
      if (d < 52) hurtPlayer(e.dmg * 1.2, e.x, e.y);
      Game.shake = 5;
      Sfx.play('heavy');
      for (let k = 0; k < 14; k++) {
        const a = G.rand(0, TAU);
        particle(e.x, e.y, Math.cos(a) * G.rand(30, 90), Math.sin(a) * G.rand(20, 50), 0.45, '#ffd7a0', 2, 'dot', 90);
      }
    }
  }

  /* ================= 大 Boss ================= */

  function updateBoss(e, dt, d, dx, dy) {
    const p = Game.player;
    const slow = Game.slowT > 0 ? 0.45 : 1;

    if (e.charge > 0) {
      e.charge -= dt;
      const sp = 300;
      Level.move(e, e.chargeX * sp * dt, e.chargeY * sp * dt, false);
      if (Game.ghosts.length < 10 && Math.random() < 0.6)
        Game.ghosts.push({ x: e.x, y: e.y, boss: e.kind, aim: 0, life: 0.3, max: 0.3, big: true });
      if (Math.hypot(p.x - e.x, p.y - e.y) < e.r + p.r + 3 && p.inv <= 0) hurtPlayer(e.dmg * 1.1, e.x, e.y);
      if (Math.random() < 0.5) particle(e.x, e.y - 8, G.rand(-20, 20), G.rand(-20, 20), 0.3, 'rgba(255,140,100,.5)', 2.4, 'smoke', 0);
    }

    if (e.act) {
      e.act.t += dt;
      runBossAct(e, dt);
      if (e.act.t > ACT_DUR[e.act.name]) {
        e.act = null;
        e.rest = e.hp / e.maxHp < 0.45 ? 0.55 : 0.95;
      }
      return;
    }

    e.rest -= dt;
    if (d > 46) {
      const sp = e.spd * slow;
      moveToward(e, dx, dy, sp, dt);
    }
    if (e.rest <= 0) startBossAct(e);
  }

  function startBossAct(e) {
    const name = e.acts[e.actIdx % e.acts.length];
    e.actIdx++;
    e.act = { name, t: 0, fired: 0, hit: false, spots: [] };
    const p = Game.player;
    e.act.aim = Math.atan2(p.y - e.y, p.x - e.x);
    if (name === 'meteor') {
      for (let i = 0; i < 3; i++) {
        e.act.spots.push({ x: p.x + G.rand(-40, 40), y: p.y + G.rand(-30, 30), t: 0.9 + i * 0.22, done: false });
      }
    }
    if (name === 'missile') {
      for (let i = 0; i < 3; i++) e.act.spots.push({ t: 0.45 + i * 0.3, done: false });
    }
    if (name === 'blink') {
      // 瞬移落点必须能容纳 Boss 体积，否则会卡在石柱边上
      const spot = findSpawn(70, true, e.r + 3);
      burst(e.x, e.y - 12, '#b18cff', 20, 70);
      e.x = spot.x;
      e.y = spot.y;
      burst(e.x, e.y - 12, '#b18cff', 20, 70);
    }
  }

  function runBossAct(e, dt) {
    const p = Game.player;
    const a = e.act;
    const t = a.t;
    const color = BOSS_DEF[e.kind].color;

    if (a.name === 'cone') {
      // 蓄力 0.9s，然后向前喷吐
      if (t > 0.9 && t < 1.75) {
        const aim = a.aim;
        e.act.aim = G.turnTo(a.aim, Math.atan2(p.y - e.y, p.x - e.x), 1.2 * dt);
        if (a.fired < 4) {
          a.fired++;
          for (let k = -1; k <= 1; k++) {
            enemyShot(e.x + Math.cos(aim) * 12, e.y - 12 + Math.sin(aim) * 12, aim + k * 0.17, 150, e.dmg * 0.62, '#ff9a3a', 'fire', { r: 3.4 });
          }
          Sfx.play('heavy');
        }
        const pd = Math.hypot(p.x - e.x, p.y - e.y);
        const pa = Math.atan2(p.y - e.y, p.x - e.x);
        if (pd < 78 && Math.abs(G.angDiff(aim, pa)) < 0.55 && p.inv <= 0) hurtPlayer(e.dmg * 0.6, e.x, e.y);
        for (let i = 0; i < 2; i++) {
          const ang = aim + G.rand(-0.4, 0.4);
          particle(e.x + Math.cos(aim) * 14, e.y - 12 + Math.sin(aim) * 14, Math.cos(ang) * G.rand(60, 140), Math.sin(ang) * G.rand(60, 140), 0.4, '#ffb45c', 2.4, 'smoke', -30);
        }
      }
    } else if (a.name === 'ring') {
      if (t > 0.55 && a.fired === 0) {
        a.fired = 1;
        const n = 14;
        for (let i = 0; i < n; i++) enemyShot(e.x, e.y - 12, (i / n) * TAU + G.rand(0, 0.2), 95, e.dmg * 0.75, color, 'orb');
        ringFx(e.x, e.y - 12, 34, color, 0.35);
        Sfx.play('magic');
      }
    } else if (a.name === 'charge') {
      if (t > 0.55 && !a.fired) {
        a.fired = 1;
        a.aim = Math.atan2(p.y - e.y, p.x - e.x);
        e.charge = 0.5;
        e.chargeX = Math.cos(a.aim);
        e.chargeY = Math.sin(a.aim);
        Sfx.play('dash');
      }
    } else if (a.name === 'slam') {
      if (t > 0.6 && a.fired === 0) {
        a.fired = 1;
        const dist = Math.hypot(p.x - e.x, p.y - e.y);
        if (dist < 66) hurtPlayer(e.dmg, e.x, e.y);
        ringFx(e.x, e.y - 2, 70, 'rgba(255,190,120,.9)', 0.55, 4);
        Game.shake = 8;
        for (let i = 0; i < 26; i++) {
          const ang = (i / 26) * TAU;
          particle(e.x, e.y, Math.cos(ang) * G.rand(50, 150), Math.sin(ang) * G.rand(20, 60), 0.55, '#ffd7a0', 2, 'dot', 100);
        }
        Sfx.play('explode');
      }
    } else if (a.name === 'summon') {
      if (t > 0.7 && a.fired === 0) {
        a.fired = 1;
        // 召唤次数上限：单场战斗最多 3 波，堵死无限召唤刷经验的漏洞
        if ((e.summons || 0) >= 3) {
          toast('首领的召唤之力已经枯竭', 'good');
          Sfx.play('deny');
          return;
        }
        e.summons = (e.summons || 0) + 1;
        const types = Level.LEVELS[Game.level - 1].types;
        for (let i = 0; i < 3; i++) {
          const pos = findSpawn(40, false);
          const ne = spawnEnemy(G.pick(types), pos.x, pos.y, 0.45);
          ne.hp *= 0.7;
          ne.maxHp = ne.hp;
          ne.awake = true;
          ne.summoned = true; // 标记为召唤物：击杀无收益，Boss 死亡时同步消散
          burst(pos.x, pos.y - 6, '#c58bff', 12, 60);
        }
        toast('首领召唤了援兵（第 ' + e.summons + '/3 波）', 'bad');
        Sfx.play('magic');
      }
    } else if (a.name === 'meteor') {
      a.spots.forEach((s) => {
        if (s.done) return;
        if (t > s.t) {
          s.done = true;
          explodeAt(s.x, s.y, 24, e.dmg, '#ffb45c', false);
        }
      });
    } else if (a.name === 'laser') {
      if (t > 0.65) {
        const u = Math.min(1, (t - 0.65) / 1.5);
        const ang = a.aim - 1.1 + u * 2.2;
        a.laserAng = ang;
        const bx = e.x + Math.cos(ang) * 8;
        const by = e.y - 16 + Math.sin(ang) * 8;
        // 命中判定：点到射线距离
        const dx = p.x - bx;
        const dy = p.y - 7 - by;
        const along = dx * Math.cos(ang) + dy * Math.sin(ang);
        const perp = Math.abs(-dx * Math.sin(ang) + dy * Math.cos(ang));
        if (along > 0 && along < 200 && perp < 7 && p.inv <= 0) hurtPlayer(e.dmg * 0.5, bx, by);
        if (Math.random() < 0.7) {
          for (let i = 1; i < 9; i++) {
            particle(bx + Math.cos(ang) * i * 24 + G.rand(-2, 2), by + Math.sin(ang) * i * 24 + G.rand(-2, 2), 0, 0, 0.2, '#ff5252', 1.4, 'spark', 0);
          }
        }
        if (a.fired === 0) {
          a.fired = 1;
          Sfx.play('heavy');
        }
      }
    } else if (a.name === 'missile') {
      a.spots.forEach((s) => {
        if (s.done) return;
        if (t > s.t) {
          s.done = true;
          enemyShot(e.x, e.y - 20, G.rand(0, TAU), 70, e.dmg * 0.7, '#ff8a5a', 'orb', { homing: 1.4, life: 4 });
          Sfx.play('shoot');
        }
      });
    } else if (a.name === 'blink') {
      if (t > 0.6 && a.fired === 0) {
        a.fired = 1;
        const base = Math.atan2(p.y - e.y, p.x - e.x);
        for (let i = 0; i < 9; i++) enemyShot(e.x, e.y - 10, base + (i - 4) * 0.14, 110, e.dmg * 0.7, '#b18cff', 'orb');
      }
    }
  }

  /* ================= 粒子更新 ================= */

  function updateParticles(dt) {
    for (let i = Game.particles.length - 1; i >= 0; i--) {
      const p = Game.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        Game.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += p.grav * dt;
      if (p.type === 'smoke') {
        p.vx *= Math.pow(0.2, dt);
        p.vy *= Math.pow(0.4, dt);
      }
    }
    for (let i = Game.texts.length - 1; i >= 0; i--) {
      const t = Game.texts[i];
      t.life -= dt;
      t.y += t.vy * dt;
      t.vy += 60 * dt;
      if (t.life <= 0) Game.texts.splice(i, 1);
    }
    for (let i = Game.slashes.length - 1; i >= 0; i--) {
      const s = Game.slashes[i];
      updateSlash(s, dt);
      if (s.life <= 0) Game.slashes.splice(i, 1);
    }
    for (let i = Game.rings.length - 1; i >= 0; i--) {
      const r = Game.rings[i];
      r.life -= dt;
      r.r = G.lerp(r.r, r.max, 0.34);
      if (r.life <= 0) Game.rings.splice(i, 1);
    }
    for (let i = Game.ghosts.length - 1; i >= 0; i--) {
      Game.ghosts[i].life -= dt;
      if (Game.ghosts[i].life <= 0) Game.ghosts.splice(i, 1);
    }
  }

  /* ================= 渲染 ================= */

  function render() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#05070b';
    ctx.fillRect(0, 0, VW, VH);

    const world = Game.world;
    if (!world) return;

    if (Game.shake > 0.2) {
      Game.shake *= 0.9;
    } else Game.shake = 0;
    const sx = Game.shake ? G.rand(-Game.shake, Game.shake) : 0;
    const sy = Game.shake ? G.rand(-Game.shake, Game.shake) : 0;

    const camX = G.clamp(Game.cam.x + sx, 0, world.w * 8 - VW);
    const camY = G.clamp(Game.cam.y + sy, 0, world.h * 8 - VH);

    ctx.drawImage(world.canvas, Math.round(camX), Math.round(camY), VW, VH, 0, 0, VW, VH);

    ctx.save();
    ctx.translate(-Math.round(camX), -Math.round(camY));

    // 地面标记 / 激光预警
    drawBossTelegraphs();

    // 影子 + 实体排序
    const drawables = [];
    Game.enemies.forEach((e) => drawables.push({ y: e.y, kind: 'enemy', e }));
    if (Game.player && Game.player.alive) drawables.push({ y: Game.player.y, kind: 'player' });
    Game.projectiles.forEach((b) => {
      if (b.friendly) drawables.push({ y: b.y, kind: 'proj', b });
    });
    drawables.sort((a, b) => a.y - b.y);
    drawables.forEach((d) => {
      if (d.kind === 'enemy') drawEnemy(d.e);
      else if (d.kind === 'player') drawPlayer();
      else drawProjectile(d.b);
    });

    // 冲刺残影
    Game.ghosts.forEach((g) => {
      ctx.save();
      ctx.globalAlpha = (g.life / g.max) * 0.4;
      if (g.big) {
        Art.boss(ctx, { kind: g.boss, x: g.x, y: g.y, scale: 1, seed: 0 }, 0);
      } else {
        Art.player(ctx, { x: g.x, y: g.y, aim: g.aim, aimX: Math.cos(g.aim), walkT: 0, moving: false, weapon: g.weapon });
      }
      ctx.restore();
    });

    // 挥砍
    Game.slashes.forEach((s) => drawSlash(s));

    // 粒子
    Game.particles.forEach((p) => {
      const k = p.life / p.max;
      if (p.type === 'smoke') {
        ctx.globalAlpha = k * 0.5;
        Art.ell(ctx, p.x, p.y, p.size * (1.6 - k * 0.6), p.size * (1.4 - k * 0.5), p.color);
        ctx.globalAlpha = 1;
      } else if (p.type === 'spark') {
        ctx.globalAlpha = Math.min(1, k * 1.6);
        ctx.strokeStyle = p.color;
        ctx.lineWidth = p.size;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 0.02, p.y - p.vy * 0.02);
        ctx.stroke();
        ctx.globalAlpha = 1;
      } else if (p.type === 'ember') {
        ctx.globalAlpha = Math.min(1, k * 2);
        Art.ell(ctx, p.x, p.y, p.size, p.size, p.color);
        ctx.globalAlpha = 1;
      } else {
        ctx.globalAlpha = Math.min(1, k * 2);
        Art.ell(ctx, p.x, p.y, p.size, p.size, p.color);
        ctx.globalAlpha = 1;
      }
    });

    // 冲击环
    Game.rings.forEach((r) => {
      const k = r.life / r.maxLife;
      ctx.globalAlpha = Math.max(0, k) * 0.8;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = r.width * k + 0.6;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.r, 0, TAU);
      ctx.stroke();
      ctx.globalAlpha = 1;
    });

    // 敌方弹道在上面
    Game.projectiles.forEach((b) => {
      if (!b.friendly) drawProjectile(b);
    });

    // 伤害数字
    Game.texts.forEach((t) => {
      const k = Math.min(1, t.life / t.max * 1.6);
      ctx.globalAlpha = k;
      ctx.font = t.big ? 'bold 10px monospace' : 'bold 8px monospace';
      ctx.textAlign = 'center';
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(0,0,0,.85)';
      ctx.strokeText(t.text, Math.round(t.x), Math.round(t.y));
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, Math.round(t.x), Math.round(t.y));
      ctx.globalAlpha = 1;
    });

    ctx.restore();

    // 受伤/爆炸闪屏
    if (Game.flash > 0.01) {
      ctx.fillStyle = `rgba(255,90,70,${Game.flash * 0.5})`;
      ctx.fillRect(0, 0, VW, VH);
    }
    if (Game.slowT > 0) {
      ctx.fillStyle = `rgba(80,160,255,${Math.min(0.14, Game.slowT * 0.04)})`;
      ctx.fillRect(0, 0, VW, VH);
    }

    // 玩家血条已由 DOM 显示，这里画低血量警示
    const p = Game.player;
    if (p && p.alive && p.hp / p.maxHp < 0.3) {
      const a = 0.25 + Math.sin(performance.now() / 180) * 0.12;
      const g = ctx.createRadialGradient(VW / 2, VH / 2, VH * 0.35, VW / 2, VH / 2, VH * 0.75);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(1, `rgba(190,30,30,${a})`);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, VW, VH);
    }
  }

  function drawPlayer() {
    const p = Game.player;
    if (p.inv > 0 && Math.floor(performance.now() / 60) % 2 === 0) return;

    if (p.regenT > 0) {
      Art.glow(ctx, p.x, p.y - 8, 22, 'rgba(120,255,180,.6)', 0.25);
      if (Math.random() < 0.2) particle(p.x + G.rand(-5, 5), p.y - G.rand(2, 14), 0, -14, 0.6, '#8fffc0', 1.2, 'dot', 0);
    }
    if (p.shield > 0) {
      ctx.globalAlpha = 0.35 + Math.sin(performance.now() / 200) * 0.1;
      ctx.strokeStyle = '#8fb4f0';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(p.x, p.y - 7, 13, 0, TAU);
      ctx.stroke();
      ctx.globalAlpha = 1;
      Art.glow(ctx, p.x, p.y - 7, 18, 'rgba(120,170,255,.6)', 0.2);
    }
    Art.player(ctx, p);
    // 瞄准指示
    const ax = p.x + Math.cos(p.aim) * 16;
    const ay = p.y - 8 + Math.sin(p.aim) * 16;
    ctx.globalAlpha = 0.5;
    Art.ell(ctx, ax, ay, 1.2, 1.2, '#ffe6a8');
    ctx.globalAlpha = 1;
  }

  function drawEnemy(e) {
    e.faceX = Game.player && Game.player.x < e.x ? -1 : 1;
    if (e.spawnT > 0) {
      ctx.globalAlpha = 0.6;
    }
    if (e.dying > 0) {
      ctx.globalAlpha = Math.max(0, e.dying / 0.34);
    }
    if (e.boss) {
      Art.boss(ctx, e, e.t);
      if (e.flash > 0) {
        ctx.globalAlpha = 0.3;
        Art.ell(ctx, e.x, e.y - 20, 20, 20, '#fff');
        ctx.globalAlpha = 1;
      }
    } else {
      Art.enemy(ctx, e, e.t);
      if (e.flash > 0) {
        ctx.globalAlpha = 0.55;
        Art.ell(ctx, e.x, e.y - (e.mini ? 14 : 7) * 1.6, e.mini ? 14 : 7, e.mini ? 14 : 7, '#ffffff');
        ctx.globalAlpha = 1;
      }
    }
    ctx.globalAlpha = 1;

    // 血条
    if (e.dying > 0) return;
    const isBoss = e.boss;
    const bw = isBoss ? 54 : e.mini ? 30 : 16;
    const bh = isBoss ? 3 : 2;
    const by = e.y - (isBoss ? 46 : e.mini ? 34 : e.type === 'zombie' ? 20 : 18);
    const bx = Math.round(e.x - bw / 2);
    ctx.fillStyle = 'rgba(6,9,14,.8)';
    ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
    ctx.fillStyle = e.hp / e.maxHp > 0.5 ? '#7ad06a' : e.hp / e.maxHp > 0.22 ? '#e8b84b' : '#e2594a';
    ctx.fillRect(bx, by, Math.max(1, Math.round((e.hp / e.maxHp) * bw)), bh);
    if (isBoss || e.mini) {
      ctx.fillStyle = 'rgba(255,255,255,.25)';
      ctx.fillRect(bx, by, Math.round((e.hp / e.maxHp) * bw), 1);
    }
    if (e.boss) {
      ctx.font = 'bold 7px monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(255,230,200,.85)';
      ctx.fillText(e.name, Math.round(e.x), by - 4);
    }
  }

  function drawSlash(s) {
    const prog = 1 - Math.max(0, s.life) / s.max;
    const a0 = s.ang - s.arc / 2;
    const blade = s.blade === undefined ? a0 : s.blade;
    const fade = 1 - prog * 0.55;
    ctx.save();
    ctx.translate(Math.round(s.x), Math.round(s.y));

    // 已扫过的剑刃轨迹
    ctx.globalAlpha = 0.15 * fade;
    ctx.fillStyle = s.color;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, s.range, a0, blade);
    ctx.closePath();
    ctx.fill();

    // 外缘弧
    ctx.globalAlpha = 0.55 * fade;
    ctx.strokeStyle = s.color;
    ctx.lineWidth = s.weapon === 'axe' ? 2.8 : 2.1;
    ctx.beginPath();
    ctx.arc(0, 0, s.range, a0, blade);
    ctx.stroke();

    // 当前剑刃位置：与 updateSlash 的判定角度完全相同
    ctx.globalAlpha = 0.95 * fade;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = s.weapon === 'axe' ? 2.4 : 1.7;
    ctx.beginPath();
    ctx.moveTo(Math.cos(blade) * 4, Math.sin(blade) * 4);
    ctx.lineTo(Math.cos(blade) * s.range, Math.sin(blade) * s.range);
    ctx.stroke();
    ctx.restore();
  }

  function drawProjectile(b) {
    if (b.kind === 'arrow') {
      const ang = Math.atan2(b.vy, b.vx);
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(ang);
      ctx.fillStyle = b.color;
      ctx.fillRect(-5, -0.6, 9, 1.2);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(2, -0.6, 2, 1.2);
      ctx.fillStyle = b.friendly ? '#d8b06a' : '#8f5b3a';
      ctx.fillRect(-6, -1.4, 2, 2.8);
      ctx.restore();
      return;
    }
    if (b.kind === 'fire') {
      Art.glow(ctx, b.x, b.y, 14, 'rgba(255,140,60,.9)', 0.55);
      Art.ell(ctx, b.x, b.y, b.r + 1, b.r + 1, '#ff7a2a');
      Art.ell(ctx, b.x, b.y, b.r, b.r, '#ffb347');
      Art.ell(ctx, b.x - 0.6, b.y - 0.6, b.r * 0.55, b.r * 0.55, '#fff3c4');
      return;
    }
    if (b.kind === 'big') {
      Art.glow(ctx, b.x, b.y, 16, 'rgba(120,200,255,.9)', 0.5);
      Art.ell(ctx, b.x, b.y, b.r + 1, b.r + 1, '#5aa8e0');
      Art.ell(ctx, b.x, b.y, b.r, b.r, b.color);
      Art.ell(ctx, b.x - 1, b.y - 1, b.r * 0.5, b.r * 0.5, '#ffffff');
      return;
    }
    Art.glow(ctx, b.x, b.y, b.friendly ? 10 : 9, b.color, 0.35);
    Art.ell(ctx, b.x, b.y, b.r + 0.8, b.r + 0.8, b.color);
    Art.ell(ctx, b.x - 0.4, b.y - 0.4, b.r * 0.5, b.r * 0.5, '#ffffff');
  }

  function drawBossTelegraphs() {
    // 元素灾害预警圈（怪物房：烈焰 / 寒冰 / 荆木 / 裂土 / 潮水）
    Game.hazards.forEach((f) => {
      const el = f.el;
      const k = G.clamp(1 - f.t / f.max, 0, 1);
      ctx.globalAlpha = 0.24 + k * 0.3 + Math.sin(f.t * 22) * 0.08;
      ctx.fillStyle = el.warn;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, TAU);
      ctx.fill();
      ctx.globalAlpha = 0.85;
      ctx.strokeStyle = el.warn;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, TAU);
      ctx.stroke();
      if (el.kind === 'fall') {
        // 坠落类（火焰 / 冰锥）：顶部坠落轨迹
        if (f.t < 0.3) {
          const k2 = f.t / 0.3;
          ctx.globalAlpha = 0.9 * (1 - k2) + 0.1;
          ctx.strokeStyle = el.streak;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(f.x, f.y - 220 * k2 - 18);
          ctx.lineTo(f.x, f.y - 5);
          ctx.stroke();
        }
      } else {
        // 喷发类（荆棘 / 岩刺 / 水柱）：地面隆起裂纹动画
        ctx.globalAlpha = 0.4 + k * 0.45;
        ctx.strokeStyle = el.color;
        ctx.lineWidth = 2;
        for (let i = 0; i < 4; i++) {
          const a = i * (Math.PI / 2) + 0.4 + k * 0.8;
          ctx.beginPath();
          ctx.moveTo(f.x + Math.cos(a) * 3, f.y + Math.sin(a) * 3);
          ctx.lineTo(f.x + Math.cos(a) * f.r * (0.35 + k * 0.65), f.y + Math.sin(a) * f.r * (0.35 + k * 0.65));
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
    });

    const e = Game.boss;
    if (!e || !e.act || e.dying) return;
    const a = e.act;
    const t = a.t;
    if (a.name === 'cone' && t < 0.95) {
      const p = 1 - t / 0.95;
      ctx.globalAlpha = 0.16 + p * 0.16;
      ctx.fillStyle = '#ff6a3a';
      ctx.beginPath();
      ctx.moveTo(e.x, e.y - 12);
      ctx.arc(e.x, e.y - 12, 78, a.aim - 0.55, a.aim + 0.55);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;
    } else if (a.name === 'slam' && t < 0.62) {
      ctx.globalAlpha = 0.14;
      ctx.fillStyle = '#ff9a5a';
      ctx.beginPath();
      ctx.arc(e.x, e.y, 66, 0, TAU);
      ctx.fill();
      ctx.globalAlpha = 1;
    } else if (a.name === 'laser') {
      const ang = a.laserAng !== undefined && t > 0.65 ? a.laserAng : a.aim - 1.1;
      ctx.globalAlpha = t > 0.65 ? 0.85 : 0.2;
      ctx.strokeStyle = '#ff5252';
      ctx.lineWidth = t > 0.65 ? 3 : 1;
      ctx.beginPath();
      ctx.moveTo(e.x + Math.cos(ang) * 8, e.y - 16 + Math.sin(ang) * 8);
      ctx.lineTo(e.x + Math.cos(ang) * 210, e.y - 16 + Math.sin(ang) * 210);
      ctx.stroke();
      if (t > 0.65) {
        ctx.globalAlpha = 1;
        ctx.strokeStyle = '#ffd7d7';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    } else if (a.name === 'meteor') {
      a.spots.forEach((s) => {
        if (s.done) return;
        const k = G.clamp(a.t / s.t, 0, 1);
        ctx.globalAlpha = 0.5 + Math.sin(t * 18) * 0.2;
        ctx.strokeStyle = '#ff7a4a';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(s.x, s.y, 24 * (0.5 + k * 0.5), 0, TAU);
        ctx.stroke();
        ctx.globalAlpha = 0.18;
        ctx.fillStyle = '#ff7a4a';
        ctx.beginPath();
        ctx.arc(s.x, s.y, 24, 0, TAU);
        ctx.fill();
        ctx.globalAlpha = 1;
      });
    }
  }

  /* ================= HUD ================= */

  let lastHud = {};
  function updateHud() {
    const p = Game.player;
    if (!p) return;
    const hpPct = (p.hp / p.maxHp) * 100;
    els.hpFill.style.width = hpPct + '%';
    els.hpTrail.style.width = hpPct + '%';
    els.hpTxt.textContent = Math.ceil(p.hp) + '/' + p.maxHp;
    els.enFill.style.width = (p.en / p.maxEn) * 100 + '%';
    els.enTxt.textContent = Math.floor(p.en) + '/' + p.maxEn;
    els.xpFill.style.width = (p.xp / p.next) * 100 + '%';
    els.xpTxt.textContent = Math.floor(p.xp) + '/' + p.next;
    els.lvTxt.textContent = 'Lv.' + p.lv;
    els.killTxt.textContent = Game.kills;
    els.goldTxt.textContent = Game.gold;
    els.timeTxt.textContent = G.timeText(Game.runTime);
    renderPassiveHud();

    const sk = skillById(p.skill1);
    els.sk1Name.textContent = sk.name;
    els.sk1Cost.textContent = '消耗 ' + sk.cost;
    toggleCool(els.slotQ, p.s1cd, sk.cd);

    const sub = WEAPONS[p.weapon].sub;
    els.sk2Name.textContent = sub.name;
    els.sk2Cost.textContent = '消耗 ' + sub.cost;
    toggleCool(els.slotE, p.s2cd, sub.cd);

    toggleCool(els.slotSpace, p.dashCd, 1.45);

    if (Game.boss && !Game.boss.dying) {
      els.bossBar.classList.remove('hidden');
      els.bossName.textContent = Game.boss.name;
      const pct = (Game.boss.hp / Game.boss.maxHp) * 100;
      els.bossFill.style.width = Math.max(0, pct) + '%';
      els.bossHpTxt.textContent = Math.ceil(Game.boss.hp) + '/' + Math.ceil(Game.boss.maxHp);
    } else {
      els.bossBar.classList.add('hidden');
    }
  }

  function toggleCool(slot, cd, max) {
    if (!slot) return;
    if (cd > 0.02) {
      slot.classList.add('cooling');
      const el = slot.querySelector('.cd');
      el.textContent = cd.toFixed(1);
    } else {
      slot.classList.remove('cooling');
    }
  }

  /* ================= 小地图 ================= */

  // 小地图只做"看路 + 追首领"：地板亮色块、玩家青点、首领红点（随瞬移实时刷新）
  const MAP_KEY = 'school_dungeon_minimap_v1';
  const mm = { on: true, baked: null, bakedFor: null };

  function readMapPref() {
    try {
      return localStorage.getItem(MAP_KEY) !== 'off';
    } catch (e) {
      return true;
    }
  }

  function writeMapPref(on) {
    try {
      localStorage.setItem(MAP_KEY, on ? 'on' : 'off');
    } catch (e) {
      /* 本地存储不可用时仅本次生效，不影响游戏 */
    }
  }

  function setMapVisible(on, announce) {
    mm.on = !!on;
    writeMapPref(mm.on);
    if (els.minimap) els.minimap.classList.toggle('hidden', !mm.on);
    if (els.btnMapShow) els.btnMapShow.classList.toggle('hidden', mm.on);
    if (mm.on) drawMinimap();
    if (announce) toast(mm.on ? '小地图已开启（N 可关闭）' : '小地图已关闭（N 可重新开启）');
  }

  function hexRgb(hex, fallback) {
    const m = /^#?([0-9a-f]{6})$/i.exec(hex || '');
    if (!m) return fallback;
    const n = parseInt(m[1], 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  /** 把关卡地板烘成 1 格 1 像素的小图；墙与家具留空，一眼看出可走区域 */
  function bakeMinimap(world) {
    const c = document.createElement('canvas');
    c.width = world.w;
    c.height = world.h;
    const g = c.getContext('2d');
    if (!g) return c;
    const base = hexRgb(world.theme && world.theme.floorA, [64, 62, 56]);
    const r = Math.round(base[0] * 0.45 + 214 * 0.55);
    const gr = Math.round(base[1] * 0.45 + 206 * 0.55);
    const b = Math.round(base[2] * 0.45 + 182 * 0.55);
    const img = g.createImageData(world.w, world.h);
    const data = img.data;
    for (let y = 0; y < world.h; y++) {
      for (let x = 0; x < world.w; x++) {
        if (world.tiles[y * world.w + x] === 1) continue;
        const i = (y * world.w + x) * 4;
        data[i] = r;
        data[i + 1] = gr;
        data[i + 2] = b;
        data[i + 3] = 150;
      }
    }
    g.putImageData(img, 0, 0);
    return c;
  }

  function drawMinimap() {
    if (!mm.on) return;
    const cvs = els.minimapCv;
    const world = Game.world;
    if (!cvs || !cvs.getContext || !world) return;
    const g = cvs.getContext('2d');
    if (!g) return;
    if (mm.bakedFor !== world) {
      mm.baked = bakeMinimap(world);
      mm.bakedFor = world;
    }

    const CW = cvs.width;
    const CH = cvs.height;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, CW, CH);
    g.fillStyle = 'rgba(5,8,13,.9)';
    g.fillRect(0, 0, CW, CH);

    // 等比铺满，四周留一点边
    const pad = 6;
    const sc = Math.min((CW - pad * 2) / world.w, (CH - pad * 2) / world.h);
    const mw = world.w * sc;
    const mh = world.h * sc;
    const ox = (CW - mw) / 2;
    const oy = (CH - mh) / 2;
    g.imageSmoothingEnabled = false;
    g.drawImage(mm.baked, ox, oy, mw, mh);
    g.strokeStyle = 'rgba(242,200,121,.2)';
    g.lineWidth = 1;
    g.strokeRect(ox + 0.5, oy + 0.5, mw - 1, mh - 1);

    const kx = mw / (world.w * 8);
    const ky = mh / (world.h * 8);
    const mx = (x) => ox + x * kx;
    const my = (y) => oy + y * ky;
    const t = performance.now() / 1000;

    // 小 Boss：橙色小点
    const mini = Game.enemies.find((e) => e.mini && !e.dying);
    if (mini) {
      g.fillStyle = '#ffb066';
      g.beginPath();
      g.arc(mx(mini.x), my(mini.y), 4, 0, TAU);
      g.fill();
    }

    // 大 Boss：红点 + 脉冲光环，瞬移后立即跟着移动
    const boss = Game.boss && !Game.boss.dying ? Game.boss : null;
    if (boss) {
      const bx = mx(boss.x);
      const by = my(boss.y);
      const pulse = (t % 1.1) / 1.1;
      g.strokeStyle = 'rgba(255,77,77,' + (0.7 * (1 - pulse)).toFixed(3) + ')';
      g.lineWidth = 2;
      g.beginPath();
      g.arc(bx, by, 6 + pulse * 12, 0, TAU);
      g.stroke();
      g.fillStyle = 'rgba(255,77,77,.3)';
      g.beginPath();
      g.arc(bx, by, 9, 0, TAU);
      g.fill();
      g.fillStyle = '#ff4d4d';
      g.beginPath();
      g.arc(bx, by, 6, 0, TAU);
      g.fill();
      g.fillStyle = '#ffe3e3';
      g.beginPath();
      g.arc(bx, by, 2.2, 0, TAU);
      g.fill();
    } else if (world.bossSpot) {
      // 首领还没登场：用暗红空心标记它的战场位置，不打扰画面
      const bx = mx(world.bossSpot.x);
      const by = my(world.bossSpot.y);
      g.strokeStyle = 'rgba(255,77,77,.55)';
      g.lineWidth = 1.5;
      g.beginPath();
      g.arc(bx, by, 6, 0, TAU);
      g.stroke();
      g.fillStyle = 'rgba(255,77,77,.55)';
      g.beginPath();
      g.arc(bx, by, 2.6, 0, TAU);
      g.fill();
    }

    // 玩家：青点
    const p = Game.player;
    if (p && p.alive) {
      const px = mx(p.x);
      const py = my(p.y);
      g.strokeStyle = 'rgba(143,227,255,.45)';
      g.lineWidth = 1.5;
      g.beginPath();
      g.arc(px, py, 7, 0, TAU);
      g.stroke();
      g.fillStyle = '#8fe3ff';
      g.beginPath();
      g.arc(px, py, 5, 0, TAU);
      g.fill();
      g.fillStyle = '#f4fcff';
      g.beginPath();
      g.arc(px, py, 2, 0, TAU);
      g.fill();
    }
  }

  function updateStageHud() {
    const conf = Level.LEVELS[Game.level - 1];
    els.stageName.textContent = conf.stage;
    if (els.mmStage) els.mmStage.textContent = conf.stage;
    updateQuest();
    const p = Game.player;
    els.hintTxt.textContent = WEAPONS[p.weapon].tip + ' · ' + G.controlsText(3);
  }

  function updateQuest() {
    if (Game.bossSpawned) {
      els.questTxt.textContent = Game.boss && !Game.boss.dying
        ? (Game.bossRoomActive ? '怪物房决斗 · ' : '击败首领 · ') + Game.boss.name
        : '首领已倒下';
    } else {
      const remain = Game.enemies.filter((e) => !e.boss && !e.dying).length;
      const total = Game.enemies.filter((e) => !e.boss).length;
      els.questTxt.textContent = '清除小怪 ' + (total - remain) + '/' + total;
    }
  }

  /* ================= 界面流程 ================= */

  function hideScreens() {
    document.querySelectorAll('.screen').forEach((s) => s.classList.add('hidden'));
  }
  function showScreen(id) {
    hideScreens();
    const s = $(id);
    if (s) s.classList.remove('hidden');
  }

  function openSkillScreen() {
    Game.state = 'skill';
    els.hud.classList.add('hidden');
    els.bossBar.classList.add('hidden');
    Sfx.play('clear');
    const conf = Level.LEVELS[Game.level - 1];
    $('skillKicker').textContent = '关卡通过 · ' + conf.stage;
    renderSkillCards();
    renderPassiveShop();
    showScreen('s-skill');
  }

  function renderSkillCards() {
    const p = Game.player;
    els.skillList.innerHTML = '';
    SKILLS.forEach((sk) => {
      const owned = skillOwned(sk.id);
      const lv = skillLv(sk.id);
      const b = document.createElement('button');
      b.className = 'skcard' + (p.skill1 === sk.id ? ' active' : '') + (owned ? '' : ' locked');
      b.innerHTML = `
        <span class="cat ${sk.cat === '攻击' ? 'atk' : sk.cat === '防御' ? 'def' : ''}">${sk.cat}</span>
        <h4>${sk.name}${owned ? ' <em class="sklv">Lv.' + lv + '</em>' : ''}</h4>
        <p>${sk.desc}</p>
        <div class="cost">${owned ? '消耗 ' + sk.cost + ' 能量 · 冷却 ' + sk.cd + 's' : '未拥有 · ' + SKILL_UNLOCK[sk.id] + ' 金币购买'}</div>`;
      b.addEventListener('click', () => {
        if (!owned) {
          toast('该技能尚未购买 · 请在下方商店用金币解锁', 'bad');
          Sfx.play('deny');
          return;
        }
        p.skill1 = sk.id;
        Sfx.play('select');
        renderSkillCards();
        els.curSkillName.textContent = sk.name;
        toast('主技能已更换：' + sk.name + ' (Lv.' + skillLv(sk.id) + ')', 'good');
      });
      els.skillList.appendChild(b);
    });
    els.curSkillName.textContent = skillById(p.skill1).name;
  }

  /* ---------------- 金币商店：主技能购买/升级 + 职业被动升级 ---------------- */

  /** 购买（解锁）或升级一个主技能；返回是否成功 */
  function buySkill(id) {
    const sk = skillById(id);
    if (!skillOwned(id)) {
      const price = SKILL_UNLOCK[id] || 0;
      if (Game.gold < price) {
        Sfx.play('deny');
        toast('金币不足：购买 ' + sk.name + ' 需要 ' + price + ' 金币', 'bad');
        return false;
      }
      Game.gold -= price;
      Game.skillOwned[id] = true;
      Game.skillLv[id] = 1;
      Sfx.play('levelup');
      toast('已购买技能：' + sk.name + '（可在上方设为主技能）', 'good');
      return true;
    }
    const lv = skillLv(id);
    if (lv >= PASSIVE_MAX) {
      toast(sk.name + ' 已达最高等级', '');
      return false;
    }
    const cost = PASSIVE_COSTS[lv];
    if (Game.gold < cost) {
      Sfx.play('deny');
      toast('金币不足：升级 ' + sk.name + ' 到 Lv.' + (lv + 1) + ' 需要 ' + cost + ' 金币', 'bad');
      return false;
    }
    Game.gold -= cost;
    Game.skillLv[id] = lv + 1;
    Sfx.play('levelup');
    toast(sk.name + ' → Lv.' + (lv + 1) + '（效果 +15%）', 'good');
    return true;
  }

  /** 购买或升级一条职业被动 */
  function buyPassive(id) {
    const def = PASSIVES[Game.weapon].find((d) => d.id === id);
    if (!def) return false;
    const lv = pLv(id);
    if (lv >= PASSIVE_MAX) {
      toast(def.name + ' 已达最高等级', '');
      return false;
    }
    const cost = PASSIVE_COSTS[lv];
    if (Game.gold < cost) {
      Sfx.play('deny');
      toast('金币不足：升级 ' + def.name + ' 到 Lv.' + (lv + 1) + ' 需要 ' + cost + ' 金币', 'bad');
      return false;
    }
    Game.gold -= cost;
    Game.passives[id] = lv + 1;
    recomputePassives();
    Sfx.play('levelup');
    toast(def.name + ' → Lv.' + (lv + 1), 'good');
    return true;
  }

  /** 职业被动常驻面板：游戏内随时查看特点与等级（签名变化才重建 DOM） */
  let passiveHudSig = '';
  function renderPassiveHud() {
    if (!els.passiveHud || !Game.player) return;
    const clsName = { bow: '弓手', sword: '剑士', axe: '狂战士', staff: '法师' }[Game.weapon] || '';
    // 整数型被动（穿透/能量）直接用数值；百分比型传入数值，fmt 自带 % 号
    const effText = (ps, lv) => (lv > 0 ? ps.fmt(Number.isInteger(ps.per) ? ps.per * lv : Math.round(ps.per * lv * 100)) : '');
    const rows = PASSIVES[Game.weapon]
      .map((ps) => {
        const lv = pLv(ps.id);
        return ps.name + '|' + lv + '|' + effText(ps, lv);
      })
      .join(';;');
    const sig = Game.weapon + '::' + rows;
    if (sig === passiveHudSig) return;
    passiveHudSig = sig;
    let html = '<div class="ph-title">' + clsName + ' · 职业被动</div>';
    PASSIVES[Game.weapon].forEach((ps) => {
      const lv = pLv(ps.id);
      const eff = lv > 0 ? effText(ps, lv) : '未学习 · 商店中用金币解锁';
      html +=
        '<div class="ph-row' + (lv > 0 ? ' on' : '') + '" title="' + ps.tip + '">' +
        '<span class="ph-name">' + ps.name + '</span>' +
        '<b class="ph-lv">' + (lv > 0 ? 'Lv.' + lv : '—') + '</b>' +
        '<span class="ph-eff">' + eff + '</span>' +
        '</div>';
    });
    els.passiveHud.innerHTML = html;
  }

  /** 渲染金币商店：主动技能（购买/升级）+ 当前职业被动（升级） */
  function renderPassiveShop() {
    if (!els.passiveList) return;
    els.shopGold.textContent = Game.gold;
    const compEl = $('compTxt');
    if (compEl) {
      const comp = Math.round(passivePower() * 100);
      compEl.textContent = '敌方强度补偿：+' + comp + '%';
      compEl.title = '被动越强，敌人的生命与伤害也会相应提升，保持难度稳定';
    }
    els.passiveList.innerHTML = '';
    // 技能区
    const mkHead = (txt) => {
      const h = document.createElement('div');
      h.className = 'shop-sect';
      h.textContent = txt;
      els.passiveList.appendChild(h);
    };
    mkHead('主技能 · 金币购买与升级（每级效果 +15%，上限 Lv.5）');
    SKILLS.forEach((sk) => {
      const owned = skillOwned(sk.id);
      const lv = skillLv(sk.id);
      const maxed = owned && lv >= PASSIVE_MAX;
      const price = owned ? (maxed ? null : PASSIVE_COSTS[lv]) : SKILL_UNLOCK[sk.id];
      const card = document.createElement('div');
      card.className = 'pcard';
      card.innerHTML = `
        <div class="pinfo">
          <h4>${sk.name}${owned ? ' <em class="sklv">Lv.' + lv + '/' + PASSIVE_MAX + '</em>' : ''}</h4>
          <p>${owned ? sk.desc : '购买后可设为主技能并继续升级'}</p>
          <div class="cost">使用消耗 ${sk.cost} 能量 · 冷却 ${sk.cd}s</div>
        </div>
        <button class="pbuy" data-kind="skill" data-id="${sk.id}" ${price === null ? 'disabled' : ''}>
          ${maxed ? '已满级' : owned ? '升级 ' + price + '⟡' : '购买 ' + price + '⟡'}
        </button>`;
      els.passiveList.appendChild(card);
    });

    // 职业被动区
    const cls = { bow: '弓手', sword: '剑士', axe: '狂战士', staff: '法师' }[Game.weapon] || '';
    mkHead(cls + '专属被动 · 金币升级（上限 Lv.5）');
    PASSIVES[Game.weapon].forEach((ps) => {
      const lv = pLv(ps.id);
      const maxed = lv >= PASSIVE_MAX;
      const price = maxed ? null : PASSIVE_COSTS[lv];
      const cur = lv > 0 ? '当前：' + ps.fmt(Number.isInteger(ps.per) ? ps.per * lv : Math.round(ps.per * lv * 100)) : '未学习';
      const card = document.createElement('div');
      card.className = 'pcard' + (lv > 0 ? ' owned' : '');
      card.innerHTML = `
        <div class="pinfo">
          <h4>${ps.name} <em class="sklv">${lv > 0 ? 'Lv.' + lv + '/' + PASSIVE_MAX : '未学习'}</em></h4>
          <p>${ps.tip}</p>
          <div class="cost">${cur}</div>
        </div>
        <button class="pbuy" data-kind="passive" data-id="${ps.id}" ${price === null ? 'disabled' : ''}>
          ${maxed ? '已满级' : lv === 0 ? '购买 ' + price + '⟡' : '升级 ' + price + '⟡'}
        </button>`;
      els.passiveList.appendChild(card);
    });

    els.passiveList.querySelectorAll('.pbuy').forEach((btn) => {
      btn.addEventListener('click', () => {
        const ok = btn.dataset.kind === 'skill' ? buySkill(btn.dataset.id) : buyPassive(btn.dataset.id);
        if (ok) {
          renderSkillCards();
          renderPassiveShop();
          els.curSkillName.textContent = skillById(Game.player.skill1).name;
          updateHud();
        }
      });
    });
  }

  function nextLevel() {
    Sfx.play('select');
    if (Game.level >= Level.LEVELS.length) {
      showEnd(true);
      return;
    }
    const p = Game.player;
    p.hp = Math.min(p.maxHp, p.hp + Math.round(p.maxHp * 0.35));
    p.en = p.maxEn;
    p.s1cd = 0;
    p.s2cd = 0;
    Game.runTime += 0;
    startLevel(Game.level + 1);
  }

  /* ================= 本地排行榜 ================= */

  function refreshMenuBest() {
    const s = G.Board.stats();
    if (!s.best) {
      els.menuBest.textContent = '暂无记录';
      return;
    }
    const conf = G.Level && G.Level.LEVELS ? G.Level.LEVELS[s.best.level - 1] : null;
    els.menuBest.textContent =
      G.comma(s.best.score) + ' 分 · ' + (conf ? conf.stage : '第 ' + s.best.level + ' 关') + ' · 共 ' + s.count + ' 局';
  }

  function renderBoard() {
    const s = G.Board.stats();
    els.boardBest.textContent = s.best ? G.comma(s.best.score) + ' 分' : '—';
    els.boardCount.textContent = s.count;
    els.boardWins.textContent = s.wins;
    els.boardRule.textContent = G.Board.RULE + ' · 保留前 ' + G.Board.MAX + ' 条，成绩只保存在本机浏览器';
    G.Board.render(els.boardList, Game.lastRunId);
  }

  function openBoard(from) {
    Game.boardFrom = from;
    renderBoard();
    showScreen('s-board');
    Sfx.play('select');
  }

  function closeBoard() {
    refreshMenuBest();
    showScreen(Game.boardFrom);
  }

  /** 清空战绩：先走二次确认面板，确认后才调用 Board.clear(true) */
  function clearBoard() {
    const ok = G.Board.clear(true);
    if (!ok) {
      toast('本地存储不可用，战绩未能清空', 'bad');
      return;
    }
    Game.lastRunId = null;
    renderBoard();
    refreshMenuBest();
    showScreen('s-board');
    toast('本地战绩已清空', 'good');
  }

  /** 一局结束（阵亡或通关）时自动写入本地排行榜 */
  function saveRunResult(win) {
    if (Game.scoreSaved) return;
    Game.scoreSaved = true;
    const res = G.Board.submit({
      level: Game.level,
      time: Game.runTime,
      kills: Game.kills,
      lv: Game.player ? Game.player.lv : 1,
      weapon: Game.weapon,
      win: !!win,
    });
    Game.lastRunId = res.entry.id;
    els.endScore.textContent = G.comma(res.entry.score);
    els.endRank.textContent = res.isBest
      ? '新纪录 · 历史第 1 名'
      : res.rank
        ? '历史第 ' + res.rank + ' 名 / 共 ' + res.total + ' 局'
        : '未进入榜单前 ' + G.Board.MAX + ' 名';
    els.endRank.classList.toggle('best', res.isBest);
    if (!res.stored) toast('本地存储不可用，本局成绩未能保存', 'bad');
    else toast(win ? '通关成绩已记入排行榜' : '本局成绩已记入排行榜', 'good');
    renderBoard();
    refreshMenuBest();
  }

  function showEnd(win) {
    Game.state = 'end';
    Game.started = false;
    els.hud.classList.add('hidden');
    els.bossBar.classList.add('hidden');
    showScreen('s-end');
    const conf = Level.LEVELS[Game.level - 1];
    $('endKicker').textContent = win ? '全部楼层已清扫' : '战斗结束';
    $('endTitle').textContent = win ? '黎明之前' : '倒在了' + conf.stage.split(' · ')[1];
    $('endStory').textContent = win
      ? '最后一扇门被推开，天光从走廊尽头照进来。教学楼重新安静，像什么都没发生过。'
      : '走廊的灯又闪了一下。这次没人再站起来——但下一局，你会走得更远。';
    $('endStage').textContent = Game.level + ' / ' + Level.LEVELS.length;
    $('endKills').textContent = Game.kills;
    $('endGold').textContent = Game.gold;
    $('endLv').textContent = Game.player ? Game.player.lv : 1;
    $('endTime').textContent = G.timeText(Game.runTime);
    saveRunResult(win);
    if (win) Sfx.play('clear');
  }

  function pauseGame() {
    if (Game.state !== 'playing') return;
    Game.state = 'paused';
    $('pauseInfo').textContent = Level.LEVELS[Game.level - 1].stage + ' · 击杀 ' + Game.kills;
    showScreen('s-pause');
  }

  function resumeGame() {
    if (Game.state !== 'paused') return;
    Game.state = 'playing';
    hideScreens();
    els.hud.classList.remove('hidden');
  }

  /* ================= 初始化 ================= */

  function resize() {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const s = Math.min(vw / 960, vh / 540) * 0.98;
    const shell = $('shell');
    shell.style.transform = `scale(${s})`;
  }

  /** 曲目按钮文案：自动状态显示随关卡，手动状态显示锁定曲目 */
  function refreshTrackButtons() {
    const t = Sfx.currentBgm();
    const label = Sfx.bgmAuto
      ? '自动 ' + (Sfx.bgmIndex + 1) + '/' + G.BGM_TRACKS.length
      : '曲 ' + (Sfx.bgmIndex + 1) + '/' + G.BGM_TRACKS.length;
    const track = $('btnTrack');
    if (track) {
      track.textContent = label;
      track.title = '背景音乐：' + t.title + '（' + (Sfx.bgmAuto ? '随关卡' : '手动') + '）· 点击切换 (B)';
    }
    const menu = $('btnTrackMenu');
    if (menu) menu.textContent = '背景音乐：' + t.title + (Sfx.bgmAuto ? '（随关卡）' : '（手动）');
  }

  /** 循环切换背景音乐：五首曲目之后回到「自动随关卡」 */
  function cycleTrack() {
    Sfx.init();
    const r = Sfx.cycleBgm();
    refreshTrackButtons();
    Sfx.play('select');
    toast('背景音乐：' + r.track.title + (r.auto ? ' · 随关卡' : ' · 手动'));
  }

  /** 切换主角外观：只改精灵表与档案文案，属性不变 */
  function setGender(g, silent) {
    Game.gender = Art.setHeroGender(g);
    const info = HEROES[Game.gender];
    const nameEl = $('heroName');
    if (nameEl) nameEl.innerHTML = info.name + ' <em>' + info.en + '</em>';
    const descEl = $('heroDesc');
    if (descEl) descEl.textContent = info.desc;
    document.querySelectorAll('.gbtn').forEach((b) => {
      const on = b.dataset.gender === Game.gender;
      b.classList.toggle('active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    Art.heroPortrait($('heroPortrait'));
    document.querySelectorAll('.wcard').forEach((card) => {
      const prev = card.querySelector('.wprev');
      if (prev) Art.preview(prev, card.dataset.weapon);
    });
    if (!silent) Sfx.play('select');
  }

  function initMenu() {
    setGender(Game.gender, true);
    document.querySelectorAll('.gbtn').forEach((b) => {
      b.addEventListener('click', () => {
        Sfx.init();
        setGender(b.dataset.gender);
      });
    });
    document.querySelectorAll('.wcard').forEach((card) => {
      const wid = card.dataset.weapon;
      const prev = card.querySelector('.wprev');
      if (prev) Art.preview(prev, wid);
      if (wid === Game.weapon) card.classList.add('active');
      card.addEventListener('click', () => {
        Game.weapon = wid;
        document.querySelectorAll('.wcard').forEach((c) => c.classList.toggle('active', c === card));
        Sfx.init();
        Sfx.play('select');
      });
    });

    $('btnStart').addEventListener('click', () => {
      Sfx.init();
      Sfx.play('select');
      Game.startRun(Game.weapon);
    });
    $('btnHowto').addEventListener('click', () => showScreen('s-howto'));
    $('btnTrack').addEventListener('click', cycleTrack);
    $('btnTrackMenu').addEventListener('click', cycleTrack);
    $('btnBoard').addEventListener('click', () => openBoard('s-menu'));
    $('btnEndBoard').addEventListener('click', () => openBoard('s-end'));
    $('btnBoardBack').addEventListener('click', closeBoard);
    $('btnClearBoard').addEventListener('click', () => showScreen('s-clear'));
    $('btnClearNo').addEventListener('click', () => showScreen('s-board'));
    $('btnClearYes').addEventListener('click', clearBoard);
    document.querySelectorAll('[data-close]').forEach((b) =>
      b.addEventListener('click', () => {
        showScreen('s-menu');
      })
    );
    $('btnPause').addEventListener('click', pauseGame);
    $('btnResume').addEventListener('click', resumeGame);
    $('btnRestart').addEventListener('click', () => {
      Game.startRun(Game.weapon);
    });
    $('btnQuit').addEventListener('click', () => {
      Game.state = 'menu';
      Game.started = false;
      els.hud.classList.add('hidden');
      els.bossBar.classList.add('hidden');
      showScreen('s-menu');
    });
    $('btnNextLevel').addEventListener('click', nextLevel);
    $('btnAgain').addEventListener('click', () => {
      Game.startRun(Game.weapon);
    });
    $('btnHome').addEventListener('click', () => {
      Game.state = 'menu';
      showScreen('s-menu');
    });
    $('btnMute').addEventListener('click', () => {
      Sfx.setMuted(!Sfx.muted);
      $('btnMute').textContent = Sfx.muted ? '×' : '♪';
      toast(Sfx.muted ? '已静音' : '已开启声音');
    });
    $('btnMapHide').addEventListener('click', () => setMapVisible(false, true));
    $('btnMapShow').addEventListener('click', () => setMapVisible(true, true));
  }

  function onKey(e) {
    if (e.code === 'Escape' && !$('s-clear').classList.contains('hidden')) {
      showScreen('s-board');
      return;
    }
    if (e.code === 'Escape' && !$('s-board').classList.contains('hidden')) {
      closeBoard();
      return;
    }
    if (e.code === 'KeyP' || e.code === 'Escape') {
      if (Game.state === 'playing') pauseGame();
      else if (Game.state === 'paused') resumeGame();
    }
    if (e.code === 'KeyM' && !e.repeat) {
      Sfx.setMuted(!Sfx.muted);
      $('btnMute').textContent = Sfx.muted ? '×' : '♪';
      toast(Sfx.muted ? '已静音' : '已开启声音');
    }
    if (e.code === 'KeyB') {
      cycleTrack();
      return;
    }
    if (e.code === 'KeyN' && (Game.state === 'playing' || Game.state === 'paused' || Game.state === 'dying')) {
      setMapVisible(!mm.on, true);
    }
  }

  /* ================= 主循环 ================= */

  let last = performance.now();

  function frame(now) {
    requestAnimationFrame(frame);
    let dt = (now - last) / 1000;
    last = now;
    dt = Math.min(dt, 1 / 30);

    if (Game.state === 'playing') {
      Game.runTime += dt;
      if (Game.hitstop > 0) {
        Game.hitstop -= dt;
        dt *= 0.12;
      }
      updatePlayer(dt);
      updateEnemies(dt);
      updateProjectiles(dt);
      updateBossRoom(dt);
      updateParticles(dt);
      updateCamera(dt);
      Game.flash = Math.max(0, Game.flash - dt * 1.6);
      Game.slowT = Math.max(0, Game.slowT - dt);
      updateHud();
      updateQuest();
    } else if (Game.state === 'dying') {
      updateParticles(dt);
      updateProjectiles(dt);
      Game.flash = Math.max(0, Game.flash - dt);
    } else if (Game.state === 'paused' || Game.state === 'skill' || Game.state === 'end') {
      // 静止
    }

    if (Game.world && Game.state === 'menu') {
      // 主菜单背面：让场景轻微呼吸
      Game.cam.x = G.clamp(Game.cam.x + Math.sin(now / 4200) * 0.06, 0, Game.world.w * 8 - VW);
      render();
    } else if (Game.world && (Game.state === 'playing' || Game.state === 'dying' || Game.state === 'paused')) {
      render();
    }
    if (Game.state === 'playing' || Game.state === 'dying' || Game.state === 'paused') drawMinimap();
    Input.endFrame();
  }

  function updateCamera(dt) {
    const p = Game.player;
    const w = Game.world;
    const tx = p.x - VW / 2;
    const ty = p.y - VH / 2;
    const k = 1 - Math.pow(0.0015, dt);
    Game.cam.x = G.lerp(Game.cam.x, tx, k);
    Game.cam.y = G.lerp(Game.cam.y, ty, k);
    Game.cam.x = G.clamp(Game.cam.x, 0, w.w * 8 - VW);
    Game.cam.y = G.clamp(Game.cam.y, 0, w.h * 8 - VH);
  }

  /* ================= 启动 ================= */

  window.addEventListener('resize', resize);
  window.addEventListener('keydown', onKey);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && Game.state === 'playing') pauseGame();
  });

  function boot() {
    cacheEls();
    resize();
    setMapVisible(readMapPref(), false);
    Input.attach(cv);
    initMenu();
    Game.state = 'menu';
    showScreen('s-menu');
    refreshMenuBest();
    if (els.keysLine) els.keysLine.innerHTML = G.controlsHtml();
    refreshTrackButtons();
    const resetMsg = G.Board.consumeResetNotice();
    if (resetMsg) toast(resetMsg, 'bad');
    // 菜单背景
    Level.generate(1);
    Game.world = Level.cur;
    Game.player = makePlayer('bow');
    Game.player.x = Game.world.spawn.x;
    Game.player.y = Game.world.spawn.y;
    Game.cam.x = G.clamp(Game.player.x - VW / 2, 0, Game.world.w * 8 - VW);
    Game.cam.y = G.clamp(Game.player.y - VH / 2, 0, Game.world.h * 8 - VH);
    requestAnimationFrame(frame);
  }

  boot();

  // 点击页面任意处初始化音频
  window.addEventListener('pointerdown', () => Sfx.init(), { once: true });
})();
