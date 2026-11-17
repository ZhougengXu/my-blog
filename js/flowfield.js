/* BFS 流场寻路：怪物贴边试探长时间无进展时的兜底导航。
   以玩家所在格为源做洪水填充，怪物沿流场“下坡”方向绕过障碍。
   注意：怪物是半径 ~4.5 的圆，直径比一格(8px)宽——上下或左右
   夹墙的 1 格宽缝隙物理上挤不过去，寻路时必须视为障碍。 */
(function () {
  const G = window.G;
  const TS = 8;
  const F = (G.Flow = {});
  let flow = null;
  let flowOK = false;

  F.computeFlow = (px, py) => {
    const cur = G.Level.cur;
    if (!cur) return;
    const W = cur.w;
    const H = cur.h;
    const sx = G.clamp(Math.floor(px / TS), 0, W - 1);
    const sy = G.clamp(Math.floor(py / TS), 0, H - 1);
    if (!flow || flow.length !== W * H) flow = new Int32Array(W * H);
    flow.fill(-1);
    const tiles = cur.tiles;
    const canStand = (x, y) => {
      if (tiles[x + y * W] !== 0) return false;
      // 水平 / 垂直方向被双侧夹死 ⇒ 圆形怪物无法通过
      if (x > 0 && x < W - 1 && tiles[x - 1 + y * W] === 1 && tiles[x + 1 + y * W] === 1) return false;
      if (y > 0 && y < H - 1 && tiles[x + (y - 1) * W] === 1 && tiles[x + (y + 1) * W] === 1) return false;
      return true;
    };
    const start = sx + sy * W;
    // 玩家所在格即使是夹缝也照常播种：玩家能站进去，怪物就能朝这里导航
    flow[start] = 0;
    const q = [start];
    for (let head = 0; head < q.length; head++) {
      const i = q[head];
      const d = flow[i] + 1;
      const x = i % W;
      const y = (i / W) | 0;
      if (x > 0 && tiles[i - 1] === 0 && flow[i - 1] < 0 && canStand(x - 1, y)) { flow[i - 1] = d; q.push(i - 1); }
      if (x < W - 1 && tiles[i + 1] === 0 && flow[i + 1] < 0 && canStand(x + 1, y)) { flow[i + 1] = d; q.push(i + 1); }
      if (y > 0 && tiles[i - W] === 0 && flow[i - W] < 0 && canStand(x, y - 1)) { flow[i - W] = d; q.push(i - W); }
      if (y < H - 1 && tiles[i + W] === 0 && flow[i + W] < 0 && canStand(x, y + 1)) { flow[i + W] = d; q.push(i + W); }
    }
    flowOK = true;
  };

  /** 取怪物所在格的绕行方向；无流场/已到达/无可行方向时返回 null */
  F.flowDir = (x, y) => {
    const cur = G.Level.cur;
    if (!cur || !flowOK) return null;
    const W = cur.w;
    const H = cur.h;
    const tx = Math.floor(x / TS);
    const ty = Math.floor(y / TS);
    if (tx < 0 || ty < 0 || tx >= W || ty >= H) return null;
    // 自身格子不在流场（贴墙夹缝 / 家具边）⇒ 两格半径内找最近的流场格，先朝它走归队
    if (flow[tx + ty * W] < 0) {
      let fx = -1;
      let fy = -1;
      let best = -1;
      for (let r = 1; r <= 2 && fx < 0; r++) {
        for (let dy = -r; dy <= r; dy++) {
          for (let dx = -r; dx <= r; dx++) {
            const nx = tx + dx;
            const ny = ty + dy;
            if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
            const v = flow[nx + ny * W];
            if (v >= 0 && (best < 0 || v < best)) { best = v; fx = nx; fy = ny; }
          }
        }
      }
      if (fx < 0) return null;
      const vx = (fx + 0.5) * TS - x;
      const vy = (fy + 0.5) * TS - y;
      const l = Math.hypot(vx, vy) || 1;
      return { x: vx / l, y: vy / l };
    }
    const here = flow[tx + ty * W];
    let best = -1;
    let bx = 0;
    let by = 0;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const nx = tx + dx;
        const ny = ty + dy;
        if (nx < 0 || ny < 0 || nx >= W || ny >= cur.h) continue;
        const v = flow[nx + ny * W];
        if (v < 0) continue;
        if (best < 0 || v < best) { best = v; bx = dx; by = dy; }
      }
    }
    if (best < 0) return null;
    if (here > 0 && best >= here) return null; // 已在玩家格 / 无下降方向
    const l = Math.hypot(bx, by);
    return { x: bx / l, y: by / l };
  };
})();
