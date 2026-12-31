"""Orbit Breaker, part by part: the black hole, the rocket on its pad, the ball lock, the dock, and the rails between them."""
from parts import *
def build(T):
    POWER[0] = 1.3
    materials(steel='#c3c6ca', rubber='#101114'); M = mat; H = T['hole']; D = T['dock']; PAD = T['pad']
    M('navy', '#142350', .3, coat=.4); M('hull', '#d9dcdf', .12, 1); M('swirl', image='swirl', glow=1.5, own=True); M('cap', image='cap', rough=.2, thin=.4, coat=.6); M('capSide', '#c9201d', .16, thin=.5); M('face', image='face', rough=.28); M('gantry', '#c2501f', .4); M('soot', '#2a2622', .7, 1); M('bluePost', '#2a62d8', .14, thin=.5); M('padGlow', '#ff9a2e', glow=3, own=True); M('lockSign', image='lockSign', glow=1.6, own=True); M('dockSign', image='dockSign', glow=1.4, own=True); M('beacon', '#ff2a1a', glow=4, own=True); M('ribbed', '#1c2027', .32, coat=.3)
    M('clearGreen', '#2fc4b4', .06, glass=.9, kind='tint'); M('white2', '#e9e6dc', .3)
    # ---------- the board, with the hole and the dock cut out of it
    board([(H['x'], H['y'], H['r']), (D['x'], 418, 17)]); frame(T, side='blackWood'); guides([T['orbitL'], T['orbitR'], T['guideL'], T['guideR'], T['wedge']], [((66, 300), 1), ((66, 220), 1)]); gates(T); strip(T['rim'], 2.4, 0, 22, 'brushed'); [rollover(x, 815) for x in (36, 82, 424, 470)]
    lathe([(17, 0), (16.6, -20), (0, -21)], (D['x'], 418, 0), 'hole', 32, ring=True); lathe([(16.8, .1), (16.8, 1), (20, 1), (20.4, .1)], (D['x'], 418, 0), 'steel', 40, ring=True)
    # the hole: a moulded bowl with a printed spiral that turns, lamps behind it, a chrome ring round the top and a pipe in the middle
    R = H['r']; at = (H['x'], H['y'], 0); prof = [(R * (1 - i / 27), -46 * (i / 27) ** 1.7 - 1.2) for i in range(19)]; lathe(prof, at, 'swirl', 72, uv=lambda v, n: (.5 + (v.x - H['x']) / R / 2, .5 - (v.y - H['y']) / R / 2), part='none', move='funnel', name='funnel', ring=True)
    lathe([(R - .4, -2), (R - .4, .8), (R + .6, 2), (R + 3.2, 2), (R + 4.2, .2)], at, 'chrome', 96, ring=True); r0 = prof[-1]; lathe([(r0[0] + 2.4, r0[1] + 1.4), (r0[0] + 1, r0[1] + 2.6), (r0[0] - 1.4, r0[1] + 1.6), (r0[0] - 2, r0[1] - 4), (r0[0] - 2, r0[1] - 34), (0, r0[1] - 34)], at, 'soot', 48, ring=True)
    for a in range(5): l = lamp('POINT', (H['x'] + 44 * math.cos(a * 1.2566), H['y'] + 44 * math.sin(a * 1.2566), 9), 2.0, (1, .42, .12), 'gi', .16, space='T')

    # ---------- targets, and the plastics over them
    for i, d in enumerate(T['faces']): target(d, d['w'] - 1.6, 'face', True, f'drop{i}')
    for B, ps, ls in ((T['blockL'], [(130, 393), (188, 424), (136, 460), (126, 428)], [(152, 414), (160, 436), (138, 438)]), (T['blockR'], [(342, 396), (300, 422), (298, 432), (340, 452), (343, 424)], [(326, 418), (318, 434), (334, 436)])):
        B = [tuple(p) for p in B]; [post(x, y, 'bluePost', 33, 5, top=False) for x, y in ps]; strip(B + B[:1], 1.4, 0, 24, 'brushed'); plastic(B, 33, 2, ps); [bulb(x, y, 13, 1.1) for x, y in ls]

    # ---------- the launch pad: a deck on its own frame
    deck = [(352, 104), (364, 86), (400, 104), (432, 134), (456, 176), (456, 384), (406, 384), (350, 384)]; prism(deck, 0, 20, 'navy', bevel=1); plastic(deck, 20, .5, [(360, 112), (446, 184), (447, 374), (360, 374), (357, 246)])
    top = 21.6; X, Y = PAD['x'], PAD['y']; lathe([(37, top), (37, top + 5), (35.5, top + 6.4), (31, top + 6.6), (31, top + 10), (29.6, top + 11), (0, top + 11)], (X, Y, 0), 'brushed', 56); [screw(X + 34 * math.cos(a * .6283), Y + 34 * math.sin(a * .6283), top + 6.3, 1.7) for a in range(10)]
    for a in range(8): lathe([(3.9, top + 11), (3.9, top + 12), (3, top + 12.8), (0, top + 13)], (X + 23.5 * math.cos(a * .7854 + .2), Y + 23.5 * math.sin(a * .7854 + .2), 0), 'padGlow', 16, part='none', move='padlight')
    # the tower beside it: painted steel, four legs, cross-braces, two arms
    tx, ty, w, TOP = 439, 206, 10, 118; leg = lambda a, b, h: (tx + a * w, ty + b * w, h); [tube([leg(a, b, top), leg(a, b, TOP)], 1.5, 'gantry', 8) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    for i, h in enumerate(range(int(top) + 12, TOP - 2, 17)):
        for a, b, c, d in ((-1, 1, 1, 1), (-1, -1, -1, 1), (1, -1, 1, 1), (-1, -1, 1, -1)): tube([leg(a, b, h), leg(c, d, h)], 1, 'gantry', 6); (h + 17 < TOP + 3) and tube([leg(a, b, h), leg(c, d, h + 17)] if i % 2 else [leg(c, d, h), leg(a, b, h + 17)], .8, 'gantry', 6)
    box(tx, ty, TOP, 27, 27, 2.6, 'gantry'); lathe([(2.2, TOP + 2.6), (2.2, TOP + 5), (3.6, TOP + 5), (3.6, TOP + 9), (2.4, TOP + 12), (0, TOP + 12.6)], (tx, ty, 0), 'beacon', 16, part='none', move='beacon'); [tube([(tx, ty, h), (X + 9, Y - 5, h)], 1.7, 'gantry', 8, move='arm') for h in (72, 96)]
    # the rocket: turned and chromed, with a red nose and red tips on its fins
    k = .74; z = top + 14; at = (X, Y, z); g = dict(move='rocket'); s = lambda p: [(r * k, h * k) for r, h in p]
    lathe(s([(0, 5), (8, 5), (10, 9), (12, 16), (14.4, 34), (14.4, 56), (13.6, 68), (12.4, 78)]), at, 'hull', 48, **g); lathe(s([(12.5, 77), (12.7, 78), (12.3, 80), (10.7, 90)]), at, 'red', 48, **g); lathe(s([(10.7, 90), (7.6, 103), (3.6, 115), (1.2, 122), (.9, 134), (0, 134)]), at, 'hull', 48, **g); lathe(s([(14.6, 38), (15.1, 38.6), (15.1, 41.4), (14.6, 42)]), at, 'soot', 48, **g); lathe(s([(5, 6), (8.6, -3), (7.6, -3), (4, 5)]), at, 'soot', 32, **g)
    for i in range(4):
        a = i * 1.5708 + .6; c, q = math.cos(a), math.sin(a)
        for pts, m in (([(12, 40), (22, 23), (22, -4), (11, 10)], 'hull'), ([(22, 23), (27, 14), (27, -8), (22, -8)], 'red')): mesh([P(X + (c * r + e * q) * k, Y + (q * r - e * c) * k, z + h * k) for e in (-1.3, 1.3) for r, h in pts], BOX, m, bevel=.5, **g)
    lathe(s([(5.2, 0), (5.2, 2), (4.2, 3), (0, 3.4)]), (X, Y + 13.6 * k, z + 60 * k), 'sky', 24, axis='y', **g); lathe([(3.4, -46), (3.4, 4)], at, 'chrome', 20, **g)
    lamp('POINT', (X, Y, top + 15), 1.6, (1, .5, .15), 'gi', .05, space='T'); lamp('POINT', (X - 40, Y + 46, 70), 16, (1, 1, 1), 'f0', .15, space='T')

    # ---------- the ball lock on the left: a black channel, three balls waiting in a row, a lit sign over it
    side = [(66, 330), (70, 250), (84, 194), (106, 158), (121, 142), (121, 384), (66, 384)]; prism(side, 0, 12, 'navy', bevel=1); plastic(side, 12, -.5, [(74, 376), (113, 376), (113, 166)]); strip([(122, 446), (122, 131)], 2, 0, 25, 'brushed')
    L = T['rails']['lock']; channel(L, 236, 'ribbed', None, wall=12, part='table', lip='chrome', k0=20, mouth=8); flap(L, 25); [stand(L, d, 22, 'chrome') for d in (110, 185)]; wires(L, 226, open_=join(L, (90, 190), (36, 196), (92, 140))); props(L, (360, 500, 640))
    for x in (55, 129): tube([(x, 127, 0), (x, 127, 118)], 1.8, 'steel')
    c, s_ = math.cos(-.5), math.sin(-.5); q = lambda X_, u, z_: P(92 + X_, 127 + z_ * c - u * s_ * -1 * -1, 112 + u * c + z_ * -s_); slabat(q, -46, 46, -12, 12, -4, 0, 'brushed'); decal(q, -44.5, 44.5, -10.8, 10.8, .25, 'lockSign', (0, -.88, .48), part='none', move='lockSign')

    # ---------- the assist ramp: sea-green channel that runs round the hole and joins the lock
    A = T['rails']['assist']; a, b = rail(A)(A['fork'] + 30), T['rails']['spiral']['via'][2]; SIDE = 1 if (b[0] - a[0]) * -a[4] + (b[1] - a[1]) * a[3] > 0 else -1; channel(A, near(A, 88, 141), 'clearGreen', 'ramp_assist', wall=20, mouth=6, N=130, open_=(SIDE, A['fork'] - 26, A['fork'] + 112)); flap(A, 25); on = rail(A)
    [prop(x, y, rail(A)(near(A, *p))[:2], rail(A)(near(A, *p))[2]) for x, y, p in ((362, 246, (322, 266)), (116, 190, (150, 180)), (366, 330, (372, 332)))]
    wires(T['rails']['spiral'], 72); K = T['rails']['dock']; wires(K, 26); props(K, (360, 500, 640), right=491); [lathe([(2.4, 0), (2.4, h), (0, h + 1)], (x, y, 0), 'steel', 12) for x, y, h in ((354, 262, 116), (366, 168, 120), (462, 176, 112))]

    # ---------- the dock: a brushed arch over the hole
    q = lambda X_, u, z_: P(D['x'] + X_, 413 + z_, u); ar = [(-25, 0), (-25, 34), (-18, 46), (18, 46), (25, 34), (25, 0), (17, 0)] + [(17 * math.cos(a), 16 + 17 * math.sin(a)) for a in [i / 14 * 3.1416 for i in range(15)]] + [(-17, 0)]; n = len(ar)
    mesh([q(a, b, z_) for z_ in (0, 19) for a, b in ar], [tuple(range(n)), tuple(range(n, 2 * n))] + [(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)], 'brushed', bevel=.8); slabat(lambda a, u, z_: q(a, u + 40, z_ + 23), -21, 21, -7, 7.6, -3, 0, 'brushed'); decal(lambda a, u, z_: q(a, u + 40, z_ + 23), -20, 20, -6.4, 7, .25, 'dockSign', (0, -1, 0), part='none', move='dockSign'); strip([(407, 398), (407, 446)], 1.6, 0, 24, 'brushed')

    # ---------- bumpers, slings, flippers and the rest
    for i, b in enumerate(T['bumpers']): bumper(i, b); cap(i, b, 'capSide', 'cap')
    slings(T, posts='bluePost', lane='bluePost', rub='redRubber', kick='yellow'); spinner(T['spinner']['y']); flippers(T['flippers'], bat='white2', rub='red', cap='navy'); apron(); plunger(); pins(T['pinTop'], tip='red')
    F = T['flippers'][2]; post(486, 522, 'bluePost', 26, 4.6)
    dome(125, 114, '#2a6cff', 6, 18, 'domeB', .9); dome(-.5, 556, '#ff7a1c', 39, 16, 'domeA', .8); dome(-.5, 690, '#ff7a1c', 39, 16, 'domeA', .8); lamp('POINT', (H['x'], 60, 90), 22, (1, 1, 1), 'f0', .2, space='T')
    edges(left=(350, 430, 500, 620, 744), lane=(590, 640, 700, 760), arch=(196, 214, 232, 248, 262, 278, 292, 308, 326, 344), k=1.05, color=(1, .66, .36)); [bulb(x, y, 12, .85, color=(1, .66, .36)) for x, y in ((450, 196), (446, 300), (366, 100))]
    # on the shelf at the back: a ringed planet and a dish that listens
    at = (36, 26, 30); lathe([(9, 0), (9, 2), (2, 3), (2, 26)], at, 'chrome', 24); ball(19, (36, 26, 74), 'planet' if 'planet' in MATS else M('planet', '#d8792c', .3, coat=.6).name, 32); q = lambda r, a, h: P(36 + r * math.cos(a), 26 + r * math.sin(a) * .9, 74 + h + r * math.cos(a) * .34); n = 56; mesh([q(r, i / n * 6.2832, h) for r, h in ((25, 0), (35, 0), (35, .9), (25, .9)) for i in range(n)], [(j * n + i, j * n + (i + 1) % n, (j + 1) % 4 * n + (i + 1) % n, (j + 1) % 4 * n + i) for j in range(4) for i in range(n)], M('ringP', '#e8d2a0', .3).name)
    M('foil', '#c9973a', .32, 1); M('cell', '#16307c', .12, coat=1); lathe([(8, 0), (8, 3), (2, 4), (2, 34)], (496, 28, 30), 'chrome', 24); box(496, 28, 62, 13, 13, 19, 'foil', bevel=1.2)
    for e in (-1, 1):
        for i in range(2): box(496 + e * (17 + i * 15), 28, 65, 13.6, 1.4, 13.6, 'cell', bevel=.3); [box(496 + e * (17 + i * 15) + d, 28, 64.8, .5, 1.9, 14, 'steel', bevel=0) for d in (-6.8, 0, 6.8)]
    lathe([(0, 4), (3, 3.4), (8, 0), (8.6, -.6)], (496, 36, 88), 'white2', 28, axis='y'); tube([(496, 30, 80), (496, 36, 88)], 1, 'steel')
    bulb(110, 20, 40, .8); bulb(430, 20, 40, .8)
