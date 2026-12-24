"""Minimal self-contained glTF 2.0 writer for skinned shop characters."""
import io
import json
import struct
import numpy as np
from rig import SIDES
from PIL import Image


def tangent_frame(positions, normals, uv, triangles):
    # Per UV island, preserve handedness for mirrored garment patterns.
    a, b, c = triangles.T
    e1, e2 = positions[b]-positions[a], positions[c]-positions[a]
    du1, dv1 = (uv[b]-uv[a]).T
    du2, dv2 = (uv[c]-uv[a]).T
    det = du1*dv2-du2*dv1
    scale = np.divide(1., det, out=np.zeros_like(det), where=abs(det)>1e-12)
    s, t = np.zeros_like(positions), np.zeros_like(positions)
    for ids in (a, b, c):
        np.add.at(s, ids, (dv2[:, None]*e1-dv1[:, None]*e2)*scale[:, None])
        np.add.at(t, ids, (du1[:, None]*e2-du2[:, None]*e1)*scale[:, None])
    s -= normals*np.sum(normals*s, axis=1, keepdims=True)
    missing = np.linalg.norm(s, axis=1)<1e-9
    axes = np.eye(3)[np.argmin(abs(normals[missing]), axis=1)]
    s[missing] = np.cross(axes, normals[missing])
    s /= np.linalg.norm(s, axis=1, keepdims=True)
    sign = np.sum(np.cross(normals, s)*t, axis=1)
    return np.column_stack((s, np.where(sign<0, -1, 1)))


