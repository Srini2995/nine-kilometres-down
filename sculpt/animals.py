"""Every sculpted animal and rock. Run one or all:

    python3 sculpt/animals.py
    python3 sculpt/animals.py barreleye squid

Animals face +x, with y up. Parts: 0 body, 1 fin, 2 tooth, 3 eye, 4 skirt, 5 ear.
"""
import sys

import numpy as np
from clay import GLASS, Model, V, ball, body, both, carve, curve, length, melt, mix, noise, rod, smooth

FIN, TOOTH, EYE, SKIRT, EAR = 1, 2, 3, 4, 5


def fan(a, b, out_a, out_b, shape, bend=0.0, across=None):
    """A fin growing from the line a-b, its rays turning from direction out_a to out_b, as long as shape(u)."""
    a, b, oa, ob = V(*a), V(*b), V(*out_a), V(*out_b)
    side = V(0, 0, 1) if across is None else V(*across)
    def at(u, v):
        U, Vv = u[..., None], v[..., None]
        d = mix(oa, ob, U)
        return mix(a, b, U) + d * Vv * shape(u)[..., None] + side * (bend * Vv**2 + 0.018 * np.sin(u * 40)[..., None] * Vv)
    return at


def both_sides(m, a, b, oa, ob, shape, nu, nv, colour, bend=0.0, part=FIN):
    for s in (1, -1):
        f = lambda q, s=s: (q[0], q[1], q[2] * s)
        m.sheet(fan(f(a), f(b), f(oa), f(ob), shape, bend * s), nu, nv, colour, part)


