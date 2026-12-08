#!/usr/bin/env python3
"""生成 4 把武器贴图（32×32，握持点位于 (10,16)，刃/头朝 +x）与 4 倍预览。

不依赖 PIL，直接写 PNG。坐标用武器本地坐标（与 js/art.js 的 A.weapon 一致）：
(0,0) 为握持点，+x 为刃/头方向，+y 向下。
造型参考课程提供的 20 张持械主角精灵表：长柄、厚刃、弓弦、宝石杖头。
"""
import math
import os
import struct
import zlib

W = H = 32
OX, OY = 10, 16

CLEAR = (0, 0, 0, 0)
OUTLINE = (24, 30, 42, 255)

WOOD = (138, 98, 56, 255)
WOOD_L = (178, 136, 86, 255)
WOOD_D = (92, 64, 36, 255)
GOLD = (185, 134, 63, 255)
GOLD_L = (232, 194, 120, 255)
GOLD_D = (120, 82, 34, 255)
STEEL = (201, 214, 232, 255)
STEEL_L = (246, 251, 255, 255)
STEEL_D = (128, 146, 170, 255)
STEEL_M = (164, 180, 200, 255)
ARROW = (208, 168, 110, 255)
STRING = (226, 235, 246, 255)
ORB = (99, 198, 240, 255)
ORB_L = (219, 247, 255, 255)
ORB_D = (44, 116, 152, 255)


def blank():
    return [[CLEAR for _ in range(W)] for _ in range(H)]


def px(buf, lx, ly, c):
    x, y = lx + OX, ly + OY
    if 0 <= x < W and 0 <= y < H:
        buf[y][x] = c


def box(buf, lx, ly, w, h, c):
    for y in range(ly, ly + h):
        for x in range(lx, lx + w):
            px(buf, x, y, c)


def hline(buf, lx, ly, n, c):
    box(buf, lx, ly, n, 1, c)


def line(buf, x0, y0, x1, y1, c):
    x0, y0, x1, y1 = int(round(x0)), int(round(y0)), int(round(x1)), int(round(y1))
    dx, dy = abs(x1 - x0), -abs(y1 - y0)
    sx = 1 if x0 < x1 else -1
    sy = 1 if y0 < y1 else -1
    err = dx + dy
    while True:
        px(buf, x0, y0, c)
        if x0 == x1 and y0 == y1:
            break
        e2 = 2 * err
        if e2 >= dy:
            err += dy
            x0 += sx
        if e2 <= dx:
            err += dx
            y0 += sy


def disc(buf, cx, cy, r, c):
    for y in range(int(math.floor(cy - r)), int(math.ceil(cy + r)) + 1):
        for x in range(int(math.floor(cx - r)), int(math.ceil(cx + r)) + 1):
            if (x - cx) ** 2 + (y - cy) ** 2 <= r * r:
                px(buf, x, y, c)


def outline(buf, c=OUTLINE):
    src = [row[:] for row in buf]
    for y in range(H):
        for x in range(W):
            if src[y][x][3] != 0:
                continue
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                nx, ny = x + dx, y + dy
                if 0 <= nx < W and 0 <= ny < H and src[ny][nx][3] != 0:
                    buf[y][x] = c
                    break


def sword():
    b = blank()
    box(b, -5, -1, 2, 2, GOLD_D)      # 尾饰
    px(b, -5, -1, GOLD)
    box(b, -3, -1, 3, 2, WOOD_D)      # 握柄
    hline(b, -3, -1, 3, WOOD)
    box(b, 0, -3, 2, 6, GOLD)         # 护手
    hline(b, 0, -3, 2, GOLD_L)
    px(b, 1, 2, GOLD_D)
    box(b, 2, -1, 5, 3, STEEL)        # 剑身
    hline(b, 2, -1, 5, STEEL_L)
    hline(b, 2, 1, 5, STEEL_D)
    box(b, 7, -1, 2, 2, STEEL_D)      # 剑尖
    px(b, 7, -1, STEEL)
    px(b, 9, 0, STEEL_L)
    outline(b)
    return b


