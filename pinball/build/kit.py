"""Shapes for the table. Sizes are table units (1 = 1 mm); x, y as in the rules, h is height above the playfield. In Blender 1 unit = 1 cm."""
import bpy, bmesh, math, json, sys, os
from mathutils import Vector, Matrix
U = .01; TILT = math.radians(6.5)
def P(x, y, h=0): return Vector(((x - 270) * U, (540 - y) * U, h * U))
# the room and the cabinet stand level, the playfield does not. X across, up from the playfield's near edge, z towards the player
def W(X, up, z): c, s = math.cos(TILT), math.sin(TILT); return Vector((X * U, -(540 + z * c - up * s) * U, (up * c + z * s) * U))
WM = Matrix(((U, 0, 0, 0), (0, math.sin(TILT) * U, -math.cos(TILT) * U, -5.4), (0, math.cos(TILT) * U, math.sin(TILT) * U, 0), (0, 0, 0, 1)))   # X, up, z -> Blender

MATS = {}; ART = None; OBJ = []
def lin(h): return tuple(((int(h[i:i + 2], 16) / 255 + .055) / 1.055) ** 2.4 if int(h[i:i + 2], 16) > 10 else int(h[i:i + 2], 16) / 255 / 12.92 for i in (1, 3, 5)) + (1,)
def img(n):
    f = next(f for f in (ART + '/' + n + '.png', ART + '/../hall/' + n + '.png') if os.path.exists(f)); return bpy.data.images.get(n + '.png') or bpy.data.images.load(f)
def mat(name, color='#ffffff', rough=.5, metal=0, image=None, glow=0, glass=0, thin=0, coat=0, kind=None, clip=False, own=False):
    """glow: gives light. glass: see-through. thin: how much light comes through from below. own: a glow that belongs to this machine's own lamps. All of it is also written down for the game"""
    if name in MATS: return MATS[name]
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; out = nt.nodes['Material Output']; I = b.inputs
    I['Base Color'].default_value = lin(color); I['Roughness'].default_value = rough; I['Metallic'].default_value = metal; I['Coat Weight'].default_value = coat
    tex = None
    if image:
        tex = nt.nodes.new('ShaderNodeTexImage'); tex.image = img(image); mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1; nt.links.new(tex.outputs[0], mx.inputs[6]); mx.inputs[7].default_value = lin(color); src = mx.outputs[2]; nt.links.new(src, I['Base Color'])
        if clip: nt.links.new(tex.outputs[1], I['Alpha'])
    if glow:
        I['Emission Strength'].default_value = glow; I['Emission Color'].default_value = lin(color)
        if image: nt.links.new(src, I['Emission Color']); I['Base Color'].default_value = (0, 0, 0, 1); nt.links.remove(I['Base Color'].links[0]); 
    if glass: I['Transmission Weight'].default_value = glass; I['IOR'].default_value = 1.3
    if thin:
        t = nt.nodes.new('ShaderNodeBsdfTranslucent'); s = nt.nodes.new('ShaderNodeMixShader'); s.inputs[0].default_value = thin; nt.links.new(b.outputs[0], s.inputs[1]); nt.links.new(t.outputs[0], s.inputs[2]); nt.links.new(s.outputs[0], out.inputs[0])
        if image: nt.links.new(src, t.inputs[0])
        else: t.inputs[0].default_value = lin(color)
    m['game'] = json.dumps(dict(name=name, color=color, rough=rough, metal=metal, image=image, glow=glow, glass=glass, thin=thin, coat=coat, kind=kind or ('metal' if metal > .5 else 'glow' if glow else 'glass' if glass else 'print' if image else 'plain'), clip=clip, own=own)); MATS[name] = m; return m

def mesh(verts, faces, m, uv=None, bevel=0, seg=2, smooth=40, part='table', move=None, name='o', space=None):
    """part: which light map it belongs to. move: the name of the moving thing it is part of. uv: a function from a vertex to u, v"""
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(WM @ Vector(v)) if space == 'W' else tuple(v) for v in verts], [], faces); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); me.materials.append(MATS[m] if isinstance(m, str) else m)
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if bevel:
        es = [e for e in bm.edges if len(e.link_faces) == 2 and e.calc_face_angle(0) > math.radians(25)]; bmesh.ops.bevel(bm, geom=es, offset=bevel * U, segments=seg, profile=.5, affect='EDGES', clamp_overlap=True)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS'); bm.to_mesh(me); bm.free(); me.uv_layers.new(name='uv')
    if uv:
        L = me.uv_layers['uv'].data; inv = WM.inverted() if space == 'W' else None
        for p in me.polygons:
            n = (inv.to_3x3() @ p.normal).normalized() if inv else p.normal
            for li in p.loop_indices: v = me.vertices[me.loops[li].vertex_index].co; L[li].uv = uv(inv @ v if inv else Vector((v.x / U + 270, 540 - v.y / U, v.z / U)), n)
    for p in me.polygons: p.use_smooth = True
    me.set_sharp_from_angle(angle=math.radians(smooth)); o['part'] = part; o['move'] = move or ''; OBJ.append(o); return o