def barreleye():
    m = Model("barreleye")
    dome = lambda p: body(p, np.array([-0.12, 0.05, 0.35, 0.75, 1.05, 1.2]), [0.20, 0.20, 0.19, 0.12, 0.02, -0.06], [0.16, 0.34, 0.45, 0.40, 0.22, 0.03], [0.14, 0.27, 0.345, 0.325, 0.2, 0.03])
    trunk_x = np.array([-1.42, -1.1, -0.65, -0.1, 0.4, 0.8, 1.1, 1.3])
    def flesh(p):
        d = body(p, trunk_x, [0.06, 0.06, 0.05, 0.02, -0.04, -0.13, -0.22, -0.27], [0.10, 0.14, 0.30, 0.49, 0.53, 0.40, 0.21, 0.05], [0.045, 0.07, 0.17, 0.29, 0.33, 0.28, 0.16, 0.05])
        d = carve(d, ball(p, (0.55, 0.26, 0), (0.60, 0.42, 0.30)), 0.03)
        d = melt(d, rod(p, (1.0, -0.22, 0), (1.34, -0.25, 0), 0.13, 0.055), 0.08)
        d = carve(d, ball(p, (1.38, -0.275, 0), (0.10, 0.018, 0.07)), 0.015)                          # the small mouth
        z = np.abs(p[..., 2])
        q = np.stack([p[..., 0], p[..., 1], z], -1)
        d = carve(d, ball(q, (1.16, -0.085, 0.095), 0.036), 0.02)                                     # nostrils, where you would expect eyes
        a, b = p[..., 0] * 34 + p[..., 1] * 25, p[..., 0] * 34 - p[..., 1] * 25
        scales = np.maximum(0, np.cos(a) * np.cos(b)) ** 0.6 * smooth(0.5, 0.0, p[..., 0])
        return d - 0.006 * scales - 0.006 * noise(p, 7, 3)
    def skin(p, n):
        dark, belly, snout = V(0.070, 0.050, 0.040), V(0.16, 0.12, 0.10), V(0.20, 0.16, 0.13)
        c = mix(dark, belly, smooth(0.1, -0.5, p[:, 1])[:, None] * 0.8)
        c = mix(c, snout, smooth(0.85, 1.25, p[:, 0])[:, None])
        a, b = p[:, 0] * 34 + p[:, 1] * 25, p[:, 0] * 34 - p[:, 1] * 25
        silver = np.maximum(0, np.cos(a) * np.cos(b)) * smooth(0.5, 0.0, p[:, 0]) * smooth(0.35, 0.65, noise(p, 2.5))
        return c * (0.45 + 1.1 * noise(p, 4))[:, None] + silver[:, None] * V(0.07, 0.075, 0.085)
    m.clay(flesh, (-1.5, -0.7, -0.5), (1.5, 0.75, 0.5), 190, 15000, skin, gloss=0.55, soft=0.08)
    m.clay(dome, (-0.15, -0.35, -0.45), (1.35, 0.75, 0.45), 70, 2600, lambda p, n: V(0.5, 0.62, 0.66), GLASS, gloss=1.0)
    fins = V(0.15, 0.11, 0.09)
    both_sides(m, (0.30, -0.18, 0.30), (0.02, -0.30, 0.27), (0.1, 0.10, 0.95), (-0.75, -0.25, 0.60), lambda u: 0.72 * np.sin(np.pi * (0.16 + 0.72 * u)) ** 0.7, 26, 9, fins, 0.10)
    both_sides(m, (-0.30, -0.42, 0.13), (-0.52, -0.36, 0.11), (-0.1, -0.5, 0.8), (-0.8, -0.3, 0.4), lambda u: 0.55 * np.sin(np.pi * (0.2 + 0.65 * u)) ** 0.7, 22, 8, fins, -0.06)
    m.sheet(fan((-0.38, 0.44, 0), (-0.90, 0.22, 0), (-0.25, 1, 0), (-0.9, 0.55, 0), lambda u: 0.50 * (1 - 0.55 * u)), 24, 8, fins, FIN)
    m.sheet(fan((-0.85, -0.16, 0), (-1.18, -0.06, 0), (-0.3, -1, 0), (-0.9, -0.5, 0), lambda u: 0.34 * (1 - 0.5 * u)), 18, 7, fins, FIN)
    m.sheet(fan((-1.38, 0.16, 0), (-1.38, -0.04, 0), (-0.75, 0.72, 0), (-0.75, -0.62, 0), lambda u: 0.66 * (0.48 + 0.52 * np.abs(2 * u - 1) ** 1.3)), 34, 9, fins, FIN)
    m.save()
    # The eyes turn on their own, so they are a separate piece: a barrel that looks up, with a green lens on top.
    e = Model("barreleye-eye")
    def barrel(p):
        y = p[..., 1]
        r = length(p[..., [0, 2]])
        return both(np.maximum(r - (0.132 + 0.012 * np.cos(y * 24)), np.abs(y + 0.04) - 0.16), ball(p, (0, -0.02, 0), (0.18, 0.24, 0.18)), 0.03)
    lens = lambda p: ball(p, (0, 0.10, 0), (0.124, 0.105, 0.124))
    e.clay(barrel, (-0.25,) * 3, (0.25,) * 3, 44, 1100, lambda p, n: mix(V(0.03, 0.035, 0.03), V(0.30, 0.34, 0.30), smooth(0.02, 0.10, p[:, 1])[:, None]), gloss=0.6)
    e.clay(lens, (-0.25,) * 3, (0.25,) * 3, 40, 900, lambda p, n: V(0.10, 0.85, 0.28), gloss=1.0, part=EYE)
    e.save()


