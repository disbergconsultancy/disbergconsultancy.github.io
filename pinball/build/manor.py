"""Midnight Manor, part by part: the house with its tower, the stairs, the coffin and who lies in it, the churchyard, the pumpkins, the crystal ball."""
from parts import *
def lump(r, at, m, squash=.76, seg=72, rows=22, arc=None, grow=0, **k):
    """a pumpkin: a ball with ribs, dented at both ends. arc: only a piece of it, for the face. Angles count from the side that looks at you"""
    x, y, h = at; a0, a1, t0, t1 = arc or (-math.pi, math.pi, .02, math.pi - .02); vs = []; n = seg + (1 if arc else 0)
    for j in range(rows + 1):
        t = t0 + (t1 - t0) * j / rows; e = math.sin(t)
        for i in range(n): a = a0 + (a1 - a0) * i / seg; q = (r + grow) * (1 - .11 * abs(math.cos(a * 6 + math.pi / 2)) ** 5 * min(1, e * 1.6)); dip = max(0, 1 - e * 2.6) * r * .26; c = math.cos(t); vs.append(P(x + q * e * math.sin(a), y + q * e * math.cos(a), h + (r + grow) * c * squash - math.copysign(dip, c)))
    fs = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(rows) for i in range(seg)]; ang = lambda v: math.atan2(v.x - x, v.y - y)
    uv = (lambda v, _: ((ang(v) - a0) / (a1 - a0), 1 - (math.acos(max(-1, min(1, (v.z - h) / (r + grow) / squash))) - t0) / (t1 - t0))) if arc else (lambda v, _: (abs(ang(v)) / math.pi, (v.z - h) / r / 2 + .5)); return mesh(vs, fs, m, uv=uv, smooth=70, **k)
def pumpkin(x, y, h, r, face, own, turn=0, **k):
    lump(r, (x, y, h), 'rind', **k); tube([(x, y, h + r * .55), (x + r * .06, y, h + r * .82), (x + r * .2, y + r * .05, h + r)], r * .1, 'stalk', 7, **k); lump(r, (x, y, h), face, seg=40, rows=20, arc=(-.92, .92, .5, 1.72), grow=.35, part='none', **{**k, 'move': own})
def profile(q, pts, z0, z1, m, print_=None, w=1, h=1, bevel=.8, n=(0, -1, 0), **k):
    """a flat shape standing on a facing, with a print on its front"""
    c = len(pts); mesh([q(X, u, z) for z in (z1, z0) for X, u in pts], [tuple(range(c)), tuple(range(c, 2 * c))] + [(i, (i + 1) % c, (i + 1) % c + c, i + c) for i in range(c)], m, bevel=bevel, **k)
    if print_:
        S = [(X * .93, 1 + u * .95) for X, u in pts]; o = q(0, 0, 0); ex = (q(1, 0, 0) - o) / U; o = mesh([q(X, u, z1 + .12) for X, u in S], [tuple(range(c))], print_, uv=lambda v, _: (.5 + ((P(v.x, v.y, 0) - P(*back(o))).dot(ex) / U) / w, v.z / h), **k); (o.data.polygons[0].normal.dot(Vector(n)) < 0) and o.data.flip_normals()
back = lambda v: (v.x / U + 270, 540 - v.y / U, 0)
stone = lambda w, h: [(-w / 2, 0), (-w / 2, h - w / 2)] + [(-w / 2 * math.cos(a), h - w / 2 + w / 2 * math.sin(a)) for a in [i / 12 * math.pi for i in range(1, 12)]] + [(w / 2, h - w / 2), (w / 2, 0)]
def limb(a, b, r, m='bone', **k): return tube([a, tuple((a[i] + b[i]) / 2 for i in range(3)), b], r, m, 10, **k)

