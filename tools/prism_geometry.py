"""Original solid specimens for 棱镜生物志. Coordinates are authored in Y-up."""

from dataclasses import dataclass
from math import cos, pi, sin, sqrt
import json
import struct

from PIL import Image, ImageDraw


INK = '#162642'
OPAL = '#f3f7e2'
TIN = '#8198a5'


@dataclass(frozen=True)
class Part:
    shape: str
    color: str
    center: tuple
    radius: tuple
    tilt: float = 0
    tip: float = 0


def part(shape, color, center, radius, tilt=0, tip=0):
    return Part(shape, color, center, radius, tilt, tip)


def visor(y, z, width=.42, eye='#9eeeda'):
    return [part('box', INK, (0, y, z), (width, .105, .085)),
            part('box', eye, (-width * .55, y, z + .083), (.10, .035, .015)),
            part('box', eye, (width * .55, y, z + .083), (.10, .035, .015))]


def skids(y, z, color=TIN):
    return [part('box', color, (side * .53, y, z), (.15, .11, .46)) for side in [-1, 1]]


SPECIMENS = {
    # Paper cap, woven columns, pollen tiles.
    101: [part('column', '#ec9a71', (0, .92, 0), (.51, .47, .46)),
          part('diamond', '#e2b164', (0, 1.65, 0), (1.02, .34, .70)),
          part('diamond', '#de6472', (-.29, 1.96, .01), (.72, .32, .56), -.15),
          part('column', OPAL, (.43, 1.98, .15), (.20, .32, .20), -.22),
          part('column', OPAL, (-.46, 2.15, -.14), (.14, .22, .15), .17),
          part('diamond', '#ffc8a0', (.67, 1.65, .51), (.18, .15, .11)),
          part('column', '#9c5262', (-.33, .25, .13), (.15, .26, .20), -.15),
          part('column', '#9c5262', (.33, .25, .13), (.15, .26, .20), .15),
          *visor(.88, .43, .33, '#ffdda6')],
    # Kiln cube, hot apertures, enamel chimney.
    102: [part('box', '#a856aa', (0, .93, 0), (.66, .66, .52), -.08),
          part('column', '#f6ac69', (0, .93, .53), (.49, .44, .08)),
          part('box', INK, (0, .95, .61), (.31, .25, .09)),
          part('column', '#ff6a7d', (0, .92, .71), (.20, .10, .035)),
          part('column', '#ffc777', (0, 1.03, .71), (.15, .04, .04)),
          part('column', '#573f75', (.34, 1.68, -.12), (.25, .21, .26)),
          part('cone', OPAL, (.34, 2.10, -.12), (.26, .31, .25), .18),
          part('diamond', '#ff9978', (-.19, 1.83, -.04), (.17, .29, .14), -.3),
          *skids(.16, .03, '#745483')],
    # Tidal pod, glass cab, ridged rudder.
    103: [part('diamond', '#51aabb', (0, 1.00, 0), (1.0, .70, .64)),
          part('column', '#526eae', (0, .61, 0), (.75, .28, .55)),
          part('diamond', '#91ebdf', (0, 1.42, .22), (.54, .32, .42)),
          part('column', '#374d7e', (-.69, .79, .29), (.24, .26, .32), 0, pi/2),
          part('column', '#374d7e', (.69, .79, .29), (.24, .26, .32), 0, pi/2),
          part('cone', OPAL, (.78, 1.01, -.16), (.24, .43, .30), -.68),
          part('cone', OPAL, (-.78, 1.01, -.16), (.24, .43, .30), .68),
          *visor(1.03, .55, .38, '#c1ffff')],
    # Thread-spool millipede with turquoise and sulphur bands.
    104: [part('column', '#328283', (-.61, .80, -.11), (.38, .48, .34), 0, pi/2),
          part('column', '#bdc97a', (.08, .79, -.17), (.40, .48, .39), 0, pi/2),
          part('column', '#419993', (.69, .84, .01), (.46, .51, .42), 0, pi/2),
          part('box', '#c7ed8d', (-.60, 1.06, .34), (.22, .07, .06)),
          part('box', '#c7ed8d', (.05, 1.09, .33), (.22, .07, .06)),
          part('diamond', OPAL, (.62, 1.46, .01), (.16, .29, .16), -.3),
          *[part('box', INK, (x, .22, z), (.105, .22, .105), x/8) for x in [-.67, .1, .66] for z in [-.34, .23]],
          part('column', '#c9ef9c', (.74, .87, .58), (.16, .18, .045))],
    # Folding sail with slim frame, square anchor, offset counterweight.
    105: [part('diamond', '#1f697e', (0, .75, 0), (.45, .46, .57)),
          part('box', TIN, (-.04, 1.45, 0), (.055, .77, .055), -.18),
          part('cone', '#b6f3d4', (-.36, 1.51, .02), (.64, .87, .14), -.22),
          part('cone', '#5482c5', (.43, 1.42, -.03), (.61, .64, .13), .24),
          part('diamond', '#f8d599', (-.20, 2.22, .03), (.15, .27, .13)),
          part('box', '#e0eace', (.25, .30, -.23), (.43, .06, .15), -.30),
          part('column', '#53c6c2', (0, .78, .50), (.14, .14, .085)),
          *skids(.16, 0, '#284665')],
    # Survey messenger: floating octahedron with dish antennae, no paws or ears.
    106: [part('diamond', '#494b77', (0, 1.08, 0), (.73, .71, .65)),
          part('column', '#46cace', (0, 1.08, 0), (.83, .17, .77)),
          part('diamond', '#f6dd9a', (0, 1.08, .82), (.17, .19, .12)),
          part('column', '#8892c8', (-.55, 1.63, -.09), (.05, .43, .05), .48),
          part('column', '#8892c8', (.55, 1.71, -.09), (.05, .53, .05), -.48),
          part('cone', '#5ce0de', (-.74, 1.98, -.09), (.26, .18, .25), .48),
          part('cone', '#5ce0de', (.73, 2.12, -.09), (.24, .16, .25), -.48),
          part('column', '#80a4b1', (0, .33, .02), (.38, .11, .39)),
          part('diamond', '#c6e6ec', (0, .20, .02), (.19, .18, .16))],
    # Resonance chime, hollow-looking inverted cups, soft rose canopy.
    107: [part('box', '#6d519e', (0, 1.81, 0), (.07, .32, .07)),
          part('cone', '#b18bd3', (0, 1.54, 0), (.82, .45, .54)),
          part('column', OPAL, (0, 1.21, .05), (.72, .09, .53)),
          part('column', '#365473', (-.47, .91, .03), (.06, .34, .06)),
          part('column', '#365473', (.46, .94, .05), (.06, .29, .06)),
          part('column', '#365473', (0, .78, .12), (.06, .47, .06)),
          part('cone', '#ecbde9', (-.49, .58, .03), (.24, .26, .23), .08, pi),
          part('cone', '#c1aefa', (.49, .72, .05), (.22, .25, .24), -.08, pi),
          part('cone', '#d193c5', (0, .39, .15), (.30, .30, .25), -.12, pi),
          part('diamond', '#ffddc8', (0, 1.48, .52), (.19, .19, .11))],
    # Standing glass pitcher with a ring grip and square spout.
    108: [part('column', '#2ba1a3', (0, .67, 0), (.64, .54, .57)),
          part('column', '#8ed1b9', (0, 1.05, 0), (.57, .42, .52)),
          part('column', OPAL, (0, 1.53, 0), (.34, .16, .36)),
          part('column', '#42845d', (0, 1.67, 0), (.44, .07, .40)),
          part('box', '#467f84', (-.75, 1.03, -.06), (.25, .095, .17), .40),
          part('box', '#456f7c', (.71, .95, .02), (.27, .08, .17)),
          part('box', '#456f7c', (.96, .71, .02), (.07, .32, .16)),
          part('box', '#456f7c', (.74, .50, .02), (.24, .08, .16)),
          part('diamond', '#b8fff3', (0, 1.94, .02), (.22, .24, .18)),
          *visor(.78, .52, .34)],
    # Two unequal hinged crystals anchored to a brass axle.
    109: [part('diamond', '#796bd6', (-.45, 1.23, .0), (.54, 1.00, .49), -.23),
          part('diamond', '#484d83', (.52, 1.25, -.12), (.64, .95, .57), .25),
          part('box', '#9395bb', (0, 1.24, .01), (.57, .12, .11), .15),
          part('column', '#bd9fe9', (-.38, 1.27, .43), (.29, .28, .08), 0, pi/2),
          part('column', '#a89bf3', (.53, 1.34, .39), (.25, .25, .095), 0, pi/2),
          part('diamond', OPAL, (-.35, 1.27, .53), (.10, .17, .10)),
          part('diamond', '#e2c4fe', (.56, 1.34, .50), (.10, .13, .11)),
          part('diamond', '#5d4287', (.03, .33, .05), (.19, .19, .25))],
    # Ocean marker with outriggers and hanging cable.
    110: [part('column', '#c65d77', (0, 1.04, 0), (.67, .32, .58)),
          part('column', '#f2a483', (0, 1.29, 0), (.53, .15, .47)),
          part('column', '#445876', (.01, 1.68, 0), (.10, .33, .10)),
          part('column', '#ffbf8c', (.01, 1.83, 0), (.24, .11, .24)),
          part('diamond', OPAL, (.01, 2.06, 0), (.19, .25, .19)),
          part('box', '#486581', (0, .53, 0), (.065, .31, .06)),
          part('box', '#6879a6', (0, .31, 0), (.22, .08, .12)),
          part('column', '#64759b', (0, .82, 0), (.86, .08, .69)),
          *visor(1.04, .53, .38, '#ffdfce')],
    # Fold-out kiln trolley with a ceramic shield and square wheels.
    111: [part('box', '#b86d56', (0, .83, .00), (.54, .55, .51)),
          part('column', '#e3af78', (0, 1.29, .01), (.70, .19, .60)),
          part('box', '#a76e6a', (-.74, .64, .00), (.20, .44, .33), .07),
          part('box', '#da9074', (.79, .65, .12), (.21, .37, .28), -.07),
          part('diamond', '#fef4d4', (.05, 1.65, .13), (.31, .24, .28)),
          part('column', '#484e66', (-.45, .29, .15), (.21, .21, .23), 0, pi/2),
          part('column', '#484e66', (.48, .29, .15), (.21, .21, .23), 0, pi/2),
          *visor(.89, .53, .39, '#ffe9bc')],
    # A little skyline of slanted slate and lichen with two survey apertures.
    112: [part('column', '#556b85', (0, .47, 0), (.97, .38, .68)),
          part('box', '#748f8a', (0, 1.00, .05), (.67, .35, .54), .05),
          part('box', '#a8b8a5', (-.46, 1.51, .02), (.28, .30, .32), .16),
          part('diamond', '#bed1af', (-.50, 1.84, .01), (.39, .22, .37), -.2),
          part('box', '#6f889f', (.31, 1.39, -.07), (.29, .46, .27), -.08),
          part('box', '#cad0a0', (.39, 1.88, -.08), (.33, .10, .36), -.13),
          part('diamond', '#c0ceb7', (.78, .66, .26), (.25, .25, .28)),
          part('diamond', '#96ad99', (-.94, .68, .08), (.26, .23, .28)),
          *visor(.99, .57, .42, '#f2f1bb')],
}


