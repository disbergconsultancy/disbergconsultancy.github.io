"""What every machine has: the board and its frame, guides, plastics on posts, slings, bumpers, targets, flippers, rails, apron, plunger and pins."""
from kit import *
CX = 253; mx = lambda x: 2 * CX - x
def materials(steel='#b9b7b2', rubber='#8e1712'):
    M = mat
    M('field', image='fieldWood', rough=.22, coat=1, kind='field'); M('steel', steel, .24, 1); M('brushed', '#a9a8a4', .38, 1); M('chrome', '#d5d6d8', .09, 1); M('brass', '#b58a4a', .35, 1); M('gold', '#c9a04c', .28, 1)
    M('rubber', '#cfc6b4', .75); M('redRubber', rubber, .62); M('black', '#0a090a', .5); M('blackWood', '#15101a', .55); M('maple', image='maple', rough=.38, coat=.4); M('walnut', image='walnut', rough=.42)
    M('white', '#e6dcc6', .35, thin=.25); M('cream', '#eadfc4', .28); M('redPost', '#c01d16', .16, thin=.5); M('amberPost', '#e8941c', .16, thin=.5); M('red', '#b81f18', .25); M('yellow', '#e9ae22', .28); M('teal', '#1f8f92', .28)
    M('plastics', image='plastics', rough=.14, thin=.42, coat=.6); M('edge', '#efe6d0', .12, thin=.6); M('bulb', '#fff1da', .05, glass=.95); M('hole', '#030203', .9); M('apron', image='apron', rough=.36); M('spinner', image='spinner', rough=.3); M('sky', '#7fd6cf', .2)

def face_up(o, each=False):
    """an open sheet has two sides; light is worked out for the one its faces point to. each: every face for itself"""
    if each: [p.flip() for p in o.data.polygons if p.normal.z < 0]
    elif sum(p.normal.z * p.area for p in o.data.polygons) < 0: o.data.flip_normals()
    o.data.update(); return o
def board(holes, extra=()):
    """the board, with real holes (x, y, r) in it"""
    n = 48; box_ = [(x, y, r, r * 1.28) for x, y, r in holes]; free = lambda v, i: all(abs(v - b[i]) >= b[3] for b in box_)
    xs = sorted({v for v in range(0, 541, 60) if free(v, 0)} | {b[0] + s * b[3] for b in box_ for s in (-1, 1)} | {0, 540}); ys = sorted({v for v in range(0, 1081, 65) if free(v, 1)} | {b[1] + s * b[3] for b in box_ for s in (-1, 1)} | {0, 1082}); vs, fs, ix = [], [], {}
    def vert(x, y, h=0): k = (round(x, 3), round(y, 3), h); ix.setdefault(k, len(ix)); (len(vs) < len(ix)) and vs.append(P(x, y, h)); return ix[k]
    for i in range(len(xs) - 1):
        for j in range(len(ys) - 1):
            b = next((b for b in box_ if b[0] - b[3] <= xs[i] + .01 and xs[i + 1] - .01 <= b[0] + b[3] and b[1] - b[3] <= ys[j] + .01 and ys[j + 1] - .01 <= b[1] + b[3]), None)
            if b is None: fs.append((vert(xs[i], ys[j]), vert(xs[i + 1], ys[j]), vert(xs[i + 1], ys[j + 1]), vert(xs[i], ys[j + 1])))
    for x, y, r, q in box_:
        ring = [vert(x + r * math.cos(a / n * 6.2832), y + r * math.sin(a / n * 6.2832)) for a in range(n)]; sq = [vert(x + q * max(-1, min(1, 1.4142 * math.cos(a / n * 6.2832))), y + q * max(-1, min(1, 1.4142 * math.sin(a / n * 6.2832)))) for a in range(n)]
        for a in range(n): fs.append((ring[a], sq[a], sq[(a + 1) % n], ring[(a + 1) % n]))
    f = mesh(vs, fs, 'field', uv=lambda v, n: (v.x / 540, 1 - v.y / 1080), part='field', name='field')
    face_up(f, True)
    box(270, 1083, -14, 540, 3, 14, 'maple')

