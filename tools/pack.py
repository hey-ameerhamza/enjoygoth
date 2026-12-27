# packs assets/*.glb into assets/*.json ({"glb": base64}) for hosting
import base64,glob,json
for f in glob.glob('assets/*.glb'):
    json.dump({'glb':base64.b64encode(open(f,'rb').read()).decode()},open(f[:-3]+'json','w'))
