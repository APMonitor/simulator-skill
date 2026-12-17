#!/usr/bin/env python3
"""leak_scan.py: find confidential source material in deliverables.

Scans text files for (1) deny-list terms taken from the company documents
(site, unit, supplier, product, people, drawing and document numbers), and
(2) patterns that look like plant identifiers: ISA-style instrument tags,
drawing numbers, PLC addresses, IP addresses, e-mail addresses.

A deny-list hit is an ERROR. A pattern hit is a WARNING for a person to judge,
because a teaching diagram may legitimately show a generic tag such as TIC-101.
Put accepted generic tags in the allow list.

Usage:
  leak_scan.py --deny deny.txt [--allow allow.txt] [--strict] PATH [PATH ...]

deny.txt and allow.txt hold one term per line. Blank lines and lines starting
with # are ignored. A line of the form  re:<pattern>  is a regular expression.
The deny list is itself confidential. Keep it with the source documents, never
in the deliverable tree.

Exit status: 0 clean, 1 deny-list hit (or any hit with --strict), 2 usage.
"""
import argparse
import os
import re
import sys

TEXT_EXT = {
    '.js', '.mjs', '.ts', '.tsx', '.jsx', '.json', '.html', '.css', '.md', '.txt',
    '.tex', '.bib', '.sty', '.csv', '.yaml', '.yml', '.py', '.svg', '.xml', '.toml',
}
SKIP_DIRS = {'node_modules', '.git', 'dist', 'build', '__pycache__', '.venv'}

PATTERNS = [
    # 2-5 letter function code, optional separator, 3-5 digits, optional suffix: FIC-1201A, TT 305, PSV-0042
    ('instrument tag', re.compile(r'\b(?:[A-Z]{1,2}[ITCRSAQVYZEH]{1,3}|PSV|PRV|XV|HV|MOV|SDV|BDV|ESD)[- ]?\d{3,5}[A-Z]?\b')),
    # equipment tag: letter class, dash, 3-5 digits: P-1201A, E-305, V-0042, C-101
    ('equipment tag', re.compile(r'\b(?:P|E|V|C|T|R|K|D|F|H|TK|HX|EA|PU)-\d{3,5}[A-Z]?(?:/[A-Z])?\b')),
    ('drawing or document number', re.compile(r'\b[A-Z]{2,5}-\d{2,4}-[A-Z0-9]{2,6}-\d{2,6}(?:-[A-Z0-9]+)*\b')),
    ('PLC address', re.compile(r'(?:%[IQM][XBWD]?\d+(?:\.\d+)?|\b[NBFTC]\d{1,3}:\d{1,4}(?:/\d{1,2})?|\bDB\d+\.DB[XBWD]\d+(?:\.\d)?|\b[34]0\d{4}\b)')),
    ('IP address', re.compile(r'\b(?:\d{1,3}\.){3}\d{1,3}\b')),
    ('e-mail address', re.compile(r'\b[\w.+-]+@[\w-]+\.[\w.-]+\b')),
    ('revision or confidentiality stamp', re.compile(r'(?i)\b(?:confidential|proprietary|do not distribute|company internal|rev\.?\s?[A-Z0-9]{1,2}\s+(?:issued|approved))\b')),
]


def load_terms(path):
    plain, regexes = [], []
    if not path:
        return plain, regexes
    with open(path, encoding='utf-8') as f:
        for line in f:
            s = line.strip()
            if not s or s.startswith('#'):
                continue
            if s.startswith('re:'):
                regexes.append(re.compile(s[3:]))
            else:
                plain.append(s)
    return plain, regexes


def files_under(paths):
    for p in paths:
        if os.path.isfile(p):
            yield p
            continue
        for root, dirs, names in os.walk(p):
            dirs[:] = [d for d in dirs if d not in SKIP_DIRS]
            for n in sorted(names):
                if os.path.splitext(n)[1].lower() in TEXT_EXT:
                    yield os.path.join(root, n)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('paths', nargs='+')
    ap.add_argument('--deny')
    ap.add_argument('--allow')
    ap.add_argument('--strict', action='store_true', help='pattern warnings also fail')
    ap.add_argument('--no-patterns', action='store_true', help='deny list only')
    a = ap.parse_args()

    deny_plain, deny_re = load_terms(a.deny)
    allow_plain, allow_re = load_terms(a.allow)
    deny_ci = [(t, re.compile(r'(?<![A-Za-z0-9])' + re.escape(t) + r'(?![A-Za-z0-9])', re.I)) for t in deny_plain]
    allow_set = {t.lower() for t in allow_plain}

    def allowed(s):
        return s.lower() in allow_set or any(r.fullmatch(s) for r in allow_re)

    errors = warnings = scanned = 0
    for path in files_under(a.paths):
        try:
            with open(path, encoding='utf-8') as f:
                lines = f.read().splitlines()
        except (UnicodeDecodeError, OSError):
            continue
        scanned += 1
        # file names leak too
        targets = [(0, os.path.basename(path))] + list(enumerate(lines, 1))
        for n, line in targets:
            for term, rx in deny_ci:
                if rx.search(line):
                    errors += 1
                    print(f'ERROR   {path}:{n}: deny-list term "{term}"')
            for rx in deny_re:
                m = rx.search(line)
                if m:
                    errors += 1
                    print(f'ERROR   {path}:{n}: deny-list pattern matched "{m.group(0)}"')
            if a.no_patterns or n == 0:
                continue
            for label, rx in PATTERNS:
                for m in rx.finditer(line):
                    if allowed(m.group(0)):
                        continue
                    warnings += 1
                    print(f'warning {path}:{n}: {label} "{m.group(0)}"')

    print(f'\n{scanned} files scanned, {errors} errors, {warnings} warnings')
    if not a.deny:
        print('note: no deny list given, so only generic patterns were checked')
    sys.exit(1 if errors or (a.strict and warnings) else 0)


if __name__ == '__main__':
    main()
