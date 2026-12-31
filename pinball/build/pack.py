"""Build step 5: python pack.py <work folder> <pinball/js> <machines...>. Everything the game needs, as scripts, so it also runs straight from a folder.
Each machine gets <js>/<machine>/data; what the machines share goes to <js>/hall/pictures.js, which is written when their own steps 1 and 2 have been done for all three."""
import sys, json, base64, io, os, numpy as np
from PIL import Image
W, O, IDS = sys.argv[1] + '/', sys.argv[2] + '/', sys.argv[3:]; R = np.random.default_rng(1); TOP = 12; ALL = ('comet', 'orbit', 'manor'); total = 0
SIZE = dict(apron=(1434, 390), flankWorn=(1536, 768), carpet=(1536, 1536), boards=(512, 512), shingles=(512, 512), rind=(512, 512), swirl=(768, 768))   # smaller than they were drawn; the rest stays as it is, up to a width of 256 for the small things
SMALL = ('cap', 'drop', 'face', 'grin', 'clockFace', 'doorLeaf', 'pane'); CLEAR = ('backglassLit', 'pane', 'grin', 'lit'); FINE = dict(fieldWood=88, backglassLit=88, lit=84, carpet=80)
SHARED = ['carpet', 'maple', 'walnut'] + [f'screen{i}' for i in range(4)] + [m + p for m in ALL for p in ('Glass', 'Field', 'Flank')]
def webp(im, q): b = io.BytesIO(); im.save(b, 'WEBP', quality=q, method=6, exact=False, alpha_quality=80); return b.getvalue()
def light(a, q, size=None):   # brightness 0..12, packed so the dark end keeps its steps. Rows start at the bottom, as the pictures do in the game
    v = (np.clip(a.astype(np.float32), 0, TOP) / TOP) ** (1 / 2.6) * 255 + R.random(a.shape) - .5; im = Image.fromarray(np.clip(np.round(v), 0, 255).astype(np.uint8)[::-1]); return webp(im.resize(size, Image.LANCZOS) if size else im, q)
def art(folder, n):
    f = folder + n + '.png'; f = f if os.path.exists(f) else W + 'hall/' + n + '.png'; im = Image.open(f).convert('RGBA' if n.startswith(CLEAR) else 'RGB'); s = SIZE.get(n) or (im.size if im.width <= 256 or not n.startswith(SMALL) else (256, 256 * im.height // im.width)); return webp(im.resize(s, Image.LANCZOS) if s != im.size else im, FINE.get(n, 84))
def write(path, name, items):
    global total; os.makedirs(os.path.dirname(path), exist_ok=True); s = ''.join(f"{name}.put({json.dumps(n)}, '{base64.b64encode(b).decode()}');\n" for n, b in items); open(path, 'w').write(s); total += len(s); print(path[len(O):], len(s) // 1024, 'kB', {n: len(b) // 1024 for n, b in items if len(b) > 200000})
for id in IDS:
    A = W + id + '/'; L = lambda n: np.load(A + f'lm-{n}.npy'); put = lambda f, items: write(f'{O}{id}/data/{f}.js', id.capitalize() + '.data', items); flash = lambda p, size: light(np.stack([L(f'{p}-f{i}').astype(np.float32).mean(2) for i in range(3)], 2), 84, size)
    put('shapes', [(n, open(A + n, 'rb').read()) for n in ('shapes.json', 'shapes.bin')])
    put('light', [(f'{p}-{l}', light(L(f'{p}-{l}'), 90)) for p in ('field', 'table') for l in ('gi', 'hall')] + [('field-flash', flash('field', (512, 1024))), ('table-flash', flash('table', (1024, 1024))), ('hall-all', light(L('hall-all'), 84)), ('env', light(np.load(A + 'env.npy'), 88))])
    put('field', [(n, art(A, n)) for n in ('fieldWood', 'lit')]); names = sorted({m['image'] for m in json.load(open(A + 'shapes.json'))['mats'].values() if m['image']} - {'fieldWood', *SHARED}); put('art', [(n, art(A, n)) for n in names])
if all(os.path.exists(f'{W}hall/{n}.png') or os.path.exists(f'{W}comet/{n}.png') for n in SHARED): write(O + 'hall/pictures.js', 'Hall', [(n, art(W + 'comet/' if n in ('maple', 'walnut') else W + 'hall/', n)) for n in SHARED])
print('total', round(total / 1048576, 1), 'MB')
