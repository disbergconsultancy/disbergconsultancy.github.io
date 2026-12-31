"""Build step 2: python textures.py <work folder> <machine>. Puts the print on real maple, lights the backglass with bulbs, weaves the carpet."""
import sys, os, math, numpy as np
from PIL import Image, ImageDraw, ImageFilter
WORK, ID = sys.argv[1:3]; D = f'{WORK}/{ID}/'; R = np.random.default_rng(4)
load = lambda n, m='RGBA': np.asarray(Image.open(D + n + '.png').convert(m), np.float32) / 255
def save(n, a): Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)).save(D + n + '.png'); print(n, a.shape)
def noise(h, w, sy, sx):
    """soft noise, one bump every sy, sx pixels; wraps round at the edges"""
    n = R.random((max(2, round(h / sy)), max(2, round(w / sx)))); n = np.pad(n, 2, mode='wrap'); im = Image.fromarray((n * 65535).astype(np.int32).astype(np.float32), 'F')
    H, W = n.shape; s = im.resize((round(W * w / (W - 4)), round(H * h / (H - 4))), Image.BICUBIC); a = np.asarray(s) / 65535; y, x = (a.shape[0] - h) // 2, (a.shape[1] - w) // 2; return a[y:y + h, x:x + w]
def wood(h, w, dark, light, scale=1, figure=1):
    """a plain-sawn board, grain running along h"""
    y, x = np.mgrid[0:h, 0:w].astype(np.float32); u = x / w * 5 * scale + 1.1 * noise(h, w, h / 2, w / 3) + .35 * noise(h, w, h / 6, w / 9)
    ring = np.abs((u * 3.1) % 1 - .5) * 2; ring = ring ** 1.6; pore = noise(h, w, 60, 1.6) * .6 + noise(h, w, 22, 1.1) * .4; pore = np.clip((pore - .60) * 5, 0, 1)
    k = .5 + .32 * (ring - .5) * figure + .3 * (noise(h, w, h / 3, 14) - .5) + .25 * (noise(h, w, 90, 5) - .5); k = np.clip(k, 0, 1)[..., None]
    return (np.array(dark) * (1 - k) + np.array(light) * k) * (1 - .30 * pore[..., None])
rgb = lambda s: tuple(int(s[i:i + 2], 16) / 255 for i in (1, 3, 5))

