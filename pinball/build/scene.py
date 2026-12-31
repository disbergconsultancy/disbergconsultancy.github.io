"""Build step 3: python scene.py <work folder> <machine> shot <names> <w> <h> <samples>: test photographs of a machine in the hall"""
import sys; sys.path.insert(0, __file__.rsplit('/', 1)[0])
import kit; from kit import *; import cabinet, hall, time, importlib
ROW = ['orbit', 'manor', 'comet']      # the order in which they stand in the hall, over and over
LOOK = dict(comet=dict(), orbit=dict(far=150, button='#ff9a1e', slot='#ff9a2a'), manor=dict(far=150, button='#1f9a5a', slot='#ff8a2a'))
def scene(id, art):
    bpy.ops.wm.read_factory_settings(use_empty=True); kit.ART = art; data = json.load(open(art + '/table.json')); data['T']['pinTop'] = 871.5; cabinet.STYLE.update(LOOK[id])
    importlib.import_module(id).build(data['T']); info = cabinet.cabinet(); mat('backglass', image='backglassLit', glow=2.2, clip=True, own=True); gc, H = info['back'][1], info['h']
    mesh([(x, gc + y, info['back'][2]) for x, y in ((-302, -H / 2), (302, -H / 2), (302, H / 2), (-302, H / 2))], [(0, 1, 2, 3)], 'backglass', space='W', uv=lambda v, n: ((v.x + 302) / 604, .5 + (v.y - gc) / H), part='none', name='backglass')
    lamp('AREA', (0, gc, info['back'][2] + 10), 26, dict(comet=(1, .62, .36), orbit=(.72, .72, 1), manor=(1, .74, .42))[id], 'gi', (5.8, 4), to=(0, gc - 160, info['back'][2] + 500))
    at = ROW.index(id); hall.build(cabinet.cabinet, [(k * 820 + (k > 0) * 20 * (k - 1) - (k < 0) * 20 * (-k - 1), ROW[(at + k) % 3]) for k in (-2, -1, 1, 2)]); w = bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (0, 0, 0, 1)
    s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.use_denoising = True; s.cycles.max_bounces = 8; s.cycles.diffuse_bounces = 5; s.cycles.transparent_max_bounces = 24; s.cycles.sample_clamp_indirect = 6; s.cycles.use_light_tree = True; s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'; s.render.use_persistent_data = True; info['far'] = cabinet.STYLE['far']; return info
SHOTS = {'play': ((0, 1020, 900), (0, 0, -40), 42), 'sling': ((-60, 230, 560), (-120, 0, 300), 40), 'top': ((10, 330, 40), (10, 20, -330), 44), 'left': ((-60, 300, 120), (-130, 20, -230), 40), 'right': ((60, 300, 120), (130, 40, -230), 40), 'room': ((-620, 760, 2100), (0, 60, -250), 46), 'enter': ((-1500, 700, 3300), (200, 0, -800), 60), 'back': ((0, 420, 500), (0, 420, -600), 50)}
if __name__ == '__main__':
    work, id, what = sys.argv[1:4]; art = work + '/' + id; t = time.time(); info = scene(id, art); print('built', len(OBJ), sum(len(o.data.polygons) for o in OBJ), round(time.time() - t, 1))
    if what == 'shot':
        for name in sys.argv[4].split(','):
            a, b, fov = SHOTS[name]; c = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', c); bpy.context.scene.collection.objects.link(o); q = lambda p: Vector((p[0] * U, -p[2] * U, p[1] * U)); o.location = q(a); o.rotation_euler = (q(b) - q(a)).to_track_quat('-Z', 'Y').to_euler(); s = bpy.context.scene; s.camera = o; c.sensor_fit = 'VERTICAL'; c.angle = math.radians(fov); c.clip_end = 500; s.render.resolution_x, s.render.resolution_y, s.cycles.samples = map(int, sys.argv[5:8]); s.render.filepath = f'{art}/../../r-{id}-{name}.png'; t = time.time(); bpy.ops.render.render(write_still=True); print(name, round(time.time() - t, 1), 's')
