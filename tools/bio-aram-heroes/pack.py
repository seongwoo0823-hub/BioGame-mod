import gzip,json,struct,numpy as np
D='/tmp/claude-0/-home-user-test-mod/97c24a57-7ac8-5d65-afbb-e7e2c529deb0/scratchpad/jar/dl/ara3d-data/package/assets/'
T=dict(Uint32Array='<u4',Uint8Array='u1',Float32Array='<f4',Uint16Array='<u2',Int32Array='<i4',Int16Array='<i2',Int8Array='i1')
def load(f):
    b=gzip.decompress(open(D+f,'rb').read());n=struct.unpack('<I',b[4:8])[0];h=json.loads(b[8:8+n]);o=8+n
    if h['arrays'][-1]['offset']+o>len(b): raise ValueError
    o=(o+3)//4*4
    return h['meta'],{a['name']:np.frombuffer(b,T[a['type']],a['length'],o+a['offset']).copy() for a in h['arrays']}
if __name__=='__main__':
    for f in ['base.pack','proxies/outfit_male_worksuit01.pack','targets.pack']:
        m,A=load(f);print(f,{k:v for k,v in m.items() if k not in('joints','targets','bones')});
        for k,v in A.items():print('  ',k,v.dtype,v.shape,v[:8],v.min(),v.max())
        if 'targets' in m:print([k for k in m['targets'] if 'macro' in k or k.startswith('universal')][:80]);print(len(m['targets']),list(m['targets'].items())[0])
        if 'bones' in m:print([b['name'] for b in m['bones']])