def frame(T, side='maple', wall='blackWood', edge='brushed'):
    arch = [tuple(p) for p in T['arch']]; inner = [(14, 1084)] + arch + [(536, 1084)]
    strip([(12.6, 1084)] + [tuple(p) for p in offset(arch, 0)] + [(537.4, 1084)], 1.2, 0, 31, edge, bevel=.2)
    k = len(inner) // 2; prism([(-14, 1084), (-14, -40), (270, -40)] + inner[:k + 1][::-1], 0, 30, wall); prism([(554, 1084), (554, -40), (270, -40)] + inner[k:], 0, 30, wall)
    for x in (-.5, 540.5): box(x, 690, 30, 24, 790, 9, side, bevel=2, uv=lambda v, n: ((v.x + v.z) / 90, v.y / 420))
    for x in (0, 540):
        for y in (340, 560, 780, 1000): screw(x, y, 39, 3)
def guides(lines, feet=()):
    """steel ball guides, folded and screwed down"""
    for p in lines: strip(p, 2.2, 0, 25, 'brushed')
    strip([(495, 303), (495, 1080)], 3.4, 0, 27, 'brushed')
    for p, q in ((58, 850), 1), ((mx(58), 850), -1), *feet: box(p[0] + 5 * q, p[1], 0, 9, 9, .9, 'brushed'); screw(p[0] + 6 * q, p[1], .8, 2.6)
def gates(T):
    for g in (T['gateLeft'], T['gateRight']):
        a, b = g['a'], g['b']; tube([(*a, 26), (*b, 26)], 1.1, 'steel'); d = (b[0] - a[0], b[1] - a[1]); tube([(a[0] + d[0] * .1, a[1] + d[1] * .1, 26), (a[0] + d[0] * .12, a[1] + d[1] * .12, 9), (a[0] + d[0] * .88, a[1] + d[1] * .88, 9), (a[0] + d[0] * .9, a[1] + d[1] * .9, 26)], .9, 'steel'); [lathe([(1.6, 0), (1.6, 28), (0, 29)], (*q, 0), 'steel', 10) for q in (a, b)]
def edges(left=(), lane=(), arch=(), k=.9, h=39, **o):
    """lamps where no ball comes: on the left side wall, on top of the wall of the shooter lane, and along the arch (degrees, 270 is the top)"""
    for y in left: bulb(1, y, h + 13, k, base=h, **o)
    for y in lane: bulb(495, y, 40, k, base=27, **o)
    for a in arch: a = math.radians(a); bulb(275 + 270 * math.cos(a), 275 + 270 * math.sin(a), 43, k, base=30, **o)
def rollover(x, y): tube([(x, y - 12, -3), (x, y - 8, .6), (x, y, 1.3), (x, y + 8, .6), (x, y + 12, -3)], .95, 'chrome')
def plastic(pts, h, grow=3, screws=(), m='plastics', t=1.6, edge='edge'):
    """a printed plastic, cut out of one picture that lies over the table"""
    g = offset(pts, grow, True); area = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(pts, pts[1:] + pts[:1])); g = g if area < 0 else offset(pts, -grow, True)
    prism(g, h, h + t, m, bevel=.3, uv=lambda v, n: (v.x / 540, 1 - v.y / 900)); tube([(x, y, h + t / 2) for x, y in g], .85, edge, 6, closed=True)
    for x, y in screws: nut(x, y, h + t, 3.6)

