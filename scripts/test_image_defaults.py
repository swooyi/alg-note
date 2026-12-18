import copy
import json
import tempfile
from pathlib import Path

import apply_image_defaults as defaults

svg = lambda mark: f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" data-test="{mark}"/></svg>'
entries = {
 'algset.json': {'id':'lbt','puzzle':'FTO'},
 'groups.json': {'algset':'lbt','groups':[{'id':'g','caseIds':['27','28']}]},
 'cases.json': {'algset':'lbt','cases':[{'id':'27','name':'IS1-10','group':'g','svgId':'27','scramble':'R','algorithms':['U'],'tags':{'recognition':'a'},'imageState':{'view':'old'}},{'id':'28','name':'Other','group':'g','svgId':'28','scramble':'U','algorithms':['R'],'imageState':{'view':'old'}}]},
 'svgs.json': {'algset':'lbt','svgs':{'27':svg('old'),'28':svg('old-2')}}
}
bundle = {'format':'alg-note-image-defaults','schemaVersion':1,'images':[{'dataset':'FTO:lbt','caseId':'27','svg':svg('new'),'imageState':{'view':'eif','settings':{'image':{'baseColors':{'R0':'#ffffff'}}}}},{'dataset':'FTO:lbt','caseId':'28','svg':svg('uploaded')}]}
workspace = (Path(__file__).resolve().parents[1] / 'temp').resolve()
workspace.mkdir(exist_ok=True)
with tempfile.TemporaryDirectory(prefix='image-defaults-test-', dir=workspace) as directory:
 root = Path(directory).resolve()
 assert workspace in root.parents
 for name, value in entries.items():
  path = root / 'alg/fto/lbt' / name
  path.parent.mkdir(parents=True, exist_ok=True)
  path.write_text(json.dumps(value, ensure_ascii=False), encoding='utf-8')
 data = root/'app/js/data.js'
 data.parent.mkdir(parents=True)
 data.write_text('window.AlgNoteBundledData = {};\n',encoding='utf-8')
 (root/'app/sw.js').write_text('const CACHE_NAME = "alg-note-v9";\n',encoding='utf-8')
 original = {path:path.read_bytes() for path in root.rglob('*') if path.is_file()}
 preview = defaults.apply_defaults(bundle,root)
 assert preview['changedCount']==2 and not preview['applied']
 assert all(path.read_bytes()==content for path,content in original.items())
 invalid=copy.deepcopy(bundle)
 invalid['images'].append({'dataset':'FTO:lbt','caseId':'missing','svg':svg('bad')})
 try: defaults.apply_defaults(invalid,root,True)
 except ValueError: pass
 else: raise AssertionError('missing case accepted')
 assert all(path.read_bytes()==content for path,content in original.items())
 build=defaults.build_app_data.main
 def fail(): raise RuntimeError('injected build error')
 defaults.build_app_data.main=fail
 try:
  try: defaults.apply_defaults(bundle,root,True)
  except RuntimeError: pass
  else: raise AssertionError('build failure accepted')
 finally: defaults.build_app_data.main=build
 assert all(path.read_bytes()==content for path,content in original.items())
 result=defaults.apply_defaults(bundle,root,True)
 assert result['applied'] and result['changedCount']==2 and Path(result['backup']).is_dir()
 cases=json.loads((root/'alg/fto/lbt/cases.json').read_text(encoding='utf-8'))['cases']
 for before,after in zip(entries['cases.json']['cases'],cases):
  assert {k:v for k,v in before.items() if k!='imageState'}=={k:v for k,v in after.items() if k!='imageState'}
 assert cases[0]['imageState']==bundle['images'][0]['imageState']
 assert 'imageState' not in cases[1]
 assert json.loads((root/'alg/fto/lbt/svgs.json').read_text(encoding='utf-8'))['svgs']['27']==svg('new')
 assert 'alg-note-v10' in (root/'app/sw.js').read_text()
 assert not defaults.apply_defaults(bundle,root,True)['changedCount']
 assert defaults.normalize_images({'format':'alg-note-image-defaults','schemaVersion':1,'images':[{'dataset':'FTO:tcp','caseId':'1','svg':svg('tcp')} ]})[0]['dataset']=='FTO:1l3t'
print('PASS: dry-run, preflight, protected fields, SVG/settings, upload removal, backup, rollback, bundle/cache, repeat apply, TCP alias')