def build(T):
    materials(steel='#c6c4bc', rubber='#7a1016'); M = mat; D = T['door']; C = T['crystal']; POWER[0] = 1.15
    M('boards', image='boards', rough=.62); M('shingles', image='shingles', rough=.6); M('trim', '#2a1c20', .45); M('ivory', '#d8cba6', .4); M('pane', image='pane', glow=1.5, clip=True, own=True); M('clockface', image='clockFace', rough=.35, thin=.4, glow=.7, own=True); M('dialRed', image='clockFace', rough=.3); M('leaf', image='doorLeaf', rough=.35, coat=.4); M('inside', '#ff9a34', glow=2.2, own=True)
    M('rind', image='rind', rough=.3, thin=.3, coat=.5); M('stalk', '#55612a', .7); [(M(f'grin{i}', image=f'grin{i}', glow=5, clip=True, own=True), M(f'face{i}', image=f'face{i}', rough=.55)) for i in range(3)]
    M('oak', '#5e3219', .34, coat=.3); M('plush', '#7a1436', .85); M('runner', '#8a1a22', .85); M('tread', '#5a2f1b', .38, coat=.3); M('bone', '#e6dcbd', .4, thin=.2); M('socket', '#0c0806', .8); M('eye', '#6affa0', glow=3, own=True); M('ghost', '#e4f4ea', .3, thin=.5, coat=.5); M('turf', '#38552f', .95); M('rock', '#8d9b94', .75); M('bark', '#2b201b', .8); M('iron', '#17181b', .42, .8); M('wax', '#efe0b6', .45, thin=.5); M('flame', '#ffb45a', glow=5, own=True); M('bat', '#1a1420', .4, coat=.3)
    M('signCoffin', image='signCoffin', glow=1.1, own=True); M('sign13', image='sign13', glow=1.2, own=True); M('foil', image='foil', glow=1.6, own=True); M('lens', '#dff3ea', .04, glass=.95, kind='tint')
    board([(C['x'], C['y'], 36)]); frame(T, side='walnut', wall='blackWood', edge='brass'); guides([T['orbitL'], T['orbitR'], T['guideL'], T['guideR'], T['wedgeL'], T['wedgeR']], [((66, 300), 1), ((66, 220), 1)]); gates(T); [rollover(x, 815) for x in (36, 82, 424, 470)]

    # ---------- the crystal ball: a clear lens in the floor, a printed foil that turns under it, lamps below
    at = (C['x'], C['y'], 0); lathe([(35.8, 0), (35.8, -16), (0, -16.5)], at, 'black', 56, ring=True); lathe([(35, -12), (0, -12)], at, 'foil', 56, uv=lambda v, n: (.5 + (v.x - C['x']) / 72, .5 - (v.y - C['y']) / 72), part='none', move='foil', ring=True); lathe([(35.4, .1), (30, .8), (20, 1.3), (8, 1.6), (0, 1.65)], at, 'lens', 56, part='none', move='lens'); lathe([(35.2, 0), (35.2, 1), (36.4, 1.7), (38.6, 1.4), (39.4, .1)], at, 'brass', 72, ring=True)
    for a in range(3): lamp('POINT', (C['x'] + 20 * math.cos(a * 2.09), C['y'] + 20 * math.sin(a * 2.09), 10), .5, (.45, 1, .75), 'gi', .16, space='T')

    # ---------- the house: painted boards, a slate roof, a tower with a clock
    X0, X1, F, H = 241, 338, 224, 76; wood = lambda s: (lambda v, n: ((v.y if abs(n.x) > .7 else v.x) / s, (v.y if abs(n.z) > .9 else v.z) / s)); bx = lambda x0, x1, y0, y1, h0, h1, m='boards', bevel=.5, **k: box((x0 + x1) / 2, (y0 + y1) / 2, h0, x1 - x0, y1 - y0, h1 - h0, m, bevel=bevel, **({'uv': wood(60)} if m == 'boards' else {}), **k)
    bx(X0, D['x0'] - 2, 108, F, 0, H); bx(D['x1'] + 2, X1, 108, F, 0, H); bx(D['x0'] - 2, D['x1'] + 2, 108, F - 8, 0, H); bx(D['x0'] - 2, D['x1'] + 2, F - 8, F, 40, H); bx(D['x1'] + 3, X1 - 4, F, 261, 0, 42); bx(306, X1, 222, 258, 42, 119)
    gable = lambda y: [P(X0, y, H), P(305, y, H), P(273, y, H + 33)]; mesh(gable(F) + gable(150), [(0, 1, 2), (3, 4, 5), (0, 1, 4, 3), (1, 2, 5, 4), (2, 0, 3, 5)], 'boards', bevel=.4, uv=wood(60))
    def tile(*q, t=2.2):
        v = [P(*p) for p in q]; n = (v[1] - v[0]).cross(v[2] - v[0]).normalized(); n = n if n.z > 0 else -n; mesh(v + [p + n * t * U for p in v], BOX if len(v) == 4 else [(0, 1, 2), (3, 4, 5), (0, 1, 4, 3), (1, 2, 5, 4), (2, 0, 3, 5)], 'shingles', bevel=.4, uv=lambda w, m: ((w.y if abs(m.x) > abs(m.y) else w.x) / 46, w.z / 46 / max(.3, math.sqrt(max(0, 1 - m.z * m.z)))))
    tile((236, F + 7, 71), (273, F + 7, 109), (273, 110, 109), (236, 110, 71)); tile((310, F + 7, 71), (273, F + 7, 109), (273, 110, 109), (310, 110, 71)); tile((302, F, 74), (302, 162, 102), (344, 162, 102), (344, F, 74)); tile((302, 104, 74), (302, 162, 102), (344, 162, 102), (344, 104, 74)); tile((236, 272, 41), (304, 272, 41), (304, F, 55), (236, F, 55)); tile((292, 272, 41), (344, 272, 41), (344, F + 22, 52), (292, F + 22, 52))
    e = 23; c0 = [(322 - e, 240 - e, 121), (322 + e, 240 - e, 121), (322 + e, 240 + e, 121), (322 - e, 240 + e, 121)]; [tile(c0[i], c0[(i + 1) % 4], (322, 240, 153)) for i in range(4)]; tube([(322, 240, 151), (322, 240, 159)], .8, 'brass'); ball(1.9, (322, 240, 156), 'brass', 12)
    bx(300, 344, 218, 262, 118, 121, 'ivory'); bx(303, 341, 219, 261, 84, 86, 'ivory'); bx(236, 344, 269, 272, 37.5, 42, 'ivory'); [bx(x - 2.6, x + 2.6, 255, 261.4, 0, 38, 'ivory') for x in (243, 293.5)]; bx(262, 269, 150, 158, 88, 121, 'rock'); bx(260.6, 270.4, 148.6, 159.4, 120, 123, 'trim')
    for a, b in (((239, F + 8, 72), (273, F + 8, 107)), ((273, F + 8, 107), (307, F + 8, 72))): tube([a, b], 1.5, 'ivory', 6)          # barge-boards along the gable
    front = lambda x, y: (lambda X, u, z: P(x + X, y + z, u)); left = lambda x, y: (lambda X, u, z: P(x - z, y + X, u))
    def window(q, u, w, h, move, n, m='pane'): [slabat(q, a, b, c, d, 0, 1.2, 'ivory', bevel=.3) for a, b, c, d in ((-w / 2 - 1.6, w / 2 + 1.6, u - 2, u), (-w / 2 - 1.4, -w / 2, u, u + h * .7), (w / 2, w / 2 + 1.4, u, u + h * .7))]; slabat(q, -w / 2, w / 2, u, u + h * .8, 0, .2, 'socket', bevel=0); decal(q, -w / 2, w / 2, u, u + h, .5, m, n, part='none', move=move)
    for i, (x, y, u, w, h) in enumerate(((255.5, F, 57, 12, 19), (273, F, 80, 11, 17), (290.5, F, 57, 12, 19), (322, 258, 53, 15, 28))): window(front(x, y), u, w, h, f'win{i}', (0, -1, 0)); lamp('POINT', (x, y + 9, u + h / 2), .7, (1, .62, .25), 'gi', .04, space='T')
    M('paneOld', image='pane', glow=.35, clip=True, own=True); [window(left(X0, y), 34, 13, 25, 'old', (-1, 0, 0), 'paneOld') for y in (132, 166, 200)]
    q = front(322, 258); dial = lambda x, y, h, r, m, **k: lathe([(r, 0), (r, 1.6), (0, 1.7)], (x, y, h), m, 40, axis='yy', **k)
    def face(f, u, r, m, n, **k): c = 40; o = f(0, u, 0); ex, up = (f(1, u, 0) - o) / U, Vector((0, 0, 1)); s = mesh([f(r * math.cos(a), u + r * math.sin(a), .3) for a in [i / c * 6.2832 for i in range(c)]], [tuple(range(c))], m, uv=lambda v, _: (.5 + (P(v.x, v.y, v.z) - o).dot(ex) / U / r / 2.06, .5 + (P(v.x, v.y, v.z) - o).z / U / r / 2.06), **k); (s.data.polygons[0].normal.dot(Vector(n)) < 0) and s.data.flip_normals(); tube([f((r + .8) * math.cos(a), u + (r + .8) * math.sin(a), .6) for a in [i / c * 6.2832 for i in range(c)]] if False else [back(p)[:2] + (p.z / U,) for p in [f((r + .8) * math.cos(a), u + (r + .8) * math.sin(a), .6) for a in [i / c * 6.2832 for i in range(c)]]], 1.3, 'brass', 8, closed=True, **{a: b for a, b in k.items() if a == 'move' and b.startswith('target')})
    face(q, 102, 13, 'clockface', (0, -1, 0), part='none', move='dial')
    for i, (w, l) in enumerate(((2, 7), (1.3, 11))): slabat(q, -w / 2, w / 2, 102 - 2, 102 + l, .8 + i * .5, 1.2 + i * .5, 'trim', bevel=0, move=f'hand{i}')
    # the door: two leaves that swing in, light behind them, a number over it
    bx(D['x0'] - 1, D['x1'] + 1, F, F + 1, 0, 40, 'inside', bevel=0, part='none', move='inside')
    for i, (a, b) in enumerate(((D['x0'] + .4, D['x'] - .3), (D['x'] + .3, D['x1'] - .4))): bx(a, b, D['y'] - 6, D['y'] - 3.6, 1, 37, 'oak', move=f'door{i}'); o = decal(front(0, D['y'] - 3.6), a + .3, b - .3, 1.4, 36.6, .12, 'leaf', (0, -1, 0), move=f'door{i}')
    ln = lambda f: slabat(f, -17, 17, 40.6, 51.6, 0, 1.6, 'brass'); f = front(268, 272); ln(f); decal(f, -16.2, 16.2, 41.4, 50.8, 1.8, 'sign13', (0, -1, 0), part='none', move='sign')
    # the red target under the tower
    a, b = T['clock']['a'], T['clock']['b']; w = math.hypot(b[0] - a[0], b[1] - a[1]); d = dict(x=(a[0] + b[0]) / 2, y=(a[1] + b[1]) / 2, nx=-(b[1] - a[1]) / w, ny=(b[0] - a[0]) / w); f = facing(d); slabat(f, -18, 18, 0, 27, -3.4, 0, 'red', move='target'); face(f, 14, 10, 'dialRed', (d['nx'], -d['ny'], 0), move='target')

    # ---------- the stairs: treads with a runner, a banister on each side, then wire all the way round
    L = T['rails']['stairs']; on = rail(L); up = 330
    for s in range(30, up, 13): x, y, h, dx, dy = on(s); g = (on(s + 2)[2] - on(s - 2)[2]) / max(1, math.hypot(on(s + 2)[0] - on(s - 2)[0], on(s + 2)[1] - on(s - 2)[1])); h -= 13.5 * (math.hypot(1, g) - 1) + 6.6 * abs(g); r = math.atan2(dx, -dy); w = 50 if s < 40 else 43; low = 0 if s < 110 else h - 7; box(x, y, low, w, 13.3, h - .6 - low, 'tread', bevel=.7, rot=r) if h > 1.4 else None; h > 1.4 and box(x, y, h - .6, 26, 13.4, .5, 'runner', bevel=.1, rot=r); [lathe([(1.7, h - 1), (1.7, h + 2), (1, h + 4), (1.7, h + 9), (1, h + 14), (1.5, h + 17), (1.5, h + 19)], (x - dy * e, y + dx * e, 0), 'ivory', 8) for e in (-20.4, 20.4) if s > 24]
    [along(L, e, 19.6, 20, up, 2, 'oak') for e in (-20.4, 20.4)]; flap(L, 26, 26)
    for x in (401, 449): lathe([(4, 0), (4, 6), (2.6, 8), (2.6, 24), (4, 26), (4, 29), (1.6, 30)], (x, 440, 0), 'oak', 16); ball(4.4, (x, 440, 34), 'brass', 16)
    [stand(L, s, 19, 'brass') for s in (150, 215, 280, 325)]; wires(L, up - 8); props(L, (300, 470, 640))
    [onwall(L, *p) for p in ((196, 74), (84, 154), (326, 84))]

    # ---------- the coffin, with its lid open against the wall
    S = [(341.5, 440), (338, 342), (350, 306), (382, 306), (394, 342), (392.5, 440)]; strip(S, 3.4, 0, 34, 'oak', bevel=.8); strip(offset(S, .1), 4, 34, 36, 'brass', bevel=.6); K = T['rails']['coffin']; channel(K, K['len'] - 1, 'plush', None, wall=24, part='table', lip=None, k0=22, mouth=0); prism([(351, 309), (381, 309), (390, 340), (342, 340)], 11, 13, 'plush'); flap(K, 22)
    hx, hh = 337, 37; ta = math.radians(-104); turn = lambda x, h: (hx + (x - hx) * math.cos(ta) + (h - hh) * math.sin(ta), hh - (x - hx) * math.sin(ta) + (h - hh) * math.cos(ta))     # its hinges are on the left
    def lid(pts, h0, h1, m, bevel): n = len(pts); f = lambda p, h: (lambda q: P(q[0], p[1], q[1]))(turn(p[0], h)); mesh([f(p, h) for h in (h0, h1) for p in pts], [tuple(range(n)), tuple(range(n, 2 * n))] + [(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)], m, bevel=bevel, part='lend', move='lid')
    lid([(343, 442), (336, 342), (349, 303), (383, 303), (396, 342), (390, 442)], 37, 42, 'oak', 1.4); lid([(364, 432), (368, 432), (368, 326), (364, 326)], 42, 44, 'brass', .5); lid([(352, 364), (380, 364), (380, 360), (352, 360)], 42, 44, 'brass', .5); lid([(349, 436), (342, 343), (353, 309), (379, 309), (390, 343), (384, 436)], 35.6, 37, 'plush', .6)
    [lathe([(2, 0), (2, 38), (1, 40)], (x, 441, 0), 'brass', 10) for x in (341.5, 391.5)]; f = front(366.5, 441); slabat(f, -26, 26, 37.6, 48.6, -1.6, 0, 'brass'); decal(f, -25, 25, 38.4, 47.8, .2, 'signCoffin', (0, -1, 0), part='none', move='sign')
    # who lies in it. Shown upright; he only comes up when the third ball wakes him
    x, y = 366, 318; B = dict(part='lend', move='bones'); limb((x, y - 2, 14), (x, y - 4, 60), 2, **B); limb((x - 18, y - 2, 57), (x + 18, y - 2, 57), 1.9, **B)
    for i in range(5): r = 14.5 - i * 1.4; tube([(x + r * math.sin(a), y + r * .68 * math.cos(a) - 1, 53 - i * 6.6 - 2 * math.cos(a)) for a in [-2.9 + j / 20 * 5.8 for j in range(21)]], 1.25, 'bone', 7, **B)
    for s in (-1, 1): A = dict(part='lend', move=f'arm{(s + 1) // 2}'); ex, ey, eh = x + s * 27, y + 6, 35; limb((x + s * 18, y - 2, 57), (ex, ey, eh), 1.7, **A); limb((ex, ey, eh), (x + s * 23, y + 27, 50), 1.5, **A); ball(2.4, (ex, ey, eh), 'bone', 10, **A); [limb((x + s * 23, y + 27, 50), (x + s * 23 + o * 1.4, y + 37, 54), .8, **A) for o in (-3, 0, 3)]
    A = dict(part='lend', move='skull'); vs, fs, rg, sg = [], [], 14, 28
    for j in range(rg + 1):
        for i in range(sg): t, a = .03 + (math.pi - .06) * j / rg, i / sg * 6.2832; vs.append(P(x + 11.6 * math.sin(t) * math.sin(a) * (1 - .12 * max(0, -math.cos(t))), y + 12.8 * math.sin(t) * math.cos(a), 77 + 12.4 * math.cos(t)))
    mesh(vs, [(j * sg + i, j * sg + (i + 1) % sg, (j + 1) * sg + (i + 1) % sg, (j + 1) * sg + i) for j in range(rg) for i in range(sg)], 'bone', smooth=60, **A); box(x, y + 6, 64.6, 13, 10, 6, 'bone', bevel=1.6, **A); [ball(3.7, (x + s * 4.5, y + 11, 77), 'socket', 14, **A) for s in (-1, 1)]; lathe([(1.7, 69.8), (0, 73.6)], (x, y + 12.2, 0), 'socket', 3, **A); [box(x + o, y + 11, 64.4, .7, .7, 4, 'socket', bevel=0, **A) for o in (-4.5, -1.5, 1.5, 4.5)]; [ball(1.4, (x + s * 4.5, y + 14, 77), 'eye', 10, **A) for s in (-1, 1)]; box(x, y + 6, 59.6, 12, 10.5, 3.6, 'bone', bevel=1.2, part='lend', move='jaw')

    # ---------- the churchyard
    G = [(66, 352), (170, 385), (176, 393), (96, 433), (66, 436)]; prism(G, 0, 11, 'turf', bevel=1.6); strip([tuple(p) for p in T['graves']] + [tuple(T['graves'][0])], 1.4, 0, 9, 'rock')
    def up_at(x, y, a, tilt): c, s = math.cos(a), math.sin(a); return lambda X, u, z: P(x + X * c + (z + u * tilt) * s, y - X * s + (z + u * tilt) * c, 10 + u)
    for x, y, w, h, a, t in ((86, 378, 15, 25, .1, -.12), (113, 386, 13, 19, -.2, .08), (141, 393, 12, 19, .15, -.05)): profile(up_at(x, y, a, t), stone(w, h), -2.4, 2.4, 'rock')
    box(106, 412, 10, 13, 9, 4, 'rock', bevel=.8); box(106, 412, 13, 4.4, 4.4, 28, 'rock', bevel=.8); box(106, 412, 28, 16, 4.4, 4.4, 'rock', bevel=.8)
    import random; R = random.Random(11)
    def grow(p, d, l, r, n):
        pts = [tuple(p)]
        for i in range(3): d = (d + Vector((R.random() - .5, R.random() - .5, (R.random() - .3) * .5)) * .5).normalized(); p = p + d * l / 3; pts.append(tuple(p))
        for i in range(3): tube(pts[i:i + 2], r * (.86 ** i), 'bark', 7)
        for i in range((3 if n > 1 else 2) if n else 0): grow(p, (d + Vector((R.random() - .5, R.random() - .5, R.random() * .35)) * 1.9).normalized(), l * .66, r * .6, n - 1)
    grow(Vector((78, 414, 10)), Vector((-.02, .05, 1)).normalized(), 30, 3.6, 3)
    for a, b, n in ((G[0], G[1], 11), (G[4], G[3], 4)):
        for i in range(1, n): k = i / n; x, y = a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k; tube([(x, y, 10), (x, y, 25)], .75, 'iron', 6); lathe([(1.7, 25), (0, 30)], (x, y, 0), 'iron', 5)
        tube([(*a, 21), (*b, 21)], .7, 'iron', 6)
    for i, d in enumerate(T['faces']): f = facing(d); w = d['w'] - 4; profile(f, stone(w, 32), -4.4, 0, 'rock', f'face{i}', w + 1, 33, n=(d['nx'], -d['ny'], 0), move=f'drop{i}')

    # ---------- pumpkins on the bumpers, two more on the shelf
    for i, b in enumerate(T['bumpers']): bumper(i, b, body='amberPost', skirt='ivory'); pumpkin(b['x'], b['y'], 50, 30.5, f'grin{i}', f'grin{i}', move=f'cap{i}')
    pumpkin(38, 24, 47, 22, 'grin1', 'grinB'); pumpkin(505, 26, 49, 24, 'grin0', 'grinB'); [lathe([(9, 30), (9, 32), (7, 33)], (x, y, 0), 'brass', 20) for x, y in ((38, 24), (505, 26))]; [bulb(x, y, 40, .8, seen=False) for x, y in ((38, 50), (505, 52), (120, 22), (425, 22))]
    # ghosts, moulded in one piece, painted eyes. They wait under the floor
    for i in range(3):
        x, y = T['haunts'][i]; G_ = dict(part='lend', move=f'ghost{i}'); seg = 48; prof = [(27, -2), (24.5, 5), (20, 13), (18, 24), (17.5, 34), (17, 43), (14, 51), (8, 56.5), (.2, 58)]; vs = []
        for r, h in prof:
            for j in range(seg): a = j / seg * 6.2832; k = max(0, 1 - h / 40); q = r * (1 + k * (.15 * math.sin(a * 7) + .07 * math.sin(a * 3 + 1))); vs.append(P(x + q * math.sin(a), y + q * math.cos(a), h + k * 3 * math.sin(a * 7)))
        mesh(vs, [(j * seg + i_, j * seg + (i_ + 1) % seg, (j + 1) * seg + (i_ + 1) % seg, (j + 1) * seg + i_) for j in range(len(prof) - 1) for i_ in range(seg)] + [tuple(range((len(prof) - 1) * seg, len(prof) * seg))], 'ghost', smooth=70, **G_)
        for X, h, z, a, b in ((-5.6, 44, 14.6, 2.7, 4.3), (5.6, 44, 14.6, 2.7, 4.3), (0, 32, 16.9, 3.5, 5.4)): vs = [P(x + X + a * math.sin(t) * math.sin(p), y + z + 1.4 * math.sin(t) * math.cos(p), h + b * math.cos(t)) for t in [.02 + j / 8 * 3.1 for j in range(9)] for p in [k / 16 * 6.2832 for k in range(16)]]; mesh(vs, [(j * 16 + k, j * 16 + (k + 1) % 16, (j + 1) * 16 + (k + 1) % 16, (j + 1) * 16 + k) for j in range(8) for k in range(16)], 'socket', smooth=70, **G_)
        for s in (-1, 1): tube([(x + s * 14, y + 3, 38), (x + s * 22, y + 11, 35), (x + s * 26, y + 19, 38), (x + s * 27, y + 22, 40)], 4.2, 'ghost', 12, **G_); ball(4.2, (x + s * 27, y + 22, 40), 'ghost', 12, **G_)
        n = 40; mesh([P(x + 22 * math.cos(a / n * 6.2832), y + 22 * math.sin(a / n * 6.2832), .35) for a in range(n)], [tuple(range(n))], 'hole', part='lend', move=f'hatch{i}'); lathe([(21.4, .3), (21.4, 1), (23.6, 1), (24, .2)], (x, y, 0), 'brass', 48, part='lend', move=f'hatch{i}', ring=True)
    # vinyl bats on spring wire
    for i, (x, y, h, a, foot) in enumerate(((212, 112, 124, .5, (241, 128, 70)), (488, 356, 100, -.4, (540, 362, 39)), (112, 372, 82, .3, (92, 396, 12)), (292, 184, 126, -.2, (300, 160, 96)))):
        c, s = math.cos(a), math.sin(a); W_ = [(0, -5), (6, -9), (13, -13), (22, -13), (34, -12), (30, -5), (29, 4), (23, -1), (17, 5), (11, 1), (6, 7), (0, 9)]; w = W_ + [(-X, z) for X, z in W_[::-1][1:-1]]; k = .56; q = lambda X, z, e: P(x + (X * c - z * s) * k, y + (X * s + z * c) * k, h + abs(X) * .16 + e); n = len(w); mv = dict(move=f'bat{i}')
        mesh([q(X, z, e) for e in (0, 1.2) for X, z in w], [tuple(range(n)), tuple(range(n, 2 * n))] + [(j, (j + 1) % n, (j + 1) % n + n, j + n) for j in range(n)], 'bat', bevel=.2, **mv); ball(3, (x, y, h + 1), 'bat', 12, **mv); ball(2.3, (x - 3.4 * s, y + 3.4 * c, h + 2), 'bat', 12, **mv)
        fx, fy, fh = foot; tube([(fx + (x - fx) * t + 5 * math.sin(t * 3.14), fy + (y - fy) * t, fh + (h - fh) * (1 - (1 - t) ** 1.8)) for t in [j / 14 for j in range(15)]], .6, 'steel', 6)

    # ---------- candles on the walls, burnt down to different lengths, and lanterns on the table
    def candle(x, y, i, base, room): h = 5 + R.random() * room; r = 4.2 + R.random() * 1.1; lathe([(8, base), (8, base + 1.4), (6, base + 1.6)], (x, y, 0), 'brass', 18); lathe([(r * 1.05, base + 1.4), (r, base + 1.4 + h), (r * .8, base + 2 + h), (r * .3, base + 1.2 + h), (0, base + 1.1 + h)], (x, y, 0), 'wax', 16); [ball(1.4, (x + r * math.cos(a), y + r * math.sin(a), base + 1 + h * (.5 + .4 * R.random())), 'wax', 8, squash=2.2) for a in (R.random() * 6, R.random() * 6)]; lathe([(.2, base + h + 1), (1.9, base + h + 3.4), (2.1, base + h + 4.8), (1.1, base + h + 8), (0, base + h + 10.4)], (x, y, 0), 'flame', 12, part='none', move=f'flame{i % 3}'); bulb(x, y, base + h + 2, .62, seen=False, color=(1, .56, .22))
    for i in range(10):
        for s in (0, 1): candle(540.5 if s else -.5, 330 + i * 64, i + s, 39, 11 if i < 6 else 6)
    for i in range(1, 12): a = math.pi + i / 12 * math.pi; candle(275 + 274 * math.cos(a), max(12, 275 + 274 * math.sin(a)) - 5, i, 30, 12)
    for i, (x, y, h) in enumerate(((17.5, 572, 18), (487, 606, 20), (448, 768, 29))):
        lathe([(4, h - 3), (4, h - 1), (1.6, h)] if h > 26 else [(4, 0), (4, 2), (1.6, 3), (1.6, h)], (x, y, 0), 'iron', 12); lathe([(4.8, h), (4.8, h + 1.6), (0, h + 1.6)], (x, y, 0), 'iron', 6); lathe([(6.4, h + 14), (2, h + 19), (1, h + 20), (1, h + 22), (0, h + 22)], (x, y, 0), 'iron', 6); [tube([(x + 4.4 * math.cos(j * 1.047), y + 4.4 * math.sin(j * 1.047), h + 1), (x + 5.2 * math.cos(j * 1.047), y + 5.2 * math.sin(j * 1.047), h + 14.4)], .5, 'iron', 5) for j in range(6)]; ball(2.8, (x, y, h + 7.4), 'flame', 12, squash=1.5, part='none', move=f'flame{i % 3}'); bulb(x, y, h + 6, .9, seen=False)

    # ---------- slings, flippers, apron, and a skull to pull
    slings(T, posts='amberPost', lane='brass', rub='redRubber', kick='ivory'); spinner(T['spinner']['y']); flippers(T['flippers'], bat='bone', rub='redRubber', cap='brass'); apron(); plunger(knob=False); pins(T['pinTop'], tip='redRubber')
    A = dict(move='plunger'); at = lambda X, u, z: (517 + X, 1014 + 146 + z, 14 + u); lathe([(3.4, 126), (8, 128), (8, 131), (4, 133), (4, 140)], (517, 1014, 14), 'brass', 24, axis='y', **A); ball(15, at(0, 3, 6), 'bone', 28, squash=.94, **A); box(517, 1167, 0, 16, 13, 10, 'bone', bevel=2.4, **A); [ball(4, at(s * 5.4, 4, 18.4), 'socket', 14, **A) for s in (-1, 1)]; ball(1.8, at(0, -2, 20), 'socket', 8, **A); [box(517 + o, 1174, 1, .8, 1, 7, 'socket', bevel=0, **A) for o in (-4.8, -1.6, 1.6, 4.8)]
    dome(480, 564, '#2fd07a', 6, 18, 'domeB', .8); dome(275 + 270 * math.cos(3.6), 275 + 270 * math.sin(3.6), '#ff7a1c', 31, 18, 'domeA', .8); dome(-.5, 618, '#2fd07a', 39, 14, 'domeB', .7); lamp('POINT', (253, 520, 130), 20, (1, 1, 1), 'f0', .2, space='T'); lamp('POINT', (290, 300, 60), 14, (1, 1, 1), 'f0', .1, space='T')
    edges(lane=(520, 660, 744), k=1, color=(1, .58, .25)); bulb(400, 160, 12, .9, color=(1, .58, .25)); bulb(380, 230, 12, .9, color=(1, .58, .25)); bulb(292, 268, 30, .7, seen=False, color=(1, .58, .25))
