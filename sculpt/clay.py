"""Sculpting in code. Shapes are distance fields, so they can be melted together like clay; the result is turned into triangles.

Each vertex also gets how open it is to the light around it, and how thin the flesh is there, so that light can shine through.
"""
import gzip
import struct

import numpy as np
from fast_simplification import simplify
from scipy.ndimage import map_coordinates
from skimage.measure import marching_cubes

V = lambda *a: np.array(a, np.float32)
length = lambda p: np.sqrt((p * p).sum(-1))
mix = lambda a, b, t: a + (b - a) * t
def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def ball(p, c, r):
    """An ellipsoid."""
    r = np.broadcast_to(np.asarray(r, np.float32), (3,))
    q = (p - V(*c)) / r
    k0 = length(q)
    return k0 * (k0 - 1) / np.maximum(length(q / r), 1e-6)


def rod(p, a, b, ra, rb=None):
    """A capsule, thicker at one end if asked."""
    a, b = V(*a), V(*b)
    rb = ra if rb is None else rb
    ab = b - a
    t = np.clip(((p - a) @ ab) / (ab @ ab), 0, 1)
    return length(p - a - t[..., None] * ab) - (ra + (rb - ra) * t)


def body(p, x, mid, high, wide, square=2.0):
    """A long body along x, given its middle line, half height and half width at a few stations."""
    X = p[..., 0]
    c = [curve(x, v, X) for v in (mid, high, wide)]
    n = curve(x, square, X) if np.ndim(square) else square
    h, w = np.maximum(c[1], 1e-3), np.maximum(c[2], 1e-3)
    q = (np.abs((p[..., 1] - c[0]) / h) ** n + np.abs(p[..., 2] / w) ** n) ** (1 / n)
    side = (q - 1) * np.minimum(h, w)
    ends = np.maximum(x[0] - X, X - x[-1])
    return np.maximum(side, ends * 0.8)


def curve(x, y, at):
    """A smooth curve through points that never overshoots them."""
    from scipy.interpolate import PchipInterpolator
    return PchipInterpolator(x, y, extrapolate=False)(np.clip(at, x[0], x[-1])).astype(np.float32)


def melt(a, b, k):
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    return b + (a - b) * h - k * h * (1 - h)


carve = lambda a, b, k: -melt(-a, b, k)
both = lambda a, b, k: -melt(-a, -b, k)

_rng = np.random.default_rng(7)
_grain = _rng.random((32, 32, 32)).astype(np.float32)
def noise(p, f=1.0, octaves=4, ridge=False):
    """Cloudy noise from 0 to 1, or creases if ridged."""
    s, a, total = 0.0, 0.5, 0.0
    q = np.asarray(p, np.float32) * f
    for _ in range(octaves):
        n = map_coordinates(_grain, [q[..., i] % 32 for i in range(3)], order=1, mode="grid-wrap")
        s = s + a * (1 - np.abs(2 * n - 1) if ridge else n)
        total += a
        a *= 0.5
        q = q * 2.03 + 11.7
    return s / total


SOLID, SHEET, GLASS = 0, 1, 2


