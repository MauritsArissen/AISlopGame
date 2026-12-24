"""Cut painted pieces out of their flat magenta or clear background.

python tools/art/cutout.py plants sheet.png client/assets/textures/plants/name.png
python tools/art/cutout.py kit folder client/assets/interface

A sheet of plants holds four. Each one is set on the lower edge of its own
quarter, because that is where the game stands it on the ground. The pieces
of the interface are trimmed, scaled to twice their size on screen and
measured. client/src/interface/skin.rs holds the printed numbers.
"""
import os
import sys
import numpy as np
from PIL import Image
from scipy.ndimage import binary_dilation, distance_transform_edt, label


def clear(path):
    """The picture as RGBA from 0 to 1, without a trace of magenta."""
    img = Image.open(path)
    a = np.asarray(img.convert("RGBA")).astype(float) / 255
    rgb, alpha = a[..., :3].copy(), a[..., 3].copy()
    if alpha.min() > 0.5:
        key = np.median(np.concatenate([rgb[:4].reshape(-1, 3), rgb[-4:].reshape(-1, 3)]), 0)
        # How much of the key is in a pixel: it has red and blue but no green.
        tint = np.minimum(rgb[..., 0] / max(key[0], 0.2), rgb[..., 2] / max(key[2], 0.2)) - rgb[..., 1]
        alpha = 1 - np.clip((tint - 0.10) / 0.62, 0, 1)
        far = np.abs(rgb - key).max(2)
        alpha[far < 0.10] = 0
        spill = np.clip(tint, 0, 1) * (alpha > 0)
        edge = binary_dilation(alpha < 0.98, iterations=3)
        for c in (0, 2):
            rgb[..., c] = np.where(edge, np.clip(rgb[..., c] - spill * 0.9, 0, 1), rgb[..., c])
    alpha = np.clip((alpha - 0.06) / 0.88, 0, 1)
    # Lone specks are dirt.
    parts, n = label(alpha > 0.3)
    if n > 1:
        sizes = np.bincount(parts.ravel())
        small = sizes < max(24, sizes[1:].max() * 0.0006)
        small[0] = False
        alpha[small[parts]] = 0
    # Clear pixels borrow the paint of their nearest neighbour.
    solid = alpha > 0.85
    near = distance_transform_edt(~solid, return_distances=False, return_indices=True)
    rgb = np.where((alpha > 0.85)[..., None], rgb, rgb[near[0], near[1]])
    return np.dstack([rgb, alpha])


def picture(a):
    return Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype("uint8"), "RGBA")


def box(alpha, level=0.35):
    ys, xs = np.where(alpha > level)
    return xs.min(), ys.min(), xs.max() + 1, ys.max() + 1


def scaled(img, w, h):
    """Scale paint and cover apart, or clear pixels would stain the edge."""
    r, g, b, a = img.split()
    rgb = Image.merge("RGB", (r, g, b)).resize((w, h), Image.LANCZOS)
    rgb.putalpha(a.resize((w, h), Image.LANCZOS))
    return rgb


