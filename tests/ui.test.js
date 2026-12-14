/* UI 装配冒烟：控件钩子齐全、操作文案单一来源、进度提示由 questTxt 承担、五首配曲资源齐全。 */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { ROOT } = require('./harness');

const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const game = fs.readFileSync(path.join(ROOT, 'js/game.js'), 'utf8');
const util = fs.readFileSync(path.join(ROOT, 'js/util.js'), 'utf8');

test('U1 主路径控件钩子齐全，无缺图与空白页风险', () => {
  for (const id of [
    'btnStart', 'hpFill', 'skillList', 'passiveList', 's-end', 's-board', 'boardList', 'toasts',
    'btnTrack', 'btnTrackMenu', 's-clear',
  ]) {
    assert.ok(html.includes('id="' + id + '"'), 'index.html 缺少控件 ' + id);
  }
  assert.ok(html.includes('data-weapon="bow"'));
  assert.ok(html.includes('data-gender="male"') && html.includes('data-gender="female"'));
  assert.ok(fs.existsSync(path.join(ROOT, 'assets/hero.png')), '缺少男角色精灵表 assets/hero.png');
  assert.ok(fs.existsSync(path.join(ROOT, 'assets/hero-female.png')), '缺少女角色精灵表 assets/hero-female.png');
  assert.ok(game.includes('setGender') && game.includes('HEROES'));
  assert.ok(game.includes('data-kind="skill"') && game.includes('data-kind="passive"'));
  assert.ok(html.includes('id="questTxt"') && game.includes('清除小怪'));
  const { G } = require('./harness').loadGame();
  assert.equal(G.BGM_TRACKS.length, 5);
  for (let i = 1; i <= 5; i++) {
    assert.ok(fs.existsSync(path.join(ROOT, 'assets/bgm-' + i + '.m4a')), '缺少背景音乐 bgm-' + i + '.m4a');
  }
  assert.equal(G.BGM_TRACKS[4].title, '曙光');
  assert.equal(Object.keys(G.SFX_FILES).length, 15);
  for (const [name, file] of Object.entries(G.SFX_FILES)) {
    assert.ok(fs.existsSync(path.join(ROOT, file)), '缺少音效 ' + name + ' -> ' + file);
  }
  const artGroups = [
    ['assets/art/enemies', ['slime', 'skeleton', 'archer', 'zombie', 'ghost', 'lich']],
    ['assets/art/bosses', ['dragon', 'demon', 'mage', 'mech', 'augment']],
    ['assets/art/blocks', ['pillar-plain', 'pillar-fire', 'pillar-ice', 'pillar-wood', 'pillar-earth', 'pillar-water']],
    ['assets/art/weapons', ['bow', 'sword', 'axe', 'staff']],
  ];
  artGroups.forEach(([dir, names]) => {
    names.forEach((name) => {
      assert.ok(fs.existsSync(path.join(ROOT, dir, name + '.png')), '缺少美术素材 ' + dir + '/' + name + '.png');
    });
  });
  ['corridor', 'stair', 'classroom', 'toilet', 'canteen'].forEach((theme) => {
    ['floor-a', 'floor-b', 'wall-top', 'wall-side'].forEach((kind) => {
      assert.ok(fs.existsSync(path.join(ROOT, 'assets/art/tiles', theme, kind + '.png')), '缺少场景贴图 ' + theme + '/' + kind);
    });
  });
  const props = {
    classroom: ['desk', 'chair', 'podium'],
    corridor: ['locker', 'bench', 'bin'],
    canteen: ['table', 'counter'],
    toilet: ['stall', 'sink'],
    stair: ['stairs', 'plant', 'vending'],
  };
  Object.keys(props).forEach((theme) => {
    props[theme].forEach((kind) => {
      assert.ok(fs.existsSync(path.join(ROOT, 'assets/art/props', theme, kind + '.png')), '缺少道具贴图 ' + theme + '/' + kind);
    });
  });
});

test('U2 失败路径：非法武器/缺图静默回落，不抛错', () => {
  const { G } = require('./harness').loadGame();
  const r = G.Board.submit({ level: 1, time: 5, kills: 1, lv: 1, weapon: 'not-a-weapon', win: false });
  assert.equal(r.entry.weapon, 'bow');
  assert.ok(G.controlsHtml().includes('WASD'));
  assert.ok(util.includes('G.CONTROLS'));
});

test('U3 窄屏防溢出、二次确认与小地图控件齐全', () => {
  const css = fs.readFileSync(path.join(ROOT, 'css/style.css'), 'utf8');
  for (const id of ['btnClearYes', 'btnClearNo', 'minimap', 'btnMapHide', 'btnMapShow']) {
    assert.ok(html.includes('id="' + id + '"'), 'index.html 缺少控件 ' + id);
  }
  assert.ok(css.includes('minmax(0, 1fr)'), 'style.css 缺少网格防溢出 minmax(0, 1fr)');
  assert.ok(css.includes(':focus-visible'), 'style.css 缺少键盘焦点样式 :focus-visible');
  const { G } = require('./harness').loadGame();
  assert.ok(G.CONTROLS.some((c) => c.key === 'M'), 'G.CONTROLS 缺少 M 静音快捷键');
  assert.ok(fs.existsSync(path.join(ROOT, 'docs/assets-license.md')), '缺少素材来源清单 docs/assets-license.md');
});
