#!/usr/bin/env python3
"""verify_refs.py: check every BibTeX entry against the Crossref record.

For each entry with a DOI, fetch the record and compare title, year, volume,
first page, journal and first author family name. For each entry without a
DOI, search Crossref by title and report the best match so a person can add
the DOI or drop the entry. An entry that cannot be confirmed must not be cited.

Privacy: requests carry a generic User-Agent and nothing else. No e-mail
address, no project name, no "mailto" parameter, no author identity. Do not
add one. The service is contacted with bibliographic data only.

Usage:
  verify_refs.py refs.bib [--offline] [--delay 1.0] [--json out.json]

  --offline   parse and lint the file only (required fields, duplicate keys,
              duplicate DOIs, page-range dashes), no network

A field  verified = {venue}  in an entry records that a person confirmed the
venue by hand (BibTeX ignores the field), and silences that one comparison.

Entry types that normally have no DOI (@book, @manual, @techreport, @misc,
@standard) are reported as "manual check" rather than failures. Confirm those
against the publisher or standards-body page by hand and note it in NOTES.md.

Exit status: 0 all confirmed, 1 mismatch or unresolved, 2 usage.
"""
import argparse
import json
import re
import sys
import time
import unicodedata
import urllib.error
import urllib.parse
import urllib.request

UA = 'paper-reference-check/1.0'
API = 'https://api.crossref.org/works'
NO_DOI_OK = {'book', 'manual', 'techreport', 'misc', 'standard', 'phdthesis', 'mastersthesis', 'inbook', 'incollection'}
REQUIRED = {
    'article': ['author', 'title', 'journal', 'year'],
    'book': ['title', 'publisher', 'year'],
    'inproceedings': ['author', 'title', 'booktitle', 'year'],
    'techreport': ['title', 'institution', 'year'],
}


def parse_bib(text):
    entries = []
    for m in re.finditer(r'@(\w+)\s*\{\s*([^,\s]+)\s*,', text):
        kind, key = m.group(1).lower(), m.group(2)
        if kind in ('comment', 'string', 'preamble'):
            continue
        depth, i = 1, m.end()
        while i < len(text) and depth:
            depth += {'{': 1, '}': -1}.get(text[i], 0)
            i += 1
        body = text[m.end():i - 1]
        fields = {}
        for f in re.finditer(r'(\w+)\s*=\s*', body):
            j = f.end()
            if j >= len(body):
                continue
            if body[j] == '{':
                d, k = 1, j + 1
                while k < len(body) and d:
                    d += {'{': 1, '}': -1}.get(body[k], 0)
                    k += 1
                val = body[j + 1:k - 1]
            elif body[j] == '"':
                k = body.index('"', j + 1) + 1
                val = body[j + 1:k - 1]
            else:
                k = j
                while k < len(body) and body[k] not in ',\n':
                    k += 1
                val = body[j:k]
            name = f.group(1).lower()
            if name not in fields:
                fields[name] = re.sub(r'\s+', ' ', val).strip()
        entries.append({'type': kind, 'key': key, 'fields': fields})
    return entries


def norm(s):
    s = s or ''
    for tex, plain in (('\\AA', 'A'), ('\\aa', 'a'), ('\\O', 'O'), ('\\o', 'o'), ('\\ss', 'ss'),
                       ('\\AE', 'AE'), ('\\ae', 'ae'), ('\\L', 'L'), ('\\l', 'l'), ('\\i', 'i')):
        s = re.sub(re.escape(tex) + r'(?![A-Za-z])\s*', plain, s)
    s = re.sub(r'\\[A-Za-z]+\s*|[{}$\\~^"\'`]', '', s)
    s = unicodedata.normalize('NFKD', s)
    s = ''.join(c for c in s if not unicodedata.combining(c))
    return re.sub(r'[^a-z0-9]+', ' ', s.lower()).strip()


def similar(a, b):
    wa, wb = set(norm(a).split()), set(norm(b).split())
    return len(wa & wb) / max(1, len(wa | wb))


def get(url):
    req = urllib.request.Request(url, headers={'User-Agent': UA, 'Accept': 'application/json'})
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.load(r)


def first_family(author_field):
    first = re.split(r'\s+and\s+', author_field or '')[0]
    fam = first.split(',')[0] if ',' in first else (first.split() or [''])[-1]
    return norm(fam)


