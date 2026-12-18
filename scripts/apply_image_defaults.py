"""Promote an image-defaults export to source JSON without changing case metadata."""
import argparse
import copy
import json
import shutil
import xml.etree.ElementTree as ET
from datetime import datetime, timezone
from pathlib import Path

import build_app_data
from validate_alg_json import validate

ROOT = Path(__file__).resolve().parents[1]
REQUIRED = ('algset.json', 'groups.json', 'cases.json', 'svgs.json')


def normalize_images(bundle):
    if bundle.get('format') != 'alg-note-image-defaults' or bundle.get('schemaVersion') != 1 or not isinstance(bundle.get('images'), list):
        raise ValueError('Expected an alg-note-image-defaults schemaVersion 1 export')
    images = {}
    for record in bundle['images']:
        dataset = record.get('dataset')
        if dataset == 'FTO:tcp':
            dataset = 'FTO:1l3t'
        case_id = str(record.get('caseId', ''))
        state = record.get('imageState')
        svg = record.get('svg') or (state.get('svg') if isinstance(state, dict) else None)
        if not isinstance(dataset, str) or not dataset or not case_id or not isinstance(svg, str) or not svg.strip():
            raise ValueError('Every image needs a dataset, caseId and SVG')
        if ET.fromstring(svg).tag.split('}')[-1] != 'svg':
            raise ValueError(f'{dataset}/{case_id}: invalid SVG root')
        if state is not None and not isinstance(state, dict):
            raise ValueError(f'{dataset}/{case_id}: invalid imageState')
        item = {'dataset': dataset, 'caseId': case_id, 'svg': svg}
        if state is not None:
            state = copy.deepcopy(state)
            state.pop('svg', None)
            if state:
                item['imageState'] = state
        key = (dataset, case_id)
        if key in images and images[key] != item:
            raise ValueError(f'{dataset}/{case_id}: conflicting duplicate image')
        images[key] = item
    return list(images.values())


def create_plan(bundle, root=ROOT):
    root = Path(root).resolve()
    images = normalize_images(bundle)
    datasets = {}
    for puzzle in sorted((root / 'alg').iterdir()):
        if not puzzle.is_dir():
            continue
        for folder in sorted(puzzle.iterdir()):
            if not folder.is_dir() or not all((folder / name).is_file() for name in REQUIRED):
                continue
            entries = {name: json.loads((folder / name).read_text(encoding='utf-8')) for name in REQUIRED}
            key = f"{entries['algset.json']['puzzle']}:{entries['algset.json']['id']}"
            if key in datasets:
                raise ValueError(f'Duplicate dataset: {key}')
            datasets[key] = {'folder': folder, 'entries': entries}
    changed = set()
    cases = []
    for image in images:
        dataset, case_id = image['dataset'], image['caseId']
        if dataset not in datasets:
            raise ValueError(f'Unknown dataset: {dataset}')
        target = datasets[dataset]
        case = next((case for case in target['entries']['cases.json']['cases'] if str(case['id']) == case_id), None)
        if case is None:
            raise ValueError(f'{dataset}: missing case {case_id}')
        svg_id = case.get('svgId') or case['id']
        svgs = target['entries']['svgs.json']['svgs']
        state = image.get('imageState')
        if svgs.get(svg_id) == image['svg'] and case.get('imageState') == state:
            continue
        before = copy.deepcopy(case)
        svgs[svg_id] = image['svg']
        if state:
            case['imageState'] = copy.deepcopy(state)
        else:
            case.pop('imageState', None)
        assert {k: v for k, v in before.items() if k != 'imageState'} == {k: v for k, v in case.items() if k != 'imageState'}
        changed.add(dataset)
        cases.append({'dataset': dataset, 'caseId': case['id'], 'name': case.get('name')})
    writes = {}
    for key in sorted(changed):
        target = datasets[key]
        for name in ('cases.json', 'svgs.json'):
            writes[target['folder'] / name] = json.dumps(target['entries'][name], ensure_ascii=False, indent=2) + '\n'
    return {'imageCount': len(images), 'cases': cases, 'writes': writes, 'folders': [datasets[key]['folder'] for key in sorted(changed)]}


def apply_defaults(bundle, root=ROOT, apply=False):
    root = Path(root).resolve()
    plan = create_plan(bundle, root)
    result = {'imageCount': plan['imageCount'], 'changedCount': len(plan['cases']), 'cases': plan['cases'], 'applied': False, 'backup': None}
    if not apply or not plan['cases']:
        return result
    data = root / 'app/js/data.js'
    sw = root / 'app/sw.js'
    originals = {path: path.read_bytes() for path in [*plan['writes'], data, sw]}
    backup = root / 'output' / f"image-defaults-backup-{datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%S%fZ')}"
    for path in originals:
        destination = backup / path.relative_to(root)
        destination.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(path, destination)
    (backup / 'manifest.json').write_text(json.dumps({'cases': plan['cases'], 'files': [str(path.relative_to(root)) for path in originals]}, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    try:
        for path, text in plan['writes'].items():
            path.write_text(text, encoding='utf-8', newline='\n')
        for folder in plan['folders']:
            errors = validate(folder)
            if errors:
                raise ValueError('\n'.join(errors))
        build_app_data.ROOT = root
        build_app_data.ALG_ROOT = root / 'alg'
        build_app_data.OUT = data
        build_app_data.SW = sw
        build_app_data.main()
        text = data.read_text(encoding='utf-8')
        prefix = 'window.AlgNoteBundledData = '
        bundled = json.loads(text.removeprefix(prefix).rstrip().removesuffix(';'))
        for folder in plan['folders']:
            for name in REQUIRED:
                assert bundled[folder.name][name] == json.loads((folder / name).read_text(encoding='utf-8'))
    except Exception:
        for path, content in originals.items():
            path.write_bytes(content)
        raise
    result['applied'] = True
    result['backup'] = str(backup)
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('export', type=Path, help='alg-note-image-defaults.json')
    parser.add_argument('--apply', action='store_true', help='Write source JSON and regenerate the bundle (default: preview only)')
    parser.add_argument('--root', type=Path, default=ROOT)
    args = parser.parse_args()
    bundle = json.loads(args.export.read_text(encoding='utf-8-sig'))
    print(json.dumps(apply_defaults(bundle, args.root, args.apply), ensure_ascii=False, indent=2))


if __name__ == '__main__':
    main()