def box(x, y, h, w, d, t, m, bevel=.6, rot=0, **k):
    """centre x, y; bottom h; w across, d along the table, t tall; rot turns it in the table plane"""
    c, s = math.cos(rot), math.sin(rot); v = [P(x + a * w / 2 * c - b * d / 2 * s, y + a * w / 2 * s + b * d / 2 * c, h + t * z) for z in (0, 1) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    return mesh(v, [(0, 1, 2, 3), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], m, bevel=bevel, **k)
def wbox(X0, X1, u0, u1, z0, z1, m, bevel=1.5, **k):
    v = [(X, u, z) for u in (u0, u1) for X, z in ((X0, z0), (X1, z0), (X1, z1), (X0, z1))]; return mesh(v, [(0, 1, 2, 3), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], m, bevel=bevel, space='W', **k)
def prism(pts, h0, h1, m, bevel=.5, **k):
    n = len(pts); return mesh([P(*p, h0) for p in pts] + [P(*p, h1) for p in pts], [tuple(range(n)), tuple(range(n, 2 * n))] + [(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)], m, bevel=bevel, **k)
def offset(pts, d, closed=False):
    """the same line, d to its left"""
    n = len(pts); out = []
    for i, p in enumerate(pts):
        a = pts[(i - 1) % n] if closed or i else None; b = pts[(i + 1) % n] if closed or i < n - 1 else None; ns = []
        for q, r in ((a, p), (p, b)):
            if q is not None and r is not None: l = math.hypot(r[0] - q[0], r[1] - q[1]) or 1; ns.append((-(r[1] - q[1]) / l, (r[0] - q[0]) / l))
        nx, ny = sum(v[0] for v in ns) / len(ns), sum(v[1] for v in ns) / len(ns); l = max(.35, nx * nx + ny * ny); out.append((p[0] + nx / l * d, p[1] + ny / l * d))
    return out
def strip(pts, t, h0, h1, m, bevel=.35, **k): return prism(offset(pts, t / 2) + offset(pts, -t / 2)[::-1], h0, h1, m, bevel=bevel, **k)
def tube(pts, r, m, seg=8, closed=False, raw=False, cap=True, **k):
    v = [Vector(p) if raw else P(*p) for p in pts]; n = len(v); vs, fs = [], []; up = None
    for i in range(n):
        a = v[(i - 1) % n] if closed or i else v[0]; b = v[(i + 1) % n] if closed or i < n - 1 else v[-1]; t = (b - a).normalized()
        if up is None: up = t.orthogonal().normalized()
        up = (up - t * up.dot(t)).normalized(); s = t.cross(up); vs += [v[i] + (up * math.cos(j / seg * 6.2832) + s * math.sin(j / seg * 6.2832)) * r * U for j in range(seg)]
    for i in range(n if closed else n - 1):
        for j in range(seg): a, b = i * seg, (i + 1) % n * seg; fs.append((a + j, a + (j + 1) % seg, b + (j + 1) % seg, b + j))
    if not closed and cap: fs += [tuple(range(seg)), tuple(range((n - 1) * seg, n * seg))]
    return mesh(vs, fs, m, smooth=60, **k)
def lathe(prof, at, m, seg=24, axis='h', star=0, uv=None, ring=False, **k):
    """prof: (radius, height) pairs. axis h: upright on the table, y: pointing to the player, x: across, W: upright in the room. star: how deep its ribs are. ring: open in the middle"""
    vs, fs = [], []; base = (WM @ Vector(at)) if axis[0] == 'W' else P(*at)
    for r, h in prof:
        for j in range(seg):
            a = j / seg * 6.2832; q = r * (1 - (star if j % 2 else 0)); c, s = q * math.cos(a), q * math.sin(a); d = {'h': (c, -s, h), 'y': (c, -h, s), 'x': (h, c, s)}.get(axis)
            vs.append(base + (Vector(d) * U if d else WM.to_3x3() @ Vector({'W': (c, h, s), 'Wz': (c, s, h), 'Wx': (h, c, s)}[axis])))
    for i in range(len(prof) - 1):
        for j in range(seg): fs.append((i * seg + j, i * seg + (j + 1) % seg, (i + 1) * seg + (j + 1) % seg, (i + 1) * seg + j))
    if prof[0][0] > .01 and not ring: fs.append(tuple(range(seg)))
    if prof[-1][0] > .01 and not ring: fs.append(tuple(range((len(prof) - 1) * seg, len(prof) * seg)))
    return mesh(vs, fs, m, smooth=38, uv=uv, **k)
def ball(r, at, m, seg=16, squash=1, **k): return lathe([(r * math.sin(i / 10 * math.pi), -r * squash * math.cos(i / 10 * math.pi)) for i in range(11)], at, m, seg, **k)
def screw(x, y, h, r=3.6, m='steel', **k):
    """a round-headed screw with a cross in it, on a washer"""
    lathe([(r * 1.45, h - .1), (r * 1.45, h + .5), (r * 1.05, h + .5), (r, h + 1.3), (r * .72, h + 2.1), (r * .3, h + 2.45), (0, h + 2.5)], (x, y, 0), m, 16, **k); a = (x * 7 + y * 3) % 1.5
    for q in (0, 1.5708): box(x, y, h + 2.0, r * 1.1, r * .26, .62, 'black', bevel=0, rot=a + q, **k)
def nut(x, y, h, r=4.4, **k): lathe([(r * 1.4, h), (r * 1.4, h + .5), (r, h + .5), (r, h + 3.4), (r * .82, h + 3.9), (r * .55, h + 3.9), (r * .55, h + 6.2), (r * .4, h + 6.6), (0, h + 6.6)], (x, y, 0), 'steel', 6, **k)
def post(x, y, m, h=33, r=6.2, top=True, **k):
    """a moulded star post with its rubber groove, screwed through the middle"""
    lathe([(r * 1.25, 0), (r * 1.25, 2.6), (r * .86, 4), (r * .8, 10), (r * .8, 18), (r * .86, 22), (r * 1.12, 23.5), (r * 1.12, 25.5), (r * .8, 27), (r * .8, h)], (x, y, 0), m, 16, star=.2, **k)
    if top: nut(x, y, h + 1.9, 3.6, **k)
def around(posts, r):
    """the way a rubber ring runs round some posts"""
    pts = sorted((x + r * math.cos(a / 24 * 6.2832), y + r * math.sin(a / 24 * 6.2832)) for x, y in posts for a in range(24)); hull = []
    for seq in (pts, pts[::-1]):
        part = []
        for p in seq:
            while len(part) > 1 and (part[-1][0] - part[-2][0]) * (p[1] - part[-2][1]) - (part[-1][1] - part[-2][1]) * (p[0] - part[-2][0]) <= 0: part.pop()
            part.append(p)
        hull += part[:-1]
    return hull
def rubber(posts, r=5.2, w=3.1, h=14, m='rubber', **k): return tube([(x, y, h) for x, y in around(posts, r)], w, m, 8, closed=True, **k)
LAMPS = []; POWER = [1]
def bulb(x, y, h=13, k=1, seen=True, color=(1, .60, .27), base=0):
    """a little incandescent lamp in its socket. The light itself is a separate lamp, so its glass does not get in the way"""
    if seen:
        lathe([(4.2, base), (4.2, h - 6), (3.6, h - 5.4), (3.6, h - 3)], (x, y, 0), 'brass', 12)
        for g, prof in (('bulb', [(3.2, h - 3), (3.9, h + 1), (3.7, h + 4), (2.6, h + 7), (0, h + 8.2)]),): o = lathe(prof, (x, y, 0), g, 12, part='none'); o.visible_shadow = o.visible_diffuse = False
    l = bpy.data.lights.new('gi', 'POINT'); l.energy = 5.5 * k * POWER[0]; l.color = color; l.shadow_soft_size = 3.2 * U; o = bpy.data.objects.new('gi', l); o.location = P(x, y, h + 3); bpy.context.scene.collection.objects.link(o); o['group'] = 'gi'; LAMPS.append((x, y, h + 3))
def lamp(kind, at, power, color, group, size=.1, to=None, space='W', **k):
    l = bpy.data.lights.new(group, kind); l.energy = power * (3.2 if group == 'hall' else 2.4); l.color = color; o = bpy.data.objects.new(group, l); o.location = WM @ Vector(at) if space == 'W' else P(*at); o['group'] = group
    if kind == 'AREA': l.shape = 'RECTANGLE'; l.size, l.size_y = size
    else: l.shadow_soft_size = size
    for a, b in k.items(): setattr(l, a, b)
    if to is not None: o.rotation_euler = ((WM @ Vector(to) if space == 'W' else P(*to)) - o.location).to_track_quat('-Z', 'Y').to_euler()
    bpy.context.scene.collection.objects.link(o); return o
def text(s, size, at, m, depth=0, tube_r=0, **k):
    c = bpy.data.curves.new('t', 'FONT'); c.body = s; c.size = size; c.align_x = 'CENTER'; c.extrude = depth; c.fill_mode = 'NONE' if tube_r else 'BOTH'; c.bevel_depth = tube_r; c.bevel_resolution = 2; c.resolution_u = 4; o = bpy.data.objects.new('t', c); bpy.context.scene.collection.objects.link(o); dg = bpy.context.evaluated_depsgraph_get(); me = o.evaluated_get(dg).to_mesh(); v = [(p.co.x + at[0], p.co.y + at[1], p.co.z + at[2]) for p in me.vertices]; f = [tuple(p.vertices) for p in me.polygons]; bpy.data.objects.remove(o); return mesh(v, f, m, space='W', **k)