def angler():
    m = Model("angler")
    def flesh(p):
        q = np.stack([p[..., 0], p[..., 1], np.abs(p[..., 2])], -1)
        d = ball(p, (-0.18, -0.05, 0), (1.10, 1.0, 0.86))
        d = melt(d, rod(p, (-0.9, 0.0, 0), (-1.55, 0.05, 0), 0.38, 0.13), 0.25)
        d = melt(d, ball(p, (0.55, 0.52, 0), (0.56, 0.42, 0.60)), 0.20)                               # brow
        d = melt(d, ball(p, (0.66, -0.52, 0), (0.72, 0.46, 0.68)), 0.20)                              # jaw, tipped upwards
        d = melt(d, ball(q, (0.95, -0.22, 0.48), (0.28, 0.30, 0.20)), 0.16)
        d = carve(d, ball(p, (1.12, 0.10, 0), (0.92, 0.42, 0.66)), 0.05)                              # the mouth
        d = carve(d, ball(q, (0.52, 0.62, 0.52), (0.10, 0.10, 0.10)), 0.03)
        d = melt(d, ball(q, (0.51, 0.61, 0.50), 0.075), 0.012)                                        # a small eye
        return d - 0.060 * (noise(p, 2.3, 4, True) - 0.4) - 0.022 * noise(p, 9, 3)
    def skin(p, n):
        c = mix(V(0.030, 0.024, 0.022), V(0.085, 0.060, 0.050), noise(p, 3)[:, None])
        inside = smooth(0.06, -0.10, ball(p, (1.12, 0.10, 0), (0.86, 0.37, 0.60)))
        c = mix(c, V(0.055, 0.012, 0.014), (inside * smooth(1.2, 0.5, p[:, 0]))[:, None])
        q = np.stack([p[:, 0], p[:, 1], np.abs(p[:, 2])], -1)
        eye = smooth(0.095, 0.078, length(q - V(0.51, 0.61, 0.50)))
        return mix(c, V(0.20, 0.26, 0.30), eye[:, None])
    gloss = lambda p, n: 0.35 + 0.6 * smooth(0.095, 0.078, length(np.stack([p[:, 0], p[:, 1], np.abs(p[:, 2])], -1) - V(0.51, 0.61, 0.50)))
    m.clay(flesh, (-1.8, -1.25, -1.05), (1.7, 1.25, 1.05), 170, 17000, skin, gloss=gloss, soft=0.10)
    rng = np.random.default_rng(3)
    # Teeth like needles of glass, longest at the front, all leaning in.
    for jaw, y, lean in ((-1, -0.235, 1), (1, 0.43, -1)):
        for i in range(19 if jaw < 0 else 17):
            a = (i / (18 if jaw < 0 else 16) - 0.5) * 2.5
            front = np.cos(a * 0.62)
            x = 0.66 + (0.70 if jaw < 0 else 0.44) * np.cos(a)
            z = 0.60 * np.sin(a)
            long = (0.14 + 0.44 * rng.random() ** 1.5) * (0.55 + 0.6 * front) * (1.0 if jaw < 0 else 0.85)
            a += 0.07 * rng.normal()
            t = np.linspace(0, 1, 7)[:, None]
            base = V(x, y - 0.06 * lean - 0.03 * abs(z), z)
            path = base + t * V(0.02, lean * long, 0) + t**2 * V((-0.5 + 0.3 * rng.normal()) * long * np.cos(a), 0, (-0.5 + 0.4 * rng.normal()) * long * np.sin(a))
            m.tube(path, 0.030 * (0.6 + long) * (1 - t[:, 0]) ** 0.8 + 0.0015, 6, V(0.62, 0.66, 0.60), TOOTH, 0.95)
    fins = V(0.10, 0.08, 0.075)
    m.sheet(fan((-1.50, 0.18, 0), (-1.50, -0.10, 0), (-0.8, 0.62, 0), (-0.8, -0.62, 0), lambda u: 0.88 * (0.72 + 0.28 * np.sin(np.pi * u))), 30, 9, fins, FIN)
    m.sheet(fan((-0.62, 0.84, 0), (-1.26, 0.34, 0), (-0.35, 1, 0), (-0.95, 0.6, 0), lambda u: 0.55 * np.sin(np.pi * (0.25 + 0.6 * u))), 26, 8, fins, FIN)
    m.sheet(fan((-0.98, -0.62, 0), (-1.30, -0.26, 0), (-0.3, -1, 0), (-0.9, -0.6, 0), lambda u: 0.42 * np.sin(np.pi * (0.25 + 0.6 * u))), 18, 7, fins, FIN)
    both_sides(m, (-0.34, 0.16, 0.82), (-0.42, -0.16, 0.82), (-0.6, 0.35, 0.72), (-0.6, -0.45, 0.72), lambda u: 0.40 + 0 * u, 20, 7, fins, 0.05)
    m.save()


