"""Build step 4: python bake.py <work folder> <machine> prep            joins, unwraps, writes scene.blend and the shapes
                 python bake.py <work folder> <machine> light <map> <layer> <samples> <width>
                 python bake.py <work folder> <machine> env <samples>"""
import sys, time; sys.path.insert(0, __file__.rsplit('/', 1)[0])
import kit; from kit import *; import numpy as np, scene
work, id, what = sys.argv[1:4]; art = work + '/' + id; BL = art + '/scene.blend'
def join(objs, name):
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in objs]; bpy.context.view_layer.objects.active = objs[0]
    if len(objs) > 1: bpy.ops.object.join()
    objs[0].name = name; return objs[0]
def pack(L, px, detail, gap=3):
    """lay all islands of these things in one square, as large as they fit, with a few pixels between them"""
    n = [len(o.data.loops) for o in L]; at = np.cumsum([0] + n); uv, pos, fine = np.empty((at[-1], 2)), np.empty((at[-1], 3)), np.empty(at[-1])
    for i, o in enumerate(L):
        a = np.empty(n[i] * 2, np.float32); o.data.uv_layers['lm'].uv.foreach_get('vector', a); uv[at[i]:at[i + 1]] = a.reshape(-1, 2); a = np.empty(len(o.data.vertices) * 3, np.float32); o.data.vertices.foreach_get('co', a); v = np.empty(n[i], np.int32); o.data.loops.foreach_get('vertex_index', v); pos[at[i]:at[i + 1]] = a.reshape(-1, 3)[v]; fine[at[i]:at[i + 1]] = detail(o)
    up = list(range(at[-1]))
    def find(a):
        while up[a] != a: up[a] = up[up[a]]; a = up[a]
        return a
    for i, o in enumerate(L):
        seen, q = {}, np.round(uv[at[i]:at[i + 1]] * 2e5).astype(int).tolist()
        for f in o.data.polygons:
            r = at[i] + f.loop_start
            for l in range(f.loop_start, f.loop_start + f.loop_total):
                up[find(at[i] + l)] = find(r); k = (o.data.loops[l].vertex_index, *q[l])
                if k in seen: up[find(at[i] + l)] = find(seen[k])
                else: seen[k] = at[i] + l
    root = np.array([find(a) for a in range(at[-1])]); _, isl = np.unique(root, return_inverse=True); order = np.argsort(isl, kind='stable'); cut = np.concatenate([[0], np.flatnonzero(np.diff(isl[order])) + 1, [len(order)]]); size = []
    for i in range(len(cut) - 1):   # turn each island so that its box is smallest, lying down
        j = order[cut[i]:cut[i + 1]]; q = uv[j]; best = None; w = np.maximum(np.ptp(q, 0), 1e-9); q = (q - q.mean(0)) / w; m = np.linalg.lstsq(q, pos[j] - pos[j].mean(0), rcond=None)[0]; g = m @ m.T; q = q @ np.linalg.cholesky(g + np.eye(2) * (np.trace(g) * 1e-6 + 1e-12)) * fine[j[0]]   # as large and as wide as it really is: unwrapping leaves things stretched
        for t in np.linspace(0, np.pi / 2, 19)[:-1]:
            r = q @ np.array([[np.cos(t), -np.sin(t)], [np.sin(t), np.cos(t)]]); w = np.ptp(r, 0)
            if best is None or w[0] * w[1] < best[0] * .98: best = (w[0] * w[1], r, w)
        r, w = best[1:]; r = r - r.min(0)
        if w[1] > w[0]: r = np.stack([r[:, 1], w[0] - r[:, 0]], 1); w = w[::-1]
        uv[j] = r; size.append(np.maximum(w, 1e-6))
    size = np.array(size); todo = np.lexsort((-size[:, 0], -size[:, 1]))
    def lay(k):   # skyline: always the lowest free spot
        k = np.minimum(k, .97 / size[:, 0])   # one very long strip must not make everything else small
        W = np.maximum(1, np.ceil(size[:, 0] * k * px)).astype(int) + gap; H = np.maximum(1, np.ceil(size[:, 1] * k * px)).astype(int) + gap; sky, out = np.zeros(px, int), np.zeros((len(size), 2), int)
        for i in todo:
            m = np.lib.stride_tricks.sliding_window_view(sky, W[i])[::max(1, W[i] // 16)].max(1); x = int(m.argmin()) * max(1, W[i] // 16); y = int(m.min())
            if y + H[i] > px: return None
            sky[x:x + W[i]] = y + H[i]; out[i] = x, y
        return out
    lo, hi = 1e-4, 10.
    for _ in range(20):
        k = (lo + hi) / 2; o = lay(k); lo, hi = (k, hi) if o is not None else (lo, k)
    o = lay(lo); K = np.minimum(lo, .97 / size[:, 0])
    for i in range(len(cut) - 1): uv[order[cut[i]:cut[i + 1]]] = uv[order[cut[i]:cut[i + 1]]] * K[i] + (o[i] + gap / 2) / px
    for i, t in enumerate(L): t.data.uv_layers['lm'].uv.foreach_set('vector', uv[at[i]:at[i + 1]].astype(np.float32).ravel())
    print(len(size), 'islands, scale', round(lo, 3), 'boxes fill', round(float((size[:, 0] * size[:, 1]) @ (K * K)), 3))
game = lambda o: json.loads(o.data.materials[0]['game'])
def prep():
    info = scene.scene(id, art); groups = {}
    for o in kit.OBJ:
        g = game(o); lit = o['part'] not in ('none', 'lend') and g['kind'] not in ('metal', 'glow', 'glass', 'tint'); o['lit'] = lit; groups.setdefault((o['part'] if lit or o['part'] == 'lend' else 'none', o['move'], g['name'], o['part'] == 'hall' or o['part'] == 'shell'), []).append(o)
    done = [(k, join(v, '|'.join(map(str, k)))) for k, v in groups.items()]; print(len(done), 'things')
    for part in ('table', 'hall'):
        L = [o for k, o in done if k[0] == part or (part == 'hall' and k[0] == 'shell')]; bpy.ops.object.select_all(action='DESELECT')
        for o in L: o.select_set(True); u = o.data.uv_layers.new(name='lm'); o.data.uv_layers.active = u
        bpy.context.view_layer.objects.active = L[0]; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0, area_weight=.2); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.object.mode_set(mode='OBJECT')
        detail = lambda o: .16 if o.name.startswith('shell') else ({'flank': .34, 'blackWood': .27, 'front': .42, 'doorBlack': .3, 'maple': .8, 'apron': 1.5, 'hole': .3, 'plastics': 1.5, 'cream': 1.4, 'walnut': .8, 'ribbed': .6, 'navy': .7, 'shingles': .9, 'trim': .6, 'iron': .5, 'bark': .6, 'wax': .7} if part == 'table' else {'vside0': .4, 'vside1': .4, 'vside2': .4, 'vside3': .4, 'post': .36, 'ceiling': .2, 'trim': .3, 'panel': .3, 'counter': .3, 'blackWood': .5}).get(game(o)['name'], 1)     # big plain things need less detail
        pack(L, 2048 if part == 'table' else 3072, detail)
        a = np.concatenate([np.array([q.uv[:] for q in o.data.uv_layers['lm'].data]) for o in L]); print(part, len(L), 'uv', a.min(0), a.max(0))
    # the shapes, as the game wants them: X, height, z
    out, blob = [], bytearray(); used = {}
    for (part, move, m, far), o in done:
        me = o.data; me.calc_loop_triangles(); n = len(me.loops); pos = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', pos); pos = pos.reshape(-1, 3) / U; vi = np.empty(n, np.int32); me.loops.foreach_get('vertex_index', vi)
        p = pos[vi][:, [0, 2, 1]] * [1, 1, -1]; nr = np.empty(n * 3, np.float32); me.corner_normals.foreach_get('vector', nr); nr = nr.reshape(-1, 3)[:, [0, 2, 1]] * [1, 1, -1]
        uv = [np.zeros(n * 2, np.float32) for _ in range(2)]; me.uv_layers['uv'].uv.foreach_get('vector', uv[0]); 'lm' in me.uv_layers and me.uv_layers['lm'].uv.foreach_get('vector', uv[1]); uv = [u.reshape(-1, 2) for u in uv]
        lo, hi = p.min(0), p.max(0); size = np.maximum(hi - lo, 1e-3); q = np.round((p - lo) / size * 65535).astype(np.uint16); nq = np.round(nr * 127).astype(np.int8); image = bool(json.loads(me.materials[0]['game'])['image']); u0 = uv[0].astype(np.float32) if image else np.zeros((n, 2), np.float32); u1 = np.round(np.clip(uv[1], 0, 1) * 65535).astype(np.uint16)
        rec = np.zeros(n, dtype=[('p', '<u2', 4), ('n', 'i1', 4), ('l', '<u2', 2), ('u', '<f4', 2)]); rec['p'][:, :3] = q; rec['n'][:, :3] = nq; rec['l'] = u1; rec['u'] = u0
        un, inv = np.unique(rec, return_inverse=True); tri = np.empty(len(me.loop_triangles) * 3, np.int32); me.loop_triangles.foreach_get('loops', tri); ix = inv.reshape(-1)[tri].astype(np.uint32 if len(un) > 65535 else np.uint16)
        out.append(dict(part=part, move=move, mat=m, far=far, lo=lo.round(3).tolist(), size=size.round(3).tolist(), v=len(un), i=len(ix), at=len(blob), wide=len(un) > 65535)); blob += un.tobytes() + ix.tobytes(); blob += b'\0' * (-len(blob) % 4); used[m] = json.loads(me.materials[0]['game'])
    gc = info['back']; open(art + '/shapes.bin', 'wb').write(blob); json.dump(dict(things=out, mats=used, back=[*(WM @ Vector(gc))], tilt=TILT, glass=[info['w'], info['h']], pane=info['far'], lamps=[(round(a, 1), round(b, 1), round(c, 1)) for a, b, c in kit.LAMPS]), open(art + '/shapes.json', 'w')); print('shapes', len(blob) // 1024, 'kB', sum(o['i'] for o in out) // 3, 'triangles', sum(o['i'] for o in out if not o['far']) // 3, 'near')
    bpy.ops.wm.save_as_mainfile(filepath=BL)
def denoise(a, name):
    s = bpy.data.scenes.new('d'); h, w = a.shape[:2]; i = bpy.data.images.new('raw', w, h, float_buffer=True, alpha=False); i.colorspace_settings.name = 'Non-Color'; i.pixels.foreach_set(np.concatenate([a, np.ones((h, w, 1), np.float32)], 2).ravel().astype(np.float32)); raw = f'{art}/_raw.exr'; i.filepath_raw = raw; i.file_format = 'OPEN_EXR'; i.save(); i = bpy.data.images.load(raw); i.colorspace_settings.name = 'Non-Color'
    g = bpy.data.node_groups.new('dn', 'CompositorNodeTree'); s.compositing_node_group = g; g.interface.new_socket('Image', in_out='OUTPUT', socket_type='NodeSocketColor'); n, d, o = g.nodes.new('CompositorNodeImage'), g.nodes.new('CompositorNodeDenoise'), g.nodes.new('NodeGroupOutput'); n.image = i; g.links.new(n.outputs[0], d.inputs[0]); g.links.new(d.outputs[0], o.inputs[0]); c = bpy.data.objects.new('dc', bpy.data.cameras.new('dc')); s.collection.objects.link(c); s.camera = c
    s.render.compositor_device = 'CPU'; s.render.engine = 'CYCLES'; s.cycles.samples = 1; s.view_settings.view_transform = 'Raw'; s.render.resolution_x, s.render.resolution_y = w, h; s.render.image_settings.file_format = 'OPEN_EXR'; s.render.image_settings.color_depth = '32'; s.render.filepath = f'{art}/_dn.exr'; bpy.ops.render.render(write_still=True, scene='d'); r = bpy.data.images.load(f'{art}/_dn.exr', check_existing=False); r.colorspace_settings.name = 'Non-Color'; q = np.empty(w * h * 4, np.float32); r.pixels.foreach_get(q); q = q.reshape(h, w, 4)[..., :3]; np.save(f'{art}/{name}.npy', q.astype(np.float16)); print(name, 'mean', q.mean((0, 1)), 'top', np.percentile(q, 99.5))
GROUPS = {'hall': ('hall',), 'gi': ('gi',), 'all': ('hall', 'gi'), 'f0': ('f0',), 'f1': ('f1',), 'f2': ('f2',)}
def lights(layer):
    for o in bpy.data.objects:
        if o.type == 'LIGHT': o.hide_render = o['group'] not in GROUPS[layer]
    for m in bpy.data.materials:
        g = json.loads(m.get('game', '{}'))
        if g.get('glow') and ('gi' if g.get('own') else 'hall') not in GROUPS[layer]: m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 0
def light(part, layer, samples, width):
    bpy.ops.wm.open_mainfile(filepath=BL); s = bpy.context.scene; lights(layer); t = time.time(); 
    for o in bpy.data.objects:
        if o.name.startswith('lend|'): o.hide_render = True          # moving things that rest out of sight throw no shadow
    L = [o for o in bpy.data.objects if o.type == 'MESH' and (o.name.split('|')[0] == part or (part == 'hall' and o.name.startswith('shell')))]
    w, h = (width // 2, width) if part == 'field' else (width, width); i = bpy.data.images.new('bake', w, h, float_buffer=True, alpha=True); i.colorspace_settings.name = 'Non-Color'; i.generated_color = (0, 0, 0, 0); bpy.ops.object.select_all(action='DESELECT')
    for o in L:
        o.select_set(True); o.data.uv_layers.active = o.data.uv_layers['uv' if part == 'field' else 'lm']; o.data.uv_layers['uv'].active_render = True
        for m in o.data.materials:
            if 'bake' not in m.node_tree.nodes: n = m.node_tree.nodes.new('ShaderNodeTexImage'); n.name = 'bake'; n.image = i; m.node_tree.nodes.active = n
            for n in m.node_tree.nodes: n.select = n.name == 'bake'
    bpy.context.view_layer.objects.active = L[0]; s.cycles.samples = samples; s.cycles.max_bounces = 6; s.cycles.diffuse_bounces = 4; s.cycles.glossy_bounces = 2; s.cycles.transmission_bounces = 4; s.cycles.caustics_reflective = False; s.render.bake.margin = 0; s.render.bake.use_clear = True
    bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, margin=0, use_clear=True); a = np.empty(w * h * 4, np.float32); i.pixels.foreach_get(a); a = a.reshape(h, w, 4); print('baked', part, layer, round(time.time() - t), 's, used', round(float((a[..., 3] > .5).mean()), 2))
    # grow every island over its border, so nothing dark leaks in
    k, c = a[..., 3:] > .5, a[..., :3] * (a[..., 3:] > .5)
    for r in range(6):
        n, m = np.zeros_like(c), np.zeros(k.shape, np.float32)
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0), (1, 1), (-1, -1), (1, -1), (-1, 1)): n += np.roll(c * k, (dy, dx), (0, 1)); m += np.roll(k, (dy, dx), (0, 1))
        c = np.where(k, c, n / np.maximum(m, 1)); k = k | (m > 0)
    denoise(c, f'lm-{part}-{layer}')