def shape_data(shape):
    if shape == 'box':
        points = [(x, y, z) for y in [-1, 1] for x, z in [(-1, -1), (1, -1), (1, 1), (-1, 1)]]
        return points, [(0, 1, 2, 3), (4, 5, 6, 7), *[(i, (i+1)%4, (i+1)%4+4, i+4) for i in range(4)]]
    levels = {'column': [(-1, .89), (-.82, 1), (.82, 1), (1, .89)],
              'diamond': [(-1, .10), (-.26, 1), (.14, .80), (1, .07)],
              'cone': [(-1, .90), (-.77, 1), (1, .05)]}[shape]
    steps = 6 if shape in ['diamond', 'cone'] else 8
    ring = [(sin((i + .5)*2*pi/steps), cos((i + .5)*2*pi/steps)) for i in range(steps)]
    points = [(x*radius, y, z*radius) for y, radius in levels for x, z in ring]
    faces = [tuple(range(steps))]
    for level in range(len(levels) - 1):
        start, end = level*steps, (level+1)*steps
        faces.extend((start+i, start+(i+1)%steps, end+(i+1)%steps, end+i) for i in range(steps))
    faces.append(tuple(range(len(points)-steps, len(points))))
    return points, faces


def sub(a, b):
    return tuple(x-y for x, y in zip(a, b))