def snailfish():
    m = Model("snailfish")
    X = np.array([-2.35, -1.6, -0.9, -0.3, 0.3, 0.8, 1.15, 1.36, 1.46])
    def flesh(p):
        q = np.stack([p[..., 0], p[..., 1], np.abs(p[..., 2])], -1)
        d = body(p, X, [0.02, 0.02, 0.01, -0.02, -0.05, -0.05, -0.05, -0.06, -0.07], [0.02, 0.09, 0.21, 0.36, 0.50, 0.50, 0.39, 0.24, 0.05], [0.012, 0.035, 0.10, 0.24, 0.40, 0.46, 0.38, 0.22, 0.05])
        d = melt(d, ball(p, (1.10, 0.0, 0), (0.34, 0.32, 0.36)), 0.12)
        d = carve(d, ball(p, (1.46, -0.16, 0), (0.22, 0.022, 0.26)), 0.03)                            # a small, calm mouth
        d = carve(d, ball(q, (1.08, 0.16, 0.335), 0.070), 0.02)
        d = melt(d, ball(q, (1.07, 0.155, 0.315), 0.066), 0.006)
        return d - 0.012 * noise(p, 3, 3)
    def eye(p):
        return smooth(0.080, 0.062, length(np.stack([p[:, 0], p[:, 1], np.abs(p[:, 2])], -1) - V(1.07, 0.155, 0.335)))
    def skin(p, n):
        c = mix(V(0.66, 0.34, 0.31), V(0.74, 0.52, 0.49), smooth(-0.9, 1.1, p[:, 0])[:, None])
        c = mix(c, V(0.66, 0.19, 0.15), (0.6 * smooth(0.55, 0.0, length((p - V(0.45, -0.20, 0)) / V(0.62, 0.34, 0.5))))[:, None])  # its liver shows through
        c = 1.15 * c * (0.86 + 0.24 * noise(p, 6))[:, None]
        return mix(c, V(0.0, 0.0, 0.0), eye(p)[:, None])
    m.clay(flesh, (-2.5, -0.75, -0.6), (1.6, 0.65, 0.6), 200, 14000, skin, gloss=lambda p, n: 0.55 + 0.45 * eye(p), soft=0.24)
    pale = V(0.90, 0.62, 0.58)
    top = lambda u: curve(X, [0.04, 0.11, 0.22, 0.34, 0.45, 0.45, 0.34, 0.18, 0], mix(0.35, -2.33, u))
    low = lambda u: curve(X, [0.0, 0.07, 0.20, 0.38, 0.55, 0.55, 0.44, 0.3, 0.1], mix(-0.15, -2.33, u))
    def ridge(sign, x0, edge):
        def at(u, v):
            x = mix(x0, -2.33, u) - v * 0.16
            tall = 0.25 * smooth(0, 0.18, u) * (1 - 0.35 * u)
            y = sign * (edge(u) - 0.03 + v * tall)
            return np.stack([x, y, 0.03 * np.sin(u * 22) * v], -1)
        return at
    m.sheet(ridge(1, 0.35, top), 70, 6, pale, FIN)
    m.sheet(ridge(-1, -0.15, low), 60, 6, pale, FIN)
    m.sheet(fan((-2.30, 0.05, 0), (-2.30, -0.03, 0), (-1, 0.22, 0), (-1, -0.22, 0), lambda u: 0.34 * np.sin(np.pi * (0.2 + 0.6 * u))), 12, 6, pale, FIN)
    both_sides(m, (0.52, 0.08, 0.44), (0.78, -0.40, 0.30), (-0.72, 0.30, 0.66), (-0.05, -0.75, 0.55), lambda u: 0.62 * (0.55 + 0.45 * np.cos(u * np.pi * 0.8)) + 0.16 * smooth(0.75, 1, u), 34, 9, pale, 0.10)
    m.save()