class Model:
    def __init__(self, name):
        self.name, self.parts = name, []

    def clay(self, field, low, high, cells, triangles, colour, layer=SOLID, part=0, gloss=0.3, soft=0.12):
        """Turns a distance field into a mesh. `colour(p, n)` paints it. `soft` is how deep light reaches into it."""
        low, high = V(*low), V(*high)
        step = (high - low).max() / cells
        axes = [np.arange(low[i], high[i] + step, step, np.float32) for i in range(3)]
        shape = [len(a) for a in axes]
        vol = np.empty(shape, np.float32)
        for i, x in enumerate(axes[0]):
            y, z = np.meshgrid(axes[1], axes[2], indexing="ij")
            vol[i] = field(np.stack([np.full_like(y, x), y, z], -1))
        v, f, _, _ = marching_cubes(vol, 0.0, spacing=(step,) * 3)
        v = v.astype(np.float32) + low
        if len(f) > triangles:
            v, f = simplify(v, f.astype(np.int32), target_reduction=1 - triangles / len(f), agg=4)
            v = v.astype(np.float32)
        e = step * 0.6
        def slope(q):
            g = np.stack([field(q + V(*(e if i == k else 0 for i in range(3)))) - field(q - V(*(e if i == k else 0 for i in range(3)))) for k in range(3)], -1)
            return g / np.maximum(length(g), 1e-9)[..., None]
        for _ in range(2):  # pull the corners back onto the true surface
            n = slope(v)
            v = v - n * np.clip(field(v), -step, step)[..., None] * 0.9
        n = slope(v)
        open_, thin = 0.0, 0.0
        size = float((high - low).max())
        for i in range(1, 6):
            d = size * 0.022 * i
            open_ = open_ + np.clip(d - field(v + n * d), 0, None) / 2**i / (size * 0.022)
            thin = thin + np.clip(field(v - n * (soft * i / 2)) + soft * i / 2, 0, None) / (soft * i / 2) / 5
        ao = np.clip(1 - 0.62 * open_, 0, 1)
        col = np.broadcast_to(np.asarray(colour(v, n), np.float32), v.shape)
        g = gloss(v, n) if callable(gloss) else np.full(len(v), gloss)
        k = part(v) if callable(part) else np.full(len(v), part)
        self.parts.append((layer, v, n, col, ao, np.clip(thin, 0, 1), g, k, f))
        return self

    def sheet(self, at, nu, nv, colour, part=0, layer=SHEET):
        """A thin fin. `at(u, v)` gives a point; u runs across the rays and v out along them, both 0 to 1."""
        u, v = np.meshgrid(np.linspace(0, 1, nu), np.linspace(0, 1, nv), indexing="ij")
        p = at(u, v).astype(np.float32)
        n = np.cross(np.gradient(p, axis=0), np.gradient(p, axis=1))
        n = n / np.maximum(length(n), 1e-9)[..., None]
        i = np.arange(nu * nv).reshape(nu, nv)
        q = np.stack([i[:-1, :-1], i[1:, :-1], i[1:, 1:], i[:-1, 1:]], -1).reshape(-1, 4)
        f = np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]])
        c = np.broadcast_to(np.asarray(colour(u, v) if callable(colour) else colour, np.float32), p.shape)
        self.parts.append((layer, p.reshape(-1, 3), n.reshape(-1, 3), c.reshape(-1, 3), u.ravel(), v.ravel(), np.full(nu * nv, 0.3), np.full(nu * nv, part), f))
        return self

    def tube(self, path, radius, sides, colour, part=0, gloss=0.5, layer=SOLID):
        """A tube along a list of points, for teeth and spines."""
        path, radius = np.asarray(path, np.float32), np.asarray(radius, np.float32)
        t = np.gradient(path, axis=0)
        t /= np.maximum(length(t), 1e-9)[:, None]
        a = np.cross(t, V(0.3, 0.1, 0.95))
        a /= length(a)[:, None]
        b = np.cross(t, a)
        w = np.linspace(0, 2 * np.pi, sides, endpoint=False)
        ring = a[:, None] * np.cos(w)[None, :, None] + b[:, None] * np.sin(w)[None, :, None]
        p = path[:, None] + ring * radius[:, None, None]
        m = len(path)
        i = np.arange(m * sides).reshape(m, sides)
        j = np.roll(i, -1, 1)
        q = np.stack([i[:-1], j[:-1], j[1:], i[1:]], -1).reshape(-1, 4)
        f = np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]])
        N = m * sides
        self.parts.append((layer, p.reshape(-1, 3), ring.reshape(-1, 3), np.broadcast_to(np.asarray(colour, np.float32), (N, 3)), np.full(N, 0.9), np.full(N, 0.8), np.full(N, gloss), np.full(N, part), f))
        return self

    def save(self, folder="public/models"):
        """Packs everything into 16 bytes a vertex, then gzip."""
        self.parts.sort(key=lambda p: p[0])
        v = np.concatenate([p[1] for p in self.parts])
        low, high = v.min(0), v.max(0)
        off, idx, groups = 0, [], [0, 0, 0]
        rows = []
        u8 = lambda x: np.clip(np.round(np.asarray(x) * 255), 0, 255).astype(np.uint8)
        for layer, p, n, c, ao, thin, g, k, f in self.parts:
            r = np.zeros(len(p), dtype=[("p", "<u2", 3), ("part", "u1"), ("gloss", "u1"), ("n", "i1", 3), ("ao", "u1"), ("c", "u1", 3), ("thin", "u1")])
            r["p"] = np.round((p - low) / np.maximum(high - low, 1e-9) * 65535)
            r["n"] = np.round(np.clip(n, -1, 1) * 127)
            r["c"] = u8(np.sqrt(np.clip(c, 0, 1)))
            r["ao"], r["thin"], r["gloss"], r["part"] = u8(ao), u8(thin), u8(g), k.astype(np.uint8)
            rows.append(r)
            idx.append(f.astype(np.uint32) + off)
            groups[layer] += f.size
            off += len(p)
        idx = np.concatenate([i.ravel() for i in idx])
        wide = off > 65535
        data = struct.pack("<5I6f", off, *groups, int(wide), *low, *high) + np.concatenate(rows).tobytes() + idx.astype(np.uint32 if wide else np.uint16).tobytes()
        packed = gzip.compress(data, 9, mtime=0)
        open(f"{folder}/{self.name}.bin", "wb").write(packed)
        print(f"{self.name}: {off} points, {len(idx) // 3} triangles, {len(packed) / 1024:.0f} KB", flush=True)