# playfield: ink sits on the wood, thin enough that a little grain comes through, and yellowed by its lacquer
f = load('field'); h, w = f.shape[:2]; m = wood(h, w, rgb('#b9854c'), rgb('#e6c08a'), 1.6); a = f[..., 3:]; grain = (m / m.mean((0, 1)))
ink = f[..., :3] * (1 + (grain - 1) * .16) * (1 - .05 * (noise(h, w, 7, 7)[..., None] - .5)); o = ink * a + m * (1 - a)
# worn lanes: lighter where balls have rolled for years, grey dirt round the posts and along the edges
wear = np.zeros((h, w), np.float32); im = Image.new('L', (w // 4, h // 4)); d = ImageDraw.Draw(im); k = w / 4 / 540
LANES = [[(253, 720), (253, 980)], [(82, 790), (150, 900), (230, 960)], [(424, 790), (356, 900), (276, 960)], [(39, 470), (39, 760)]]
for p in LANES + dict(comet=[[(253, 480), (253, 560)], [(170, 160), (285, 300)], [(320, 180), (330, 420)]], orbit=[[(93, 480), (150, 700)], [(378, 480), (300, 700)], [(431, 470), (330, 760)]], manor=[[(268, 330), (258, 520)], [(366, 480), (290, 720)], [(425, 480), (330, 740)]])[ID]: 
    d.line([(x * k, y * k) for x, y in p], fill=150, width=int(34 * k), joint='curve')
wear = np.asarray(im.filter(ImageFilter.GaussianBlur(9 * k)).resize((w, h), Image.BICUBIC), np.float32) / 255 * np.clip((noise(h, w, 60, 30) - .3) * 1.8, 0, 1)
o = o * (1 - .22 * wear[..., None]) + np.array([.80, .70, .55]) * .22 * wear[..., None]
dirt = np.clip((noise(h, w, 420, 420) - .55) * 2, 0, 1) * .16 + np.clip((noise(h, w, 90, 90) - .6) * 2, 0, 1) * .10
im = Image.new('L', (w, h)); d = ImageDraw.Draw(im); q = w / 540
for _ in range(900):   # hairlines, mostly along the way the ball travels
    x, y, l, t = R.random() * w, R.random() * h, R.random() * 190 + 20, math.pi / 2 + R.normal() * .55; d.line([(x, y), (x + math.cos(t) * l / 2 + R.normal() * 6, y + math.sin(t) * l / 2), (x + math.cos(t) * l, y + math.sin(t) * l)], fill=int(40 + R.random() * 90), width=1)
hair = np.asarray(im.filter(ImageFilter.GaussianBlur(.6)), np.float32)[..., None] / 255
o = o * (1 - dirt[..., None]) * np.array([1, .975, .90]) ; o = o * (1 - .35 * hair) + .25 * hair * .5
save('fieldWood', o)

save('maple', wood(1024, 256, rgb('#9a6a38'), rgb('#d8aa70'), .6)); save('walnut', wood(1024, 512, rgb('#2a150b'), rgb('#6b3d20'), 1))
# sprayed cabinet art, scuffed down to the filler at the edges
for n in ['flank', 'front']:
    a = load(n, 'RGB'); h, w = a.shape[:2]; s = np.clip((noise(h, w, 260, 260) * .5 + noise(h, w, 5, 9) * .5 - .80) * 14, 0, 1)[..., None]; grime = (noise(h, w, 240, 240) - .5)[..., None]; save(n + 'Worn', (a * (1 - s) + np.array([.36, .26, .18]) * s) * (1 - .22 * np.clip(grime + .2, 0, 1)) * np.array([1, .97, .9]))

# backglass: brighter in front of each bulb. The score windows are holes
b = load('backglass', 'RGB'); h, w = b.shape[:2]; y, x = np.mgrid[0:h, 0:w] / (h / 860); l = np.zeros((h, w), np.float32)
for by in range(70, 640, 125):
    for bx in range(80, 1200, 130): l += np.exp(-((x - bx - (by // 125 % 2) * 60) ** 2 + (y - by) ** 2) / (2 * 62 ** 2))
l = np.clip(l, 0, 1.5) * (y < (632 if ID == 'comet' else 598)) + (.55 if ID == 'comet' else .2) * (y >= (632 if ID == 'comet' else 598)); TUBE = .5 + .75 * np.exp(-((y - 300) / 230) ** 2)      # the later machine has two fluorescent tubes behind its glass
l = l if ID != 'orbit' else TUBE * (y < 598) + .16 * (y >= 598)
lin = b ** 2.2 * (.42 + .72 * l[..., None]); alpha = Image.new('L', (w, h), 255); d = ImageDraw.Draw(alpha); s = h / 860
if ID == 'comet':
    for i in range(7): X = 28 + i * 92 + (12 if i > 0 else 0) + (12 if i > 3 else 0); d.rounded_rectangle([X * s, 664 * s, (X + 84) * s, 788 * s], 8 * s, fill=0)
    d.rounded_rectangle([20 * s, 798 * s, 1180 * s, 850 * s], 8 * s, fill=0)
    for i in (1, 2, 3): c = 770 + i * 96; d.ellipse([(c - 37) * s, (726 - 37) * s, (c + 37) * s, (726 + 37) * s], fill=0)
else: d.rounded_rectangle([v * s for v in dict(orbit=(280, 628, 920, 826), manor=(275, 625, 925, 829))[ID]], 9 * s, fill=0)
edge = np.asarray(alpha.filter(ImageFilter.MaxFilter(3)), np.float32) / 255; ring = np.asarray(alpha.filter(ImageFilter.MinFilter(9)), np.float32) / 255; gold = np.clip(edge - ring, 0, 1)[..., None]; lin = lin * (1 - gold * (ID == 'comet')) + np.array(rgb('#ffc933')) ** 2.2 * .6 * gold * (ID == 'comet'); aa = np.asarray(alpha, np.float32)[..., None] / 255
im = Image.fromarray((np.clip(np.concatenate([np.clip(lin, 0, 1) ** (1 / 2.2), aa], 2), 0, 1) * 255).astype(np.uint8)); im.resize((1800, 1290), Image.LANCZOS).save(D + 'backglassLit.png')

# how this machine looks to someone who plays the one next to it
os.makedirs(WORK + '/hall', exist_ok=True); g = Image.open(D + 'backglassLit.png').convert('RGBA'); base = Image.new('RGBA', g.size, '#050304'); s = Image.open(D + 'score.png').convert('RGBA'); X, Y, W_, H_ = [v * g.width / 1200 for v in dict(comet=(0, 650, 1200, 210), orbit=(276, 624, 648, 206), manor=(270, 620, 660, 214))[ID]]; base.paste(s.resize((round(W_), round(H_)), Image.LANCZOS), (round(X), round(Y))); base.alpha_composite(g)
base.convert('RGB').resize((900, 645), Image.LANCZOS).save(f'{WORK}/hall/{ID}Glass.png'); Image.open(D + 'fieldWood.png').resize((540, 1080), Image.LANCZOS).save(f'{WORK}/hall/{ID}Field.png'); Image.open(D + 'flankWorn.png').resize((1024, 512), Image.LANCZOS).save(f'{WORK}/hall/{ID}Flank.png')
if ID != 'comet': sys.exit()                  # the hall itself is made once
D = WORK + '/hall/'

# carpet with everything an arcade carpet has to have
N = 2048; S = 2; im = Image.new('RGB', (N * S, N * S), '#0d0b1c'); d = ImageDraw.Draw(im); col = ['#e8357f', '#23b7c9', '#f2b32a', '#7a45d8', '#48b862', '#ea6a2a']
def every(f):
    for ox in (-N * S, 0, N * S):
        for oy in (-N * S, 0, N * S): f(ox, oy)
for i in range(120): x, y, r = R.random() * N * S, R.random() * N * S, 3 + R.random() * 9; c = col[i % 6]; every(lambda ox, oy: d.ellipse([x + ox - r, y + oy - r, x + ox + r, y + oy + r], fill=c))
for gy in range(6):
    for gx in range(6):
        i = gy * 6 + gx; x, y = (gx + .5 + R.normal() * .12 + (gy % 2) * .5) * N * S / 6, (gy + .5 + R.normal() * .12) * N * S / 6; r = (80 + R.random() * 70) * S / 2 * 1.3; t = R.random() * 6.28; c = col[(i * 5 + gy) % 6]; kind = (i * 7 + gy * 3) % 5
        if kind == 0: every(lambda ox, oy: d.line([(x + ox + math.cos(t) * (j - 30) * r / 14 - math.sin(t) * math.sin(j * .55) * r * .34, y + oy + math.sin(t) * (j - 30) * r / 14 + math.cos(t) * math.sin(j * .55) * r * .34) for j in range(61)], fill=c, width=int(15 * S / 1.4), joint='curve'))
        if kind == 1: every(lambda ox, oy: d.polygon([(x + ox + math.cos(t + a) * r, y + oy + math.sin(t + a) * r) for a in (0, 2.09, 4.19)], outline=c, width=int(13 * S / 1.4)))
        if kind == 2: every(lambda ox, oy: (d.ellipse([x + ox - r * .6, y + oy - r * .6, x + ox + r * .6, y + oy + r * .6], fill=c), d.line([(x + ox + math.cos(j / 30 * 6.283) * r * 1.15 * math.cos(t) - math.sin(j / 30 * 6.283) * r * .3 * math.sin(t), y + oy + math.cos(j / 30 * 6.283) * r * 1.15 * math.sin(t) + math.sin(j / 30 * 6.283) * r * .3 * math.cos(t)) for j in range(31)], fill=col[(i + 2) % 6], width=int(9 * S / 1.4))))
        if kind == 3: every(lambda ox, oy: d.polygon([(x + ox + math.cos(t + j * math.pi / 5) * r * (1 if j % 2 else .45), y + oy + math.sin(t + j * math.pi / 5) * r * (1 if j % 2 else .45)) for j in range(10)], fill=c))
        if kind == 4: every(lambda ox, oy: d.line([(x + ox + math.cos(t) * j * r * .36 + math.sin(t) * (j % 2) * r * .45, y + oy + math.sin(t) * j * r * .36 - math.cos(t) * (j % 2) * r * .45) for j in range(-3, 4)], fill=c, width=int(14 * S / 1.4), joint='curve'))
c = np.asarray(im.resize((N, N), Image.LANCZOS), np.float32) / 255; tuft = .55 * R.random((N, N)) + .45 * noise(N, N, 3, 3); flat = noise(N, N, 300, 300); save('carpet', c * (.45 + .8 * tuft[..., None]) * (.72 + .5 * flat[..., None]) * .85 + .012)

# screens of the video games at the back
for n, (bg, cs) in enumerate([('#050a22', ['#3df0ff', '#ff4f8b', '#fff']), ('#1a0514', ['#ffcf33', '#ff5a2a', '#6cf']), ('#04140c', ['#5cff7a', '#fff36b', '#ff4f8b']), ('#120a2a', ['#ff8bf0', '#7af', '#ffe36b'])]):
    im = Image.new('RGB', (320, 240), bg); d = ImageDraw.Draw(im)
    if n == 0:
        for r in range(4):
            for q in range(9): x, y = 34 + q * 29, 40 + r * 22; d.rectangle([x, y, x + 15, y + 9], fill=cs[r % 2]); d.rectangle([x + 3, y - 4, x + 12, y + 13], fill=cs[r % 2]); d.point((x + 4, y + 3), fill=bg)
        d.rectangle([150, 214, 176, 222], fill='#fff'); d.line([(163, 210), (163, 150)], fill='#fff', width=2)
    if n == 1:
        for j in range(12): v = 120 + 120 * (j / 12) ** 2; d.line([(0, v), (320, v)], fill=cs[1], width=2)
        for j in range(-10, 11): d.line([(160 + j * 9, 120), (160 + j * 70, 240)], fill=cs[1], width=2)
        d.ellipse([110, 34, 210, 134], fill=cs[0]); d.rectangle([0, 121, 320, 124], fill=cs[1]); d.polygon([(130, 222), (190, 222), (178, 196), (142, 196)], fill=cs[2])
    if n == 2:
        for y in range(14, 230, 24):
            for x in range(14, 310, 24): d.rectangle([x, y, x + 3, y + 3], fill=cs[1])
        for x, y, a, b in [(40, 30, 90, 40), (180, 30, 100, 40), (40, 110, 40, 90), (120, 100, 80, 16), (220, 130, 60, 70), (110, 160, 80, 40)]: d.rounded_rectangle([x, y, x + a, y + b], 8, outline=cs[0], width=4)
        d.pieslice([92, 72, 118, 98], 30, 330, fill=cs[1]); d.ellipse([200, 100, 220, 122], fill=cs[2])
    if n == 3:
        for i in range(70): x, y = R.random() * 320, R.random() * 240; d.rectangle([x, y, x + 1, y + 1], fill='#fff')
        for x, y, q in [(70, 60, 30), (230, 90, 40), (130, 160, 22)]: d.polygon([(x + math.cos(j) * q * (.8 + .3 * R.random()), y + math.sin(j) * q * (.8 + .3 * R.random())) for j in np.arange(0, 6.2, .7)], outline=cs[n % 3], width=3)
        d.polygon([(170, 120), (160, 146), (170, 140), (180, 146)], outline='#fff', width=2)
    a = np.asarray(im.resize((640, 480), Image.NEAREST).filter(ImageFilter.GaussianBlur(1.1)), np.float32) / 255; a *= (.62 + .38 * np.sin(np.arange(480) / 480 * math.pi * 240) ** 2)[:, None, None]; save(f'screen{n}', a)
