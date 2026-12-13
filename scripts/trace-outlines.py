"""Trace the structural outline of each photo into compact polylines.

Usage: python3 -I scripts/trace-outlines.py OUT_DIR IMAGE[:lo:hi:minlen:keep] ...

For every image it writes OUT_DIR/<stem>-outline.json:
  {"w": W, "h": H, "groups": [{"d": "M..L..", "len": longest_contour_px}, ...]}
in the coordinate system of the image scaled to 1600px wide. Contours are sorted
left to right and split into batches, so the page can draw them as a sweep.
Add "--preview" as the first argument to also write <stem>-outline.png.
"""
import json
import os
import sys

import cv2
import numpy as np

WIDTH = 1600
GROUPS = 32


def trace(path, lo, hi, min_len, keep):
    img = cv2.imread(path)
    if img is None:
        raise SystemExit(f"cannot read {path}")
    h0, w0 = img.shape[:2]
    w = WIDTH
    h = round(h0 * w / w0)
    img = cv2.resize(img, (w, h), interpolation=cv2.INTER_AREA)
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    # even out local contrast so dim skylines still give edges, then smooth texture away
    gray = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8)).apply(gray)
    gray = cv2.bilateralFilter(gray, 9, 40, 9)
    gray = cv2.GaussianBlur(gray, (0, 0), 1.2)
    edges = cv2.Canny(gray, lo, hi)
    # join hairline gaps so contours are long and few
    edges = cv2.morphologyEx(edges, cv2.MORPH_CLOSE, np.ones((2, 2), np.uint8))
    cnts, _ = cv2.findContours(edges, cv2.RETR_LIST, cv2.CHAIN_APPROX_NONE)
    out = []
    for c in cnts:
        pts = c[:, 0, :]
        # a thin line is traced out and back: keep one way
        if len(pts) > 8 and cv2.contourArea(c) < 1.5 * len(pts):
            pts = pts[: len(pts) // 2 + 1]
        pts = pts.reshape(-1, 1, 2)
        length = cv2.arcLength(pts, False)
        if length < min_len:
            continue
        ap = cv2.approxPolyDP(pts, 1.2, False)[:, 0, :]
        if len(ap) < 2:
            continue
        out.append((length, ap))
    out.sort(key=lambda t: -t[0])
    out = out[:keep]
    out.sort(key=lambda t: int(t[1][:, 0].min()))
    return w, h, out, edges


def main():
    args = sys.argv[1:]
    preview = False
    if args and args[0] == "--preview":
        preview = True
        args = args[1:]
    out_dir, specs = args[0], args[1:]
    os.makedirs(out_dir, exist_ok=True)
    for spec in specs:
        parts = spec.split(":")
        path = parts[0]
        lo, hi, min_len, keep = (list(map(float, parts[1:])) + [40, 110, 30, 1200][len(parts) - 1:])[:4]
        w, h, cnts, edges = trace(path, lo, hi, min_len, int(keep))
        per = max(1, -(-len(cnts) // GROUPS))
        groups = []
        for i in range(0, len(cnts), per):
            chunk = cnts[i : i + per]
            d = "".join(
                "M" + "L".join(f"{int(x)},{int(y)}" for x, y in ap) for _, ap in chunk
            )
            groups.append({"d": d, "len": int(max(l for l, _ in chunk)) + 1})
        stem = os.path.splitext(os.path.basename(path))[0]
        with open(os.path.join(out_dir, f"{stem}-outline.json"), "w") as f:
            json.dump({"w": w, "h": h, "groups": groups}, f, separators=(",", ":"))
        size = os.path.getsize(os.path.join(out_dir, f"{stem}-outline.json"))
        print(f"{stem}: {len(cnts)} paths in {len(groups)} groups, {size // 1024} KB")
        if preview:
            canvas = np.zeros((h, w, 3), np.uint8)
            for _, ap in cnts:
                cv2.polylines(canvas, [ap.reshape(-1, 1, 2)], False, (255, 255, 255), 1, cv2.LINE_AA)
            cv2.imwrite(os.path.join(out_dir, f"{stem}-outline.png"), canvas)


main()