def squid():
    m = Model("squid")
    def flesh(p):
        q = np.stack([p[..., 0], p[..., 1], np.abs(p[..., 2])], -1)
        d = body(p, np.array([-4.6, -4.0, -3.0, -1.8, -0.7, -0.15]), [0] * 6, [0.02, 0.16, 0.40, 0.58, 0.60, 0.50], [0.02, 0.16, 0.40, 0.58, 0.60, 0.50])
        d = carve(d, ball(p, (-0.02, 0, 0), (0.30, 0.47, 0.47)), 0.05)
        d = melt(d, body(p, np.array([-0.5, 0.1, 0.6, 1.0]), [0] * 4, [0.30, 0.38, 0.40, 0.34], [0.30, 0.38, 0.42, 0.34]), 0.06)
        d = melt(d, rod(p, (-0.1, -0.42, 0), (0.55, -0.50, 0), 0.20, 0.11), 0.10)                     # the funnel it jets from
        d = carve(d, ball(q, (0.48, 0.03, 0.44), 0.215), 0.03)
        d = melt(d, ball(q, (0.48, 0.03, 0.36), 0.225), 0.008)                                        # an eye as big as a dinner plate
        return d - 0.010 * noise(p * V(0.5, 1, 1), 5, 3)
    at = lambda p: np.stack([p[:, 0], p[:, 1], np.abs(p[:, 2])], -1)
    eye = lambda p: smooth(0.240, 0.222, length(at(p) - V(0.48, 0.03, 0.36)))
    def skin(p, n):
        c = mix(V(0.50, 0.12, 0.065), V(0.74, 0.40, 0.26), noise(p * V(0.35, 1, 1), 4)[:, None])
        c = mix(c, V(0.80, 0.66, 0.52), (0.55 * smooth(0.0, -0.6, p[:, 1]))[:, None])
        ring = length((at(p) - V(0.48, 0.03, 0.36))[:, :2])
        e = mix(V(0.008, 0.010, 0.014), V(0.62, 0.55, 0.34), (smooth(0.095, 0.115, ring) * smooth(0.2, 0.15, ring))[:, None])
        return mix(c, e, eye(p)[:, None])
    m.clay(flesh, (-4.8, -0.9, -0.9), (1.2, 0.8, 0.9), 230, 15000, skin, gloss=lambda p, n: 0.5 + 0.5 * eye(p), soft=0.12)
    fin = V(0.62, 0.24, 0.15)
    for s in (1, -1):
        m.sheet(lambda u, v, s=s: np.stack([mix(-3.15, -4.55, u) - 0.15 * v, 0.02 + 0.07 * np.sin(u * 5) * v, s * (mix(0.36, 0.03, u) + v * 0.78 * np.sin(np.pi * (0.10 + 0.86 * u)) ** 0.8)], -1), 30, 8, fin, FIN)
    m.save()


