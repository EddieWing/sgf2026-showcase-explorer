"""Download Gamalytic daily history for every Steam game in public/data/data.json.

Usage:
    GAMALYTIC_API_KEY=... python3 scripts/enrich/fetch_gamalytic.py [cache_dir]

Writes one JSON per app id into cache_dir (default: .cache/gamalytic, git-ignored).
Already downloaded ids are skipped, so the script can be re-run after an interruption.
"""
import concurrent.futures as cf
import json
import os
import sys
import time
import urllib.error
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DATA = os.path.join(ROOT, 'public', 'data', 'data.json')
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, '.cache', 'gamalytic')
KEY = os.environ.get('GAMALYTIC_API_KEY')
FIELDS = ['steamId', 'name', 'tags', 'genres', 'releaseDate', 'storePageCreationDate',
          'unreleased', 'wishlists', 'followers', 'history']


def fetch(app_id):
    path = os.path.join(OUT, f'{app_id}.json')
    for attempt in range(5):
        try:
            req = urllib.request.Request(
                f'https://api.gamalytic.com/game/{app_id}?include_pre_release_history=true',
                headers={'api-key': KEY},
            )
            with urllib.request.urlopen(req, timeout=40) as r:
                d = json.load(r)
            with open(path, 'w') as f:
                json.dump({k: d.get(k) for k in FIELDS}, f)
            return True
        except urllib.error.HTTPError as e:
            if e.code == 404:
                with open(path, 'w') as f:
                    json.dump({'missing': True}, f)
                return False
            time.sleep(2 * (attempt + 1))
        except Exception:
            time.sleep(2 * (attempt + 1))
    return False


def main():
    if not KEY:
        sys.exit('Set GAMALYTIC_API_KEY')
    os.makedirs(OUT, exist_ok=True)
    games = json.load(open(DATA))['games']
    ids = [g['id'] for g in games if g['id'] and g['dWL'] is not None]
    todo = [a for a in ids if not os.path.exists(os.path.join(OUT, f'{a}.json'))]
    print(f'{len(ids)} games, {len(todo)} to download')
    with cf.ThreadPoolExecutor(4) as ex:
        for i, _ in enumerate(ex.map(fetch, todo), 1):
            if i % 100 == 0:
                print(i, flush=True)
    print('done')


if __name__ == '__main__':
    main()