def cross(a, b):
    return (a[1]*b[2] - a[2]*b[1], a[2]*b[0] - a[0]*b[2], a[0]*b[1] - a[1]*b[0])


def dot(a, b):
    return sum(x*y for x, y in zip(a, b))


def rgb(value):
    return tuple(bytes.fromhex(value[1:]))


def triangulate(primitive):
    points, faces = shape_data(primitive.shape)
    a, b, c = primitive.radius
    ox, oy, oz = primitive.center
    ct, st = cos(primitive.tilt), sin(primitive.tilt)
    cp, sp = cos(primitive.tip), sin(primitive.tip)
    vertices = []
    for x, y, z in points:
        x, y, z = x*a, y*b, z*c
        y, z = y*cp-z*sp, y*sp+z*cp
        vertices.append((ox+x*ct-y*st, oy+x*st+y*ct, oz+z))
    for indices in faces:
        face = [vertices[i] for i in indices]
        normal = cross(sub(face[1], face[0]), sub(face[2], face[0]))
        length = sqrt(dot(normal, normal))
        if dot(normal, sub(face[0], primitive.center)) < 0:
            face.reverse()
            normal = tuple(-n for n in normal)
        normal = tuple(n / length for n in normal)
        for i in range(1, len(face)-1):
            yield (face[0], face[i], face[i+1]), normal


