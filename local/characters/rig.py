"""Fit MakeHuman hm08 vertices and proxy garments to the shop's metre-scale rig."""
from pathlib import Path
import json
import re
import numpy as np
from scipy.spatial.transform import Rotation

SIDES = [('Right', '.R', -1), ('Left', '.L', 1)]


def unit(v):
    return v / np.linalg.norm(v)


def obj(path, body=False):
    vertices, uv, tris = [], [], []
    for line in path.read_text().splitlines():
        p = line.split()
        if not p:
            continue
        if p[0] == 'v':
            vertices.append(p[1:4])
        if p[0] == 'vt':
            uv.append([float(p[1]), 1-float(p[2])])
        if body and p[0] == 'g' and p[1] != 'body':
            break
        if p[0] == 'f':
            corners = [[int(n)-1 for n in pair.split('/')[:2]] for pair in p[1:]]
            for j in range(2, len(corners)):
                tris.append([corners[0], corners[j-1], corners[j]])
    return np.array(vertices, float), np.array(uv), np.array(tris, int)


def proxy(folder, base):
    """Apply MakeHuman barycentric reference weights, not the default OBJ shape."""
    path = folder / (folder.name + '.mhclo')
    info, _, masked = path.read_text().partition('delete_verts')
    scale = np.ones(3)
    rows = []
    for line in info.splitlines():
        parts = line.split()
        if not parts:
            continue
        if parts[0] in ('x_scale', 'y_scale', 'z_scale'):
            axis = 'xyz'.index(parts[0][0])
            a, b = base[[int(parts[1]), int(parts[2])], axis]
            scale[axis] = abs(a-b)/float(parts[3])
        if parts[0].isdigit():
            rows.append(parts if len(parts) == 9 else [parts[0], 0, 0, 1, 0, 0, 0, 0, 0])
    values = np.asarray(rows, float)
    src, coeff = values[:, :3].astype(int), values[:, 3:6]
    pos = (base[src] * coeff[:, :, None]).sum(axis=1) + scale * values[:, 6:]
    mask = np.zeros(len(base), bool)
    for start, end in re.findall(r'(\d+)(?:\s*-\s*(\d+))?', masked):
        mask[int(start):int(end or start)+1] = True
    old, uv, faces = obj(path.with_suffix('.obj'))
    assert len(old) == len(pos), folder.name
    return pos, uv, faces, mask, src, coeff


def bind_name(name):
    for side, suffix, s in SIDES:
        if not name.endswith(suffix):
            continue
        if name.startswith('finger'):
            return side + 'Finger' + name[6:-2]
        for src, dest in [('upperarm', 'Arm'), ('lowerarm', 'ForeArm'), ('wrist', 'Hand'),
                          ('metacarpal', 'Hand'), ('upperleg', 'UpLeg'), ('lowerleg', 'Leg'),
                          ('foot', 'Foot'), ('toe', 'Toe'), ('eye.', 'Eye')]:
            if name.startswith(src):
                return side + dest
    if name.startswith(('spine05', 'pelvis', 'root')):
        return 'Hips'
    if name.startswith(('spine', 'breast', 'shoulder', 'clavicle', 'neck01')):
        return 'Spine'
    return 'Head'