class Model:
    def __init__(self, rig):
        self.bin = bytearray()
        self.track_data = {}
        self.rig = rig
        self.doc = {k: [] for k in ('bufferViews', 'accessors', 'nodes', 'meshes',
                                     'images', 'textures', 'materials', 'animations')}
        self.doc.update(asset={'version': '2.0', 'generator': 'MarketRig / MakeHuman hm08',
                               'copyright': 'MakeHuman Community CC0 1.0. See public/ui/models/README.md'},
                        extensionsUsed=['KHR_mesh_quantization', 'KHR_materials_specular'],
                        extensionsRequired=['KHR_mesh_quantization'],
                        scene=0, scenes=[{'nodes': [0]}])
        inverse = []
        for name, pos in rig.positions.items():
            parent = rig.parents[name]
            offset = pos-rig.positions[parent] if parent else pos
            bone = dict(name=name, translation=offset.tolist())
            children = [i for i, key in enumerate(rig.names) if rig.parents[key] == name]
            if children:
                bone['children'] = children
            if not parent:
                bone['extras'] = {'marketRig': 1}
            self.add('nodes', bone)
            bind = np.eye(4)
            bind[3, :3] = -pos
            inverse.append(bind.flatten())
        self.doc['skins'] = [dict(skeleton=0, joints=list(range(len(inverse))),
                                  inverseBindMatrices=self.access(inverse, 'MAT4'))]

    def add(self, name, item):
        rows = self.doc[name]
        rows.append(item)
        return len(rows)-1

    def view(self, raw):
        info = dict(buffer=0, byteOffset=len(self.bin), byteLength=len(raw))
        self.bin.extend(raw)
        self.bin.extend(bytes(-len(self.bin) % 4))
        return self.add('bufferViews', info)

    def access(self, data, kind, dtype='<f4', bounds=False, normalized=False):
        a = np.asarray(data, dtype=dtype)
        assert np.isfinite(a).all()
        # glTF attributes must begin on four-byte boundaries, including VEC3 normals.
        padded = dtype == '<i2' and kind == 'VEC3'
        stream = np.pad(a, ((0, 0), (0, 1))) if padded else a
        info = dict(bufferView=self.view(stream.tobytes()), count=len(a), type=kind,
                    componentType={'<f4': 5126, 'u1': 5121, '<i2': 5122, '<u2': 5123}[dtype])
        if padded:
            self.doc['bufferViews'][info['bufferView']]['byteStride'] = 8
        if bounds:
            info.update(min=np.atleast_1d(a.min(axis=0)).tolist(), max=np.atleast_1d(a.max(axis=0)).tolist())
        if normalized:
            info['normalized'] = True
        return self.add('accessors', info)

    def morph(self, offsets):
        # Eyelids, lashes and cloth corrections leave most deltas implicit.
        data = np.asarray(offsets, '<f4')
        idx = np.flatnonzero(data.any(axis=1)).astype('<u2')
        if not len(idx) or len(idx)*1.2 >= len(data):
            return self.access(data, 'VEC3', bounds=True)
        sparse = dict(count=len(idx), indices=dict(bufferView=self.view(idx.tobytes()), componentType=5123),
                      values=dict(bufferView=self.view(data[idx].tobytes())))
        return self.add('accessors', dict(componentType=5126, count=len(data), type='VEC3',
                    min=data.min(axis=0).tolist(), max=data.max(axis=0).tolist(), sparse=sparse))

    def tex(self, img, alpha=False, quality=85):
        data = io.BytesIO()
        img.info.clear()
        if alpha:
            img.quantize(colors=256, method=Image.Quantize.FASTOCTREE).save(data, 'PNG', optimize=True)
        else:
            img.convert('RGB').save(data, 'JPEG', quality=quality, optimize=True, subsampling=0)
        source = self.add('images', dict(mimeType='image/png' if alpha else 'image/jpeg',
                                         bufferView=self.view(data.getvalue())))
        return {'index': self.add('textures', dict(source=source))}

    def material(self, name, img=None, rough=.79, alpha=False, normal=None, orm=None, double=False):
        pbr = dict(metallicFactor=0, roughnessFactor=rough)
        m = dict(name=name, doubleSided=double or alpha, pbrMetallicRoughness=pbr)
        if img is not None:
            pbr['baseColorTexture'] = self.tex(img, alpha)
        if alpha:
            m.update(alphaMode='MASK', alphaCutoff=.31)
        if normal is not None:
            m['normalTexture'] = dict(**self.tex(normal, quality=90), scale=.74)
        if orm is not None:
            pbr['metallicRoughnessTexture'] = self.tex(orm)
            m['occlusionTexture'] = dict(**pbr['metallicRoughnessTexture'], strength=.73)
        return self.add('materials', m)

    def mesh(self, name, points, uv, faces, weights, material, blink=None, colors=None, stride=None):
        # Smooth across UV islands before duplicating their seam vertices.
        ids = faces[:, :, 0]
        a, b, c = points[ids].transpose(1, 0, 2)
        tri = np.cross(b-a, c-a)
        valid = np.linalg.norm(tri, axis=1) > 1e-12
        faces, tri = faces[valid], tri[valid]
        n = np.zeros_like(points)
        for col in range(3):
            np.add.at(n, faces[:, col, 0], tri)
        n /= np.maximum(1e-20, np.linalg.norm(n, axis=1, keepdims=True))
        n[np.linalg.norm(n, axis=1) < .5] = [0, 1, 0]
        pairs, indices = np.unique(faces.reshape(-1, 2), axis=0, return_inverse=True)
        vertex, tex = pairs.T
        assert len(vertex) < 65535
        w = weights[vertex]
        joints = np.argsort(-w, axis=1)[:, :4]
        weights = np.take_along_axis(w, joints, axis=1)
        packed = np.rint(weights/weights.sum(axis=1, keepdims=True)*255).astype(int)
        packed[:, 0] += 255-packed.sum(axis=1)
        joints[packed == 0] = 0
        attrs = dict(POSITION=self.access(points[vertex], 'VEC3', bounds=True),
                     NORMAL=self.access(np.rint(32767*n[vertex]), 'VEC3', '<i2', normalized=True),
                     JOINTS_0=self.access(joints, 'VEC4', 'u1'),
                     WEIGHTS_0=self.access(packed, 'VEC4', 'u1', normalized=True))
        if uv is not None:
            coords = uv[tex]
            attrs['TEXCOORD_0'] = (self.access(np.rint(65535*coords), 'VEC2', '<u2', normalized=True)
                                  if coords.min() >= 0 and coords.max() <= 1 else self.access(coords, 'VEC2'))
        if 'normalTexture' in self.doc['materials'][material]:
            tangent = tangent_frame(points[vertex], n[vertex], uv[tex], indices.reshape(-1, 3))
            attrs['TANGENT'] = self.access(np.rint(32767*tangent), 'VEC4', '<i2', normalized=True)
        if colors is not None:
            rgba = np.column_stack((colors[vertex], np.ones(len(vertex))))
            attrs['COLOR_0'] = self.access(np.rint(255*rgba.clip(0, 1)), 'VEC4', 'u1', normalized=True)
        prim = dict(attributes=attrs, indices=self.access(indices.flatten(), 'SCALAR', '<u2'), material=material)
        mesh = dict(name=name, primitives=[prim])
        targets = {key: offsets for key, offsets in [('blink', blink), ('stride', stride)] if offsets is not None}
        if targets:
            prim['targets'] = [dict(POSITION=self.morph(offsets[vertex])) for offsets in targets.values()]
            mesh.update(weights=[0]*len(targets), extras=dict(targetNames=list(targets)))
        node = self.add('nodes', dict(name=name, mesh=self.add('meshes', mesh), skin=0))
        self.doc['scenes'][0]['nodes'].append(node)

    def motion(self, name, clip):
        frames, t = clip['frames'], clip['duration']
        keys = self.access(np.linspace(0, t, len(frames)), 'SCALAR', bounds=True)
        endpoints = self.access([0, t], 'SCALAR', bounds=True)
        anim = dict(name=name, samplers=[], channels=[])

        def track(bone, values, move=False):
            arr = np.array(values)
            if not move:
                for i in range(1, len(arr)):
                    if arr[i]@arr[i-1] < 0:
                        arr[i] *= -1
            node = self.rig.names.index(bone)
            target = dict(node=node, path='translation' if move else 'rotation')
            anim['channels'].append(dict(sampler=len(anim['samplers']), target=target))
            constant = np.all(arr == arr[0])
            samples = np.asarray(arr[:2] if constant else arr, dtype='<f4')
            key = (move, samples.tobytes())
            if key not in self.track_data:
                self.track_data[key] = self.access(samples, 'VEC3' if move else 'VEC4')
            data = self.track_data[key]
            anim['samplers'].append(dict(input=endpoints if constant else keys, output=data))

        for key in frames[0]:
            if key != 'curl':
                track(key.removesuffix('Pos'), [f[key] for f in frames], key.endswith('Pos'))
        # Curl the fingers around the prop instead of locking the whole hand.
        for index, (side, _, sign) in enumerate(SIDES):
            grip = np.array([frame['curl'][index] for frame in frames])
            for d in range(1, 6):
                for j in range(1, 4):
                    amount = [-.18, -.32, -.18][j-1] if d == 1 else [.68, 1.08, .68][j-1]
                    angles = -sign * (.045+amount*grip)/2
                    track(f'{side}Finger{d}-{j}', [[0, 0, np.sin(a), np.cos(a)] for a in angles])
        self.add('animations', anim)

    def save(self, filename):
        self.doc['buffers'] = [dict(byteLength=len(self.bin))]
        chunk = json.dumps(self.doc, separators=(',', ':'), allow_nan=False).encode()
        chunk += b' ' * (-len(chunk) % 4)
        with open(filename, 'wb') as stream:
            stream.write(struct.pack('<4sIII4s', b'glTF', 2, 28+len(chunk)+len(self.bin), len(chunk), b'JSON'))
            stream.write(chunk)
            stream.write(struct.pack('<I4s', len(self.bin), b'BIN\0'))
            stream.write(self.bin)