def slings(T, posts='redPost', kick='red', lane='amberPost', rub='rubber'):
    for i, S in enumerate((T['slingL'], T['slingR'])):
        S = [tuple(p) for p in S]; [post(x, y, posts, 33, 5.6, top=False) for x, y in S]; plastic(S, 33, 7, S); a, b, c = S; rubber([a, b, c], 4.4, 2.9, 13.5, m=rub)
        for t in (.36, .66): bulb(a[0] * (1 - t) + b[0] * t * .5 + c[0] * t * .5, a[1] * (1 - t) + b[1] * t * .5 + c[1] * t * .5, 12, 1.5)
        s = -1 if i else 1; d = (c[0] - a[0], c[1] - a[1]); L = math.hypot(*d); nx, ny = s * d[1] / L, -s * d[0] / L
        tube([(a[0] + nx * 7.4, a[1] + ny * 7.4, 13.5), (c[0] + nx * 7.4, c[1] + ny * 7.4, 13.5)], 3.05, rub, move=f'sling{i}', name='sling'); mxp = ((a[0] + c[0]) / 2, (a[1] + c[1]) / 2); box(mxp[0] + nx * 2, mxp[1] + ny * 2, 8, 12, 4, 11, kick, rot=math.atan2(d[1], d[0]), move=f'sling{i}')
        lamp('POINT', (sum(p[0] for p in S) / 3, sum(p[1] for p in S) / 3, 22), 7, (1, 1, 1), 'f2', .05, space='T')
    for x in (58, mx(58)): post(x, 768, lane, 26, 5.2, top=False); screw(x, 768, 25.8, 2.4)

def bumper(i, b, body='white', skirt='cream'):
    """a pop bumper without its cap"""
    at = (b['x'], b['y'], 0); lathe([(31, 0), (31.5, 2), (30, 4), (21, 5), (20, 6)], at, body, 40); lathe([(19, 5), (19.6, 14), (19, 33)], at, body, 32)
    lathe([(31.5, 7), (31.5, 8), (22, 11.5), (22, 10.5)], at, skirt, 40, name='skirt', ring=True); lathe([(29.6, 24), (29.6, 26.4), (32, 26.4), (32, 24)], at, 'chrome', 48, move=f'ring{i}', ring=True); [lathe([(1.5, 8), (1.5, 24)], (at[0] + 26 * math.cos(a), at[1] + 26 * math.sin(a), 0), 'chrome', 8, move=f'ring{i}') for a in (.6, 3.74)]
    for a in (0, 2.1, 4.2): bulb(at[0] + 9 * math.cos(a), at[1] + 9 * math.sin(a), 24, .7, seen=False)
    lamp('POINT', (b['x'], b['y'], 62), 7, (1, 1, 1), 'f1', .2, space='T'); [lamp('POINT', (b['x'] + 27 * math.cos(a), b['y'] + 27 * math.sin(a), 18), 1.4, (1, 1, 1), 'f1', .05, space='T') for a in (0, 1.57, 3.14, 4.71)]
def cap(i, b, side, top):
    at = (b['x'], b['y'], 0); lathe([(35, 34), (35.6, 36), (35, 40), (33, 42.6), (31.5, 43)], at, side, 48, move=f'cap{i}'); lathe([(31.5, 43), (30, 44.6), (16, 46.4), (0, 47)], at, top, 48, uv=lambda v, n: (.5 + (v.x - b['x']) / 64, .5 - (v.y - b['y']) / 64), move=f'cap{i}', name='captop')
    for a in (.9, 4.04): screw(at[0] + 24 * math.cos(a), at[1] + 24 * math.sin(a), 45, 2.4, move=f'cap{i}')

def facing(d, z0=4):
    """a frame standing at a target: X across it, up, z out of it"""
    a = math.atan2(d['nx'], d['ny']); c, s = math.cos(a), math.sin(a); return lambda X, up, z: P(d['x'] + d['nx'] * z0 + X * c + z * s, d['y'] + d['ny'] * z0 - X * s + z * c, up)
def decal(q, X0, X1, u0, u1, z, m, n, **k):
    """a flat print on a facing"""
    v = [q(X, u, z) for X, u in ((X0, u0), (X1, u0), (X1, u1), (X0, u1))]; o = mesh(v, [(0, 1, 2, 3)], m, **k); L = o.data.uv_layers['uv'].data; order = {tuple(round(z, 4) for z in v[i]): ((0, 0), (1, 0), (1, 1), (0, 1))[i] for i in range(4)}
    for li, l in enumerate(o.data.loops): L[li].uv = order[tuple(round(z, 4) for z in o.data.vertices[l.vertex_index].co)]
    (o.data.polygons[0].normal.dot(Vector(n)) < 0) and o.data.flip_normals(); return o
