"""Comet Rodeo, part by part."""
from parts import *
def build(T):
    materials(); M = mat; M('clearBlue', '#23b4c6', .06, glass=.9, kind='tint'); M('clearOrange', '#ff7f1e', .06, glass=.9, kind='tint'); M('cactus', '#2c7d54', .5)
    for i in range(3): M(f'cap{i}', image=f'cap{i}', rough=.2, thin=.4, coat=.6); M(f'bull{i}', image=f'bull{i}', rough=.3); M(f'capSide{i}', ('#d4281d', '#edb021', '#2fb0ae')[i], .16, thin=.5)
    for i in range(5): M(f'drop{i}', image=f'drop{i}', rough=.28)
    hx, hy = T['saucer']['x'], T['saucer']['y']; board([(hx, hy, 19)]); lathe([(19, 0), (17.5, -8), (12, -13), (0, -14)], (hx, hy, 0), 'steel', 32); lathe([(18.6, .1), (18.6, 1), (22, 1), (22.4, .1)], (hx, hy, 0), 'steel', 40, ring=True)
    frame(T); guides([T['orbit'], T['guideL'], T['guideR'], T['saucerCup'], T['saucerSide']], [((66, 300), 1), ((66, 220), 1)]); gates(T)
    # ---------- top lanes
    for x in T['dividers']:
        prism([(x + 3.4 * math.cos(a), (108 if a > 3.1 else 150) + 3.4 * math.sin(a)) for a in [i / 10 * 3.1416 for i in range(11)] + [3.1416 + i / 10 * 3.1416 for i in range(11)]], 0, 21, 'redPost', bevel=1); screw(x, 113, 20.6, 2.4); screw(x, 145, 20.6, 2.4)
    for l in T['lanes'] + [dict(x=x, y=815) for x in (36, 82, 424, 470)]: rollover(l['x'], l['y'])
    # ---------- the drop target bank: posts, rubber, and a printed plastic with lamps under it
    bp = [(72, 340), (150, 367), (214, 389), (80, 432)]
    for x, y in bp: post(x, y, 'amberPost', 33, 5.4, top=False)
    rubber([(70, 337), (277, 411), (270, 414)], 5, 2.6, 14)
    strip([(64, 330), (64, 420), (90, 443)], 2, 0, 25, 'brushed'); strip([(222, 398), (235, 424), (285, 424)], 2, 0, 25, 'brushed')
    plastic([(64, 330), (218, 384), (226, 387), (230, 424), (222, 398), (92, 445), (64, 420)], 33, 2, bp); [bulb(x, y, 13, 1.0) for x, y in ((98, 372), (128, 400), (160, 392), (198, 402))]
    # ---------- the lasso corner
    A1 = [(495, 303), (438, 337), (434, 341), (474, 340), (482, 372), (495, 376)]; A2 = [(480, 388), (492, 402), (467, 446), (494, 536), (495, 388)]
    for poly, ps in ((A1, [(488, 314), (449, 326), (488, 366)]), (A2, [(488, 398), (474, 444), (491, 520)])):
        for x, y in ps: post(x, y, 'redPost', 33, 4.6, top=False)
        plastic(poly, 33, 1.5, ps)
    for x, y in ((478, 326), (486, 350), (485, 425), (484, 470)): bulb(x, y, 12, .8)
    slings(T)
    for i, b in enumerate(T['bumpers']): bumper(i, b); cap(i, b, f'capSide{i}', f'cap{i}')
    for i, d in enumerate(T['dropFaces']): target(d, d['w'] - 1.6, f'drop{i}', True, f'drop{i}')
    for i, d in enumerate(T['standFaces']): target(d, 26, f'bull{i}', True, f'stand{i}')
    target(dict(x=14, y=586, nx=1, ny=0), 54, 'bull0', True, 'stand3'); spinner(T['spinner']['y'])
    F = T['flipper']; flippers([dict(F, x=F['xl'], sign=1), dict(F, x=F['xr'], sign=-1)])
    for name, tint in (('canyon', 'clearOrange'), ('comet', 'clearBlue')):
        L = T['rails'][name]; end = next(q[3] for q in L['pts'] if q[3] > L['crest'] - 60); channel(L, end, tint, 'ramp_' + name); flap(L); [stand(L, d, 25) for d in ((14, 36) if name == 'comet' else (14, 70))]; wires(L, end - 14, open_=(0, near(L, 226, 262), near(L, 104, 222)) if name == 'comet' else None); onwall(L, *((150, 214) if name == 'comet' else (445, 218))); props(L, (380, 500, 620, 706))
    wires(T['rails']['lasso'], 6, T['rails']['lasso']['len'] - 86)
    for x, y in ((118, 358), (487, 352)): dome(x, y)
    # ---------- lamps along the edges
    edges(left=(352, 440, 512, 670, 744), lane=(560, 620, 680, 744), arch=(196, 214, 232, 248, 262, 278, 292, 308, 326, 344), k=1.05)

    apron(); plunger(); pins(T['pinTop'])
    # ---------- on the shelf at the back: a rocket and a cactus, moulded and hand-painted
    at = (505, 26, 30); lathe([(8, 0), (12, 6), (15, 24), (14, 44), (10, 62), (5.4, 74)], at, 'cream', 32); lathe([(10.4, 60), (5.6, 74), (2, 82), (0, 84)], at, 'red', 32); lathe([(14.9, 22), (15.3, 23), (15.3, 27), (14.9, 28)], at, 'red', 32); lathe([(9, -1), (7, -6), (9, -9)], at, 'steel', 24)
    for j in range(3): a = j * 2.094 + .5; c, s = math.cos(a), math.sin(a); mesh([P(at[0] + c * r + e * s, at[1] + s * r - e * c, 30 + h) for e in (-1.2, 1.2) for r, h in ((13, 22), (27, 2), (27, -8), (11, 4))], [(0, 1, 2, 3), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], 'red', bevel=.8)
    lathe([(5, 0), (5, 2), (4, 3), (0, 3.4)], (505, 26 + 14.4, 74), 'sky', 20, axis='y')
    def arm(p, r): tube(p, r, 'cactus', 12); ball(r, p[-1], 'cactus', 12)
    arm([(34, 24, 28), (34, 24, 60), (34, 24, 100)], 9.5); arm([(34, 24, 52), (20, 24, 54), (14, 24, 62), (14, 24, 84)], 5.6); arm([(34, 24, 62), (48, 24, 64), (54, 24, 72), (54, 24, 94)], 5.6)
    bulb(80, 20, 40, .8); bulb(460, 20, 40, .8)
