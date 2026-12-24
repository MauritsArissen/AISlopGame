"""Turn a painted square into a surface that repeats without a seam.

python tools/art/seamless.py picture.png client/assets/textures/surfaces/name.jpg [--mean r,g,b] [--even .7]

The picture overlaps itself along the cheapest cut, first sideways and then
from top to bottom. The search for the best overlap keeps rows of shingles,
courses of stone and boards in step. Broad stains are evened out, because
they are what the eye finds first when a surface repeats across a hill.
"""
import argparse
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, gaussian_filter1d

SIZE = 1024


def path(cost, closed):
    """The cheapest cut through a strip, one column per row."""
    rows, cols = cost.shape
    if closed:
        # Begin where the strips agree best and come back to that column.
        start = int(np.argmin(gaussian_filter1d(cost, 6, axis=0, mode="wrap").mean(0)))
        far = np.abs(np.arange(cols) - start)
        reach = np.minimum(np.arange(rows), np.arange(rows)[::-1])
        cost = cost + np.where(far[None] > reach[:, None] + 1, 1e6, 0)
    total = cost.copy()
    for y in range(1, rows):
        up = total[y - 1]
        left = np.concatenate([[1e9], up[:-1]])
        right = np.concatenate([up[1:], [1e9]])
        total[y] += np.minimum(up, np.minimum(left, right) + 0.004)
    x = int(np.argmin(total[-1]))
    best = total[-1, x] / rows
    cut = np.zeros(rows, int)
    for y in range(rows - 1, -1, -1):
        cut[y] = x
        if y:
            a, b = max(0, x - 1), min(cols, x + 2)
            x = a + int(np.argmin(total[y - 1, a:b]))
    return cut, best


def fold(img, closed):
    """Make the left edge continue where the right edge ends."""
    n = img.shape[1]
    w = int(n * 0.15)
    small = gaussian_filter(img, (3, 3, 0))[::4, ::4]
    sw = w // 4
    best = None
    for period in range(int(n * 0.74) // 4, (n - w) // 4):
        e = ((small[:, period : period + sw] - small[:, :sw]) ** 2).sum(2)
        _, score = path(e, closed)
        if best is None or score < best[0]:
            best = (score, period * 4)
    score, period = best
    a, b = img[:, period : period + w], img[:, :w]
    e = ((gaussian_filter(a, (1, 1, 0)) - gaussian_filter(b, (1, 1, 0))) ** 2).sum(2)
    cut, _ = path(e, closed)
    mask = (np.arange(w)[None] > cut[:, None]).astype(float)
    mode = "wrap" if closed else "nearest"

    def soft(v, s):
        v = gaussian_filter1d(v, s, axis=0, mode=mode)
        return gaussian_filter1d(v, s, axis=1, mode="nearest")

    ramp = np.linspace(0, 1, w)[None, :, None]
    broad = np.clip(soft(mask, w / 9)[..., None], 0, 1)
    broad = broad * (1 - (1 - ramp) ** 8) + ramp**8 * (1 - broad)
    fine = soft(mask, 1.2)[..., None]
    la, lb = (np.stack([soft(v[..., c], 14) for c in range(3)], 2) for v in (a, b))
    out = img[:, :period].copy()
    out[:, :w] = la + (lb - la) * broad + (a - la) + ((b - lb) - (a - la)) * fine
    return out, score, period / n


def main():
    p = argparse.ArgumentParser()
    p.add_argument("source")
    p.add_argument("target")
    p.add_argument("--mean", help="average colour, three numbers from 0 to 1")
    p.add_argument("--even", type=float, default=0.7)
    p.add_argument("--contrast", type=float, default=1.0)
    a = p.parse_args()
    img = np.asarray(Image.open(a.source).convert("RGB")).astype(float) / 255
    m = int(img.shape[0] * 0.006)
    img = img[m:-m, m:-m]
    img, sx, px = fold(img, False)
    turned, sy, py = fold(img.transpose(1, 0, 2), True)
    img = turned.transpose(1, 0, 2)
    s = min(img.shape[:2]) / 5
    broad = np.stack([gaussian_filter(img[..., c], s, mode="wrap") for c in range(3)], 2)
    img = img - (broad - broad.mean((0, 1))) * a.even
    mean = img.mean((0, 1))
    img = mean + (img - mean) * a.contrast
    if a.mean:
        want = np.array([float(v) for v in a.mean.split(",")])
        # A gain keeps the darks dark. The rest of a large step is a shift.
        for _ in range(3):
            now = np.clip(img, 0, 1).mean((0, 1))
            img = img * (want / now) ** 0.8
            img += want - np.clip(img, 0, 1).mean((0, 1))
    out = Image.fromarray((np.clip(img, 0, 1) * 255 + 0.5).astype("uint8"))
    out = out.resize((SIZE, SIZE), Image.LANCZOS)
    out.save(a.target, quality=90, subsampling=0, optimize=True)
    mean = np.asarray(out).mean((0, 1)) / 255
    print(f"{a.target}: kept {px:.0%} x {py:.0%}, seams {sx:.4f} {sy:.4f}, mean {mean.round(3)}")


main()
