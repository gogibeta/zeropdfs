#!/usr/bin/env python3
"""Submit every ZeroPDF page for indexing: IndexNow (Bing/Yandex) + Brave.

Reads URLs from public/sitemap.xml, then:
1. IndexNow: one POST with all URLs (key file must be live at
   https://zeropdf.cv/<key>.txt). Endpoint api.indexnow.org/indexnow.
2. Brave: POST each URL to https://search.brave.com/submit-url
   (rate-limited politely; Brave has no bulk API).

Usage: python3 scripts/submit-indexing.py [--brave-limit N]
"""
import re
import sys
import time
import json
import urllib.request
import urllib.parse

KEY = 'b441d44989d848c1b16bd56e9604effc'
HOST = 'zeropdf.cv'
SITEMAP = 'public/sitemap.xml'


def urls():
    xml = open(SITEMAP, encoding='utf-8').read()
    return re.findall(r'<loc>([^<]+)</loc>', xml)


def post(url, data, ctype):
    req = urllib.request.Request(url, data=data, method='POST', headers={
        'Content-Type': ctype,
        'User-Agent': 'Mozilla/5.0 (compatible; ZeroPDF-IndexSubmit/1.0)',
    })
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            return r.status, r.read()[:300].decode('utf-8', 'ignore')
    except urllib.error.HTTPError as e:
        return e.code, e.read()[:300].decode('utf-8', 'ignore')
    except Exception as e:
        return 0, str(e)


def main():
    all_urls = urls()
    print(f'{len(all_urls)} URLs from sitemap')

    # IndexNow accepts up to 10,000 URLs per POST.
    payload = json.dumps({
        'host': HOST,
        'key': KEY,
        'keyLocation': f'https://{HOST}/{KEY}.txt',
        'urlList': all_urls,
    }).encode()
    status, body = post('https://api.indexnow.org/indexnow', payload, 'application/json; charset=utf-8')
    print(f'IndexNow: HTTP {status} {body.strip()[:200]}')

    limit = len(all_urls)
    if '--brave-limit' in sys.argv:
        limit = int(sys.argv[sys.argv.index('--brave-limit') + 1])
    ok = fail = 0
    for i, u in enumerate(all_urls[:limit]):
        data = urllib.parse.urlencode({'url': u}).encode()
        status, _ = post('https://search.brave.com/submit-url', data, 'application/x-www-form-urlencoded')
        if status in (200, 201, 202, 204, 301, 302, 303):
            ok += 1
        else:
            fail += 1
            if fail <= 3:
                print(f'Brave fail HTTP {status}: {u}')
        if (i + 1) % 100 == 0:
            print(f'Brave: {i + 1}/{limit} submitted (ok {ok}, fail {fail})')
        time.sleep(0.35)  # polite rate
    print(f'Brave done: ok {ok}, fail {fail} of {limit}')


if __name__ == '__main__':
    main()
