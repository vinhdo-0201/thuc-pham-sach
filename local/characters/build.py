"""Rebuild the ten self-contained GLBs from local CC0 source data."""
from pathlib import Path
import argparse
import json
import subprocess
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import maximum_filter, gaussian_filter
from scipy.spatial import cKDTree
from profiles import CAST
from rig import Rig, SIDES
from glb import Model

ROOT = Path(__file__).resolve().parents[2]


def texture(path, size, mode='RGB'):
    with Image.open(path) as src:
        return src.convert(mode).resize((size, size), Image.Resampling.LANCZOS)


def color(hex_color):
    return (np.array(list(bytes.fromhex(hex_color[1:])))/255.)**2.2


def accessory(model, parts, name, bone, scale, offset, material):
    points, faces, tones = [], [], []
    for part in parts:
        faces.extend(np.array(part['indices']).reshape(-1, 3)+len(points))
        points.extend(part['xyz'])
        tones.extend([color(part['tint'])]*len(part['xyz']))
    xyz = np.array(points)*scale + offset
    w = np.zeros((len(xyz), len(model.rig.names)))
    w[:, model.rig.names.index(bone)] = 1
    faces = np.array(faces)
    model.mesh(name, xyz, None, np.stack([faces, faces], axis=2), w, material, colors=np.array(tones))


