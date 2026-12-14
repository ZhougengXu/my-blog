/* 基础工具：数学、输入、音效 */
(function () {
  const G = (window.G = window.G || {});
  const TAU = Math.PI * 2;

  G.TAU = TAU;
  G.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  G.lerp = (a, b, t) => a + (b - a) * t;
  G.rand = (a, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
  G.randInt = (a, b) => Math.floor(a + Math.random() * (b - a + 1));
  G.pick = (arr) => arr[(Math.random() * arr.length) | 0];
  G.chance = (p) => Math.random() < p;
  G.dist = (x1, y1, x2, y2) => Math.hypot(x2 - x1, y2 - y1);
  G.comma = (n) => Math.round(n).toLocaleString('en-US');

  G.angDiff = (a, b) => {
    let d = (b - a + Math.PI) % TAU;
    if (d < 0) d += TAU;
    return d - Math.PI;
  };
  G.approach = (cur, target, step) =>
    cur < target ? Math.min(cur + step, target) : Math.max(cur - step, target);

  /** 把一个角度平滑地转向另一个角度 */
  G.turnTo = (cur, target, step) => {
    const d = G.angDiff(cur, target);
    return cur + G.clamp(d, -step, step);
  };

  G.timeText = (s) => {
    s = Math.max(0, Math.floor(s));
    return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
  };

  /* 操作文案统一来源：开始界面说明与 HUD 常驻提示共用，避免改一处漏一处 */
  G.CONTROLS = [
    { key: 'WASD', text: '移动' },
    { key: '鼠标', text: '瞄准' },
    { key: '左键', text: '攻击' },
    { key: '空格', text: '冲刺' },
    { key: 'Q', text: '主技能' },
    { key: 'E', text: '副技能' },
    { key: 'P', text: '暂停' },
    { key: 'M', text: '静音' },
    { key: 'B', text: '切歌' },
    { key: 'N', text: '小地图' },
  ];
  G.controlsHtml = () => G.CONTROLS.map((c) => '<b>' + c.key + '</b> ' + c.text).join(' · ');
  G.controlsText = (count) =>
    G.CONTROLS.slice(0, count || G.CONTROLS.length)
      .map((c) => c.key + ' ' + c.text)
      .join(' · ');

  /* 背景音乐：五首本地纯音乐，索引顺序与五关一一对应 */
  G.BGM_TRACKS = [
    { level: 1, title: '迷茫', file: 'assets/bgm-1.m4a' },
    { level: 2, title: '期待', file: 'assets/bgm-2.m4a' },
    { level: 3, title: '澎湃', file: 'assets/bgm-3.m4a' },
    { level: 4, title: '艰涩', file: 'assets/bgm-4.m4a' },
    { level: 5, title: '曙光', file: 'assets/bgm-5.m4a' },
  ];

  /* 音效：15 个事件对应本地 wav 素材，缺失或加载失败时回退到 WebAudio 合成音 */
  G.SFX_FILES = {
    shoot: 'assets/sfx/shoot.wav',
    bow: 'assets/sfx/bow.wav',
    slash: 'assets/sfx/slash.wav',
    heavy: 'assets/sfx/heavy.wav',
    magic: 'assets/sfx/magic.wav',
    hit: 'assets/sfx/hit.wav',
    kill: 'assets/sfx/kill.wav',
    hurt: 'assets/sfx/hurt.wav',
    dash: 'assets/sfx/dash.wav',
    levelup: 'assets/sfx/levelup.wav',
    boss: 'assets/sfx/boss.wav',
    clear: 'assets/sfx/clear.wav',
    select: 'assets/sfx/select.wav',
    deny: 'assets/sfx/deny.wav',
    explode: 'assets/sfx/explode.wav',
  };

  /* ---------------- 输入 ---------------- */
  const Input = (G.Input = {
    keys: Object.create(null),
    pressed: Object.create(null),
    mouse: { x: 240, y: 135, down: false, rdown: false, inside: false },

    attach(canvas) {
      const toLocal = (e) => {
        const r = canvas.getBoundingClientRect();
        this.mouse.x = ((e.clientX - r.left) / r.width) * canvas.width;
        this.mouse.y = ((e.clientY - r.top) / r.height) * canvas.height;
      };
      window.addEventListener('keydown', (e) => {
        if (e.repeat) {
          this.keys[e.code] = true;
          return;
        }
        if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
        this.keys[e.code] = true;
        this.pressed[e.code] = true;
      });
      window.addEventListener('keyup', (e) => {
        this.keys[e.code] = false;
      });
      window.addEventListener('blur', () => {
        this.keys = Object.create(null);
        this.mouse.down = false;
      });
      canvas.addEventListener('mousemove', toLocal);
      canvas.addEventListener('mousedown', (e) => {
        toLocal(e);
        this.mouse.inside = true;
        if (e.button === 0) this.mouse.down = true;
        if (e.button === 2) this.mouse.rdown = true;
      });
      window.addEventListener('mouseup', (e) => {
        if (e.button === 0) this.mouse.down = false;
        if (e.button === 2) this.mouse.rdown = false;
      });
      canvas.addEventListener('mouseleave', () => {
        this.mouse.inside = false;
        this.mouse.down = false;
      });
      canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    },

    down(code) {
      return !!this.keys[code];
    },
    hit(code) {
      return !!this.pressed[code];
    },
    endFrame() {
      this.pressed = Object.create(null);
    },
  });

  /* ---------------- 音效 ---------------- */
  const Sfx = (G.Sfx = {
    ac: null,
    muted: false,
    master: null,
    noiseBuf: null,
    bgmAudio: null,
    bgmIndex: 0,
    bgmLevel: 1,
    bgmAuto: true,
    bgmWantPlay: false,
    sfxPool: null,
    sfxBroken: null,
    sfxVolume: 0.55,

    init() {
      this.initSfx();
      if (this.ac) {
        if (this.ac.state === 'suspended') this.ac.resume();
        this.playBgm();
        return;
      }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) {
        this.playBgm();
        return;
      }
      this.ac = new AC();
      this.master = this.ac.createGain();
      this.master.gain.value = 0.32;
      this.master.connect(this.ac.destination);
      const len = this.ac.sampleRate * 0.5;
      const buf = this.ac.createBuffer(1, len, this.ac.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      this.noiseBuf = buf;
      this.playBgm();
    },

    /* 背景音乐：五首本地纯音乐，默认随关卡切换；玩家可循环手动选曲或回到自动 */
    initBgm() {
      if (this.bgmAudio || !window.Audio) return;
      const audio = new window.Audio();
      audio.loop = true;
      audio.preload = 'auto';
      this.bgmAudio = audio;
    },

    /* 外部音效：每个事件准备 3 个 Audio 实例，支持快速连发；素材损坏时标记并回退合成音 */
    initSfx() {
      if (this.sfxPool || !window.Audio || !G.SFX_FILES) return;
      this.sfxPool = Object.create(null);
      this.sfxBroken = Object.create(null);
      Object.keys(G.SFX_FILES).forEach((name) => {
        const pool = [];
        for (let i = 0; i < 3; i++) {
          const audio = new window.Audio(G.SFX_FILES[name]);
          audio.preload = 'auto';
          audio.volume = this.muted ? 0 : this.sfxVolume;
          audio.addEventListener('error', () => {
            this.sfxBroken[name] = true;
          });
          pool.push(audio);
        }
        this.sfxPool[name] = pool;
      });
    },

    playFile(name) {
      if (!this.sfxPool || this.sfxBroken[name]) return false;
      const pool = this.sfxPool[name];
      if (!pool || !pool.length) return false;
      let audio = pool.find((a) => a.paused || a.ended);
      if (!audio) {
        audio = pool[0];
        try {
          audio.currentTime = 0;
        } catch (err) {}
      }
      try {
        const p = audio.play();
        if (p && p.catch) p.catch(() => {});
      } catch (err) {
        return false;
      }
      return true;
    },

    safePlay() {
      if (!this.bgmAudio || !this.bgmAudio.play) return;
      try {
        const p = this.bgmAudio.play();
        if (p && p.catch) p.catch(() => {});
      } catch (err) {}
    },

    applyMute() {
      if (this.bgmAudio) this.bgmAudio.volume = this.muted ? 0 : 0.42;
      if (this.sfxPool) {
        Object.keys(this.sfxPool).forEach((name) => {
          this.sfxPool[name].forEach((audio) => {
            audio.volume = this.muted ? 0 : this.sfxVolume;
          });
        });
      }
    },

    setMuted(v) {
      this.muted = !!v;
      this.applyMute();
    },

    currentBgm() {
      return G.BGM_TRACKS[this.bgmIndex];
    },

    setBgm(index) {
      const tracks = G.BGM_TRACKS;
      const i = ((Math.round(index) % tracks.length) + tracks.length) % tracks.length;
      this.bgmIndex = i;
      this.initBgm();
      if (this.bgmAudio) {
        this.bgmAudio.src = tracks[i].file;
        if (this.bgmAudio.load) this.bgmAudio.load();
        this.applyMute();
        if (this.bgmWantPlay) this.safePlay();
      }
      return tracks[i];
    },

    playBgm() {
      if (!this.bgmAudio) this.setBgm(this.bgmIndex);
      this.bgmWantPlay = true;
      this.applyMute();
      this.safePlay();
    },

    startBgm() {
      this.playBgm();
    },

    selectBgmForLevel(level) {
      this.bgmLevel = Math.max(1, Math.min(G.BGM_TRACKS.length, Math.round(level) || 1));
      if (this.bgmAuto) return this.setBgm(this.bgmLevel - 1);
      return this.currentBgm();
    },

    cycleBgm() {
      if (this.bgmAuto) {
        this.bgmAuto = false;
        this.setBgm(this.bgmLevel - 1);
      } else if (this.bgmIndex + 1 >= G.BGM_TRACKS.length) {
        this.bgmAuto = true;
        this.setBgm(this.bgmLevel - 1);
      } else {
        this.setBgm(this.bgmIndex + 1);
      }
      return { auto: this.bgmAuto, track: this.currentBgm() };
    },

    stopBgm() {
      this.bgmWantPlay = false;
      if (this.bgmAudio) this.bgmAudio.pause();
    },

    tone(freq, dur, type = 'square', vol = 0.2, slide = 0) {
      if (!this.ac || this.muted) return;
      const t = this.ac.currentTime;
      const o = this.ac.createOscillator();
      const g = this.ac.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, t);
      if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g);
      g.connect(this.master);
      o.start(t);
      o.stop(t + dur + 0.02);
    },

    noise(dur, vol = 0.2, freq = 1400, q = 1) {
      if (!this.ac || this.muted) return;
      const t = this.ac.currentTime;
      const s = this.ac.createBufferSource();
      s.buffer = this.noiseBuf;
      const f = this.ac.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.value = freq;
      f.Q.value = q;
      const g = this.ac.createGain();
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      s.connect(f);
      f.connect(g);
      g.connect(this.master);
      s.start(t);
      s.stop(t + dur);
    },

    play(name) {
      if (this.muted) return;
      if (this.playFile(name)) return;
      if (!this.ac) return;
      switch (name) {
        case 'shoot':
          this.tone(880, 0.07, 'square', 0.07, -420);
          break;
        case 'bow':
          this.tone(520, 0.1, 'triangle', 0.08, 260);
          break;
        case 'slash':
          this.noise(0.13, 0.16, 2600, 0.8);
          break;
        case 'heavy':
          this.noise(0.18, 0.2, 900, 0.7);
          this.tone(120, 0.16, 'square', 0.1, -60);
          break;
        case 'magic':
          this.tone(660, 0.16, 'sine', 0.12, 420);
          this.tone(990, 0.1, 'sine', 0.05, 340);
          break;
        case 'hit':
          this.noise(0.07, 0.14, 1800, 1.2);
          this.tone(220, 0.05, 'square', 0.05, -80);
          break;
        case 'kill':
          this.noise(0.16, 0.16, 700, 0.8);
          this.tone(160, 0.12, 'sawtooth', 0.06, -70);
          break;
        case 'hurt':
          this.tone(180, 0.2, 'sawtooth', 0.16, -100);
          this.noise(0.12, 0.14, 500, 0.7);
          break;
        case 'dash':
          this.noise(0.16, 0.12, 900, 1.4);
          this.tone(320, 0.12, 'sine', 0.07, 380);
          break;
        case 'levelup':
          [523, 659, 784, 1046].forEach((f, i) =>
            setTimeout(() => this.tone(f, 0.22, 'triangle', 0.13), i * 80)
          );
          break;
        case 'boss':
          this.tone(70, 0.9, 'sawtooth', 0.2, -30);
          this.noise(0.9, 0.16, 260, 0.6);
          break;
        case 'clear':
          [440, 554, 659, 880].forEach((f, i) =>
            setTimeout(() => this.tone(f, 0.25, 'triangle', 0.12), i * 110)
          );
          break;
        case 'select':
          this.tone(640, 0.05, 'square', 0.06);
          break;
        case 'deny':
          this.tone(160, 0.12, 'square', 0.07, -40);
          break;
        case 'explode':
          this.noise(0.35, 0.22, 320, 0.5);
          this.tone(90, 0.3, 'sawtooth', 0.12, -50);
          break;
      }
    },
  });
})();
