"""Build step 5: python pack.py <art> <pinball/js/comet/data>. Everything the game needs, as scripts, so it also runs straight from a folder."""
import sys, json, base64, io, os, numpy as np
from PIL import Image
A, O = sys.argv[1] + '/', sys.argv[2] + '/'; os.makedirs(O, exist_ok=True); R = np.random.default_rng(1); TOP = 12; files = {}
def webp(im, q): b = io.BytesIO(); im.save(b, 'WEBP', quality=q, method=6, exact=False, alpha_quality=80); return b.getvalue()
def light(a, q, size=None):   # brightness 0..12, packed so the dark end keeps its steps. Rows start at the bottom, as the pictures do in the game
    v = (np.clip(a.astype(np.float32), 0, TOP) / TOP) ** (1 / 2.6) * 255 + R.random(a.shape) - .5; im = Image.fromarray(np.clip(np.round(v), 0, 255).astype(np.uint8)[::-1]); return webp(im.resize(size, Image.LANCZOS) if size else im, q)
def add(f, n, b): files.setdefault(f, []).append((n, b))
L = lambda n: np.load(A + f'lm-{n}.npy')
add('shapes', 'shapes.json', open(A + 'shapes.json', 'rb').read()); add('shapes', 'shapes.bin', open(A + 'shapes.bin', 'rb').read())
for p in ('field', 'table'):
    for l in ('gi', 'hall'): add('light', f'{p}-{l}', light(L(f'{p}-{l}'), 90, None))
    add('light', f'{p}-flash', light(np.stack([L(f'{p}-f{i}').astype(np.float32).mean(2) for i in range(3)], 2), 84, (512, 1024) if p == 'field' else (1024, 1024)))
add('hall', 'hall-all', light(L('hall-all'), 84)); add('hall', 'env', light(np.load(A + 'env.npy'), 88))
def art(f, n, size=None, q=86, mode='RGB'):
    im = Image.open(A + n + '.png').convert(mode); add(f, n, webp(im.resize(size, Image.LANCZOS) if size else im, q))
art('field', 'fieldWood', None, 88); art('field', 'lit', None, 84, 'RGBA'); art('art', 'plastics', None, 86); art('art', 'backglassLit', None, 88, 'RGBA'); art('art', 'apron', (1434, 390)); art('art', 'flankWorn', (1536, 768)); art('art', 'frontWorn')
for n, s in dict(maple=None, walnut=None, spinner=None, cap0=(256, 256), cap1=(256, 256), cap2=(256, 256), bull0=None, bull1=None, bull2=None, drop0=(128, 128), drop1=(128, 128), drop2=(128, 128), drop3=(128, 128), drop4=(128, 128)).items(): art('art', n, s)
art('hall', 'carpet', (1536, 1536), 80)
for m in ('orbit', 'manor'): art('hall', m + 'Glass', None, 84); art('hall', m + 'Field', (540, 1080), 82); art('hall', m + 'Flank', (1024, 1024 * Image.open(A + m + 'Flank.png').height // Image.open(A + m + 'Flank.png').width), 82)
for i in range(4): art('hall', f'screen{i}', None, 80)
tot = 0
for f, l in files.items():
    s = ''.join(f"Comet.data.put({json.dumps(n)}, '{base64.b64encode(b).decode()}');\n" for n, b in l); open(O + f + '.js', 'w').write(s); tot += len(s); print(f, len(s) // 1024, 'kB', {n: len(b) // 1024 for n, b in l if len(b) > 200000})
print('total', round(tot / 1048576, 1), 'MB')