def plants(source, target):
    a = clear(source)
    h, w = a.shape[:2]
    # Divide where the least paint lies, near the middle.
    def split(axis, n):
        ink = a[..., 3].sum(axis)
        lo, hi = int(n * 0.4), int(n * 0.6)
        smooth = np.convolve(ink, np.ones(9) / 9, "same")[lo:hi]
        return lo + int(np.argmin(smooth))
    x, y = split(0, w), split(1, h)
    n = 640
    out = Image.new("RGBA", (2 * n, 2 * n), (70, 90, 40, 0))
    for i, part in enumerate([a[:y, :x], a[:y, x:], a[y:, :x], a[y:, x:]]):
        l, t, r, b = box(part[..., 3])
        part = part[t:b, l:r]
        k = min((n - 28) / part.shape[1], (n - 28) / part.shape[0])
        size = (round(part.shape[1] * k), round(part.shape[0] * k))
        piece = scaled(picture(part), *size)
        out.paste(piece, (i % 2 * n + (n - size[0]) // 2, i // 2 * n + n - 8 - size[1]))
        print(f"{os.path.basename(target)} {i}: {size}")
    os.makedirs(os.path.dirname(target), exist_ok=True)
    out.save(target, optimize=True)


# Width on screen times two, and what to measure.
KIT = {
    "frame": (480, "frame"),
    "plaque": (520, "ends"),
    "button-red": (300, "ends"),
    "button-blue": (300, "ends"),
    "slot": (112, "ends"),
    "ring": (560, "hole"),
    "medallion": (208, "hole"),
    "cap-left": (240, None),
    "bar": (480, "ends"),
    "badge": (96, None),
    "divider": (640, "line"),
    "header": (640, "strip"),
    "close": (72, None),
    "tab-on": (240, None),
    "tab-off": (240, None),
    "card": (360, None),
    "card-on": (360, None),
    "check-off": (60, None),
    "check-on": (60, None),
    "knob": (60, None),
    "arrow": (72, None),
    "scroll": (28, None),
    "sheet": (760, None),
    "banner": (1040, None),
    "mark-new": (64, None),
    "mark-done": (90, None),
    "logo": (1100, None),
}
# Pictures without a background to cut away.
PICTURES = {
    "leather": (720, 720),
    "fill": (768, 128),
    "emblems": (720, 720),
    "slots": (640, 480),
    "alcove": (540, 720),
}


def squares(sheet, across, down):
    """The middle square of every cell, for a grid that is not made of squares."""
    w, h = sheet.width / across, sheet.height / down
    n = round(min(w, h))
    out = Image.new("RGB", (n * across, n * down))
    for i in range(across * down):
        x, y = (i % across + 0.5) * w - n / 2, (i // across + 0.5) * h - n / 2
        cell = sheet.crop((round(x), round(y), round(x) + n, round(y) + n))
        out.paste(cell, (i % across * n, i // across * n))
    return out


def kit(source, target):
    os.makedirs(target, exist_ok=True)
    for name, (width, kind) in KIT.items():
        path = f"{source}/{name}.png"
        if not os.path.exists(path):
            continue
        a = clear(path)
        l, t, r, b = box(a[..., 3])
        note = ""
        if kind == "hole":
            # Centre the picture on its opening, whatever sticks out on top.
            hole, _ = label(a[..., 3] < 0.5)
            inner = hole == hole[(t + b) // 2 + 8, (l + r) // 2]
            ys, xs = np.where(inner)
            cx, cy = (xs.min() + xs.max() + 1) / 2, (ys.min() + ys.max() + 1) / 2
            radius = ((xs.max() - xs.min()) + (ys.max() - ys.min())) / 4
            half = max(cx - l, r - cx, cy - t, b - cy) + 1
            pad = int(half) + 4
            a = np.pad(a, ((pad, pad), (pad, pad), (0, 0)))
            l, t = round(cx + pad - half), round(cy + pad - half)
            r, b = l + round(2 * half), t + round(2 * half)
            note = f"opening {radius / half:.3f}"
        a = a[t:b, l:r]
        k = width / a.shape[1]
        img = scaled(picture(a), width, round(a.shape[0] * k))
        out = np.asarray(img)[..., 3] / 255
        if kind == "frame":
            mid = out[out.shape[0] // 2]
            row = out[:, out.shape[1] // 2]
            bar = int(np.argmax(mid[4:] < 0.4)) + 4, int(np.argmax(row[4:] < 0.4)) + 4
            # A corner ends where the bar is as thin as in the middle.
            depth = (out > 0.4)[:, : out.shape[1] // 2].sum(1)
            ends = np.where(np.abs(depth[: out.shape[0] // 2] - depth[out.shape[0] // 2]) > 3)[0]
            note = f"bar {bar}, corner to {ends.max() if len(ends) else 0}"
        img.save(f"{target}/{name}.png", optimize=True)
        print(f"{name}: {img.size} {note}")
    for name, size in PICTURES.items():
        path = f"{source}/{name}.png"
        if os.path.exists(path):
            whole = Image.open(path).convert("RGB")
            if name == "slots":
                whole = squares(whole, 4, 3)
            whole.resize(size, Image.LANCZOS).save(
                f"{target}/{name}.jpg", quality=92, subsampling=0
            )
            print(f"{name}: {size}")


{"plants": plants, "kit": kit}[sys.argv[1]](*sys.argv[2:])
