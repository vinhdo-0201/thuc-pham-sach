"""Rebuild the three self-contained GLBs from local CC0 source data."""
from pathlib import Path
import argparse
import json
import subprocess
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import maximum_filter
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


def outfit(m, pack, role):
    folder = pack/'clothes'/dict(male='male_casualsuit06', female='female_casualsuit01',
                                 cashier='male_worksuit01')[role]
    pos, uv, faces, mask, w, _ = m.rig.garment(folder)
    albedo = np.asarray(texture(next(folder.glob('*_diffuse.png')), 1024)).astype(float)
    ao = np.asarray(texture(next(folder.glob('*_ao.png')), 1024, 'L'))
    orm = np.stack([ao, 213+ao//7, np.zeros_like(ao)], axis=-1)
    normal = texture(next(folder.glob('*_normal.png')), 1024)
    # All uniforms share the same green as the shop's leaf emblem. Preserve
    # seams and pocket shading in the workwear's blue denim UV islands.
    if role == 'cashier':
        denim = albedo[:, :, 2] > albedo[:, :, 0]+6
        albedo[denim] = albedo[denim, 2:3]*[.16, .63, .46]
    else:
        # Keep denim independent of the per-customer shirt dye. Knit uses
        # the original woven normal and AO plus a neutral thread base.
        rows, cols = np.indices(ao.shape)
        top = (rows < 455) | (cols >= 732) if role == 'female' else (rows < 448)
        knit = 237 + 5*np.cos(rows*2.8) + 4*np.cos(cols*2.9)
        albedo[top] = knit[top, None]
    mat = m.material('Fabric_denim', Image.fromarray(albedo.clip(0, 255).astype('uint8')),
                     rough=1, double=True, normal=normal, orm=Image.fromarray(orm))
    if role == 'cashier':
        m.mesh('Workwear', pos, uv, faces, w, mat)
    else:
        shirt = m.add('materials', dict(m.doc['materials'][mat], name='Fabric_shirt'))
        # Each garment has a continuous shirt island separate from the jeans.
        upper = np.min(pos[faces[:, :, 0], 1], axis=1) > 1.0
        ids = np.unique(faces[upper, :, 0])
        while True:
            extended = np.isin(faces[:, :, 0], ids).any(axis=1)
            if np.array_equal(extended, upper):
                break
            upper, ids = extended, np.unique(faces[extended, :, 0])
        hem = np.clip((1.065-pos[ids, 1])/.13, 0, 1)
        pos[ids, 1] -= hem*.045
        pos[ids, 0] *= 1+hem*.04
        pos[ids, 2] *= 1+hem*.07
        m.mesh('Shirt', pos, uv, faces[upper], w, shirt)
        m.mesh('Jeans', pos, uv, faces[~upper], w, mat)
    return mask


def shoes(m, pack, role):
    folder = pack/'clothes'/('shoes01' if role == 'male' else 'shoes05')
    pos, uv, faces, mask, w, _ = m.rig.garment(folder)
    pos[:, 1] -= pos[:, 1].min()+.007
    # Tuck the sock mesh inside the jeans, anchoring its top to the shin.
    sock = np.clip((pos[:, 1]-.081)/.041, 0, 1)
    pos[:, 0] -= (pos[:, 0]-.094*np.sign(pos[:, 0]))*.48*sock
    pos[:, 2] *= 1-.52*sock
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


def build(data, pack, role, poses):
    rig = Rig(data, role)
    m = Model(rig)
    hidden = outfit(m, pack, role) | shoes(m, pack, role)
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
    skin = texture(next((pack/'skins'/('young_asian_'+sex)).glob('*diffuse*.png')), 2048)
    used = Image.new('L', skin.size)
    draw = ImageDraw.Draw(used)
    for uv in rig.uv[faces[:, :, 1]]:
        draw.polygon((uv*2048).ravel().tolist(), fill=255)
    used = Image.fromarray(maximum_filter(np.asarray(used), size=9))
    skin = Image.composite(skin, Image.new('RGB', skin.size, '#c28a73'), used)
    m.mesh('Body', pts, rig.uv, faces, rig.weights, m.material('Skin', skin, .73),
           blink=rig.blink*rig.head_scale)
    m.doc['materials'][-1]['pbrMetallicRoughness']['baseColorFactor'] = [.78, .635, .56, 1]
    pos, uv, faces, _, w, _ = rig.garment(pack/'eyes/high-poly')
    # The high-poly proxy has a second transparent cornea shell. Opaque
    # rendering of that UV island hides the entire iris. Use the inner eye
    # with its own PBR highlight for all three graphics presets.
    cornea = (uv[faces[:, :, 1]] > .85).all(axis=(1, 2))
    faces = faces[~cornea]
    iris = texture(pack/'eyes/materials/brown_eye.png', 512)
    m.mesh('Eyes', pos, uv, faces, w, m.material('Iris', iris, .32))
    for folder in ['eyebrows/eyebrow004', 'eyelashes/eyelashes01']:
        path = pack/folder
        pos, uv, faces, _, w, blink = rig.garment(path)
        tex = texture(next(path.glob('*.png')), 256, 'RGBA')
        mat = m.material(path.name, tex, alpha=True)
        m.mesh(path.name.title(), pos, uv, faces, w, mat, blink if 'lashes' in folder else None)
    hair = pack/'hair'/dict(female='bob01', male='short01', cashier='ponytail01')[role]
    pos, uv, faces, _, w, _ = rig.garment(hair)
    if role == 'female':
        # Sweep the fringe to the temple, leaving the eyes unobstructed.
        fringe = np.clip((pos[:, 2]-.06)/.06, 0, 1)*np.clip((1.665-pos[:, 1])/.1, 0, 1)
        fringe *= np.clip((.026-pos[:, 0])/.042, 0, 1)
        pos[:, 0] -= .032*fringe
        pos[:, 2] -= .021*fringe
        pos[:, 1] += .019*fringe
    tex = texture(next(hair.glob('*_diffuse.png')), 1024, 'RGBA')
    m.mesh('HairCards', pos, uv, faces, w, m.material('Hair', tex, .68, alpha=True))
    trims = m.material('Accessories', rough=.49, double=True)
    accessory(m, poses['watch'], 'Watch', 'LeftForeArm', [.94, 1, 1],
              rig.positions['LeftForeArm'], trims)
    if role == 'cashier':
        accessory(m, poses['cap'], 'UniformCap', 'Head', [.944, .965, .998], [0, 1.554, .022], trims)
    else:
        eye_y = rig.positions['LeftEye'][1]
        accessory(m, poses['glasses'], 'Glasses', 'Head', [1.01, .98, 1.18], [0, eye_y, .022], trims)
    for name, clip in poses[role].items():
        m.motion(name, clip)
    file = ('cashier' if role == 'cashier' else 'customer-'+role)+'.glb'
    dest = ROOT/'public/ui/models'/file
    m.save(dest)
    triangles = sum(m.doc['accessors'][mesh['primitives'][0]['indices']]['count']//3 for mesh in m.doc['meshes'])
    print(file, dest.stat().st_size, 'bytes,', triangles, 'triangles', flush=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('data', type=Path, help='makehuman/data')
    parser.add_argument('pack', type=Path, help='Unpacked makehuman_system_assets_cc0')
    parser.add_argument('--motions', type=Path, help='Cached motions.mjs output')
    args = parser.parse_args()
    poses = json.loads(args.motions.read_bytes() if args.motions else
                       subprocess.check_output(['node', Path(__file__).with_name('motions.mjs')]))
    for role in ('cashier', 'female', 'male'):
        build(args.data, args.pack, role, poses)