def env(samples):
    bpy.ops.wm.open_mainfile(filepath=BL); s = bpy.context.scene; lights('all'); 
    for o in bpy.data.objects:
        if o.type == 'MESH' and o.name.endswith('False') and (game(o)['kind'] != 'glow' or game(o).get('own')): o.hide_render = True   # this machine itself: mirrors add it on their own
    c = bpy.data.cameras.new('e'); c.type = 'PANO'; c.panorama_type = 'EQUIRECTANGULAR'; o = bpy.data.objects.new('e', c); s.collection.objects.link(o); s.camera = o; o.location = (0, -1, 3.2); o.rotation_euler = (math.pi / 2, 0, 0); c.clip_end = 500; s.render.resolution_x, s.render.resolution_y = 1536, 768; s.cycles.samples = samples; s.render.image_settings.file_format = 'OPEN_EXR'; s.render.filepath = art + '/env.exr'; s.view_settings.view_transform = 'Raw'; bpy.ops.render.render(write_still=True); r = bpy.data.images.load(art + '/env.exr'); r.colorspace_settings.name = 'Non-Color'; a = np.empty(1536 * 768 * 4, np.float32); r.pixels.foreach_get(a); np.save(art + '/env.npy', a.reshape(768, 1536, 4)[..., :3].astype(np.float16)); print('env', a.mean())
if what == 'prep': prep()
if what == 'light': light(sys.argv[4], sys.argv[5], int(sys.argv[6]), int(sys.argv[7]))
if what == 'env': env(int(sys.argv[4]))