def glb(file, parts):
    data = bytearray()
    accessors, views, materials, meshes = [], [], [], []
    color_index = {}

    def accessor(values, kind, constrain=False):
        offset = len(data)
        values = list(values)
        for row in values:
            data.extend(struct.pack(f'<{len(row)}f', *row))
        views.append({'buffer': 0, 'byteOffset': offset, 'byteLength': len(data)-offset})
        info = {'bufferView': len(views)-1, 'componentType': 5126, 'count': len(values), 'type': kind}
        if constrain:
            info.update(min=[min(col) for col in zip(*values)], max=[max(col) for col in zip(*values)])
        accessors.append(info)
        return len(accessors)-1

    for primitive in parts:
        if primitive.color not in color_index:
            shade = [(channel/255)**2.2 for channel in rgb(primitive.color)]
            color_index[primitive.color] = len(materials)
            materials.append({'pbrMetallicRoughness': {'baseColorFactor': [*shade, 1], 'metallicFactor': .03, 'roughnessFactor': .65}})
        triangles = list(triangulate(primitive))
        points = [vertex for triangle, _ in triangles for vertex in triangle]
        normals = [normal for _, normal in triangles for _ in range(3)]
        meshes.append({'primitives': [{'attributes': {'POSITION': accessor(points, 'VEC3', True), 'NORMAL': accessor(normals, 'VEC3')},
                                       'material': color_index[primitive.color]}]})

    # All behavior clips animate a model root. Every mesh stays attached to it.
    nodes = [{'name': 'Specimen', 'children': list(range(1, len(meshes)+1))}]
    nodes.extend({'mesh': index, 'name': f'Facet_{index:02}'} for index in range(len(meshes)))
    animations = []
    actions = [
        ('idle', 2.3, (0, .075, 0), .09, (1, 1.025, 1)),
        ('attack', .72, (0, .15, .33), -.33, (.92, 1.10, 1.05)),
        ('happy', .70, (0, .39, 0), .25, (1.06, 1.07, 1.06)),
        ('run', .48, (.29, .16, -.16), -.30, (1.09, .94, .96)),
    ]
    for name, duration, peak, lean, stretch in actions:
        times = accessor([(0,), (duration / 2,), (duration,)], 'SCALAR', True)
        tracks = [
            ('translation', 'VEC3', [(0, 0, 0), peak, (0, 0, 0)]),
            ('rotation', 'VEC4', [(0, 0, 0, 1), (0, 0, sin(lean/2), cos(lean/2)), (0, 0, 0, 1)]),
            ('scale', 'VEC3', [(1, 1, 1), stretch, (1, 1, 1)]),
        ]
        animations.append({'name': name,
                           'samplers': [{'input': times, 'output': accessor(values, kind), 'interpolation': 'LINEAR'} for _, kind, values in tracks],
                           'channels': [{'sampler': index, 'target': {'node': 0, 'path': target}} for index, (target, _, _) in enumerate(tracks)]})

    document = {'asset': {'version': '2.0', 'generator': 'BiliMash Prism Geometry'}, 'scene': 0, 'scenes': [{'nodes': [0]}], 'nodes': nodes,
                'meshes': meshes, 'materials': materials, 'animations': animations,
                'buffers': [{'byteLength': len(data)}], 'bufferViews': views, 'accessors': accessors}
    metadata = json.dumps(document, separators=(',', ':')).encode()
    metadata += b' ' * (-len(metadata) % 4)
    file.write_bytes(struct.pack('<4sIIII', b'glTF', 2, 28 + len(metadata) + len(data), len(metadata), 0x4e4f534a) +
                     metadata + struct.pack('<II', len(data), 0x004e4942) + data)


