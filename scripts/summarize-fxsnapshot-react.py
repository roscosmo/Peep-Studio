"""Inspect native detail roots using the disk tables from analyze-fxsnapshot.py.

Only aggregate counts, canonical React field names and track labels are exported.
Does not emit component names, prop values or other author data from the heap.
"""
import collections, json, pathlib, time
import numpy as np

OUT = pathlib.Path(__file__).resolve().parents[1] / 'dist-test/fxsnapshot-analysis'
strings = json.loads((OUT / 'strings.json').read_text(encoding='utf8'))
nodes = np.memmap(OUT / 'nodes.bin', mode='r', dtype=[('id','<u8'),('size','<u8'),('type','<u4'),('class','<u4'),('file','<u4'),('desc','<u4'),('first','<u8'),('count','<u4')])
edges = np.memmap(OUT / 'edges.bin', mode='r', dtype=[('source','<u8'),('target','<u8'),('name','<u4')])
root = nodes[0]
root_edges = edges[int(root['first']):int(root['first'] + root['count'])]
detail_ids = np.array([int(e['target']) for e in root_edges if strings[e['name']].startswith('mDetail, holder ')], dtype=np.uint64)
sample_ids = detail_ids[np.linspace(0, len(detail_ids)-1, min(100,len(detail_ids)), dtype=int)]

def locate(ids):
    wanted = np.unique(np.asarray(ids,dtype=np.uint64)); result = {}
    for start in range(0,len(nodes),1000000):
        block = nodes[start:start+1000000]
        positions = np.searchsorted(wanted,block['id'])
        positions = np.minimum(positions,len(wanted)-1)
        for local in np.flatnonzero(wanted[positions] == block['id']):
            item = block[local].copy(); result[int(item['id'])] = item
        if len(result)==len(wanted):break
    if len(result)!=len(wanted):raise ValueError('Missing target nodes')
    return result

def children(node):
    return {strings[e['name']]:int(e['target']) for e in edges[int(node['first']):int(node['first']+node['count'])]}

start=time.monotonic()
details=locate(sample_ids); devtools_ids=[]
for node in details.values():
    assert strings[node['type']]=='JSObject' and strings[node['class']]=='Object'
    devtools_ids.append(children(node)['devtools'])
devtools=locate(devtools_ids)
tracks=locate([children(n)['track'] for n in devtools.values() if 'track' in children(n)])
properties=locate([children(n)['properties'] for n in devtools.values() if 'properties' in children(n)])
rows=locate([int(e['target']) for n in properties.values() for e in edges[int(n['first']):int(n['first']+n['count'])] if strings[e['name']].startswith('objectElements[')])
values=locate([target for n in rows.values() for name,target in children(n).items() if name.startswith('objectElements[')])
canonical={'color','properties','tooltipText','track','trackGroup'}
field_counts=collections.Counter(field for n in devtools.values() for field in children(n) if field in canonical)
report={
    'rootEdges':int(root['count']), 'nativeDetailRoots':len(detail_ids),
    'sampledDetailRoots':len(details),'sampledRootsWithDevtools':len(devtools),
    'sampledDevtoolsWithProperties':len(properties),'sampledPropertyRows':len(rows),
    'sampledDevtoolsFields':dict(field_counts),
    'trackNodesAreStrings':all(strings[n['type']]=='JSString' for n in tracks.values()),
    'trackValuesAvailable':False,
    'propertyContainersAreArrays':all(strings[n['class']]=='Array' for n in properties.values()),
    'propertyRowsAreArrays':all(strings[n['class']]=='Array' for n in rows.values()),
    'sampledPropertyValues':len(values),
    'propertyValuesAreStrings':all(strings[n['type']]=='JSString' for n in values.values()),
    'retainingPath':'Firefox native mDetail holder -> Object.devtools -> Object.properties -> Array rows -> formatted strings',
    'limits':'100 evenly spaced native detail roots; sampled paths, not a whole-heap dominator/retained-byte computation. JSString contents are absent, so React attribution also uses installed emitter source and native API reproduction.',
    'elapsedSeconds':round(time.monotonic()-start,1),
}
(OUT/'react-retainers.json').write_text(json.dumps(report,indent=2),encoding='utf8')
print(json.dumps(report,indent=2))