def whale():
    """Only ever seen by its echo, so this one is a cloud of points on the surface."""
    X = np.array([-8.2, -7.4, -6.0, -4.0, -1.5, 1.5, 4.5, 6.6, 7.6, 7.95])
    def flesh(p):
        q = np.stack([p[..., 0], p[..., 1], np.abs(p[..., 2])], -1)
        d = body(p, X, [0.45, 0.40, 0.25, 0.05, 0, 0, 0.10, 0.22, 0.28, 0.30], [0.16, 0.26, 0.50, 1.02, 1.62, 1.95, 1.88, 1.72, 1.40, 0.9], [0.05, 0.10, 0.28, 0.72, 1.28, 1.58, 1.36, 1.14, 0.92, 0.6], [2, 2, 2, 2, 2.1, 2.4, 3.0, 3.4, 3.4, 3.2])
        d = carve(d, rod(p, (3.2, -1.95, 0), (7.6, -1.72, 0), 0.34, 0.28), 0.08)
        d = melt(d, rod(p, (2.6, -1.72, 0), (6.9, -1.90, 0), 0.24, 0.13), 0.05)                       # the thin lower jaw
        d = melt(d, both(ball(q, (-8.55, 0.50, 0.95), (0.85, 0.11, 1.35)), -ball(q, (-9.35, 0.50, 0.25), (0.75, 1, 0.62)), 0.08), 0.18)
        d = melt(d, ball(p, (-3.1, 1.15, 0), (1.0, 0.42, 0.16)), 0.25)
        for x in (-4.1, -4.9, -5.6):
            d = melt(d, ball(p, (x, 0.72, 0), (0.42, 0.28, 0.12)), 0.18)
        d = melt(d, ball(q, (1.7, -1.55, 1.62), (0.66, 0.16, 0.62)), 0.16)
        d = melt(d, ball(q, (2.9, -0.95, 1.52), (0.14, 0.10, 0.07)), 0.05)
        wrinkle = smooth(3.5, -1.0, p[..., 0]) * 0.030 * np.sin(p[..., 0] * 9 + 2.5 * noise(p, 0.9, 2) * 6)
        return d + wrinkle
    m = Model("whale-skin")
    m.clay(flesh, (-9.8, -2.4, -2.6), (8.2, 2.4, 2.6), 250, 60000, lambda p, n: V(0.5, 0.5, 0.5))
    _, v, n, _, ao, *_, f = m.parts[0]
    rng = np.random.default_rng(11)
    tri = v[f]
    area = length(np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0]))
    # More points where the shape turns: the mouth, the eye, the wrinkles. Left and right are alike, so one side is enough.
    mid = tri.mean(1); mid[:, 2] = np.abs(mid[:, 2])
    w = area * (1 + 7 * np.clip(1 - ao[f].mean(1), 0, 1) ** 1.4 + 9 * smooth(0.42, 0.10, length(mid - V(2.9, -0.95, 1.5))) + 1.2 * smooth(0, 6, mid[:, 0]))
    pick = rng.choice(len(f), 26000, p=w / w.sum())
    a, b = rng.random((2, 26000, 1)).astype(np.float32)
    flip = a + b > 1
    a, b = np.where(flip, 1 - a, a), np.where(flip, 1 - b, b)
    c = 1 - a - b
    mixd = lambda q: q[f[pick, 0]] * c + q[f[pick, 1]] * a + q[f[pick, 2]] * b
    p, nn, o = mixd(v), mixd(n), mixd(ao[:, None])[:, 0]
    side = np.where(p[:, 2] < 0, -1, 1)[:, None]
    p, nn = p * np.concatenate([np.ones_like(p[:, :2]), side], 1), nn * np.concatenate([np.ones_like(p[:, :2]), side], 1)
    out = Model("whale")
    out.parts.append((0, p, nn, np.ones_like(p) * 0.6, o, o, np.full(len(p), 0.5), np.zeros(len(p)), np.zeros((0, 3), np.int64)))
    out.save()


