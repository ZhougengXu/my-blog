/* 本地排行榜：成绩计算、localStorage 持久化、榜单渲染 */
(function () {
  const G = window.G;
  const KEY = 'school_dungeon_board_v1';
  const BACKUP_KEY = KEY + '_backup';
  const VERSION = 1;
  const MAX = 20;
  const WIN_BONUS = 800;

  const WEAPON_NAME = { bow: '弓箭', sword: '刀剑', axe: '斧头', staff: '法杖' };

  const Board = (G.Board = {});
  Board.MAX = MAX;
  Board.RULE =
    '分数 = 关卡 × 200 + 击杀 × 60 + 等级 × 100 + 存活秒数 × 5 + 通关奖励 800 · 按分数从高到低排序';

  const num = (v, d) => (Number.isFinite(Number(v)) ? Math.max(0, Math.round(Number(v))) : d);
  const pos = (v, d) => (Number.isFinite(Number(v)) ? Math.max(d, Math.round(Number(v))) : d);
  const str = (v, d) => (typeof v === 'string' && v.length <= 24 ? v : d);

  let resetNotice = '';
  Board.consumeResetNotice = () => {
    const msg = resetNotice;
    resetNotice = '';
    return msg;
  };

  function normalize(e) {
    if (!e || typeof e !== 'object' || !Number.isFinite(Number(e.score))) return null;
    return {
      id: str(e.id, ''),
      score: num(e.score, 0),
      level: pos(e.level, 1),
      time: num(e.time, 0),
      kills: num(e.kills, 0),
      lv: pos(e.lv, 1),
      weapon: WEAPON_NAME[e.weapon] ? e.weapon : 'bow',
      win: !!e.win,
      date: num(e.date, Date.now()),
    };
  }

  function sortList(list) {
    return list.sort(
      (a, b) =>
        b.score - a.score ||
        b.level - a.level ||
        b.kills - a.kills ||
        b.time - a.time ||
        b.date - a.date
    );
  }

  /** 读取本地数据；返回 null 表示无数据、数据损坏或存储不可用 */
  function read() {
    let raw;
    try {
      raw = localStorage.getItem(KEY);
    } catch (err) {
      return null;
    }
    if (!raw) return null;
    try {
      const d = JSON.parse(raw);
      const legacy = Array.isArray(d);
      if (!legacy && (!d || typeof d !== 'object')) {
        resetNotice = '存档结构损坏，已重置';
        try { localStorage.setItem(BACKUP_KEY, raw); } catch (err) {}
        try { localStorage.removeItem(KEY); } catch (err) {}
        return null;
      }
      if (!legacy && d.v !== undefined && Number(d.v) !== VERSION) {
        resetNotice = '存档版本不兼容，已重置';
        try { localStorage.setItem(BACKUP_KEY, raw); } catch (err) {}
        try { localStorage.removeItem(KEY); } catch (err) {}
        return null;
      }
      if (!legacy && !Array.isArray(d.runs)) {
        resetNotice = '存档结构损坏，已重置';
        try { localStorage.setItem(BACKUP_KEY, raw); } catch (err) {}
        try { localStorage.removeItem(KEY); } catch (err) {}
        return null;
      }
      const src = legacy ? d : d.runs;
      const runs = src.map(normalize).filter(Boolean);
      return {
        runs: sortList(runs).slice(0, MAX),
        total: legacy ? runs.length : num(d.total, runs.length),
        wins: legacy ? runs.filter((r) => r.win).length : num(d.wins, 0),
      };
    } catch (err) {
      resetNotice = '存档结构损坏，已重置';
      try { localStorage.setItem(BACKUP_KEY, raw); } catch (e2) {}
      try { localStorage.removeItem(KEY); } catch (e2) {}
      return null;
    }
  }

  function write(data) {
    try {
      localStorage.setItem(
        KEY,
        JSON.stringify({ v: VERSION, runs: data.runs.slice(0, MAX), total: data.total, wins: data.wins })
      );
      return true;
    } catch (err) {
      return false;
    }
  }

  let availableCache = null;
  Board.available = () => {
    if (availableCache !== null) return availableCache;
    try {
      localStorage.setItem('__school_board_probe', '1');
      localStorage.removeItem('__school_board_probe');
      availableCache = true;
    } catch (err) {
      availableCache = false;
    }
    return availableCache;
  };

  Board.load = () => {
    const d = read();
    if (d) return { runs: d.runs, total: d.total, wins: d.wins, available: true };
    return { runs: [], total: 0, wins: 0, available: Board.available() };
  };

  Board.stats = () => {
    const d = Board.load();
    return {
      count: d.total,
      records: d.runs.length,
      wins: d.wins,
      best: d.runs[0] || null,
      available: d.available,
    };
  };

  Board.score = (run) =>
    pos(run.level, 1) * 200 +
    num(run.kills, 0) * 60 +
    pos(run.lv, 1) * 100 +
    Math.floor(num(run.time, 0)) * 5 +
    (run.win ? WIN_BONUS : 0);

  /**
   * 记录一局成绩。
   * @returns {{entry:Object, rank:number|null, total:number, isBest:boolean, stored:boolean}}
   */
  Board.submit = (run) => {
    /* 入参校验：非对象入参按约定回落为空对象，避免抛异常导致结算空白页 */
    if (!run || typeof run !== 'object' || Array.isArray(run)) {
      console.warn('[board.submit] WARN invalid run -> fallback to defaults');
      run = {};
    }
    if (run && (!Object.prototype.hasOwnProperty.call(run, 'win') || 'won' in run)) {
      console.warn(
        '[board.submit] WARN missing win -> fallback false (check caller key name) keys=' +
          Object.keys(run).join(',')
      );
    }
    const cur = read() || { runs: [], total: 0, wins: 0 };
    const prevBest = cur.runs.length ? cur.runs[0].score : -1;
    const entry = normalize({
      id: 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
      score: Board.score(run),
      level: run.level,
      time: run.time,
      kills: run.kills,
      lv: run.lv,
      weapon: run.weapon,
      win: !!run.win,
      date: Date.now(),
    });

    const all = sortList(cur.runs.concat([entry]));
    const kept = all.slice(0, MAX);
    const idx = kept.findIndex((e) => e.id === entry.id);
    const rank = idx < 0 ? null : idx + 1;
    const data = {
      runs: kept,
      total: cur.total + 1,
      wins: cur.wins + (entry.win ? 1 : 0),
    };
    const stored = write(data);
    return {
      entry,
      rank,
      total: data.total,
      isBest: rank === 1 && entry.score > prevBest,
      stored,
    };
  };

  Board.clear = (confirm = false) => {
    if (confirm !== true) return false;
    try {
      localStorage.removeItem(KEY);
      localStorage.removeItem(BACKUP_KEY);
      resetNotice = '本地战绩已清空';
      return true;
    } catch (err) {
      return false;
    }
  };

  function dateText(ts) {
    const d = new Date(ts);
    if (isNaN(d.getTime())) return '—';
    const p = (n) => String(n).padStart(2, '0');
    return p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
  }

  function stageText(level) {
    const conf = G.Level && G.Level.LEVELS ? G.Level.LEVELS[level - 1] : null;
    return conf ? conf.stage : '第 ' + level + ' 关';
  }

  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }

  /** 渲染榜单；highlightId 为本局记录 id，会高亮并标注「本局」 */
  Board.render = (container, highlightId) => {
    if (!container) return;
    const d = Board.load();
    container.innerHTML = '';

    if (!d.runs.length) {
      const empty = el('div', 'lb-empty');
      empty.appendChild(el('b', '', '尚无战绩'));
      empty.appendChild(el('p', '', '阵亡或通关后，本局成绩会自动保存在这台设备上。'));
      if (!d.available) empty.appendChild(el('p', '', '当前浏览器限制了本地存储，成绩可能无法保留。'));
      container.appendChild(empty);
      return;
    }

    d.runs.forEach((e, i) => {
      const row = el('div', 'lb-row' + (i === 0 ? ' top' : '') + (highlightId && e.id === highlightId ? ' self' : ''));
      row.appendChild(el('div', 'lb-rank', String(i + 1).padStart(2, '0')));

      const main = el('div', 'lb-main');
      const l1 = el('div', 'lb-l1');
      l1.appendChild(el('b', 'lb-score', G.comma(e.score)));
      l1.appendChild(el('span', 'lb-result ' + (e.win ? 'win' : 'fail'), e.win ? '通关' : '阵亡'));
      l1.appendChild(el('span', 'lb-stage', stageText(e.level)));
      if (highlightId && e.id === highlightId) l1.appendChild(el('i', 'lb-tag', '本局'));
      main.appendChild(l1);

      const l2 =
        '存活 ' + G.timeText(e.time) +
        ' · 击杀 ' + e.kills +
        ' · Lv.' + e.lv +
        ' · ' + (WEAPON_NAME[e.weapon] || '弓箭') +
        ' · ' + dateText(e.date);
      main.appendChild(el('div', 'lb-l2', l2));

      row.appendChild(main);
      container.appendChild(row);
    });
  };
})();