def axe():
    b = blank()
    hline(b, -4, -1, 10, WOOD_L)      # 木柄
    hline(b, -4, 0, 10, WOOD_D)
    box(b, 3, -2, 2, 4, (86, 104, 124, 255))    # 柄套
    rows = ((-4, 5, 4), (-3, 5, 5), (-2, 5, 6), (-1, 5, 6),
            (0, 5, 6), (1, 5, 5), (2, 6, 3))
    for y, x, w in rows:                        # 斧面（暗）
        box(b, x, y, w, 1, STEEL_D)
    for y, x, w in rows:                        # 刃口单像素高光
        px(b, x + w - 1, y, STEEL_L)
    hline(b, 5, -4, 4, STEEL_L)                 # 上缘斜光
    hline(b, 5, 2, 4, STEEL_D)
    px(b, 10, -2, STEEL)                        # 刃尖
    px(b, 10, -1, STEEL)
    px(b, 10, 0, STEEL)
    outline(b)
    return b


def bow():
    b = blank()
    steps = 140
    cx, cy, r = 1.0, 0.0, 5.0
    for i in range(steps + 1):
        a = -1.36 + 2.72 * i / steps
        x = round(cx + r * math.cos(a))
        y = round(cy + r * math.sin(a))
        px(b, x, y, WOOD)
        px(b, x + 1, y, WOOD_L)
    for a in (-1.36, 1.36):                     # 弓梢包金
        x = round(cx + r * math.cos(a))
        y = round(cy + r * math.sin(a))
        px(b, x, y, GOLD)
        px(b, x + 1, y, GOLD_L)
    line(b, 2, -5, 2, 5, STRING)                # 弓弦
    box(b, 2, -1, 2, 3, WOOD_D)                 # 握把
    hline(b, 2, -1, 2, WOOD_L)
    outline(b)
    return b


def staff():
    b = blank()
    hline(b, -5, -1, 12, WOOD_L)        # 杖身
    hline(b, -5, 0, 12, WOOD_D)
    px(b, -5, -2, WOOD)
    box(b, 6, -1, 2, 2, GOLD)           # 杖头托
    hline(b, 6, -1, 2, GOLD_L)
    disc(b, 9, 0, 3.2, ORB_D)           # 宝石
    disc(b, 9, 0, 2.2, ORB)
    disc(b, 9, 0, 1.1, ORB_L)
    px(b, 10, -1, (255, 255, 255, 255))
    outline(b)
    return b


def save_png(path, buf, scale=1):
    bh, bw = len(buf), len(buf[0])
    w, h = bw * scale, bh * scale
    raw = bytearray()
    for y in range(h):
        raw.append(0)
        for x in range(w):
            raw += bytes(buf[y // scale][x // scale])

    def chunk(tag, data):
        return (struct.pack('>I', len(data)) + tag + data +
                struct.pack('>I', zlib.crc32(tag + data) & 0xFFFFFFFF))

    png = (b'\x89PNG\r\n\x1a\n' +
           chunk(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 6, 0, 0, 0)) +
           chunk(b'IDAT', zlib.compress(bytes(raw), 9)) +
           chunk(b'IEND', b''))
    with open(path, 'wb') as f:
        f.write(png)


def main():
    here = os.path.dirname(os.path.abspath(__file__))
    out = os.path.join(here, 'weapons')
    os.makedirs(out, exist_ok=True)
    arts = {'sword': sword(), 'axe': axe(), 'bow': bow(), 'staff': staff()}
    for name, buf in arts.items():
        save_png(os.path.join(out, name + '.png'), buf)
        save_png(os.path.join(out, name + '@4x.png'), buf, 4)
    gap = 4
    order = ('sword', 'axe', 'bow', 'staff')
    pw = W * len(order) + gap * (len(order) - 1)
    preview = [[CLEAR for _ in range(pw)] for _ in range(H)]
    for i, name in enumerate(order):
        buf = arts[name]
        off = i * (W + gap)
        for y in range(H):
            for x in range(W):
                if buf[y][x][3] != 0:
                    preview[y][off + x] = buf[y][x]
    os.makedirs(os.path.join(here, 'preview'), exist_ok=True)
    save_png(os.path.join(here, 'preview', 'weapons-preview.png'), preview, 4)
    print('生成完成：', ', '.join(order))


if __name__ == '__main__':
    main()