def portrait(file, parts):
    image = Image.new('RGBA', (384, 384))
    draw = ImageDraw.Draw(image)
    yaw, pitch = -.36, .14

    def project(vertex):
        x, y, z = vertex
        x, z = x*cos(yaw)+z*sin(yaw), -x*sin(yaw)+z*cos(yaw)
        return x, y*cos(pitch)-z*sin(pitch), y*sin(pitch)+z*cos(pitch)

    triangles = []
    for primitive in parts:
        for vertices, normal in triangulate(primitive):
            vertices = [project(point) for point in vertices]
            if project(normal)[2] <= 0:
                continue
            light = .71 + .27 * max(0, dot(normal, (-.36, .74, .57)))
            color = tuple(round(channel*light) for channel in rgb(primitive.color))
            triangles.append((sum(v[2] for v in vertices)/3, vertices, color))
    all_points = [point for _, vertices, _ in triangles for point in vertices]
    left, bottom = min(v[0] for v in all_points), min(v[1] for v in all_points)
    right, top = max(v[0] for v in all_points), max(v[1] for v in all_points)
    scale = 306 / max(right-left, top-bottom)
    center_x = (right+left)/2
    center_y = (top+bottom)/2
    draw.ellipse((77, 326, 307, 354), fill=(19, 32, 55, 55))
    for _, vertices, color in sorted(triangles, key=lambda item: item[0]):
        draw.polygon([(192+(x-center_x)*scale, 186-(y-center_y)*scale) for x, y, _ in vertices], fill=color)
    image.resize((160, 160), Image.Resampling.LANCZOS).save(file, optimize=True)
