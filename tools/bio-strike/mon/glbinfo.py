import json,struct,sys
for f in sys.argv[1:]:
    b=open(f,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+n]); print(f,len(b),j.get('extensionsUsed'),[x['byteLength'] for x in j['buffers']])
    for m in j['meshes']:
        for p in m['primitives']:
            for k,a in [*p['attributes'].items(),('IDX',p['indices'])]:
                A=j['accessors'][a]; v=j['bufferViews'][A['bufferView']]; e=(v.get('extensions') or {}).get('EXT_meshopt_compression') or (v.get('extensions') or {}).get('KHR_meshopt_compression') or {}; print('  ',m['name'],k,A['componentType'],A['type'],A['count'],v['byteLength'],'->',e.get('byteLength'),e.get('filter'))
