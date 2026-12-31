"""The box, legs, door and backbox, the same for every machine in the row."""
from kit import *
STYLE = dict(far=118, button='#c21d15', slot='#ff7a35')            # far: how much higher the glass is at the back
def glassline(z): return 50 + (50 - z) / 1200 * STYLE['far']     # height of the glass over the playfield
def cabinet(X=0, art=None, own=True, part='table', world=True):
    """the box, legs, door and backbox. X: how far along the row. own: the one you play"""
    k = dict(part=part); a = art; M = mat
    M('inox', '#b4b3b0', .30, 1); M('flank', image='flankWorn', rough=.5); M('front', image='frontWorn', rough=.5); M('doorBlack', '#111113', .55); M('slot', STYLE['slot'], .4, glow=2.2); M('leg', '#b9bbbd', .2, 1); M('button', STYLE['button'], .25); M('white2', '#d9cfb8', .4)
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
    for x, y in ((200, 220), (300, 200), (250, 300)): lathe([(28, 0), (22, 6), (20, 32), (34, 34), (34, 40), (18, 46), (0, 47)], (x + X, y, 0), dict(orbit='sky', manor='amberPost', comet='redPost')[a], 28, **k)
    for s in (-1, 1): prism([(X + 253 + s * 147, 745), (X + 253 + s * 147, 842), (X + 253 + s * 99, 870)], 30, 33, M(a + 'Sling', dict(orbit='#1d3f8a', manor='#5a2340', comet='#edb021')[a], .3).name, **k); box(X + 253 + s * 62, 948, 8, 76, 20, 18, 'cream', bevel=4, rot=s * -.49, **k); tube([(X + 253 + s * 200, y, 70 - abs(y - 250) * .06) for y in range(150, 760, 40)], 2, 'chrome', 6, **k); tube([(X + 253 + s * 220, y, 70 - abs(y - 250) * .06) for y in range(150, 760, 40)], 2, 'chrome', 6, **k)
    prism([(X + 14, 954), (X + 172, 1036), (X + 334, 1036), (X + 492, 954), (X + 540, 954), (X + 540, 1084), (X + 14, 1084)], 30, 32, 'blackWood', **k)
    for x, y in ((90, 120), (420, 120), (253, 420), (100, 640), (410, 640)): l = lamp('POINT', (x + X, y, 60), 9, dict(manor=(1, .7, .42), comet=(1, .72, .46), orbit=(.6, .75, 1))[a], 'hall', .1, space='T')
    lamp('AREA', (X, gc, z1 + 6), 14, dict(manor=(.9, .75, .6), comet=(1, .62, .4), orbit=(.6, .6, 1))[a], 'hall', (5.6, 4), to=(X, gc - 60, z1 + 400))
