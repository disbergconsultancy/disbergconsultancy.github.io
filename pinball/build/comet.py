"""Build step 3: python comet.py <art folder> <what> [...]
   shot <name> <w> <h> <samples>: a test photograph.   save: writes scene.blend"""
import sys; sys.path.insert(0, __file__.rsplit('/', 1)[0])
import kit; from kit import *; import table, hall, time
def scene(art):
    bpy.ops.wm.read_factory_settings(use_empty=True); kit.ART = art; data = json.load(open(art + '/table.json')); data['T']['pinTop'] = 871.5
    table.build(data); info = table.cabinet(); mat('backglass', image='backglassLit', glow=2.2, clip=True); gc, H = info['back'][1], info['h']
    mesh([(x, gc + y, info['back'][2]) for x, y in ((-302, -H / 2), (302, -H / 2), (302, H / 2), (-302, H / 2))], [(0, 1, 2, 3)], 'backglass', space='W', uv=lambda v, n: ((v.x + 302) / 604, .5 + (v.y - gc) / H), part='none', name='backglass')
    lamp('AREA', (0, gc, info['back'][2] + 10), 26, (1, .62, .36), 'gi', (5.8, 4), to=(0, gc - 160, info['back'][2] + 500))
    hall.build(table.cabinet); info['count'] = len(OBJ); w = bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (0, 0, 0, 1)
    s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.use_denoising = True; s.cycles.max_bounces = 8; s.cycles.diffuse_bounces = 5; s.cycles.transparent_max_bounces = 24; s.cycles.sample_clamp_indirect = 6; s.cycles.use_light_tree = True; s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'; s.render.use_persistent_data = True; return info
SHOTS = {'play': ((0, 1020, 900), (0, 0, -40), 42), 'sling': ((-60, 230, 560), (-120, 0, 300), 40), 'top': ((10, 330, 40), (10, 20, -330), 44), 'room': ((-620, 760, 2100), (0, 60, -250), 46), 'enter': ((-1500, 700, 3300), (200, 0, -800), 60), 'back': ((0, 420, 500), (0, 420, -600), 50)}
if __name__ == '__main__':
    art, what = sys.argv[1:3]; t = time.time(); info = scene(art); print('built', len(OBJ), sum(len(o.data.polygons) for o in OBJ), round(time.time() - t, 1))
    if what == 'shot':
        for name in sys.argv[3].split(','):
            a, b, fov = SHOTS[name]; c = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', c); bpy.context.scene.collection.objects.link(o); q = lambda p: Vector((p[0] * U, -p[2] * U, p[1] * U)); o.location = q(a); o.rotation_euler = (q(b) - q(a)).to_track_quat('-Z', 'Y').to_euler(); s = bpy.context.scene; s.camera = o; c.sensor_fit = 'VERTICAL'; c.angle = math.radians(fov); c.clip_end = 500; s.render.resolution_x, s.render.resolution_y, s.cycles.samples = map(int, sys.argv[4:7]); s.render.filepath = f'{art}/../r-{name}.png'; t = time.time(); bpy.ops.render.render(write_still=True); print(name, round(time.time() - t, 1), 's')
