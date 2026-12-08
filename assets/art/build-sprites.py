#!/usr/bin/env python3
"""按 alpha 列投影切出 6 帧（生成图里人物偶尔会跨格，不能简单等分），再规整成精灵表。"""
import numpy as np
from PIL import Image


def col_runs(im, thr=10):
    a = np.asarray(im.getchannel('A'))
    cols = (a > thr).any(axis=0)
    runs, s = [], None
    for x, v in enumerate(cols):
        if v and s is None:
            s = x
        elif not v and s is not None:
            runs.append([s, x - 1]); s = None
    if s is not None:
        runs.append([s, im.width - 1])
    return runs, cols


def split_widest(im, runs):
    idx = max(range(len(runs)), key=lambda k: runs[k][1] - runs[k][0])
    x0, x1 = runs[idx]
    w = x1 - x0
    lo, hi = x0 + int(w * 0.30), max(x0 + int(w * 0.30) + 1, x0 + int(w * 0.70))
    a = np.asarray(im.getchannel('A'))[:, lo:hi] > 10
    dens = a.sum(axis=0)
    bx = lo + int(np.argmin(dens)) if dens.size else (x0 + x1) // 2
    bx = min(max(bx, x0), x1)
    runs[idx] = [x0, bx - 1]
    runs.insert(idx + 1, [bx + 1, x1])
    return runs


def frames(im, n=6):
    runs, _ = col_runs(im)
    guard = 0
    while len(runs) > n and guard < 40:
        guard += 1
        i = min(range(len(runs)), key=lambda k: runs[k][1] - runs[k][0])
        j = i - 1 if i > 0 else i + 1
        a, b = (runs[i], runs[j]) if i < j else (runs[j], runs[i])
        runs[min(i, j)] = [a[0], b[1]]
        runs.pop(max(i, j))
    guard = 0
    while len(runs) < n and guard < 40:
        guard += 1
        runs = split_widest(im, runs)
    out = []
    for x0, x1 in runs:
        if x1 < x0:
            x1 = x0
        strip = im.crop((x0, 0, x1 + 1, im.height))
        bb = strip.getchannel('A').getbbox()
        out.append(strip.crop(bb) if bb else strip)
    return out


def to_pixel(frame, content_h, content_w, colors=14, alpha_cut=150):
    w, h = frame.size
    scale = min(content_h / h, content_w / w)
    nw, nh = max(1, int(round(w * scale))), max(1, int(round(h * scale)))
    small = frame.resize((nw, nh), Image.LANCZOS)
    mask = small.getchannel('A').point(lambda a: 255 if a >= alpha_cut else 0)
    q = small.convert('RGB').quantize(colors=colors, method=Image.MEDIANCUT, dither=Image.NONE).convert('RGB')
    res = Image.new('RGBA', (nw, nh), (0, 0, 0, 0))
    res.paste(q, (0, 0), mask)
    return res


def build(raw, out, cell=(32, 32), content_h=24, colors=14, preview_x=8, preview=None):
    im = Image.open(raw).convert('RGBA')
    content_w = cell[0] - (4 if cell[0] <= 32 else 12)
    sheet = Image.new('RGBA', (cell[0] * 6, cell[1]), (0, 0, 0, 0))
    for i, f in enumerate(frames(im)):
        p = to_pixel(f, content_h, content_w, colors)
        sheet.alpha_composite(p, (i * cell[0] + (cell[0] - p.width) // 2, cell[1] - p.height))
    sheet.save(out)
    if preview:
        big = sheet.resize((sheet.width * preview_x, sheet.height * preview_x), Image.NEAREST)
        bg = Image.new('RGBA', big.size, (44, 48, 58, 255))
        bg.alpha_composite(big)
        bg.convert('RGB').save(preview)
    return sheet