BOX = [(0, 1, 2, 3), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
def slabat(q, X0, X1, u0, u1, z0, z1, m, bevel=1, **k): return mesh([q(X, u, z) for z in (z1, z0) for X, u in ((X0, u0), (X1, u0), (X1, u1), (X0, u1))], BOX, m, bevel=bevel, **k)
def target(d, w, m, back, name, h=26, t=3.2, body='cream'):
    q = facing(d); slabat(q, -w / 2, w / 2, -2, h, -t, 0, body, move=name); decal(q, -w / 2 + 1.6, w / 2 - 1.6, 2, h - 1.6, .15, m, (d['nx'], -d['ny'], 0), move=name)
    if back: slabat(q, -w / 2, w / 2, 0, h - 6, -9, -6, 'brushed', bevel=0)
def spinner(y): box(39, y, 9, 42, 1, 28, 'spinner', bevel=0, move='spinner', uv=lambda v, n: ((v.x - 18) / 42, (v.z - 9) / 28)); tube([(13, y, 24), (65, y, 24)], 1.1, 'steel')

def flippers(F, bat='cream', rub='redRubber', cap='red'):
    """moulded bat, rubber, screwed cap. F: x, y, len, r1, r2, rest, sign"""
    for i, f in enumerate(F):
        cx, s = f['x'], f['sign']; a0 = f['rest'] if s > 0 else math.pi - f['rest']; ca, sa = math.cos(a0), math.sin(a0); R1, R2, L = f['r1'], f['r2'], f['len']; off = math.asin((R1 - R2) / L)
        def shape(g): return [(cx + x * ca - y * sa, f['y'] + x * sa + y * ca) for x, y in [((R1 + g) * math.cos(t), (R1 + g) * math.sin(t)) for t in [math.pi / 2 - off + j / 14 * (math.pi + 2 * off) for j in range(15)]] + [(L + (R2 + g) * math.cos(t), (R2 + g) * math.sin(t)) for t in [-math.pi / 2 + off + j / 12 * (math.pi - 2 * off) for j in range(13)]]]
        n = f'flipper{i}'; k = R1 / 11; prism(shape(-2.6 * k), 5, 27, bat, bevel=1.4, move=n); prism(shape(0), 9, 20.5, rub, bevel=1.6, move=n); prism(shape(-4.6 * k), 27, 28.2, bat, bevel=.8, move=n); lathe([(6.4 * k, 28), (6.4 * k, 30.4), (5.4 * k, 31.2), (0, 31.2)], (cx, f['y'], 0), cap, 24, move=n); screw(cx, f['y'], 30.8, 3 * k, move=n); lathe([(8, 0), (8, 5)], (cx, f['y'], 0), 'steel', 20)

# ---------- wire rails and the ramps that feed them
def rail(L):
    p = L['pts']
    def on(d):
        for a, b in zip(p, p[1:]):
            if b[3] >= d: t = (d - a[3]) / max(1e-6, b[3] - a[3]); l = math.hypot(b[0] - a[0], b[1] - a[1]) or 1; return [a[j] + (b[j] - a[j]) * t for j in range(3)] + [(b[0] - a[0]) / l, (b[1] - a[1]) / l]
        a, b = p[-2:]; l = math.hypot(b[0] - a[0], b[1] - a[1]) or 1; return [*b[:3], (b[0] - a[0]) / l, (b[1] - a[1]) / l]
    return on
def lean(L):
    """a point near the rail: across it, and up from it, square to its slope, so that it stays the same way from the ball however steep it is"""
    on = rail(L); R_ = 13.5
    def at(d, side, up): q, a, b = on(d), on(max(0, d - 2)), on(min(L['len'], d + 2)); g = math.hypot(b[0] - a[0], b[1] - a[1]); l = math.hypot(g, b[2] - a[2]) or 1; s, c = (b[2] - a[2]) / l, g / l; e = up - R_; return (q[0] - q[4] * side - q[3] * s * e, q[1] + q[3] * side - q[4] * s * e, q[2] + R_ + c * e)
    return at
def near(L, x, y): return min(L['pts'], key=lambda q: math.hypot(q[0] - x, q[1] - y))[3]
def join(L, p, q, to):
    """the side of this rail where another one comes in, from p to q; to: a point on the other one"""
    a, b = near(L, *p), near(L, *q); o = rail(L)((a + b) / 2); return (1 if (to[0] - o[0]) * -o[4] + (to[1] - o[1]) * o[3] > 0 else -1, a, b)
def along(L, side, up, d0, d1, r, m='chrome', step=9, **k): at = lean(L); n = max(4, int((d1 - d0) / step)); return tube([at(d0 + (d1 - d0) * i / n, side, up) for i in range(n + 1)], r, m, 8, **k)
def wires(L, start, end=None, gap=54, open_=None):
    """two to roll on, two to keep the ball in, hoops to hold them. It stops where a ball on the wood could no longer pass under it: the last bit it falls. open_: (side, from, to), where another rail joins"""
    on, at = rail(L), lean(L); end = L['len'] if end is None else end; d = start + 18
    while end > start + 40 and on(end)[2] < 31: end -= 3
    for s, u in ((-9, .6), (9, .6), (-15.5, 15), (15.5, 15)):
        for a, b in ([(start, open_[1]), (open_[2], end)] if open_ and u > 1 and s * open_[0] >= 0 else [(start, end)]): b > a + 4 and along(L, s, u, a, b, 1.35)
    while d < end - 6:
        if open_ and open_[1] - 8 < d < open_[2] + 8: d += 6; continue
        tube([at(d, 17 * math.cos(a), 14 - 17 * math.sin(a)) for a in [j / 12 * 3.1416 for j in range(13)]], 1.25, 'chrome', 6); d += gap
def channel(L, end, m, name, wall=19, mouth=6, lip='edge', part='none', N=60, k0=22, open_=None):
    """a moulded channel from the mouth of a ramp up to length end"""
    at = lean(L); vs, fs = [], []
    for i in range(N + 1):
        d = max(.1, end * i / N); k = k0 + mouth * max(0, 1 - d / 60); vs += [P(*at(d, s, u)) for s, u in ((-k, wall), (-k, 3), (3 - k, .1), (k - 3, .1), (k, 3), (k, wall))]
        if i: fs += [((i - 1) * 6 + j, (i - 1) * 6 + j + 1, i * 6 + j + 1, i * 6 + j) for j in range(5) if not (open_ and open_[1] < d < open_[2] and j in ((0, 1) if open_[0] < 0 else (3, 4)))]
    face_up(mesh(vs, fs, m, smooth=60, part=part, name='ramp', move=name))
    for e in (-1, 1):
        for a, b in ([(0, open_[1]), (open_[2], end)] if open_ and e * open_[0] > 0 else [(0, end)]):
            n = max(6, int((b - a) / 9)); lip and tube([at(d, e * (k0 + .4 + mouth * max(0, 1 - d / 60)), wall) for d in [a + (b - a) * i / n for i in range(n + 1)]], 1.0, lip, 8)
def flap(L, w=23, to=22):
    """the steel plate that leads on to a ramp"""
    on, at = rail(L), lean(L); q = on(0); a, b = P(q[0] - w, L['mouth'] + 8, .2), P(q[0] + w, L['mouth'] + 8, .2); mesh([a, b, P(*at(to, w - 1, .4)), P(*at(to, 1 - w, .4))], [(0, 1, 2, 3)], 'brushed'); [screw(q[0] + x, L['mouth'] - 2, 1, 1.6) for x in (-w + 4, w - 4)]
def stand(L, d, w=26, m='steel'):
    """two legs and a bar under a channel"""
    q = rail(L)(d); [lathe([(2.6, 0), (2.6, q[2] + 2)], (q[0] - q[4] * x, q[1] + q[3] * x, 0), m, 10) for x in (-w, w)]; tube([(q[0] - q[4] * x, q[1] + q[3] * x, q[2] - 1) for x in (-w, w)], 1.2, m)
def prop(x, y, at, h):
    """a rod beside a wire rail, with an arm to it"""
    lathe([(2.4, 0), (2.4, h - 3), (3.4, h - 3), (3.4, h - 1), (0, h - .5)], (x, y, 0), 'steel', 10); tube([(x, y, h - 3), (*at, h - 3)], 1.3, 'steel')
def onwall(L, x, y):
    """a prop for the rail near x, y from the top of the wall round the arch"""
    q = rail(L)(near(L, x, y)); a = math.atan2(q[1] - 275, q[0] - 275); prop(275 + 269 * math.cos(a), 275 + 269 * math.sin(a), q[:2], q[2])
def props(L, ys, right=495, left=2):
    for y in ys: p = min((q for q in L['pts'] if q[3] > L.get('crest', 420)), key=lambda q: abs(q[1] - y)); prop(right if p[0] > CX else left, y, (p[0], y), p[2])
def dome(x, y, color='#ff4a1c', h=35, power=26, name='dome', r=1):
    """a flasher under a ribbed dome"""
    mat(name, color, .1, glass=.9, kind='tint'); lathe([(12 * r, h), (12 * r, h + 3), (10.5 * r, h + 3.5), (10 * r, h + 10 * r), (7.4 * r, h + 15 * r), (3 * r, h + 17.4 * r), (0, h + 17.8 * r)], (x, y, 0), name, 32, star=.05, part='none', move=name); lathe([(13.4 * r, h - .4), (13.4 * r, h + 1.4), (12 * r, h + 1.6)], (x, y, 0), 'chrome', 32, ring=True); lamp('POINT', (x, y, h + 23), power, (1, 1, 1), 'f0', .1, space='T')

def apron():
    """covers the drain, with its two cards"""
    prism([(14, 954), (172, 1036), (334, 1036), (492, 954), (492, 1084), (14, 1084)], 30, 31.6, 'apron', bevel=.5, uv=lambda v, n: ((v.x - 14) / 478, 1 - (v.y - 954) / 130)); strip([(14, 954), (172, 1036), (334, 1036), (492, 954)], 1.6, 28, 31.6, 'apron', uv=lambda v, n: (.5, .4)); [screw(x, y, 31.5, 3) for x, y in ((26, 974), (480, 974), (26, 1074), (480, 1074), (170, 1048), (336, 1048))]
def coil(r, l, n, w, at, m, mv): tube([(at[0] + r * math.cos(i / 14 * 6.2832), at[1] + i / (n * 14) * l, at[2] + r * math.sin(i / 14 * 6.2832)) for i in range(n * 14 + 1)], w, m, 6, move=mv)
def plunger(knob=True, m='black'):
    lathe([(9.5, 0), (9.5, 7), (4, 8), (4, 10), (3.4, 10), (3.4, 150)], (517, 1014, 14), 'chrome', 20, axis='y', move='plunger')
    if knob: lathe([(3.4, 126), (5, 128), (6.5, 132), (14, 136), (17.5, 143), (17.5, 150), (14, 158), (7, 162), (0, 163)], (517, 1014, 14), m, 32, axis='y', move='plunger', name='knob')
    coil(7, 56, 9, 1.1, (517, 1024, 14), 'steel', 'spring'); lathe([(12, 0), (12, 6), (8, 6), (8, 0)], (517, 1080, 14), 'steel', 24, axis='y', ring=True)
def pins(top, tip='redRubber'):
    for i, x in enumerate((36, mx(36))):
        at = (x, top, 13); n = f'pin{i}'; lathe([(3.2, 6), (3.2, 118)], at, 'steel', 14, axis='y', move=n); lathe([(8, 10), (8, 12.5), (3, 12.5)], at, 'steel', 20, axis='y', move=n); coil(6.4, 70, 11, 1.05, (x, top + 13, 13), 'steel', n); lathe([(0, 0), (4, .5), (6.4, 3), (6.4, 9), (5, 10)], at, tip, 20, axis='y', move=n)
