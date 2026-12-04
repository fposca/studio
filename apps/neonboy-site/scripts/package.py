from pathlib import Path
import json
import zipfile

project = Path(__file__).resolve().parent.parent
built = project / 'dist'
if not (built / 'index.html').is_file():
    raise SystemExit('Primero ejecuta npm run build.')
for route in ['jugar/index.html', 'halloween/index.html']:
    if not (built / route).is_file():
        raise SystemExit(f'Falta un archivo del juego: {route}')
version = json.loads((project / 'package.json').read_text(encoding='utf-8-sig'))['version']
release = project / 'release'
release.mkdir(exist_ok=True)
archive = release / f'neonboy-web-{version}.zip'
with zipfile.ZipFile(archive, 'w', zipfile.ZIP_DEFLATED, compresslevel=6) as output:
    for file in sorted(built.rglob('*')):
        if file.is_file():
            output.write(file, file.relative_to(built).as_posix())
with zipfile.ZipFile(archive) as output:
    if output.testzip() is not None:
        raise SystemExit('El ZIP no paso la verificacion.')
    assert 'index.html' in output.namelist()
    assert 'halloween/index.html' in output.namelist()
print(f'ZIP listo: {archive}\nTamano: {archive.stat().st_size / 1_000_000:.1f} MB')
