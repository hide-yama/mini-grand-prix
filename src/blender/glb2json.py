"""GLB -> 1ファイルのglTF(JSON)。テクスチャを使わないのでUVは落とす"""
import json, struct, base64, sys
b = open(sys.argv[1], 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; d = json.loads(b[20:20 + n]); bin_ = b[28 + n:]
keep = {}; out = bytearray(); A, V = [], []
def acc(i):
    if i in keep: return keep[i]
    a = dict(d['accessors'][i]); v = dict(d['bufferViews'][a['bufferView']]); o = v.get('byteOffset', 0)
    while len(out) % 4: out.append(0)
    v['byteOffset'] = len(out); v['buffer'] = 0; out.extend(bin_[o:o + v['byteLength']]); a['bufferView'] = len(V); V.append(v); A.append(a)
    keep[i] = len(A) - 1; return keep[i]
for m in d['meshes']:
    for p in m['primitives']:
        p['attributes'] = {k: acc(i) for k, i in p['attributes'].items() if k in ('POSITION', 'NORMAL')}; p['indices'] = acc(p['indices'])
d['accessors'], d['bufferViews'] = A, V
d['buffers'] = [{'byteLength': len(out), 'uri': 'data:application/octet-stream;base64,' + base64.b64encode(bytes(out)).decode()}]
json.dump(d, open(sys.argv[2], 'w'), separators=(',', ':'), ensure_ascii=False)
print('tris', sum(A[p['indices']]['count'] // 3 for m in d['meshes'] for p in m['primitives']), 'bytes', len(json.dumps(d)))
