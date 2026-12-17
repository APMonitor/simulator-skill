#!/usr/bin/env python3
r"""claims.py: build the claims ledger for an app or a paper.

Every number in prose is a claim about the model. This script lists every
number that appears with a unit (or as a percentage, ratio, or count of
seconds or minutes) in user-visible text, with its file, line and sentence.
With --benchmark it also marks each claim as "measured" when a value in the
measurement file rounds to it at the precision the prose uses.

A claim that stays "UNMEASURED" is either a design constant (a parameter the
text is allowed to state, list it in --constants), or a number nobody has
checked. The second kind must be measured or removed before the gate.

Usage:
  claims.py PATH [PATH ...] [--benchmark benchmark.json ...]
            [--constants constants.json] [--md ledger.md] [--fail-unmeasured]

  --benchmark   one or more JSON files written by the app's measurement
                script. Nested objects and arrays are flattened.
  --constants   JSON file of model parameters and scenario settings that
                prose may quote without measurement
  --md          write the ledger as a Markdown table for the review record

Reads .md, .tex, .html, and prose string literals in .js/.mjs/.ts.
Exit status: 0, or 1 with --fail-unmeasured when any claim is unmeasured.
"""
import argparse
import json
import os
import re
import sys

UNIT = (r'(?:%|°C|°F|K|kg/s|kg/h|t/h|kg|g|t|kW|MW|W|kJ|MJ|J|kPa|MPa|Pa|bar|psi|psig|m3/h|m3|L/min|L/s|L|'
        r'mm|cm|m/s|m|km|s|ms|min|h|Hz|rpm|V|mV|A|mA|mol/L|mol|ppm|pH|points?|times|percent|seconds?|minutes?|hours?)')
NUM = r'(?<![\w.,/-])[-+\u2212]?\d+(?:[.,]\d+)?'
CLAIM = re.compile(r'(' + NUM + r')(?:\s|\\,|~|\\ )?(' + UNIT + r')(?![A-Za-z0-9])')
TEX_SI = re.compile(r'\\(?:SI|qty)\{([-+]?\d+(?:\.\d+)?)\}\{([^{}]*)\}')
EXT = {'.md', '.tex', '.html', '.js', '.mjs', '.ts'}
JS_STRING = re.compile(r"'((?:[^'\\\n]|\\.)*)'|\"((?:[^\"\\\n]|\\.)*)\"|`((?:[^`\\]|\\.)*)`", re.S)


def flatten(obj, prefix=''):
    if isinstance(obj, dict):
        for k, v in obj.items():
            yield from flatten(v, f'{prefix}.{k}' if prefix else str(k))
    elif isinstance(obj, list):
        for i, v in enumerate(obj):
            yield from flatten(v, f'{prefix}[{i}]')
    elif isinstance(obj, (int, float)) and not isinstance(obj, bool):
        yield prefix, float(obj)


def decimals(token):
    token = token.replace(',', '.')
    return len(token.split('.')[1]) if '.' in token else 0


def match(value, token, table):
    """A table value matches when it rounds to the prose value at the prose precision.
    Percent claims also match a 0..1 fraction, minutes also match seconds."""
    d = decimals(token)
    for name, x in table:
        for scale in (1, 100, 1 / 60, 60, 1e-3, 1e3):
            if round(x * scale, d) == round(value, d) and (scale == 1 or abs(x) > 1e-9):
                if scale == 1:
                    return name
                best = f'{name} (x{scale:g})'
                return best
    return None


def prose_lines(path):
    with open(path, encoding='utf-8') as f:
        raw = f.read()
    ext = os.path.splitext(path)[1]
    if ext in ('.js', '.mjs', '.ts'):
        raw2 = re.sub(r'/\*.*?\*/', lambda m: re.sub(r'[^\n]', ' ', m.group(0)), raw, flags=re.S)
        raw2 = re.sub(r'(?m)(?<![:\'"`\\])//.*$', '', raw2)
        for m in JS_STRING.finditer(raw2):
            body = next(g for g in m.groups() if g is not None)
            if not re.search(r'[A-Za-z]{3,} [A-Za-z]{2,}', body):
                continue
            yield raw2.count('\n', 0, m.start()) + 1, re.sub(r'\$\{[^}]*\}', ' ', body)
        return
    if ext == '.tex':
        raw = re.sub(r'(?<!\\)%.*', '', raw)
        raw = re.sub(r'\\begin\{tikzpicture\}.*?\\end\{tikzpicture\}', lambda m: '\n' * m.group(0).count('\n'), raw, flags=re.S)
    if ext == '.md':
        raw = re.sub(r'^(```|~~~).*?^\1[^\n]*$', lambda m: '\n' * m.group(0).count('\n'), raw, flags=re.S | re.M)
    for n, line in enumerate(raw.splitlines(), 1):
        yield n, line


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('paths', nargs='+')
    ap.add_argument('--benchmark', nargs='*', default=[])
    ap.add_argument('--constants')
    ap.add_argument('--md')
    ap.add_argument('--fail-unmeasured', action='store_true')
    a = ap.parse_args()

    table = []
    for b in a.benchmark:
        with open(b, encoding='utf-8') as f:
            table += list(flatten(json.load(f)))
    consts = []
    if a.constants:
        with open(a.constants, encoding='utf-8') as f:
            consts = list(flatten(json.load(f)))

    files = []
    for p in a.paths:
        if os.path.isfile(p):
            files.append(p)
        else:
            for root, dirs, names in os.walk(p):
                dirs[:] = [d for d in dirs if d not in {'node_modules', '.git', 'dist', 'build', 'checks', 'tests'}]
                files += [os.path.join(root, n) for n in sorted(names) if os.path.splitext(n)[1] in EXT]

    rows = []
    for path in files:
        for n, line in prose_lines(path):
            found = [(m.group(1), m.group(2)) for m in CLAIM.finditer(line)]
            found += [(m.group(1), m.group(2)) for m in TEX_SI.finditer(line)]
            for token, unit in found:
                value = float(token.replace(',', '.').replace('\u2212', '-'))
                src = match(value, token, table) if table else None
                kind = 'measured' if src else None
                if not kind:
                    src = match(value, token, consts) if consts else None
                    kind = 'constant' if src else 'UNMEASURED'
                ctx = re.sub(r'\s+', ' ', line).strip()
                i = ctx.find(token)
                ctx = ctx[max(0, i - 60):i + 50]
                rows.append((path, n, f'{token} {unit}', kind, src or '', ctx))

    un = sum(1 for r in rows if r[3] == 'UNMEASURED')
    for path, n, claim, kind, src, ctx in rows:
        print(f'{kind:<10} {path}:{n}: {claim:<14} {src}')
    print(f'\n{len(rows)} numeric claims in {len(files)} files: '
          f'{sum(1 for r in rows if r[3] == "measured")} measured, '
          f'{sum(1 for r in rows if r[3] == "constant")} constants, {un} unmeasured')
    if not table:
        print('note: no --benchmark given, so every claim is listed as unmeasured')

    if a.md:
        with open(a.md, 'w', encoding='utf-8') as f:
            f.write('# Claims ledger\n\n| Where | Claim | Status | Source | Context |\n| --- | --- | --- | --- | --- |\n')
            for path, n, claim, kind, src, ctx in rows:
                f.write(f'| {path}:{n} | {claim} | {kind} | {src} | {ctx.replace("|", "/")} |\n')
    sys.exit(1 if a.fail_unmeasured and un else 0)


if __name__ == '__main__':
    main()