class Rig:
    def __init__(self, data, profile):
        role = profile.role
        male = role == 'male'
        sex = 'male' if male else 'female'
        rest, self.uv, self.faces = obj(data/'3dobjs/base.obj', True)

        def target(name):
            delta = np.loadtxt(data/'targets'/(name+'.target'))
            result = np.zeros_like(rest)
            result[delta[:, 0].astype(int)] = delta[:, 1:]
            return result

        face = 'expression/units/asian/'
        macro = 'macrodetails/asian-'+sex+'-'
        self.base = rest + (1-profile.maturity)*target(macro+'young') + profile.maturity*target(macro+'old')
        for name, weight in profile.face.items():
            group = name.split('-')[0]
            if group in ('eye', 'cheek'):
                folder = 'eyes' if group == 'eye' else group
                for side in ('l', 'r'):
                    self.base += weight*target(f'{folder}/{side}-{name}')
            else:
                self.base += weight*target(group+'/'+name)
        self.base += profile.smile * target(face+'mouth-corner-puller')
        self.blink = sum(target(face+'eye-'+s+'-closure') for s in ('left', 'right'))
        skel = json.loads((data/'rigs/default.mhskel').read_text())
        skin = json.loads((data/'rigs/default_weights.mhw').read_text())

        def center(bone, key='head'):
            return self.base[skel['joints'][skel['bones'][bone][key]]].mean(axis=0)

        self.positions, self.parents, self.transforms = {}, {}, {}

        def bone(name, parent, point):
            self.positions[name] = np.array(point)
            self.parents[name] = parent

        pelvis = [0, .878, 0]
        bone('Hips', None, pelvis)
        bone('Spine', 'Hips', pelvis)
        bone('Head', 'Spine', [0, 1.58, .029])
        shoulder = .199 if male else .175
        self.torso_scale = (.101 if male else .112)*profile.build
        self.head_scale = .111 if male else .122
        self.head_y = 1.535 if male else 1.532
        self.head_origin = np.array([0, self.head_y, .026])
        self.head_center = center('head')
        self.shoulder_src = center('upperarm01.L')
        self.hip_src = center('upperleg01.L')
        for side, suffix, sign in SIDES:
            def limb(key):
                return center(key + suffix)
            arm, forearm, hand = (side + k for k in ('Arm', 'ForeArm', 'Hand'))
            leg, shin, foot, toe = (side + k for k in ('UpLeg', 'Leg', 'Foot', 'Toe'))
            bone(side+'Eye', 'Head', self.head_fit(limb('eye')))
            bone(arm, 'Spine', [sign*shoulder, 1.306, 0])
            bone(forearm, arm, [sign*shoulder, 1.026, 0])
            bone(hand, forearm, [sign*shoulder, .761, 0])
            bone(leg, 'Hips', [.094*sign, .878, 0])
            bone(shin, leg, [.094*sign, .472, 0])
            bone(foot, shin, [.094*sign, .076, 0])
            bone(toe, foot, [.094*sign, .023, .112])

            def align(name, start, end, length, width):
                source = end-start
                R = Rotation.align_vectors([[0, -1, 0]], [unit(source)])[0].as_matrix()
                R = np.diag([width, length/np.linalg.norm(source), width]) @ R
                self.transforms[name] = (R, self.positions[name]-R@start)

            width = .105 if male else .116
            align(arm, limb('upperarm01'), limb('lowerarm01'), .28, width)
            align(forearm, limb('lowerarm01'), limb('wrist'), .265, width)
            align(leg, limb('upperleg01'), limb('lowerleg01'), .406, width)
            align(shin, limb('lowerleg01'), limb('foot'), .396, width)
            foot_mat = np.diag([width, width, width])
            self.transforms[foot] = self.transforms[toe] = (
                foot_mat, self.positions[foot]-foot_mat@limb('foot'))
            # Fingers down, thumb forward. Align the palm plane independently
            # from the forearm to eliminate the original A-pose wrist twist.
            wrist = limb('wrist')
            span = wrist-limb('finger3-1')
            y = unit(span)
            x = unit(np.cross(y, limb('finger2-1')-limb('finger5-1')))
            M = np.array([x, y, np.cross(x, y)]) * .083/np.linalg.norm(span)
            offset = self.positions[hand]-M@wrist
            self.transforms[hand] = (M, offset)
            for digit in range(1, 6):
                parent = hand
                for j in range(1, 4):
                    k = f'finger{digit}-{j}'
                    name = side + k.capitalize()
                    bone(name, parent, M@limb(k) + offset)
                    self.transforms[name] = (M, offset)
                    parent = name
        self.names = list(self.positions)
        self.weights = np.zeros((len(rest), len(self.names)))
        for key, pairs in skin['weights'].items():
            col = self.names.index(bind_name(key))
            for idx, w in pairs:
                self.weights[idx, col] += w
        self.weights /= np.maximum(1e-9, self.weights.sum(axis=1, keepdims=True))

    def head_fit(self, vertices):
        return (vertices-self.head_center)*self.head_scale+self.head_origin

    def fit(self, vertices, weights):
        """Blend segment transforms at elbows, wrists, shoulders and knees."""
        hip, shoulder = self.hip_src, self.shoulder_src
        body = vertices * self.torso_scale
        body[:, 2] -= np.interp(vertices[:, 1], [hip[1], shoulder[1]], [hip[2], shoulder[2]])*self.torso_scale
        body[:, 1] = .878+(vertices[:, 1]-hip[1])*(1.306-.878)/(shoulder[1]-hip[1])
        head = self.head_fit(vertices)
        out = np.zeros_like(vertices)
        for col, name in enumerate(self.names):
            w = weights[:, col:col+1]
            if not w.any():
                continue
            if name in self.transforms:
                matrix, offset = self.transforms[name]
                transformed = vertices@matrix.T + offset
            elif name in ('Hips', 'Spine'):
                transformed = body
            else:
                transformed = head
            out += w*transformed
        return out

    def garment(self, folder):
        vertices, uv, faces, mask, src, coeff = proxy(folder, self.base)
        w = np.einsum('ij,ijk->ik', coeff, self.weights[src]).clip(0, 1)
        if folder.parent.name in ('eyebrows', 'eyelashes', 'hair'):
            w.fill(0)
            w[:, self.names.index('Head')] = 1
        if folder.parent.name == 'eyes' or folder.name.startswith('shoes'):
            w.fill(0)
            for side, _, s in SIDES:
                key = side + ('Eye' if folder.parent.name == 'eyes' else 'Foot')
                w[(vertices[:, 0] >= 0) == (s > 0), self.names.index(key)] = 1
        assert np.min(w.sum(axis=1)) > 0, folder.name
        w /= w.sum(axis=1, keepdims=True)
        points = self.fit(vertices, w)
        blink = np.einsum('ij,ijk->ik', coeff, self.blink[src]) * self.head_scale
        return points, uv, faces, mask, w, blink
