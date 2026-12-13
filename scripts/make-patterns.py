"""Render the project banners: folded, silk-like sheets of fine flowing lines.

Usage: python3 -I scripts/make-patterns.py OUT_DIR

Each banner is a smooth surface with one or two soft folds, shaded by a low sun,
striped with hairlines that follow the folds, and coloured through a gradient map
in deep, rich tones (forest green, navy, oxblood) that sit with the site's ink.
"""
import os
import sys

import numpy as np
from PIL import Image

W, H = 3200, 1100
SS = 2  # supersampling: render at twice the size, then downsample, so strands never alias


def hexrgb(h):
    return np.array([int(h[i : i + 2], 16) for i in (1, 3, 5)], float) / 255


def gradient_map(t, stops):
    t = np.clip(t, 0, 1)
    pos = np.linspace(0, 1, len(stops))
    cols = np.stack([hexrgb(s) for s in stops])
    return np.stack([np.interp(t, pos, cols[:, c]) for c in range(3)], -1)


def render(seed, stops, folds, stripe_freq, tilt, out):
    rng = np.random.default_rng(seed)
    y, x = np.mgrid[0 : H * SS, 0 : W * SS].astype(np.float32)
    u = x / (H * SS)  # aspect-correct coordinates, height = 1
    v = y / (H * SS)
    # the sheet's height: soft folds whose edges wander along curves; each fold
    # also casts a soft shadow just past its edge
    h = np.zeros_like(u)
    occl = np.zeros_like(u)
    for cx, amp, width, wav in folds:
        edge = cx + 0.22 * np.sin(v * wav + rng.uniform(0, 6)) + tilt * (v - 0.5)
        d = (u - edge) / width
        h += amp * np.tanh(d)
        occl += np.exp(-((d - 0.9 * np.sign(amp)) ** 2) * 1.4)
    h += 0.12 * np.sin(u * 1.1 + v * 2.3 + rng.uniform(0, 6))
    # shading from the surface normal, lit from the upper left
    gy, gx = np.gradient(h * H * SS * 0.012 / SS)
    n = np.stack([-gx, -gy, np.ones_like(gx)], -1)
    n /= np.linalg.norm(n, axis=-1, keepdims=True)
    light = np.array([-0.6, -0.5, 0.62])
    light /= np.linalg.norm(light)
    shade = np.clip(n @ light, 0, 1)
    shade = (shade - shade.min()) / (shade.max() - shade.min())
    shade *= 1 - 0.35 * np.clip(occl, 0, 1)
    # strands: contours of a diagonal field bent hard by the folds, so they sweep
    # and turn over each fold like threads in silk
    psi = 0.55 * u + v + 1.1 * h + 0.02 * np.sin(u * 9 + v * 5)
    wave = np.sin(psi * stripe_freq)
    ridge = np.clip(wave, 0, 1) ** 3  # bright thread crests
    groove = np.clip(-wave, 0, 1) ** 3  # dark gaps between threads
    # strands fade in and out in long bands, as in the reference
    band = 0.55 + 0.45 * np.sin(psi * 9 + rng.uniform(0, 6))
    # tone: mostly the lighting, with a broad diagonal drift through the palette
    t = 0.7 * shade + 0.22 * (u / u.max()) + 0.12 * (1 - v)
    t = (t - t.min()) / (t.max() - t.min())
    col = gradient_map(t, stops)
    k = band[..., None] * (0.35 + 0.65 * shade[..., None])
    col += ridge[..., None] * 0.08 * k
    col -= groove[..., None] * 0.04 * k
    # fine grain against banding
    img = Image.fromarray((np.clip(col, 0, 1) ** (1 / 1.05) * 255).astype(np.uint8))
    img = img.resize((W, H), Image.LANCZOS)
    # fine grain against banding, added at the final size
    a = np.asarray(img).astype(np.float32) + rng.normal(0, 1.4, (H, W, 3))
    img = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
    img.save(out, quality=93, optimize=True, progressive=True, subsampling=0)
    print(out)


def main():
    out = sys.argv[1]
    os.makedirs(out, exist_ok=True)
    # Archer: forest green
    render(
        3,
        ["#06110c", "#0d2219", "#1d3f2f", "#3c6b53", "#86b39a"],
        [(1.0, 0.7, 0.42, 1.6), (2.4, -0.6, 0.32, 2.6)],
        120,
        0.6,
        os.path.join(out, "archer-silk.jpg"),
    )
    # In the works: deep navy
    render(
        11,
        ["#070b16", "#0f1a33", "#1e3157", "#3d5a8a", "#8fa8d4"],
        [(0.9, 0.6, 0.45, 1.8), (2.2, -0.5, 0.3, 2.9)],
        105,
        -0.4,
        os.path.join(out, "works-silk.jpg"),
    )
    # Irongrad: oxblood
    render(
        7,
        ["#12060a", "#2a0e16", "#4a1a26", "#7a3442", "#c98d93"],
        [(1.1, -0.7, 0.36, 2.2), (2.2, 0.6, 0.4, 1.7)],
        135,
        0.9,
        os.path.join(out, "irongrad-silk.jpg"),
    )


if __name__ == "__main__":
    main()
