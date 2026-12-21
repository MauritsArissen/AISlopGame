"""Acquire only missing offline build assets, validating their known contents."""
from pathlib import Path
from urllib.parse import quote
from urllib.request import urlopen
import json
from hashlib import sha256

files=json.loads(Path(__file__).with_name('sources.json').read_text(encoding='utf-8'))
downloaded=0
for row in files:
    path=Path(row['file'])
    url='https://raw.githubusercontent.com/'+row['repo']+'/HEAD/'+quote(row['path'])
    if path.is_file():
        data=path.read_bytes()
    else:
        print('Reading',url)
        with urlopen(url,timeout=45) as stream:
            data=stream.read()
    if sha256(data).hexdigest()!=row['sha256']:
        raise RuntimeError(f'Unexpected recording at {path}, check {url}')
    if not path.exists():
        path.parent.mkdir(exist_ok=True,parents=True)
        path.write_bytes(data)
        downloaded+=1
print(len(files),'validated recordings,',downloaded,'downloaded')

