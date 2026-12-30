"""The Comet Rodeo machine, part by part, as a real one is put together."""
from kit import *
def build(T, plain=False):
    J = T['lamps']; T = T['T']; CX = 253; mx = lambda x: 2 * CX - x
    # ---------- materials
    M = lambda *a, **k: mat(*a, **k)
    M('field', image='fieldWood', rough=.22, coat=1, kind='field'); M('steel', '#b9b7b2', .24, 1); M('brushed', '#a9a8a4', .38, 1); M('chrome', '#d5d6d8', .09, 1); M('brass', '#b58a4a', .35, 1); M('gold', '#c9a04c', .28, 1)
    M('rubber', '#cfc6b4', .75); M('redRubber', '#8e1712', .62); M('black', '#0a090a', .5); M('blackWood', '#15101a', .55); M('maple', image='maple', rough=.38, coat=.4); M('walnut', image='walnut', rough=.42)
    M('white', '#e6dcc6', .35, thin=.25); M('cream', '#eadfc4', .28); M('redPost', '#c01d16', .16, thin=.5); M('amberPost', '#e8941c', .16, thin=.5); M('red', '#b81f18', .25); M('yellow', '#e9ae22', .28); M('teal', '#1f8f92', .28)
    M('plastics', image='plastics', rough=.14, thin=.42, coat=.6); M('edge', '#efe6d0', .12, thin=.6); M('bulb', '#fff1da', .05, glass=.95); M('hole', '#030203', .9)
    M('clearBlue', '#23b4c6', .06, glass=.9, kind='tint'); M('clearOrange', '#ff7f1e', .06, glass=.9, kind='tint'); M('clearRed', '#e0261c', .08, glass=.8, kind='tint')
    M('apron', image='apron', rough=.36); M('spinner', image='spinner', rough=.3); M('cactus', '#2c7d54', .5); M('sky', '#7fd6cf', .2)
    for i in range(3): M(f'cap{i}', image=f'cap{i}', rough=.2, thin=.4, coat=.6); M(f'bull{i}', image=f'bull{i}', rough=.3)
    for i in range(5): M(f'drop{i}', image=f'drop{i}', rough=.28)
    M('capSide0', '#d4281d', .16, thin=.5); M('capSide1', '#edb021', .16, thin=.5); M('capSide2', '#2fb0ae', .16, thin=.5)
    # ---------- the board, with real holes in it
    n = 36; hx, hy = T['saucer']['x'], T['saucer']['y']; bm = bmesh.new(); xs = [0, 60, 120, 180, 240, 300, 360, hx - 24, hx + 24, 540]; ys = [0, 90, 180, 270, hy - 24, hy + 24] + list(range(430, 1081, 65)) + [1082]
    uvf = lambda v, n: (v.x / 540, 1 - v.y / 1080); vs, fs, ix = [], [], {}
    def vert(x, y, h=0): k = (round(x, 3), round(y, 3), h); ix.setdefault(k, len(ix)); (len(vs) < len(ix)) and vs.append(P(x, y, h)); return ix[k]
    for i in range(len(xs) - 1):
        for j in range(len(ys) - 1):
            if xs[i] == hx - 24 and ys[j] == hy - 24:
                ring = [vert(hx + 19 * math.cos(a / n * 6.2832), hy + 19 * math.sin(a / n * 6.2832)) for a in range(n)]
                sq = [vert(hx + 24 * max(-1, min(1, 1.4142 * math.cos(a / n * 6.2832))), hy + 24 * max(-1, min(1, 1.4142 * math.sin(a / n * 6.2832)))) for a in range(n)]
                for a in range(n): fs.append((ring[a], ring[(a + 1) % n], sq[(a + 1) % n], sq[a]))
            else: fs.append((vert(xs[i], ys[j]), vert(xs[i + 1], ys[j]), vert(xs[i + 1], ys[j + 1]), vert(xs[i], ys[j + 1])))
    bm.free(); f = mesh(vs, fs, 'field', uv=uvf, part='field', name='field')
    if f.data.polygons[0].normal.z < 0: f.data.flip_normals()
    lathe([(19, 0), (17.5, -8), (12, -13), (0, -14)], (hx, hy, 0), 'steel', 32); lathe([(18.6, .1), (18.6, 1), (22, 1), (22.4, .1)], (hx, hy, 0), 'steel', 40)
    box(270, 1083, -14, 540, 3, 14, 'maple')

    # ---------- the frame round the playfield
    arch = [tuple(p) for p in T['arch']]; inner = [(14, 1084)] + arch + [(536, 1084)]
    strip([(12.6, 1084)] + [tuple(p) for p in offset(arch, 0)] + [(537.4, 1084)], 1.2, 0, 31, 'brushed', bevel=.2)
    k = len(inner) // 2; prism([(-14, 1084), (-14, -40), (270, -40)] + inner[:k + 1][::-1], 0, 30, 'blackWood'); prism([(554, 1084), (554, -40), (270, -40)] + inner[k:], 0, 30, 'blackWood')
    for x, s in ((-.5, 1), (540.5, -1)): box(x, 690, 30, 24, 790, 9, 'maple', bevel=2, uv=lambda v, n: ((v.x + v.z) / 90, v.y / 420))   # hardwood rails
    for x in (0, 540):
        for y in (340, 560, 780, 1000): screw(x, y, 39, 3)

    # ---------- steel ball guides, folded and screwed down
    for p in [T['orbit'], T['guideL'], T['guideR'], T['saucerCup'], T['saucerSide']]: strip(p, 2.2, 0, 25, 'brushed')
    strip([(495, 303), (495, 1080)], 3.4, 0, 27, 'maple' if False else 'brushed')
    for p, q in (((58, 850), 1), ((mx(58), 850), -1), ((66, 300), 1), ((66, 220), 1)): box(p[0] + 5 * q, p[1], 0, 9, 9, .9, 'brushed'); screw(p[0] + 6 * q, p[1], .8, 2.6)
    for g in (T['gateLeft'], T['gateRight']):
        a, b = g['a'], g['b']; tube([(*a, 26), (*b, 26)], 1.1, 'steel'); d = (b[0] - a[0], b[1] - a[1]); tube([(a[0] + d[0] * .1, a[1] + d[1] * .1, 26), (a[0] + d[0] * .12, a[1] + d[1] * .12, 9), (a[0] + d[0] * .88, a[1] + d[1] * .88, 9), (a[0] + d[0] * .9, a[1] + d[1] * .9, 26)], .9, 'steel'); [lathe([(2.2, 0), (2.2, 28), (0, 29)], (*q, 0), 'steel', 10) for q in (a, b)]

    # ---------- top lanes
    for x in T['dividers']:
        prism([(x + 3.4 * math.cos(a), (108 if a > 3.1 else 150) + 3.4 * math.sin(a)) for a in [i / 10 * 3.1416 for i in range(11)] + [3.1416 + i / 10 * 3.1416 for i in range(11)]], 0, 21, 'redPost', bevel=1); screw(x, 113, 20.6, 2.4); screw(x, 145, 20.6, 2.4)
    for x in (172, 216, 260, 304, 348): bulb(x, 86, 12, .7)
    for l in T['lanes'] + [dict(x=x, y=815) for x in (36, 82, 424, 470)]: tube([(l['x'], l['y'] - 12, -3), (l['x'], l['y'] - 8, 2.2), (l['x'], l['y'], 3.6), (l['x'], l['y'] + 8, 2.2), (l['x'], l['y'] + 12, -3)], .95, 'chrome')

    # ---------- the drop target bank: posts, rubber, and a printed plastic with lamps under it
    B = [tuple(p) for p in T['bankBlock']]
    topuv = lambda v, n: (v.x / 540, 1 - v.y / 900)
    def plastic(pts, h, grow=3, screws=()):
        g = offset(pts, grow, True); area = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(pts, pts[1:] + pts[:1])); g = g if area < 0 else offset(pts, -grow, True)
        prism(g, h, h + 1.6, 'plastics', bevel=.3, uv=topuv); tube([(x, y, h + .8) for x, y in g], .85, 'edge', 6, closed=True)
        for x, y in screws: nut(x, y, h + 1.6, 3.6)
    bp = [(72, 340), (150, 367), (214, 389), (276, 410), (232, 416), (80, 432)]
    for x, y in bp: post(x, y, 'amberPost', 33, 5.4, top=False)
    strip(B, 1.6, 0, 24, 'brushed') if False else rubber([(70, 337), (277, 411), (240, 418)], 6, 3, 14); rubber([(224, 402), (90, 436)], 4, 2.6, 24, m='redRubber') if False else None
    strip([(64, 330), (64, 420), (90, 443)], 2, 0, 25, 'brushed'); strip([(222, 398), (235, 424), (285, 424)], 2, 0, 25, 'brushed')
    plastic(B, 33, 2, bp); [bulb(x, y, 13, 1.0) for x, y in ((98, 372), (128, 400), (160, 392), (198, 402), (250, 412))]
    # ---------- the lasso corner
    A1 = [(495, 303), (438, 337), (434, 341), (474, 340), (482, 372), (495, 376)]; A2 = [(480, 388), (492, 402), (467, 446), (494, 536), (495, 388)]
    for poly, ps in ((A1, [(488, 314), (446, 338), (488, 366)]), (A2, [(488, 398), (474, 444), (491, 520)])):
        for x, y in ps: post(x, y, 'redPost', 33, 4.6, top=False)
        plastic(poly, 33, 1.5, ps)
    for x, y in ((478, 326), (486, 350), (485, 425), (484, 470)): bulb(x, y, 12, .8)
    # ---------- slings
    for i, S in enumerate((T['slingL'], T['slingR'])):
        S = [tuple(p) for p in S]; [post(x, y, 'redPost', 33, 5.6, top=False) for x, y in S]; plastic(S, 33, 7, S); a, b, c = S
        rubber([a, b, c], 4.4, 2.9, 13.5); gx, gy = sum(p[0] for p in S) / 3, sum(p[1] for p in S) / 3
        for t in (.36, .66): bulb(a[0] * (1 - t) + b[0] * t * .5 + c[0] * t * .5, a[1] * (1 - t) + b[1] * t * .5 + c[1] * t * .5, 12, 1.5)
        s = -1 if i else 1; d = (c[0] - a[0], c[1] - a[1]); L = math.hypot(*d); nx, ny = s * d[1] / L, -s * d[0] / L
        tube([(a[0] + nx * 7.4, a[1] + ny * 7.4, 13.5), (c[0] + nx * 7.4, c[1] + ny * 7.4, 13.5)], 3.05, 'rubber', move=f'sling{i}', name='sling'); mxp = ((a[0] + c[0]) / 2, (a[1] + c[1]) / 2); box(mxp[0] + nx * 2, mxp[1] + ny * 2, 8, 12, 4, 11, 'red', rot=math.atan2(d[1], d[0]), move=f'sling{i}')
    for x in (58, mx(58)): post(x, 768, 'amberPost', 26, 5.2); bulb(x + (10 if x < 253 else -10), 744, 13, .8)
    # posts that keep the outlanes narrow
    for x, y in ((20, 700), (mx(20), 700), (20, 548), (20, 624)): post(x, y, 'amberPost', 26, 5); rubber([(x, y)], 5, 2.6, 13)

    # ---------- pop bumpers
    for i, b in enumerate(T['bumpers']):
        at = (b['x'], b['y'], 0); lathe([(31, 0), (31.5, 2), (30, 4), (21, 5), (20, 6)], at, 'white', 40); lathe([(19, 5), (19.6, 14), (19, 33)], at, 'white', 32)
        lathe([(31.5, 7), (31.5, 8), (22, 11.5), (22, 10.5)], at, 'cream', 40, name='skirt'); lathe([(29.6, 24), (29.6, 26.4), (32, 26.4), (32, 24)], at, 'chrome', 48, move=f'ring{i}'); [lathe([(1.5, 8), (1.5, 24)], (at[0] + 26 * math.cos(a), at[1] + 26 * math.sin(a), 0), 'chrome', 8, move=f'ring{i}') for a in (.6, 3.74)]
        lathe([(35, 34), (35.6, 36), (35, 40), (33, 42.6), (31.5, 43)], at, f'capSide{i}', 48, move=f'cap{i}'); lathe([(31.5, 43), (30, 44.6), (16, 46.4), (0, 47)], at, f'cap{i}', 48, uv=lambda v, n, b=b: (.5 + (v.x - b['x']) / 64, .5 - (v.y - b['y']) / 64), move=f'cap{i}', name='captop')
        for a in (.9, 4.04): screw(at[0] + 24 * math.cos(a), at[1] + 24 * math.sin(a), 45, 2.4, move=f'cap{i}')
        for a in (0, 2.1, 4.2): bulb(at[0] + 9 * math.cos(a), at[1] + 9 * math.sin(a), 24, .7, seen=False)

    # ---------- targets
    def target(d, w, m, back, name, h=26, t=3.2):
        a = math.atan2(d['nx'], d['ny']); c, s = math.cos(a), math.sin(a); q = lambda X, up, z: P(d['x'] + d['nx'] * 4 + X * c + z * s, d['y'] + d['ny'] * 4 - X * s + z * c, up); v = [q(X, u, z) for z in (0, -t) for X, u in ((-w / 2, -2), (w / 2, -2), (w / 2, h), (-w / 2, h))]
        mesh(v, [(0, 1, 2, 3), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], 'cream', bevel=1, move=name); v = [q(X, u, .15) for X, u in ((-w / 2 + 1.6, 2), (w / 2 - 1.6, 2), (w / 2 - 1.6, h - 1.6), (-w / 2 + 1.6, h - 1.6))]
        o = mesh(v, [(0, 1, 2, 3)], m, move=name); L = o.data.uv_layers['uv'].data; order = {tuple(round(z, 4) for z in v[i]): ((0, 0), (1, 0), (1, 1), (0, 1))[i] for i in range(4)}
        for li, l in enumerate(o.data.loops): L[li].uv = order[tuple(round(z, 4) for z in o.data.vertices[l.vertex_index].co)]
        n = Vector((d['nx'], -d['ny'], 0)); (o.data.polygons[0].normal.dot(n) < 0) and o.data.flip_normals()
        if back: v = [q(X, u, z) for z in (-6, -9) for X, u in ((-w / 2, 0), (w / 2, 0), (w / 2, h - 6), (-w / 2, h - 6))]; mesh(v, [(0, 1, 2, 3), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], 'brushed')
    for i, d in enumerate(T['dropFaces']): target(d, d['w'] - 1.6, f'drop{i}', True, f'drop{i}')
    for i, d in enumerate(T['standFaces']): target(d, 26, f'bull{i}', True, f'stand{i}')
    target(dict(x=14, y=586, nx=1, ny=0), 54, 'bull0', True, 'stand3')

    # ---------- spinner
    y = T['spinner']['y']; box(39, y, 9, 42, 1, 28, 'spinner', bevel=0, move='spinner', uv=lambda v, n: ((v.x - 18) / 42, (v.z - 9) / 28)); tube([(13, y, 24), (65, y, 24)], 1.1, 'steel')

    # ---------- flippers: moulded bat, red rubber, screwed cap
    F = T['flipper']
    for i in (0, 1):
        cx, s = (F['xr'], -1) if i else (F['xl'], 1); a0 = F['rest'] if not i else math.pi - F['rest']; ca, sa = math.cos(a0), math.sin(a0); R1, R2, L = F['r1'], F['r2'], F['len']; off = math.asin((R1 - R2) / L)
        def bat(g): return [(cx + x * ca - y * sa, F['y'] + x * sa + y * ca) for x, y in [((R1 + g) * math.cos(t), (R1 + g) * math.sin(t)) for t in [math.pi / 2 - off + j / 14 * (math.pi + 2 * off) for j in range(15)]] + [(L + (R2 + g) * math.cos(t), (R2 + g) * math.sin(t)) for t in [-math.pi / 2 + off + j / 12 * (math.pi - 2 * off) for j in range(13)]]]
        n = f'flipper{i}'; prism(bat(-2.6), 5, 27, 'cream', bevel=1.4, move=n); prism(bat(0), 9, 20.5, 'redRubber', bevel=1.6, move=n); prism(bat(-4.6), 27, 28.2, 'cream', bevel=.8, move=n); lathe([(6.4, 28), (6.4, 30.4), (5.4, 31.2), (0, 31.2)], (cx, F['y'], 0), 'red', 24, move=n); screw(cx, F['y'], 30.8, 3, move=n); lathe([(8, 0), (8, 5)], (cx, F['y'], 0), 'steel', 20)

    # ---------- wire rails and the ramps that feed them
    def rail(L):
        p = L['pts']
        def on(d):
            for a, b in zip(p, p[1:]):
                if b[3] >= d: t = (d - a[3]) / max(1e-6, b[3] - a[3]); l = math.hypot(b[0] - a[0], b[1] - a[1]) or 1; return [a[j] + (b[j] - a[j]) * t for j in range(3)] + [(b[0] - a[0]) / l, (b[1] - a[1]) / l]
            a, b = p[-2:]; l = math.hypot(b[0] - a[0], b[1] - a[1]) or 1; return [*b[:3], (b[0] - a[0]) / l, (b[1] - a[1]) / l]
        return on
    def along(L, side, up, d0, d1, r, m='chrome', step=9): on = rail(L); n = max(4, int((d1 - d0) / step)); return tube([(q[0] - q[4] * side, q[1] + q[3] * side, q[2] + up) for q in (on(d0 + (d1 - d0) * i / n) for i in range(n + 1))], r, m, 8)
    for name, tint in (('canyon', 'clearOrange'), ('comet', 'clearBlue'), ('lasso', None)):
        L = T['rails'][name]; on = rail(L); start = 0
        if tint:
            end = next(q[3] for q in L['pts'] if q[3] > L['crest'] - 60); start = end - 14; vs, fs = [], []; N = 40
            for i in range(N + 1):
                q = on(max(.1, end * i / N)); k = 22 + 3 * max(0, 1 - end * i / N / 60); wall = 19
                for s, u in ((-k, wall), (-k, 3), (3 - k, .8), (k - 3, .8), (k, 3), (k, wall)): vs.append(P(q[0] - q[4] * s, q[1] + q[3] * s, q[2] + u))
                if i: fs += [((i - 1) * 6 + j, (i - 1) * 6 + j + 1, i * 6 + j + 1, i * 6 + j) for j in range(5)]
            mesh(vs, fs, tint, smooth=60, part='none', name='ramp', move='ramp_' + name); [along(L, s, 19, 0, end, 1.0, 'edge') for s in (-22.4, 22.4)]
            q = on(0); a, b = P(q[0] - 23, L['mouth'] + 8, .3), P(q[0] + 23, L['mouth'] + 8, .3); q2 = on(22); mesh([a, b, P(q2[0] + 22, q2[1], q2[2] + 1.3), P(q2[0] - 22, q2[1], q2[2] + 1.3)], [(0, 1, 2, 3)], 'brushed'); [screw(q[0] + x, L['mouth'] - 2, 1.4, 2.4) for x in (-17, 17)]
            for d in (end * .45, end * .8): q = on(d); [lathe([(2.6, 0), (2.6, q[2] + 2)], (q[0] - q[4] * x, q[1] + q[3] * x, 0), 'steel', 10) for x in (-26, 26)]; tube([(q[0] - q[4] * x, q[1] + q[3] * x, q[2] - 1) for x in (-26, 26)], 1.2, 'steel')
        else: start = 6
        for s, u in ((-9, .6), (9, .6), (-15.5, 15), (15.5, 15)): along(L, s, u, start, L['len'], 1.35)
        d = start + 18
        while d < L['len'] - 6:
            q = on(d); tube([(q[0] - q[4] * 17 * math.cos(a), q[1] + q[3] * 17 * math.cos(a), q[2] + 14 - 17 * math.sin(a)) for a in [j / 12 * 3.1416 for j in range(13)]], 1.25, 'chrome', 6); d += 54
        if tint:
            for y in (380, 500, 620, 706):
                p = min((q for q in L['pts'] if q[3] > L['crest']), key=lambda q: abs(q[1] - y)); s = 1 if p[0] > 253 else -1; x = 488 if s > 0 else 18; lathe([(2.4, 0), (2.4, p[2] - 3), (3.4, p[2] - 3), (3.4, p[2] - 1), (0, p[2] - .5)], (x, y, 0), 'steel', 10); tube([(x, y, p[2] - 3), (p[0], y, p[2] - 3)], 1.3, 'steel')
    # two flashers under ribbed domes
    M('dome', '#ff4a1c', .1, glass=.9, kind='tint')
    for x, y in ((118, 358), (487, 352)): lathe([(12, 35), (12, 38), (10.5, 38.5), (10, 45), (7.4, 50), (3, 52.4), (0, 52.8)], (x, y, 0), 'dome', 32, star=.05, part='none', move='dome'); lathe([(13.4, 34.6), (13.4, 36.4), (12, 36.6)], (x, y, 0), 'chrome', 32); lamp('POINT', (x, y, 58), 26, (1, 1, 1), 'f0', .1, space='T')
    for b in T['bumpers']: lamp('POINT', (b['x'], b['y'], 62), 7, (1, 1, 1), 'f1', .2, space='T'); [lamp('POINT', (b['x'] + 27 * math.cos(a), b['y'] + 27 * math.sin(a), 18), 1.4, (1, 1, 1), 'f1', .05, space='T') for a in (0, 1.57, 3.14, 4.71)]
    for S in (T['slingL'], T['slingR']): lamp('POINT', (sum(p[0] for p in S) / 3, sum(p[1] for p in S) / 3, 22), 7, (1, 1, 1), 'f2', .05, space='T')
    # ---------- lamps along the edges
    for x, y in ((24, 440), (24, 512), (24, 660), (482, 600), (482, 660), (482, 720), (100, 180), (420, 110), (440, 150), (300, 60), (240, 60), (84, 240), (395, 470)): bulb(x, y, 12, .8)

    # ---------- apron with its two cards, and the plunger
    o = prism([(14, 954), (172, 1036), (334, 1036), (492, 954), (492, 1084), (14, 1084)], 30, 31.6, 'apron', bevel=.5, uv=lambda v, n: ((v.x - 14) / 478, 1 - (v.y - 954) / 130)); strip([(14, 954), (172, 1036), (334, 1036), (492, 954)], 1.4, 0, 30.4, 'apron', uv=lambda v, n: (.5, .4)); [screw(x, y, 31.5, 3) for x, y in ((26, 974), (480, 974), (26, 1074), (480, 1074), (170, 1048), (336, 1048))]
    lathe([(9.5, 0), (9.5, 7), (4, 8), (4, 10), (3.4, 10), (3.4, 150)], (517, 1014, 14), 'chrome', 20, axis='y', move='plunger'); lathe([(3.4, 126), (5, 128), (6.5, 132), (14, 136), (17.5, 143), (17.5, 150), (14, 158), (7, 162), (0, 163)], (517, 1014, 14), 'black', 32, axis='y', move='plunger', name='knob')
    coil = lambda r, l, n, w, at, m, mv: tube([(at[0] + r * math.cos(i / 14 * 6.2832), at[1] + i / (n * 14) * l, at[2] + r * math.sin(i / 14 * 6.2832)) for i in range(n * 14 + 1)], w, m, 6, move=mv)
    coil(7, 56, 9, 1.1, (517, 1024, 14), 'steel', 'spring'); lathe([(12, 0), (12, 6), (8, 6), (8, 0)], (517, 1080, 14), 'steel', 24, axis='y')
    for i, x in enumerate((36, mx(36))):
        y = 1000 if False else 0; at = (x, T['pinTop'], 13); n = f'pin{i}'; lathe([(3.2, 6), (3.2, 118)], at, 'steel', 14, axis='y', move=n); lathe([(8, 10), (8, 12.5), (3, 12.5)], at, 'steel', 20, axis='y', move=n); coil(6.4, 70, 11, 1.05, (x, T['pinTop'] + 13, 13), 'steel', n); lathe([(0, 0), (4, .5), (6.4, 3), (6.4, 9), (5, 10)], at, 'redRubber', 20, axis='y', move=n)
    # ---------- on the shelf at the back: a rocket and a cactus, moulded and hand-painted
    at = (505, 26, 30); lathe([(8, 0), (12, 6), (15, 24), (14, 44), (10, 62), (5.4, 74)], at, 'cream', 32); lathe([(10.4, 60), (5.6, 74), (2, 82), (0, 84)], at, 'red', 32); lathe([(14.9, 22), (15.3, 23), (15.3, 27), (14.9, 28)], at, 'red', 32); lathe([(9, -1), (7, -6), (9, -9)], at, 'steel', 24)
    for j in range(3): a = j * 2.094 + .5; c, s = math.cos(a), math.sin(a); mesh([P(at[0] + c * r + e * s, at[1] + s * r - e * c, 30 + h) for e in (-1.2, 1.2) for r, h in ((13, 22), (27, 2), (27, -8), (11, 4))], [(0, 1, 2, 3), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], 'red', bevel=.8)
    lathe([(5, 0), (5, 2), (4, 3), (0, 3.4)], (505, 26 + 14.4, 74), 'sky', 20, axis='y')
    def arm(p, r): tube(p, r, 'cactus', 12); ball(r, p[-1], 'cactus', 12)
    arm([(34, 24, 28), (34, 24, 60), (34, 24, 100)], 9.5); arm([(34, 24, 52), (20, 24, 54), (14, 24, 62), (14, 24, 84)], 5.6); arm([(34, 24, 62), (48, 24, 64), (54, 24, 72), (54, 24, 94)], 5.6)
    bulb(80, 20, 40, .8); bulb(460, 20, 40, .8)

