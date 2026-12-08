#!/usr/bin/env python3
"""把 13×21 的原始主角精灵表规整成游戏使用的 64 像素网格（832×1344）。

源图为 669×1080（AI 生成，格宽约 51.46 像素，带柔边），本脚本：
1. 按 13×21 等分切格，逐格取 alpha 包围盒；
2. 等比缩放到内容高 48 像素（与 assets/hero.png 一致）；
3. 脚底对齐格底（y=63）、水平居中，alpha < 96 视为透明，硬边化；
4. 写 832×1344 的 RGBA PNG（13 列 × 21 行，每格 64×64）。

不依赖 PIL。用法：python3 build-hero.py <源图.png> <输出.png>
"""
import struct
import sys
import zlib

COLS, ROWS, CELL = 13, 21, 64
TARGET_H = 48
ALPHA_CUT = 96


def read_png(path):
    d = open(path, 'rb').read()
    assert d[:8] == b'\x89PNG\r\n\x1a\n', '不是 PNG'
    pos, idat, w, h = 8, b'', 0, 0
    while pos < len(d):
        ln = struct.unpack('>I', d[pos:pos + 4])[0]
        tag = d[pos + 4:pos + 8]
        data = d[pos + 8:pos + 8 + ln]
        pos += 12 + ln
        if tag == b'IHDR':
            w, h, bd, ct = struct.unpack('>IIBB', data[:10])
            assert bd == 8 and ct == 6, '只支持 8bit RGBA'
        elif tag == b'IDAT':
            idat += data
        elif tag == b'IEND':
            break
    raw = zlib.decompress(idat)
    stride = w * 4
    rows, prev, p = [], bytearray(stride), 0
    for _ in range(h):
        ft = raw[p]
        p += 1
        line = bytearray(raw[p:p + stride])
        p += stride
        if ft == 1:
            for i in range(4, stride):
                line[i] = (line[i] + line[i - 4]) & 255
        elif ft == 2:
            for i in range(stride):
                line[i] = (line[i] + prev[i]) & 255
        elif ft == 3:
            for i in range(stride):
                a = line[i - 4] if i >= 4 else 0
                line[i] = (line[i] + ((a + prev[i]) >> 1)) & 255
        elif ft == 4:
            for i in range(stride):
                a = line[i - 4] if i >= 4 else 0
                b = prev[i]
                c = prev[i - 4] if i >= 4 else 0
                pp = a + b - c
                pa, pb, pc = abs(pp - a), abs(pp - b), abs(pp - c)
                pr = a if pa <= pb and pa <= pc else (b if pb <= pc else c)
                line[i] = (line[i] + pr) & 255
        rows.append(line)
        prev = line
    return w, h, rows


def write_png(path, buf):
    h, w = len(buf), len(buf[0])
    raw = bytearray()
    for row in buf:
        raw.append(0)
        raw += b''.join(bytes(px) for px in row)

    def chunk(tag, data):
        return (struct.pack('>I', len(data)) + tag + data +
                struct.pack('>I', zlib.crc32(tag + data) & 0xFFFFFFFF))

    png = (b'\x89PNG\r\n\x1a\n' +
           chunk(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 6, 0, 0, 0)) +
           chunk(b'IDAT', zlib.compress(bytes(raw), 9)) +
           chunk(b'IEND', b''))
    with open(path, 'wb') as f:
        f.write(png)


def cell_pixel(rows, x, y):
    r = rows[y]
    return (r[x * 4], r[x * 4 + 1], r[x * 4 + 2], r[x * 4 + 3])


def bbox(rows, x0, y0, x1, y1):
    """返回格内 alpha>=ALPHA_CUT 的包围盒；无内容返回 None。"""
    minx, miny, maxx, maxy = x1, y1, -1, -1
    for y in range(y0, y1):
        r = rows[y]
        for x in range(x0, x1):
            if r[x * 4 + 3] >= ALPHA_CUT:
                if x < minx:
                    minx = x
                if x > maxx:
                    maxx = x
                if y < miny:
                    miny = y
                if y > maxy:
                    maxy = y
    if maxx < 0:
        return None
    return minx, miny, maxx, maxy


def keep_main_blob(rows, box):
    """只保留格内面积最大的 8 连通块，去掉生成图里脱离身体的碎屑。"""
    x0, y0, x1, y1 = box
    w, h = x1 - x0 + 1, y1 - y0 + 1
    mask = [[rows[y0 + j][(x0 + i) * 4 + 3] >= ALPHA_CUT for i in range(w)] for j in range(h)]
    seen = [[False] * w for _ in range(h)]
    best, best_area = None, 0
    for j in range(h):
        for i in range(w):
            if not mask[j][i] or seen[j][i]:
                continue
            stack, comp = [(i, j)], []
            seen[j][i] = True
            while stack:
                cx, cy = stack.pop()
                comp.append((cx, cy))
                for dx in (-1, 0, 1):
                    for dy in (-1, 0, 1):
                        nx, ny = cx + dx, cy + dy
                        if 0 <= nx < w and 0 <= ny < h and mask[ny][nx] and not seen[ny][nx]:
                            seen[ny][nx] = True
                            stack.append((nx, ny))
            if len(comp) > best_area:
                best, best_area = set(comp), len(comp)
    for j in range(h):
        for i in range(w):
            if mask[j][i] and (i, j) not in best:
                rows[y0 + j][(x0 + i) * 4 + 3] = 0
    return box


def fit(rows, box):
    """把包围盒内容等比缩放到高 TARGET_H，返回 (w, h, 取点函数)。"""
    x0, y0, x1, y1 = box
    sw, sh = x1 - x0 + 1, y1 - y0 + 1
    nh = TARGET_H
    nw = max(1, int(round(sw * nh / sh)))

    def sample(i, j):
        sx = x0 + min(sw - 1, int(i * sw / nw))
        sy = y0 + min(sh - 1, int(j * sh / nh))
        return cell_pixel(rows, sx, sy)

    return nw, nh, sample


def main():
    if len(sys.argv) < 3:
        print('用法：python3 build-hero.py <源图.png> <输出.png>')
        return 1
    src, out = sys.argv[1], sys.argv[2]
    w, h, rows = read_png(src)
    cw, ch = w / COLS, h / ROWS
    empty = 0
    canvas = [[(0, 0, 0, 0) for _ in range(CELL * COLS)] for _ in range(CELL * ROWS)]
    for r in range(ROWS):
        for c in range(COLS):
            x0, y0 = int(round(c * cw)), int(round(r * ch))
            x1, y1 = int(round((c + 1) * cw)), int(round((r + 1) * ch))
            box = bbox(rows, x0, y0, x1, y1)
            if not box:
                empty += 1
                continue
            box = keep_main_blob(rows, box)
            nw, nh, sample = fit(rows, box)
            ox = c * CELL + (CELL - nw) // 2
            oy = r * CELL + CELL - nh
            for j in range(nh):
                for i in range(nw):
                    px = sample(i, j)
                    if px[3] < ALPHA_CUT:
                        continue
                    canvas[oy + j][ox + i] = (px[0], px[1], px[2], 255)
    write_png(out, canvas)
    print('输出 %dx%d，空格 %d 个' % (CELL * COLS, CELL * ROWS, empty))
    return 0


if __name__ == '__main__':
    sys.exit(main())
