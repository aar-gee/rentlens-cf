import json
import re
import subprocess
import time
import urllib.parse
import urllib.request

PORT = '8790'
BASE = f'http://127.0.0.1:{PORT}'


def start_dev():
    p = subprocess.Popen(['npx', 'wrangler', 'dev', '--port', PORT], stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
    start = time.time()
    while time.time() - start < 90:
        line = p.stdout.readline()
        if line and (f'localhost:{PORT}' in line or f'127.0.0.1:{PORT}' in line or 'Ready on' in line):
            time.sleep(3)
            return p
    raise RuntimeError('dev server not ready')


def fetch(path, data=None):
    url = BASE + path
    body = urllib.parse.urlencode(data).encode() if data is not None else None
    req = urllib.request.Request(url, data=body, headers={'User-Agent': 'Mozilla/5.0'})
    return urllib.request.urlopen(req, timeout=30).read().decode('utf-8', 'ignore')


def q(sql):
    out = subprocess.check_output(['npx', 'wrangler', 'd1', 'execute', 'rentlens', '--local', '--command', sql, '--json'], text=True)
    return json.loads(out)


def count_like(rent, maint):
    data = q(f"SELECT COUNT(*) AS n FROM submissions WHERE society_name='Bhartiya Nikoo Homes 1' AND monthly_rent={rent} AND monthly_maint={maint} AND locality='Thanisandra';")
    return data[0]['results'][0]['n']


def get_submission(subid):
    data = q(f"SELECT id, monthly_rent, monthly_maint, sqft, deposit, source_channel FROM submissions WHERE id='{subid}';")
    return data[0]['results'][0]


def main():
    p = start_dev()
    try:
        # fresh submit
        submit = fetch('/submit')
        token = re.search(r'name="submit_token" value="([^"]+)"', submit).group(1)
        form = {
            'submit_token': token,
            'continuation_id': '',
            'society_name': 'Bhartiya Nikoo Homes 1',
            'society_slug': 'bhartiya-nikoo-homes-1',
            'locality': 'Thanisandra',
            'bhk': '2',
            'monthly_rent': '41011',
            'monthly_maint': '7011',
            'floor_band': '4-7',
            'furnishing': 'semi',
            'email': '',
            'staged_proof_key': '',
            'skip_step2': 'true',
        }
        body1 = fetch('/submit/step1', form)
        subid = re.search(r'Reference</span>\s*<span class="num tracking-tight">([a-z0-9]+)</span>', body1).group(1)
        assert count_like(41011, 7011) == 1
        body2 = fetch('/submit/step1', form)
        assert 'Submitted.' in body2
        assert count_like(41011, 7011) == 1

        # continue flow should update same row, not create new one
        cont = fetch(f'/submit/continue?id={subid}')
        token2 = re.search(r'name="submit_token" value="([^"]+)"', cont).group(1)
        assert f'name="continuation_id" value="{subid}"' in cont
        # step2a
        step2a = {
            'submit_token': token2,
            'continuation_id': subid,
            'society_name': 'Bhartiya Nikoo Homes 1',
            'society_slug': 'bhartiya-nikoo-homes-1',
            'locality': 'Thanisandra',
            'bhk': '2',
            'monthly_rent': '41011',
            'monthly_maint': '7011',
            'floor_band': '4-7',
            'furnishing': 'semi',
            'email': '',
            'staged_proof_key': '',
            'sqft': '1300',
            'deposit': '200000',
            'block': '',
            'move_in_month': '',
            'move_in_year': '',
            'move_out_month': '',
            'move_out_year': '',
            'rating_value': '',
            'rating_quality': '',
            'rating_owner': '',
            'note': '',
        }
        step3 = fetch('/submit/step2a', step2a)
        assert 'A bit more context' in step3
        # final continuation submit
        final = dict(step2a)
        final.update({
            'source_channel': 'broker',
            'source_detail': '',
            'mover_name': '',
            'mover_rating': '',
            'mover_canonical': '',
            'willing_to_help': '',
            'help_contact': '',
        })
        body3 = fetch('/submit/step2b', final)
        assert 'Submitted.' in body3
        assert count_like(41011, 7011) == 1
        row = get_submission(subid)
        assert row['sqft'] == 1300
        assert row['deposit'] == 200000
        assert row['source_channel'] == 'broker'

        # replay continuation final submit should not duplicate
        body4 = fetch('/submit/step2b', final)
        assert 'Submitted.' in body4
        assert count_like(41011, 7011) == 1
        row2 = get_submission(subid)
        assert row2['sqft'] == 1300
        assert row2['deposit'] == 200000
        assert row2['source_channel'] == 'broker'

        print('ALL LOCAL FLOW CHECKS PASSED')
    finally:
        p.terminate()
        try:
            p.wait(timeout=10)
        except Exception:
            p.kill()


if __name__ == '__main__':
    main()