def glassline(z): return 50 + (50 - z) / 1200 * 118     # height of the glass over the playfield
def cabinet(X=0, art=None, own=True, part='table', world=True):
    """the box, legs, door and backbox. X: how far along the row. own: the one you play"""
    k = dict(part=part); a = art; M = mat
    M('inox', '#b4b3b0', .30, 1); M('flank', image='flankWorn', rough=.5); M('front', image='frontWorn', rough=.5); M('doorBlack', '#111113', .55); M('slot', '#ff7a35', .4, glow=2.2); M('leg', '#b9bbbd', .2, 1); M('button', '#c21d15', .25); M('white2', '#d9cfb8', .4)
    side, face, glass, field = ('flank', 'front', 'backglass', None) if own else (M(a + 'Flank', image=a + 'Flank', rough=.45).name, 'blackWood', M(a + 'Glass', image=a + 'Glass', glow=2.4).name, M(a + 'Field', image=a + 'Field', rough=.3, coat=1).name)
    B0 = -330; ang = lambda z: math.tan(TILT) * -z
    def top(z): return ang(z) + glassline(z) - 5      # how high the side is, seen level
    zf, zb = 74, -1150
    for s in (-1, 1):
        v = [(X + s * x, u, z) for x in (287, 306) for z, u in ((zf, B0), (zf, top(zf)), (zb, top(zb)), (zb, B0))]
        mesh(v, [(0, 1, 2, 3), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], side, bevel=2, space='W', uv=(lambda v, n, s=s: ((zf - v.z) / 1224 if s < 0 else 1 - (zf - v.z) / 1224, .04 + (v.y - B0) / 660)) if own else (lambda v, n, s=s: ((v.z - zb) / 1224 if s < 0 else 1 - (v.z - zb) / 1224, .1 + (v.y - B0) / 560)), **k)
        v = [(X + s * x, top(z) + u, z) for x in (281, 309) for z in (zf - 26, zb + 40) for u in (-1, 5)]; mesh(v, [(0, 1, 3, 2), (4, 5, 7, 6), (0, 1, 5, 4), (2, 3, 7, 6), (0, 2, 6, 4), (1, 3, 7, 5)], 'inox', bevel=1.8, space='W', **k)
        v = [(X + s * x, top(z) + u, z) for x in (306.5, 308.5) for z in (zf - 26, zb + 40) for u in (-16, 3)]; mesh(v, [(0, 1, 3, 2), (4, 5, 7, 6), (0, 1, 5, 4), (2, 3, 7, 6), (0, 2, 6, 4), (1, 3, 7, 5)], 'inox', bevel=.5, space='W', **k)
        v = [(X + s * x, top(z) + u, z) for x in (274, 287) for z in (zf - 40, zb + 40) for u in (-110, -2)]; mesh(v, [(0, 1, 3, 2), (4, 5, 7, 6), (0, 1, 5, 4), (2, 3, 7, 6), (0, 2, 6, 4), (1, 3, 7, 5)], 'blackWood', bevel=.5, space='W', **k)
        lathe([(17, 0), (17, 5), (14, 6.5), (11, 6.5), (11, 9), (10, 11), (0, 11.5)], (X + s * 306, -24, 6), 'button', 28, axis='W', **k) if False else None
        o = lathe([(16, 0), (16, 3), (14.5, 4), (11, 4), (11, 7), (9.5, 9), (0, 9.4)], (X + s * 306, -20, -16), 'button', 28, axis='Wx', **k); (s < 0) and [setattr(v, 'co', Vector((2 * (X - 306) * U - v.co.x, v.co.y, v.co.z))) for v in o.data.vertices] and o.data.flip_normals()
        for z in (zf - 6, zb + 60):
            f = 1 if z > 0 else -1; q = [(-34, 0), (0, 0), (0, f * -34)]   # an angled steel leg, a bolt pair, and its foot
            for (x0, z0), (x1, z1) in ((q[0], q[1]), (q[1], q[2])):
                v = [(X + s * (308 + x + sp * 10), u, z + f * (7 + sp * 14) + zz) for u, sp in ((-160, 0), (-848, 1)) for x, zz in ((x0, z0), (x1, z1), (x1 + 2.5, z1 + f * 2.5), (x0, z0 + f * 2.5) if z0 == z1 else (x0 + 2.5, z0))]; mesh(v, [(0, 1, 2, 3), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], 'leg', bevel=.8, space='W', **k)
            for u in (-190, -250): lathe([(9, 0), (9, 4), (5, 8), (0, 9)] if f > 0 else [(0, -9), (5, -8), (9, -4), (9, 0)], (X + s * 294, u, z + f * 9), 'chrome', 6, axis='Wz', **k)
            lathe([(4, 0), (4, 24)], (X + s * 312, -872, z + f * 14), 'steel', 10, axis='W', **k); lathe([(18, 0), (17, 4), (6, 8), (0, 8)], (X + s * 312, -874, z + f * 14), 'steel', 20, axis='W', **k)
    wbox(X - 287, X + 287, B0, 20, 56, zf, face, uv=(lambda v, n: ((v.x - X + 287) / 574, (v.y - B0) / 370)) if own else None, **k); wbox(X - 287, X + 287, B0 - 1, B0 + 12, zb, zf, 'blackWood', **k); wbox(X - 306, X + 306, B0, top(zb), zb - 18, zb, 'blackWood', **k)
    # lockdown bar: one bent sheet of stainless
    pr = [(48, 0), (48, 9), (54, 13), (92, 13), (99, 10), (102, 3), (102, -14), (99.5, -14), (99.5, 0)]; t0 = top(58) - 6; n = len(pr); mesh([(X + x, t0 + u, z - 14) for x in (-312, 312) for z, u in pr], [tuple(range(n)), tuple(range(n, 2 * n))] + [(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)], 'inox', bevel=1, space='W', **k)
    # coin door
    wbox(X - 132, X + 132, -300, -30, zf, zf + 5, 'inox', bevel=2, **k); wbox(X - 122, X + 122, -291, -39, zf + 4, zf + 9, 'doorBlack', bevel=2.5, **k)
    for x in (-52, 52):
        wbox(X + x - 30, X + x + 30, -150, -62, zf + 8, zf + 15, 'inox', bevel=3, **k); wbox(X + x - 17, X + x + 17, -140, -96, zf + 14, zf + 17, 'slot', bevel=2, **k); wbox(X + x - 1.8, X + x + 1.8, -90, -70, zf + 14, zf + 15.6, 'black', bevel=0, **k); wbox(X + x - 24, X + x + 24, -252, -196, zf + 8, zf + 14, 'inox', bevel=3, **k); wbox(X + x - 18, X + x + 18, -246, -206, zf + 13, zf + 14.6, 'black', bevel=0, **k)
    lathe([(9, 0), (9, 5), (6, 7), (0, 7)], (X, -170, zf + 8), 'chrome', 20, axis='Wz', **k); lathe([(15, 0), (15, 3), (12, 4), (10, 4), (10, 6), (0, 7)], (X - 216, -52, zf), 'button', 24, axis='Wz', **k)
    if own: wbox(X + 222, X + 274, -36, 34, zf, zf + 3, 'inox', bevel=2, **k)
    # ---------- backbox
    u0, h, w, d = top(zb) + 14, 500, 330, 220; z1 = zb + 24
    wbox(X - 200, X + 200, top(zb) - 30, u0 + 4, zb - 170, zb + 4, 'blackWood', **k)
    for s in (-1, 1): wbox(X + s * w - 9 if s > 0 else X - w - 9, X + s * w + 9 if s > 0 else X - w + 9, u0, u0 + h, z1 - d, z1, side if not own else 'front', uv=(lambda v, n: (.42 + v.z / 9000, .5 + v.y / 9000)) if own else None, **k)
    wbox(X - w, X + w, u0 + h - 18, u0 + h, z1 - d, z1, 'blackWood', **k); wbox(X - w, X + w, u0, u0 + 16, z1 - d, z1, 'blackWood', **k); wbox(X - w, X + w, u0, u0 + h, z1 - d, z1 - d + 10, 'blackWood', **k)
    for q in ((-w + 9, w - 9, h - 32, h - 18), (-w + 9, w - 9, 16, 30), (-w + 9, -302, 16, h - 18), (302, w - 9, 16, h - 18)): wbox(X + q[0], X + q[1], u0 + q[2], u0 + q[3], z1 - 16, z1 - 3, 'inox', bevel=1.5, **k)
    gc = (30 + h - 32) / 2 + u0; H = h - 62
    if own: return dict(back=[0, gc, z1 - 12], w=604, h=H, tilt=TILT)
    mesh([(X + x, gc + y, z1 - 12) for x, y in ((-302, -H / 2), (302, -H / 2), (302, H / 2), (-302, H / 2))], [(0, 1, 2, 3)], glass, space='W', uv=lambda v, n: ((v.x - X + 302) / 604, .5 + (v.y - gc) / H), part='none')
    # what you can see of its playfield from here
    Q = lambda x, y, h=0: P(x + X, y, h); o = mesh([Q(0, 0), Q(540, 0), Q(540, 1084), Q(0, 1084)], [(0, 1, 2, 3)], field, uv=lambda v, n: ((v.x - X) / 540, 1 - v.y / 1084), **k); (o.data.polygons[0].normal.z < 0) and o.data.flip_normals()
    for x, y in ((200, 220), (300, 200), (250, 300)): lathe([(28, 0), (22, 6), (20, 32), (34, 34), (34, 40), (18, 46), (0, 47)], (x + X, y, 0), ('sky' if a == 'orbit' else 'amberPost'), 28, **k)
    for s in (-1, 1): prism([(X + 253 + s * 147, 745), (X + 253 + s * 147, 842), (X + 253 + s * 99, 870)], 30, 33, 'plastics', uv=lambda v, n: (.2, .1), **k); box(X + 253 + s * 62, 948, 8, 76, 20, 18, 'cream', bevel=4, rot=s * -.49, **k); tube([(X + 253 + s * 200, y, 70 - abs(y - 250) * .06) for y in range(150, 760, 40)], 2, 'chrome', 6, **k); tube([(X + 253 + s * 220, y, 70 - abs(y - 250) * .06) for y in range(150, 760, 40)], 2, 'chrome', 6, **k)
    prism([(X + 14, 954), (X + 172, 1036), (X + 334, 1036), (X + 492, 954), (X + 540, 954), (X + 540, 1084), (X + 14, 1084)], 30, 32, 'blackWood', **k)
    for x, y in ((90, 120), (420, 120), (253, 420), (100, 640), (410, 640)): l = lamp('POINT', (x + X, y, 60), 9, (1, .7, .42) if a == 'manor' else (.6, .75, 1), 'hall', .1, space='T')
    lamp('AREA', (X, gc, z1 + 6), 14, (.9, .75, .6) if a == 'manor' else (.6, .6, 1), 'hall', (5.6, 4), to=(X, gc - 60, z1 + 400))