def outfit(m, pack, profile):
    folder = pack/'clothes'/profile.outfit
    pos, uv, faces, mask, w, _ = m.rig.garment(folder)
    albedo = np.array(texture(next(folder.glob('*_diffuse.png')), 1024), dtype=np.float32)
    rows, cols = np.indices((1024, 1024))
    # Keep the authored seams, hems, pockets and denim. Replace the logo
    # islands on the T-shirts with knit, jersey or striped cotton.
    if profile.role == 'cashier':
        denim = albedo[:, :, 2] > albedo[:, :, 0]+6
        albedo[denim] = albedo[denim, 2:3]*[.16, .63, .46]
    elif profile.outfit in ('female_casualsuit01', 'female_casualsuit02',
                             'male_casualsuit06', 'male_casualsuit02'):
        knit = 1+.022*np.cos(rows*2.8)+.017*np.cos(cols*2.9)
        if profile.outfit == 'male_casualsuit06':
            top = rows < 448
            cloth = np.where((rows % 55 < 8)[:, :, None], [221, 224, 210], [66, 111, 143])
        elif profile.outfit == 'male_casualsuit02':
            top = (rows < 459) | (cols >= 732)
            cloth = np.array([187, 84, 48])
        else:
            top = (rows < 455) | (cols >= 732)
            if profile.outfit == 'female_casualsuit02':
                cloth = np.array([32, 130, 120])
            else:
                dots = ((rows % 29-14)**2+((cols+14*(rows//29 % 2)) % 29-14)**2 < 10)
                cloth = np.where(dots[:, :, None], [252, 196, 172], [181, 65, 87])
        albedo[top] = (knit[:, :, None]*cloth)[top]
        # Follow connected islands instead of stretching the top of the jeans.
        ids = np.unique(faces[np.min(pos[faces[:, :, 0], 1], axis=1) > 1.0, :, 0])
        while True:
            more = np.unique(faces[np.isin(faces[:, :, 0], ids).any(axis=1), :, 0])
            if len(more) == len(ids):
                break
            ids = more
        hem = np.clip((1.065-pos[ids, 1])/.13, 0, 1)
        # Sleeve vertices follow the forearm, not the trouser waistband.
        arm = sum(w[ids, j] for j, name in enumerate(m.rig.names) if name.endswith(('Hand', 'Arm')))
        hem *= np.clip(1-2*arm, 0, 1)
        pos[ids, 1] -= hem*.027
        pos[ids, 0] *= 1+hem*.135
        pos[ids, 2] *= 1+hem*.18
        # Keep the waistband inside the shirt through torso counter-rotation.
        belt = np.clip((pos[:, 1]-.801)/.09, 0, 1)
        belt[ids] = 0
        pos[:, 0] *= 1-.065*belt
        pos[:, 2] *= 1-.083*belt
    elif profile.outfit == 'male_casualsuit03':
        stripe = albedo[:, :, 0] > albedo[:, :, 2]
        albedo[stripe] = 35+albedo[stripe, :1]*[.75, 1.11, 1.52]
    elif profile.outfit == 'male_casualsuit05':
        jacket = (cols < 490) & (rows < 538) | (cols >= 731)
        albedo[jacket] *= [1.33, 1.38, .94]
    elif profile.outfit == 'male_elegantsuit01':
        albedo = albedo*[.87, 1., 1.22]+[7, 9, 17]
    elif profile.outfit == 'female_elegantsuit01':
        blouse = albedo[:, :, 0] >= albedo[:, :, 1]
        albedo[blouse] = albedo[blouse, :1]*[1.05, .67, .36]+[110, 87, 65]
    # Set the cuff on the forearm, just before the wrist hinge.
    for side, _, _ in SIDES:
        hand = m.rig.names.index(side+'Hand')
        forearm = m.rig.names.index(side+'ForeArm')
        arm = w[:, forearm]+w[:, hand]
        cuff = (arm > .45) & (pos[:, 1] < .94)
        if cuff.any():
            shift = max(0, .779-pos[cuff, 1].min())
            pos[cuff, 1] += shift*(.94-pos[cuff, 1])/(.94-pos[cuff, 1].min())
            w[cuff, forearm] += w[cuff, hand]
            w[cuff, hand] = 0
    stride = None
    if profile.outfit == 'female_elegantsuit01':
        # Spread the fabric over both knees so the centre seam follows
        # their average instead of alternating between legs.
        hem = np.clip((.835-pos[:, 1])/.24, 0, 1)
        hem[np.abs(pos[:, 0]) > .197] = 0
        pos[:, 0] *= 1+.09*hem
        pos[:, 2] *= 1+.19*hem
        # Retain the proxy's ipsilateral thigh weights. A corrective shape
        # opens the centre fold as the thighs separate during a stride.
        stride = np.zeros_like(pos)
        fold = np.clip(1-np.abs(pos[:, 0])/.13, 0, 1)
        stride[:, 2] = np.sign(pos[:, 2])*hem*(.014+.149*fold**1.7)
        stride[:, 1] = hem*(.007+.022*fold)
        mask |= (m.rig.fit(m.rig.base, m.rig.weights)[:, 1] > .574) & (
            m.rig.weights[:, [m.rig.names.index(s+'UpLeg') for s in ('Left', 'Right')]].sum(axis=1) > .8)
    ao_path = next(folder.glob('*_ao.png'), None)
    if ao_path:
        ao = np.asarray(texture(ao_path, 512, 'L'))
        normal = texture(next(folder.glob('*_normal.png')), 512)
    else:
        ao = np.full((512, 512), 255, dtype='uint8')
        normal = weave(texture(next(folder.glob('*_diffuse.png')), 512, 'L'), .55)
    orm = np.stack([ao, 208+ao//7, np.zeros_like(ao)], axis=-1)
    mat = m.material('Fabric_'+profile.outfit, Image.fromarray(albedo.clip(0, 255).astype('uint8')),
                     rough=1, double=True, normal=normal, orm=Image.fromarray(orm))
    m.mesh('Outfit', pos, uv, faces, w, mat, stride=stride)
    return mask


def weave(gray, strength):
    # A subtle high-frequency normal layer. Preserve the low-frequency
    # lighting of the photograph in the albedo, not in the surface relief.
    values = np.asarray(gray, dtype=np.float32)
    height = values-gaussian_filter(values, 1.35)
    height += np.random.default_rng(17).normal(0, 2.7, values.shape)
    dy, dx = np.gradient(height*strength)
    normal = np.stack([-dx, dy, np.full_like(dx, 60)], axis=-1)
    normal /= np.linalg.norm(normal, axis=-1, keepdims=True)
    return Image.fromarray((127.5+127.5*normal).astype('uint8'))


def cavity(points, faces):
    # Integrate nearby surface patches over the outward hemisphere. Baked
    # occlusion stays in the skin's rest space through every expression.
    a, b, c = points[faces[:, :, 0]].transpose(1, 0, 2)
    tri = np.cross(b-a, c-a)
    normals = np.zeros_like(points)
    for col in range(3):
        np.add.at(normals, faces[:, col, 0], tri)
    normals /= np.maximum(1e-12, np.linalg.norm(normals, axis=1, keepdims=True))
    surface = (a+b+c)/3
    area = np.linalg.norm(tri, axis=1)/2
    visible = np.unique(faces[:, :, 0])
    ids = visible[points[visible, 1] > 1.28]
    colors = np.ones_like(points)
    tree = cKDTree(surface)
    for batch in np.array_split(ids, 12):
        dist, idx = tree.query(points[batch], k=96)
        delta = surface[idx]-points[batch, None]
        dot = np.einsum('ijk,ik->ij', delta, normals[batch])
        cosine = np.maximum(0, dot/(dist+.0001)-.04)
        occlusion = (cosine*area[idx]*np.exp(-dist/.035)/(dist**2+.000004)).sum(axis=1)
        colors[batch] -= np.minimum(.53, .38*occlusion[:, None])*[.89, 1, 1]
    return colors


def shoes(m, pack, profile):
    folder = pack/'clothes'/f'shoes{profile.shoes:02d}'
    pos, uv, faces, mask, w, _ = m.rig.garment(folder)
    pos[:, 1] -= pos[:, 1].min()+.007
    # Tuck the sock mesh inside the jeans, anchoring its top to the shin.
    sock = np.clip((pos[:, 1]-.081)/.041, 0, 1)
    taper = -.14 if profile.outfit in ('female_casualsuit02', 'female_elegantsuit01') else .48
    pos[:, 0] -= (pos[:, 0]-.094*np.sign(pos[:, 0]))*taper*sock
    pos[:, 2] *= 1-taper*sock
    if taper < 0:
        # The exposed sock wraps the lower shin without a ragged skin seam.
        pos[:, 1] = np.minimum(.216, pos[:, 1])
    # Split support between heel and toe during the push-off phase.
    bend = np.clip((pos[:, 2]-.082)/.056, 0, 1)
    for side, _, sign in SIDES:
        front = bend*(pos[:, 0]*sign > 0)
        calf = sock*(pos[:, 0]*sign > 0)
        w[:, m.rig.names.index(side+'Foot')] -= front+calf
        w[:, m.rig.names.index(side+'Leg')] = calf
        w[:, m.rig.names.index(side+'Toe')] = front
    tex = texture(next(folder.glob('*_diffuse.png')), 512)
    m.mesh('Shoes', pos, uv, faces, w, m.material('Leather', tex))
    return mask


def build(data, pack, key, poses):
    profile = CAST[key]
    role = profile.role
    rig = Rig(data, profile)
    m = Model(rig)
    m.doc['asset']['extras'] = dict(profile=key, hair=profile.hair, outfit=profile.outfit, role=role)
    hidden = outfit(m, pack, profile) | shoes(m, pack, profile)
    pts = rig.fit(rig.base, rig.weights)
    # Sink the upper back just inside the shirt collar. The shoulder weights
    # are shared with the sleeves, including when the arm is above the head.
    radius = np.abs(pts[:, 0])
    taper = np.clip((1.456-pts[:, 1])/.065, 0, 1)*np.clip((pts[:, 1]-1.26)/.08, 0, 1)
    collar = taper*np.clip((.19-radius)/.045, 0, 1)
    pts[:, 2] *= 1-.22*collar
    pts[:, 1] -= .018*collar*np.clip((radius-.049)/.035, 0, 1)
    for side, _, sign in SIDES:
        arm = rig.weights[:, rig.names.index(side+'Arm')]
        inside = arm*np.clip((pts[:, 1]-1.09)/.09, 0, 1)
        pts[:, 0] -= .3*inside*(pts[:, 0]-sign*rig.positions['LeftArm'][0])
        pts[:, 2] *= 1-.32*inside
        hidden |= (arm>.52) & (pts[:, 1]>1.213)
    faces = rig.faces[~hidden[rig.faces[:, :, 0]].all(axis=1)]
    # Keep only texels used by the visible skin of the clothed model.
    sex = 'male' if role == 'male' else 'female'
    age = 'middleage' if profile.maturity >= .28 else 'young'
    skin = texture(next((pack/'skins'/(age+'_asian_'+sex)).glob('*diffuse*.png')), 1536)
    used = Image.new('L', skin.size)
    draw = ImageDraw.Draw(used)
    for uv in rig.uv[faces[:, :, 1]]:
        draw.polygon((uv*skin.width).ravel().tolist(), fill=255)
    used = Image.fromarray(maximum_filter(np.asarray(used), size=9))
    skin = Image.composite(skin, Image.new('RGB', skin.size, '#c28a73'), used)
    gray = skin.convert('L').resize((512, 512), Image.Resampling.LANCZOS)
    rough = np.clip(245-np.asarray(gray, dtype=float)*.17, 199, 239).astype('uint8')
    orm = np.stack([np.full_like(rough, 255), rough, np.zeros_like(rough)], axis=-1)
    mat = m.material('Skin', skin, 1, normal=weave(gray, .8), orm=Image.fromarray(orm))
    surface = m.doc['materials'][mat]
    surface['pbrMetallicRoughness']['baseColorFactor'] = [*profile.skin, 1]
    surface['extensions'] = {'KHR_materials_specular': {'specularFactor': .38}}
    m.mesh('Body', pts, rig.uv, faces, rig.weights, mat,
           blink=rig.blink*rig.head_scale, colors=cavity(pts, faces))
    pos, uv, faces, _, w, _ = rig.garment(pack/'eyes/high-poly')
    # The high-poly proxy has a second transparent cornea shell. Opaque
    # rendering of that UV island hides the entire iris. Use the inner eye
    # with its own PBR highlight for all three graphics presets.
    cornea = (uv[faces[:, :, 1]] > .85).all(axis=(1, 2))
    faces = faces[~cornea]
    iris = texture(pack/'eyes/materials'/(profile.iris+'_eye.png'), 256)
    if profile.iris == 'brownlight':
        iris = Image.blend(iris, texture(pack/'eyes/materials/brown_eye.png', 256), .63)
    m.mesh('Eyes', pos, uv, faces, w, m.material('Iris', iris, .26))
    for folder in [f'eyebrows/eyebrow{profile.brow:03d}', 'eyelashes/eyelashes01']:
        path = pack/folder
        pos, uv, faces, _, w, blink = rig.garment(path)
        tex = texture(next(path.glob('*.png')), 256, 'RGBA')
        mat = m.material(path.name, tex, alpha=True)
        m.mesh(path.name.title(), pos, uv, faces, w, mat, blink if 'lashes' in folder else None)
    hair = pack/'hair'/profile.hair
    pos, uv, faces, _, w, _ = rig.garment(hair)
    if profile.hair in ('bob01', 'braid01'):
        # Sweep the fringe to the temple, leaving the eyes unobstructed.
        fringe = np.clip((pos[:, 2]-.052)/.063, 0, 1)*np.clip((1.698-pos[:, 1])/.124, 0, 1)
        fringe *= np.clip((.026-pos[:, 0])/.042, 0, 1)
        pos[:, 0] -= .049*fringe
        pos[:, 2] -= .029*fringe
        pos[:, 1] += .041*fringe
    if profile.hair == 'bob02':
        # Comb the fringe around the skull instead of moving it through
        # the forehead. Mirror the part, keeping triangle winding intact.
        x, y, z = pos[:, 0].copy(), pos[:, 1], pos[:, 2]-.024
        arc = np.clip((z-.033)/.083, 0, 1)*np.clip((1.69-y)/.129, 0, 1)
        arc *= np.clip((.051-x)/.065, 0, 1)*.61
        pos[:, 0] = -x*np.cos(arc)+z*np.sin(arc)
        pos[:, 2] = .024+x*np.sin(arc)+z*np.cos(arc)
        pos[:, 1] += .006+.037*arc-.048*np.clip((1.552-y)/.114, 0, 1)
        faces = faces[:, ::-1, :]
    if profile.hair in ('long01', 'braid01', 'ponytail01'):
        # Let the lower lengths follow the shoulders during a head turn.
        tail = np.clip((1.531-pos[:, 1])/.18, 0, 1)
        w[:, rig.names.index('Spine')] = .75*tail
        w[:, rig.names.index('Head')] -= .75*tail
        pos[:, 2] -= .022*tail
    rgba = np.array(texture(next(hair.glob('*_diffuse.png')), 768, 'RGBA'))
    rgba[:, :, :3] = np.minimum(255, rgba[:, :, :3]*profile.hair_dye)
    if profile.hair == 'bob02':
        rgba[:, :, 3] = maximum_filter(rgba[:, :, 3], size=3)
    tex = Image.fromarray(rgba)
    m.mesh('HairCards', pos, uv, faces, w, m.material('Hair', tex, .81, alpha=True))
    if key in ('female', 'male', 'cashier', 'linh', 'an', 'vy'):
        trims = m.material('Accessories', rough=.49, double=True)
    if key in ('female', 'male', 'cashier', 'linh'):
        accessory(m, poses['watch'], 'Watch', 'LeftForeArm', [.94, 1, 1],
                  rig.positions['LeftForeArm'], trims)
    if role == 'cashier':
        accessory(m, poses['cap'], 'UniformCap', 'Head', [.944, .965, .998], [0, 1.554, .022], trims)
    elif key in ('an', 'linh', 'vy'):
        eye_y = rig.positions['LeftEye'][1]
        accessory(m, poses['glasses'], 'Glasses', 'Head', [1.01, .98, 1.18], [0, eye_y, .022], trims)
    for name, clip in poses[role].items():
        m.motion(name, clip)
    file = ('cashier' if role == 'cashier' else 'customer-'+key)+'.glb'
    dest = ROOT/'public/ui/models'/file
    m.save(dest)
    triangles = sum(m.doc['accessors'][mesh['primitives'][0]['indices']]['count']//3 for mesh in m.doc['meshes'])
    print(file, dest.stat().st_size, 'bytes,', triangles, 'triangles', flush=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('data', type=Path, help='makehuman/data')
    parser.add_argument('pack', type=Path, help='Unpacked makehuman_system_assets_cc0')
    parser.add_argument('--motions', type=Path, help='Cached motions.mjs output')
    parser.add_argument('--only', nargs='+', choices=CAST)
    args = parser.parse_args()
    poses = json.loads(args.motions.read_bytes() if args.motions else
                       subprocess.check_output(['node', Path(__file__).with_name('motions.mjs')]))
    for key in args.only or CAST:
        build(args.data, args.pack, key, poses)