def octopus():
    m = Model("octopus")
    def head(p):
        q = np.stack([p[..., 0], p[..., 1], np.abs(p[..., 2])], -1)
        d = ball(p, (-0.05, 0.50, 0), (0.64, 0.56, 0.60))
        d = melt(d, ball(p, (0, 0.02, 0), (0.60, 0.36, 0.58)), 0.30)
        d = carve(d, ball(q, (0.40, 0.26, 0.50), 0.155), 0.05)
        d = melt(d, ball(q, (0.385, 0.255, 0.455), 0.145), 0.008)
        return d - 0.010 * noise(p, 5, 2)
    at = lambda p: np.stack([p[:, 0], p[:, 1], np.abs(p[:, 2])], -1)
    eye = lambda p: smooth(0.172, 0.158, length(at(p) - V(0.385, 0.255, 0.455)))
    def skin(p, n):
        c = mix(V(0.86, 0.42, 0.30), V(0.95, 0.62, 0.47), noise(p, 3.5)[:, None])
        c = mix(c, V(0.80, 0.34, 0.28), (0.5 * smooth(0.3, 1.2, p[:, 1]))[:, None])
        return mix(c, V(0.0, 0.0, 0.0), eye(p)[:, None])
    m.clay(head, (-0.8, -0.35, -0.75), (0.8, 1.4, 0.75), 120, 7000, skin, gloss=lambda p, n: 0.45 + 0.55 * eye(p), soft=0.20)
    # The skirt: eight arms joined by skin almost to their tips. Its shape is worked out while it swims.
    m.sheet(lambda u, v: np.stack([np.cos(u * 2 * np.pi) * (0.5 + v), -v * 1.2, np.sin(u * 2 * np.pi) * (0.5 + v)], -1), 193, 30, V(0.88, 0.45, 0.33), SKIRT, 0)
    for s in (1, -1):
        m.sheet(lambda u, v, s=s: np.stack([mix(0.24, -0.34, u) * (1 + 0.45 * v) - 0.10 * v, 0.66 + 0.12 * np.sin(u * np.pi) - 0.05 * v, s * (0.42 + 1.12 * v * np.sin(np.pi * (0.14 + 0.72 * u)) ** 0.55)], -1), 22, 16, V(0.92, 0.50, 0.38), EAR, 0)
    m.save()


def sardine():
    m = Model("sardine")
    X = np.array([-0.5, -0.38, -0.15, 0.15, 0.38, 0.5])
    f = lambda p: body(p, X, [0] * 6, [0.018, 0.030, 0.085, 0.105, 0.070, 0.012], [0.006, 0.014, 0.040, 0.050, 0.038, 0.010])
    def skin(p, n):
        y = p[:, 1]
        c = mix(V(0.72, 0.78, 0.82), V(0.035, 0.10, 0.16), smooth(0.015, 0.045, y)[:, None])
        eye = smooth(0.017, 0.012, length(p[:, :2] - V(0.40, 0.012)))
        return mix(c, V(0.01, 0.01, 0.01), eye[:, None])
    m.clay(f, (-0.55, -0.14, -0.08), (0.55, 0.14, 0.08), 60, 110, skin, gloss=0.9)
    m.sheet(fan((-0.48, 0.016, 0), (-0.48, -0.016, 0), (-0.8, 0.62, 0), (-0.8, -0.62, 0), lambda u: 0.17 * (0.35 + 0.65 * np.abs(2 * u - 1))), 7, 2, V(0.16, 0.22, 0.26), FIN, 0)
    m.sheet(fan((0.02, 0.10, 0), (-0.10, 0.09, 0), (-0.3, 1, 0), (-0.8, 0.6, 0), lambda u: 0.08 * (1 - 0.5 * u)), 4, 2, V(0.16, 0.22, 0.26), FIN, 0)
    m.save()


