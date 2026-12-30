"""The arcade hall. Level with the floor: X across, up, z towards the player."""
from kit import *
import random
FLOOR, TOP = -874, 2050; X0, X1, Z0, Z1 = -4600, 4600, -5600, 4200
def neon(pts, color, r=9, k=16, **kw):
    n = 'neon' + color; mat(n, color, glow=k); return tube([WM @ Vector(p) for p in pts], r, n, 8, raw=True, part='none', **kw)
def build(cabinet):
    k = dict(part='hall'); s = dict(part='shell'); rnd = random.Random(3)
    mat('carpet', image='carpet', rough=.95); mat('wallDark', '#1b1420', .8); mat('ceiling', '#0c0b10', .9); mat('trim', '#2a2028', .45); mat('duct', '#4a4a50', .45, 1); mat('panel', '#241019', .6); mat('stool', '#8a1618', .35); mat('post', '#17141c', .5); mat('counter', image='walnut', rough=.4)
    def quad(a, b, c, d, m, uv=None, n=1):   # split up, so the light on it has room to vary
        q = [Vector(p) for p in (a, b, c, d)]; v = [(q[0].lerp(q[1], i / n)).lerp(q[3].lerp(q[2], i / n), j / n) for j in range(n + 1) for i in range(n + 1)]; return mesh(v, [(j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i) for j in range(n) for i in range(n)], m, space='W', uv=uv, **s)
    quad((X0, FLOOR, Z1), (X1, FLOOR, Z1), (X1, FLOOR, Z0), (X0, FLOOR, Z0), 'carpet', lambda v, n: (v.x / 1500, v.z / 1500)); quad((X0, TOP, Z0), (X1, TOP, Z0), (X1, TOP, Z1), (X0, TOP, Z1), 'ceiling')
    quad((X0, FLOOR, Z0), (X1, FLOOR, Z0), (X1, TOP, Z0), (X0, TOP, Z0), 'wallDark'); quad((X0, FLOOR, Z1), (X0, FLOOR, Z0), (X0, TOP, Z0), (X0, TOP, Z1), 'wallDark'); quad((X1, FLOOR, Z0), (X1, FLOOR, Z1), (X1, TOP, Z1), (X1, TOP, Z0), 'wallDark'); quad((X1, FLOOR, Z1), (X0, FLOOR, Z1), (X0, TOP, Z1), (X1, TOP, Z1), 'wallDark')
    for a, b in (((X0, Z0 + 12), (X1, Z0 + 12)), ((X0 + 12, Z0), (X0 + 12, Z1)), ((X1 - 12, Z0), (X1 - 12, Z1))): wbox(min(a[0], b[0]) - 12, max(a[0], b[0]) + 12, FLOOR, FLOOR + 130, min(a[1], b[1]) - 12, max(a[1], b[1]) + 12, 'trim', bevel=3, **k)
    # what hangs under the ceiling
    for x in (-2500, 0, 2500): wbox(x - 60, x + 60, TOP - 160, TOP, Z0, Z1, 'ceiling', **k)
    tube([WM @ Vector((-1300, TOP - 330, z)) for z in (Z0, -2000, 0, Z1)], 190, 'duct', 24, raw=True, **k); [tube([WM @ Vector((-1300 + 196 * math.cos(a / 12 * 6.28), TOP - 330 + 196 * math.sin(a / 12 * 6.28), z)) for a in range(12)], 7, 'duct', 6, closed=True, raw=True, **k) for z in range(-5200, 4000, 900)]
    for z in (-900, 1500): wbox(-3800, 3800, TOP - 210, TOP - 190, z - 14, z + 14, 'post', **k)

    # the row of pinball machines this one stands in
    for x, a in ((-1660, 'orbit'), (-820, 'manor'), (820, 'orbit'), (1660, 'manor')): cabinet(x, a, own=False, part='hall')
    # video games: along the back, and down both sides
    sides = [('#10131c', '#e8357f'), ('#1c0f14', '#f2b32a'), ('#0e1a22', '#23b7c9'), ('#160f22', '#8a55e8')]
    for i in range(4): mat(f'screen{i}', image=f'screen{i}', glow=5); mat(f'vside{i}', sides[i][0], .4); mat(f'marquee{i}', sides[i][1], glow=4)
    def video(x, z, turn, i):
        c, s = math.cos(turn), math.sin(turn); at = lambda X, u, Z: (x + X * c + Z * s, FLOOR + u, z - X * s + Z * c)
        prof = [(-380, 0), (250, 0), (250, 820), (330, 900), (330, 960), (150, 1010), (40, 1420), (190, 1520), (190, 1720), (-380, 1720)]; n = len(prof)
        for S in (-1, 1): mesh([at(X, u, Z) for X in (S * 325, S * 345) for Z, u in prof], [tuple(range(n)), tuple(range(n, 2 * n))] + [(j, (j + 1) % n, (j + 1) % n + n, j + n) for j in range(n)], f'vside{i}', bevel=4, space='W', **k)
        fr = [(at(-325, u, Z), at(325, u, Z)) for Z, u in prof[1:9]]; vs = [p for q in fr for p in q]; mesh(vs, [(j * 2, j * 2 + 1, j * 2 + 3, j * 2 + 2) for j in range(7) if j != 6], 'post', space='W', **k)
        mesh([at(X, u, Z) for X, u, Z in ((-255, 1040, 150), (255, 1040, 150), (255, 1395, 54), (-255, 1395, 54))], [(0, 1, 2, 3)], f'screen{i}', space='W', uv=None, part='none'); L = OBJ[-1].data.uv_layers['uv'].data; [setattr(L[j], 'uv', q) for j, q in enumerate(((0, 0), (1, 0), (1, 1), (0, 1)))]
        mesh([at(X, u, Z) for X, u, Z in ((-318, 1540, 188), (318, 1540, 188), (318, 1705, 188), (-318, 1705, 188))], [(0, 1, 2, 3)], f'marquee{i}', space='W', part='none')
        for X in (-120, 60, 130): lathe([(24, 0), (24, 10), (18, 16), (0, 17)], at(X, 934, 250), 'button' if X != -120 else 'black', 14, axis='W', **k)
        lamp('AREA', at(0, 1230, 170), 22, [(.5, .8, 1), (1, .55, .5), (.5, 1, .65), (.8, .6, 1)][i], 'hall', (5, 3.6), to=at(0, 1000, 1500)); lamp('AREA', at(0, 1620, 200), 8, lin(sides[i][1])[:3], 'hall', (6, 1.6), to=at(0, 1300, 900))
    for j, x in enumerate(range(-3850, 3851, 770)): video(x + rnd.random() * 20, Z0 + 420, 0, (j * 3 + 1) % 4)
    for j, z in enumerate(range(-4300, 3300, 860)):
        video(X0 + 420, z, math.pi / 2, (j + 2) % 4)
        if z < 2000: video(X1 - 420, z, -math.pi / 2, (j * 3) % 4)
    def stool(x, z): lathe([(200, 0), (195, 14), (40, 26), (28, 30), (28, 640), (90, 650), (170, 660)], (x, FLOOR, z), 'steel' if False else 'post', 24, axis='W', **k); lathe([(178, 655), (186, 670), (182, 715), (150, 730), (0, 736)], (x, FLOOR, z), 'stool', 28, axis='W', **k)
    for x, z in ((-1240, 420), (1230, 560), (-2300, -4300), (900, -4350), (2500, -4250)): stool(x, z)
    # round columns with a ring of light
    for x, z in ((-2750, -2300), (2750, -2300), (-2750, 1800), (2750, 1800)):
        lathe([(210, FLOOR), (210, TOP)], (x, 0, z), 'panel', 28, axis='W', **k); lathe([(222, FLOOR), (222, FLOOR + 160)], (x, 0, z), 'trim', 28, axis='W', **k)
        for u, c in ((700, '#ff3d9a'), (820, '#27d3ff')): neon([(x + 226 * math.cos(a / 28 * 6.2832), u, z + 226 * math.sin(a / 28 * 6.2832)) for a in range(28)], c, 8, 14, closed=True)
        lamp('POINT', (x, 760, z + 420), 60, (1, .35, .75), 'hall', 1); lamp('POINT', (x + (-420 if x > 0 else 420), 760, z), 60, (.6, .5, 1), 'hall', 1)
    # neon on the back wall
    zz = Z0 + 60; mat('neonPink', '#ff3d8f', glow=16); mat('neonBlue', '#2ad0ff', glow=14); text('ARCADE', 760, (-100, 1390, zz), 'neonPink', tube_r=11, part='none'); text('PINBALL', 300, (-2950, 1330, zz), 'neonBlue', tube_r=8, part='none'); text('OPEN LATE', 260, (2750, 1270, zz), 'neonBlue', tube_r=8, part='none')
    neon([(-1700, 1080, zz), (1500, 1080, zz)], '#27d3ff', 9, 14); neon([(-1700, 1040, zz), (1500, 1040, zz)], '#ffb52e', 7, 12)
    lamp('AREA', (-100, 1450, zz + 120), 330, (1, .24, .55), 'hall', (30, 7), to=(-100, 900, 0)); lamp('AREA', (-2950, 1350, zz + 120), 90, (.2, .75, 1), 'hall', (12, 4), to=(-2950, 700, 0)); lamp('AREA', (2750, 1350, zz + 120), 90, (.2, .75, 1), 'hall', (12, 4), to=(2750, 700, 0))
    # tubes along the walls
    for x, s, c, q in ((X0 + 40, 1, '#ff3d9a', (1, .25, .6)), (X1 - 40, -1, '#27d3ff', (.2, .75, 1))):
        neon([(x, 1700, Z0 + 60), (x, 1700, Z1 - 60)], c, 9, 14)
        for z in (-4000, -1200, 1800): lamp('AREA', (x + s * 60, 1690, z), 150, q, 'hall', (26, 2), to=(x + s * 1500, 0, z))
    # posters, and the counter behind you with its own light
    for x, a in ((-1500, 'orbitGlass2'), (-700, 'manorGlass2')): pass
    wbox(-1500, 1500, FLOOR, FLOOR + 1050, Z1 - 900, Z1 - 350, 'counter', uv=lambda v, n: (v.y / 600, v.x / 1300), **k); wbox(-1560, 1560, FLOOR + 1050, FLOOR + 1100, Z1 - 960, Z1 - 330, 'trim', **k); text('PRIZES', 330, (0, 900, Z1 - 60), 'neonPink', tube_r=9, part='none')
    mat('shopWindow', '#6f8fd0', glow=.8); mesh([(X1 - 30, FLOOR + 200, 2400), (X1 - 30, FLOOR + 200, 3900), (X1 - 30, 1200, 3900), (X1 - 30, 1200, 2400)], [(0, 1, 2, 3)], 'shopWindow', space='W', part='none'); lamp('AREA', (X1 - 80, 200, 3150), 130, (.5, .65, 1), 'hall', (15, 18), to=(0, 0, 2400))
    lamp('AREA', (0, 1300, Z1 - 500), 130, (1, .75, .45), 'hall', (24, 3), to=(0, -400, Z1 - 1000))
    # track lights over the row: warm pools on the floor and the glass
    mat('spot', '#ffd9a0', glow=60)
    for x in (-1660, -820, 0, 820, 1660):
        lathe([(46, 0), (52, -110), (44, -112), (38, -20)], (x, TOP - 210, 1500), 'post', 20, axis='W', **k); lathe([(38, -96), (0, -96)], (x, TOP - 210, 1500), 'spot', 20, axis='W', part='none')
        lamp('SPOT', (x, TOP - 330, 1500), 1500, (1, .72, .44), 'hall', .5, to=(x, FLOOR, 1000), spot_size=1.0, spot_blend=.8)
        lamp('SPOT', (x + 60, TOP - 330, -900), 700, (1, .74, .5), 'hall', .5, to=(x, FLOOR, -1500), spot_size=.95, spot_blend=.8)
    # a warm lamp straight over this machine, out of sight
    lamp('SPOT', (-260, TOP - 260, 420), 900, (1, .82, .62), 'hall', 1.1, to=(0, 40, -500), spot_size=.62, spot_blend=.9)
