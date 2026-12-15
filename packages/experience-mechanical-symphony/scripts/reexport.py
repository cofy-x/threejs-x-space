"""Reopen or reconstruct the six Blender sources and compare independent exports."""
import argparse
import hashlib
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

root = Path(__file__).resolve().parents[1]
models = {
    'turbofan': 'breath.glb', 'v12': 'pulse.glb', 'tourbillon': 'time.glb',
    'projector': 'lantern.glb', 'loom': 'jacquard.glb', 'hummingbird': 'life.glb',
}
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--out', required=True, type=Path, help='Parent for a new comparison directory')
parser.add_argument('--threads', type=int, default=16)
parser.add_argument('--pieces', nargs='+', choices=models, default=list(models))
parser.add_argument('--rebuild', action='store_true', help='Construct new models from the recipes before comparing')
parser.add_argument('--deps', type=Path, help="Shapely installation for Blender's Python during a rebuild")
parser.add_argument('--baseline', type=Path, default=root / 'src/assets', help='Original assets for comparison')
parser.add_argument('--strict', action='store_true', help='Fail on any byte difference including Cycles bakes')
args = parser.parse_args()
if args.rebuild and {'tourbillon', 'hummingbird'}.intersection(args.pieces):
    if not args.deps or not (args.deps / 'shapely').is_dir():
        parser.error('Rebuilding Time or Life requires --deps pointing to the Shapely wheel directory')


def run(*command):
    subprocess.run([str(x) for x in command], cwd=root, check=True)


def export(piece, destination):
    dest = destination / piece
    dest.mkdir()
    blend = dest / (piece + '.blend')
    if not args.rebuild:
        shutil.copyfile(root / 'docs/blender' / blend.name, blend)
    folder = 'scripts/' + piece
    blender = ['blender', '-b', '--factory-startup', '--disable-autoexec', '-t', args.threads]
    build = ['--python-exit-code', 1, '-P', folder + '/build.py', '--']

    def inspect():
        run(*blender, blend, '--python-exit-code', 1, '-P', 'scripts/inspect_source.py', '--', dest / 'inventory.json')

    if piece in ('turbofan', 'loom'):
        # These builders read --source and generate their own packed outputs.
        if args.rebuild:
            maps = dest / 'maps'
            maps.mkdir()
            if piece == 'loom':
                run(sys.executable, folder + '/brocade.py', '--out', maps)
            run(sys.executable, folder + '/maps.py', '--out', maps)
            run(*blender, *build, '--maps', maps, '--out', dest)
            blend = dest / 'docs/blender' / blend.name
        inspect()
        run(*blender, blend, '--python-exit-code', 1, '-P', folder + '/audit.py')
        if not args.rebuild:
            run(*blender, *build, '--source', blend, '--out', dest)
        return dest / 'src/assets' / piece

    # The remaining builders write --source and use a separate compaction step.
    command = [*blender, *build, '--source', blend] if args.rebuild else [*blender, blend, *build, '--from-scene']
    output = dest / models[piece]
    if piece in ('tourbillon', 'hummingbird'):
        if args.rebuild:
            command.extend(['--deps', args.deps.resolve()])
        run(*command, '--check', '--runtime', dest)
        run('node', 'scripts/tourbillon/compact.mjs', dest / 'transfer.glb', output,
            'src/pieces/' + piece + '/finishes.json')
    else:
        raw = dest / 'raw.glb'
        run(*command, '--check', '--sweep', '--output', raw)
        if piece == 'projector':
            run('node', 'scripts/projector/compact.mjs', raw, dest / 'compact.glb')
            raw = dest / 'compact.glb'
        run('node', 'scripts/pack.mjs', raw, output)
    inspect()
    return dest


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def transfers(folder, name):
    # The projector prints are photographs of other chapters. Only the
    # finished transfer and baked maps participate in a Blender comparison.
    return {p.name for p in folder.iterdir() if p.name == models[name] or
            (name != 'projector' and p.suffix in ('.webp', '.bin'))}


args.out.mkdir(parents=True, exist_ok=True)
trial = Path(tempfile.mkdtemp(prefix='rebuilt-' if args.rebuild else 'reopened-', dir=args.out.resolve()))
print('Review directory', trial, flush=True)
differences = []
for name in dict.fromkeys(args.pieces):
    canonical = args.baseline / name
    if not (canonical / models[name]).is_file():
        raise FileNotFoundError(canonical / models[name])
    directory = export(name, trial)
    expected = transfers(canonical, name)
    delta = expected.symmetric_difference(transfers(directory, name))
    if delta:
        raise ValueError(f'Unmatched files for {name}: {sorted(delta)}')
    for filename in sorted(expected):
        file = directory / filename
        match = digest(canonical / filename) == digest(file)
        print('Match' if match else 'Review', name, file.name, file.stat().st_size, flush=True)
        if not match:
            differences.append(file)
if differences:
    print('Inspect the following before replacing any files', *differences, sep='\n')
    if args.strict:
        raise SystemExit(1)
else:
    print('All checked transfers match byte for byte.')