def compare(e, rec):
    f, out = e['fields'], []
    title = (rec.get('title') or [''])[0]
    if similar(f.get('title', ''), title) < 0.8:
        out.append(f'title differs: record has "{title}"')
    year = None
    for k in ('published-print', 'published', 'issued', 'published-online'):
        parts = (rec.get(k) or {}).get('date-parts') or [[None]]
        if parts[0] and parts[0][0]:
            year = str(parts[0][0])
            break
    if f.get('year') and year and f['year'] != year:
        online = str(((rec.get('published-online') or {}).get('date-parts') or [[None]])[0][0])
        if f['year'] != online:
            out.append(f'year {f["year"]} vs record {year}')
    if f.get('volume') and rec.get('volume') and f['volume'] != rec['volume']:
        out.append(f'volume {f["volume"]} vs record {rec["volume"]}')
    if f.get('pages') and rec.get('page'):
        a = re.split(r'-+|\u2013', f['pages'])[0].strip()
        b = rec['page'].split('-')[0].strip()
        if a != b:
            out.append(f'first page {a} vs record {b}')
    cont = (rec.get('container-title') or [''])[0]
    mine = f.get('journal') or f.get('booktitle') or ''
    if 'venue' in f.get('verified', ''):
        mine = ''   # the entry records that a person confirmed the venue by hand
    if mine and cont and similar(mine, cont) < 0.5 and norm(mine) not in norm(cont) and norm(cont) not in norm(mine):
        out.append(f'venue "{mine}" vs record "{cont}" (registries list some older journals under a successor title: '
                   'if that is the case here, keep the original title and note it in NOTES.md)')
    fam = norm(((rec.get('author') or [{}])[0]).get('family', ''))
    if fam and f.get('author') and fam != first_family(f['author']):
        out.append(f'first author "{first_family(f["author"])}" vs record "{fam}"')
    return out


def lint(entries):
    problems, seen_keys, seen_doi = [], set(), {}
    for e in entries:
        f = e['fields']
        if e['key'] in seen_keys:
            problems.append((e['key'], 'duplicate key'))
        seen_keys.add(e['key'])
        for r in REQUIRED.get(e['type'], []):
            if not f.get(r) and not (r == 'author' and f.get('editor')):
                problems.append((e['key'], f'missing field: {r}'))
        doi = f.get('doi', '').lower()
        if doi:
            if doi.startswith('http'):
                problems.append((e['key'], 'doi field holds a URL, give the bare DOI'))
            if doi in seen_doi:
                problems.append((e['key'], f'same DOI as {seen_doi[doi]}'))
            seen_doi[doi] = e['key']
        if f.get('pages') and re.search(r'\d-\d', f['pages']) and '--' not in f['pages']:
            problems.append((e['key'], 'page range needs a double hyphen'))
    return problems


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('bib')
    ap.add_argument('--offline', action='store_true')
    ap.add_argument('--delay', type=float, default=1.0)
    ap.add_argument('--json')
    a = ap.parse_args()

    with open(a.bib, encoding='utf-8') as f:
        entries = parse_bib(f.read())
    if not entries:
        print('no entries found', file=sys.stderr)
        sys.exit(2)

    bad = 0
    report = []
    for key, msg in lint(entries):
        print(f'LINT     {key}: {msg}')
        bad += 1

    if not a.offline:
        for e in entries:
            f = e['fields']
            row = {'key': e['key'], 'status': '', 'notes': []}
            try:
                if f.get('doi'):
                    doi = re.sub(r'^https?://(dx\.)?doi\.org/', '', f['doi'])
                    rec = get(f'{API}/{urllib.parse.quote(doi)}')['message']
                    diffs = compare(e, rec)
                    row['status'] = 'MISMATCH' if diffs else 'ok'
                    row['notes'] = diffs
                else:
                    q = urllib.parse.urlencode({'query.bibliographic': f.get('title', ''), 'rows': 3})
                    items = get(f'{API}?{q}')['message']['items']
                    best = max(items, key=lambda r: similar(f.get('title', ''), (r.get('title') or [''])[0]), default=None)
                    hit = best and similar(f.get('title', ''), (best.get('title') or [''])[0]) >= 0.8
                    if hit and e['type'] in NO_DOI_OK:
                        row['status'] = 'manual check'
                        row['notes'] = [f'possible record {best.get("DOI")}, confirm edition and year against the publisher page']
                    elif hit:
                        row['status'] = 'ADD DOI'
                        row['notes'] = [f'candidate {best.get("DOI")}'] + compare(e, best)
                    elif e['type'] in NO_DOI_OK:
                        row['status'] = 'manual check'
                        row['notes'] = ['no Crossref match, confirm against the publisher page']
                    else:
                        row['status'] = 'UNRESOLVED'
                        row['notes'] = ['no Crossref match: confirm by hand or drop the entry']
            except urllib.error.HTTPError as err:
                row['status'] = 'UNRESOLVED'
                row['notes'] = [f'HTTP {err.code}: the DOI does not resolve at Crossref']
            except (urllib.error.URLError, TimeoutError, KeyError, ValueError) as err:
                row['status'] = 'ERROR'
                row['notes'] = [f'lookup failed: {err}']
            if row['status'] in ('MISMATCH', 'UNRESOLVED', 'ERROR', 'ADD DOI'):
                bad += 1
            print(f'{row["status"]:<12} {row["key"]}' + ''.join(f'\n             {n}' for n in row['notes']))
            report.append(row)
            time.sleep(a.delay)

    if a.json:
        with open(a.json, 'w', encoding='utf-8') as f:
            json.dump(report, f, indent=1)
    print(f'\n{len(entries)} entries, {bad} to resolve')
    sys.exit(1 if bad else 0)


if __name__ == '__main__':
    main()