def rocks():
    """The last ledge where anything grows by sunlight, a black smoker, and a boulder to scatter."""
    m = Model("ledge")
    def wall(p):
        d = body(p, np.array([-4.2, -2.5, 0, 2.5, 4.2]), [-0.5, -0.2, 0, -0.3, -0.7], [0.5, 1.15, 1.45, 1.2, 0.4], [0.6, 1.3, 1.6, 1.3, 0.5], 2.6)
        for i, (x, y, z, r) in enumerate([(-2.6, 0.7, 0.8, 0.7), (-1.0, 1.0, 1.0, 0.85), (0.9, 0.9, 1.15, 0.8), (2.4, 0.4, 0.9, 0.75), (0.1, -0.6, 1.5, 0.8), (-1.9, -0.7, 1.2, 0.7), (1.9, -0.8, 1.2, 0.7)]):
            d = melt(d, ball(p, (x, y, z), (r, r * 0.7, r * 0.8)), 0.3)
        return d - 0.42 * (noise(p, 0.9, 5, True) - 0.5) - 0.05 * noise(p, 7, 3)
    def crust(p, n):
        rock = mix(V(0.07, 0.065, 0.06), V(0.20, 0.18, 0.16), noise(p, 4)[:, None])
        patch = smooth(0.46, 0.56, noise(p + V(5, 1, 3), 1.5, 5)) * smooth(-0.5, 0.2, n[:, 1] + 0.7 * n[:, 2])
        edge = smooth(0.42, 0.50, noise(p + V(5, 1, 3), 1.5, 5)) - smooth(0.50, 0.58, noise(p + V(5, 1, 3), 1.5, 5))
        alga = mix(V(0.55, 0.035, 0.085), V(0.86, 0.20, 0.26), noise(p, 6, 3)[:, None]) + np.clip(edge, 0, 1)[:, None] * V(0.3, 0.16, 0.18)
        return mix(rock, alga, patch[:, None])
    m.clay(wall, (-4.8, -2.4, -2.2), (4.8, 2.6, 2.9), 190, 24000, crust, gloss=0.25, soft=0.05)
    m.save()
    c = Model("smoker")
    def chimney(p):
        q = p.copy()
        y = p[..., 1]
        q[..., 0] += 0.14 * np.sin(y * 1.1 + 0.5)
        r = length(q[..., [0, 2]])
        d = r - curve(np.array([-3.0, -2.2, -1.0, 0.4, 1.6, 2.3]), [1.9, 1.15, 0.72, 0.56, 0.44, 0.34], y)
        d = np.maximum(d * 0.8, y - 2.3)
        for x, z, top, w in [(0.85, 0.3, 0.5, 0.26), (-0.75, 0.35, -0.3, 0.28), (0.3, -0.8, 1.0, 0.24), (-0.35, 0.75, 0.2, 0.2)]:
            d = melt(d, rod(p, (x * 0.8, -2.5, z), (x, top, z), w * 1.6, w * 0.8), 0.22)
        d = carve(d, rod(p, (0.05, 1.4, 0), (-0.10, 2.6, 0), 0.17), 0.05)
        return d - 0.30 * (noise(p * V(1, 0.6, 1), 1.7, 5, True) - 0.5) - 0.04 * noise(p, 8, 3)
    def mineral(p, n):
        k = mix(V(0.045, 0.042, 0.045), V(0.15, 0.13, 0.12), noise(p, 4)[:, None])
        k = mix(k, V(0.58, 0.25, 0.07), (0.75 * smooth(0.52, 0.66, noise(p + V(3, 0, 0), 1.4, 4)))[:, None])
        k = mix(k, V(0.78, 0.74, 0.62), (0.8 * smooth(0.58, 0.70, noise(p + V(0, 7, 0), 1.9, 4)))[:, None])
        return k
    c.clay(chimney, (-2.6, -3.0, -2.6), (2.6, 2.7, 2.6), 170, 20000, mineral, gloss=0.3, soft=0.03)
    c.save()
    b = Model("boulder")
    b.clay(lambda p: ball(p, (0, 0, 0), (0.9, 0.62, 0.8)) - 0.34 * (noise(p, 1.5, 4, True) - 0.5), (-1.2, -1, -1.2), (1.2, 1, 1.2), 60, 1500, lambda p, n: mix(V(0.10, 0.095, 0.09), V(0.24, 0.22, 0.20), noise(p, 4)[:, None]), gloss=0.2, soft=0.03)
    b.save()


if __name__ == "__main__":
    every = dict(barreleye=barreleye, angler=angler, snailfish=snailfish, squid=squid, whale=whale, octopus=octopus, sardine=sardine, rocks=rocks)
    for name in sys.argv[1:] or every:
        every[name]()
