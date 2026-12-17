#!/usr/bin/env python3
r"""prose_lint.py: enforce a project's house style on user-visible prose.

Reads Markdown, LaTeX, HTML, and the string literals of JavaScript content
files, and reports style violations. Every rule can be switched off, because
house style belongs to the project profile, not to this script.

Default rules (the style the method was developed under):
  emdash       no em dash or en dash used as a sentence break
  semicolon    no semicolons in prose
  firstperson  no "we", "our", "us", "I" in paper prose
  british      American spelling (colour, behaviour, modelling, ...)
  filler       no "very", "simply", "obviously", "it should be noted", ...
  future       a paper reports what was done: flag "will be shown", "we will"
  unitspace    a number and its unit are separated: "5 kg" not "5kg"

Usage:
  prose_lint.py [--off rule,rule] [--only rule,rule] [--js] PATH [PATH ...]

  --js   also lint string literals in .js/.mjs/.ts files (scenario text,
         briefings, labels). Code and comments are skipped.

LaTeX: math, comments, \\cite/\\ref/\\label arguments, tabular column specs,
tikzpicture and verbatim environments are skipped. Markdown: code spans and
fenced blocks are skipped. A line containing  lint-ok  is skipped.

Exit status: 0 clean, 1 violations, 2 usage.
"""
import argparse
import os
import re
import sys

BRITISH = {
    'colour': 'color', 'behaviour': 'behavior', 'modelling': 'modeling', 'modelled': 'modeled',
    'centre': 'center', 'metre': 'meter', 'litre': 'liter', 'fibre': 'fiber', 'vapour': 'vapor',
    'labelled': 'labeled', 'labelling': 'labeling', 'travelled': 'traveled', 'travelling': 'traveling',
 'analyse': 'analyze', 'analysed': 'analyzed', 'optimise': 'optimize',
    'optimised': 'optimized', 'optimisation': 'optimization', 'linearise': 'linearize',
    'linearised': 'linearized', 'linearisation': 'linearization', 'minimise': 'minimize',
    'maximise': 'maximize', 'stabilise': 'stabilize', 'stabilised': 'stabilized', 'realise': 'realize',
    'recognise': 'recognize', 'characterise': 'characterize', 'normalise': 'normalize',
    'normalised': 'normalized', 'utilise': 'utilize', 'summarise': 'summarize', 'emphasise': 'emphasize',
    'organisation': 'organization', 'defence': 'defense', 'licence': 'license', 'programme': 'program',
    'grey': 'gray', 'catalogue': 'catalog', 'sulphur': 'sulfur', 'aluminium': 'aluminum',
    'neighbour': 'neighbor', 'favour': 'favor', 'honour': 'honor', 'labour': 'labor',
    'signalling': 'signaling', 'cancelled': 'canceled', 'fuelled': 'fueled', 'judgement': 'judgment',
    'towards': 'toward', 'whilst': 'while', 'amongst': 'among',
}
BRITISH = {k: v for k, v in BRITISH.items() if v}
FILLER = [
    'very', 'simply', 'obviously', 'clearly', 'of course', 'it should be noted', 'it is worth noting',
    'needless to say', 'in order to', 'basically', 'essentially', 'quite', 'really', 'state-of-the-art',
    'novel', 'cutting-edge', 'seamless', 'robustly', 'leverage', 'delve',
]
UNITS = r'(?:kg|kW|MW|kPa|MPa|bar|psi|mm|cm|km|mA|Hz|rpm|kJ|MJ|mol|ppm|°C|°F)'

RULES = {
    'emdash': (re.compile(r'\u2014|\s\u2013\s|(?<=\w)---(?=\w)|(?<=\s)---?(?=\s)'), 'dash used as a sentence break'),
    'semicolon': (re.compile(r';'), 'semicolon in prose'),
    'firstperson': (re.compile(r"\b(?:we|We|our|Our|ours|us|I|my|My)\b(?!')"), 'first person'),
    'british': (re.compile(r'\b(' + '|'.join(sorted(BRITISH, key=len, reverse=True)) + r')\b', re.I), 'British spelling'),
    'filler': (re.compile(r'\b(' + '|'.join(re.escape(f) for f in FILLER) + r')\b', re.I), 'filler or hype word'),
    'future': (re.compile(r'\b(?:will be (?:shown|discussed|presented|described)|we will|this paper will)\b', re.I), 'future tense for work already done'),
    'unitspace': (re.compile(r'(?<![\w.])\d+(?:\.\d+)?' + UNITS + r'\b'), 'no space between number and unit'),
}
PAPER_ONLY = {'firstperson', 'future'}


def strip_tex(text):
    """Blank out the parts of LaTeX that are not prose, keeping line numbers."""
    def blank(m):
        return re.sub(r'[^\n]', ' ', m.group(0))
    text = re.sub(r'(?<!\\)%.*', blank, text)
    for env in ('tikzpicture', 'verbatim', 'lstlisting', 'equation\\*?', 'align\\*?', 'gather\\*?', 'multline\\*?', 'eqnarray\\*?', 'thebibliography'):
        text = re.sub(r'\\begin\{' + env + r'\}.*?\\end\{' + env + r'\}', blank, text, flags=re.S)
    text = re.sub(r'\\\[.*?\\\]', blank, text, flags=re.S)
    text = re.sub(r'\\\(.*?\\\)', blank, text, flags=re.S)
    text = re.sub(r'(?<!\\)\$\$.*?(?<!\\)\$\$', blank, text, flags=re.S)
    text = re.sub(r'(?<!\\)\$.*?(?<!\\)\$', blank, text, flags=re.S)
    text = re.sub(r'\\(?:cite[a-z]*|ref|eqref|label|includegraphics|input|usepackage|documentclass|bibliography|bibliographystyle|url|href|SI|si|qty|num|unit)\*?(?:\[[^\]]*\])*(?:\{[^{}]*\})+', blank, text)
    text = re.sub(r'\\begin\{(?:tabular|tabularx|array)\*?\}(?:\{(?:[^{}]|\{[^{}]*\})*\})+', blank, text)
    text = re.sub(r'\\[A-Za-z@]+\*?', blank, text)
    text = text.replace('\\;', '  ').replace('\\,', '  ')
    return text


def strip_md(text):
    def blank(m):
        return re.sub(r'[^\n]', ' ', m.group(0))
    text = re.sub(r'^(```|~~~).*?^\1[^\n]*$', blank, text, flags=re.S | re.M)
    text = re.sub(r'`[^`\n]*`', blank, text)
    text = re.sub(r'(?m)^[ \t]*\|?[ \t:|-]+$', blank, text)   # table rules and horizontal rules
    text = re.sub(r'\]\([^)\n]*\)', blank, text)
    text = re.sub(r'<[^>\n]+>', blank, text)
    text = re.sub(r'&[a-z]+;', blank, text)
    return text


def strip_html(text):
    def blank(m):
        return re.sub(r'[^\n]', ' ', m.group(0))
    text = re.sub(r'<(script|style)\b.*?</\1>', blank, text, flags=re.S | re.I)
    text = re.sub(r'<[^>]+>', blank, text, flags=re.S)
    text = re.sub(r'&[a-z#0-9]+;', blank, text)
    return text


JS_STRING = re.compile(r"'((?:[^'\\\n]|\\.)*)'|\"((?:[^\"\\\n]|\\.)*)\"|`((?:[^`\\]|\\.)*)`", re.S)


def js_prose(text):
    """Keep only string literals that read as prose (contain a space and a letter run)."""
    out = [' ' if c != '\n' else '\n' for c in text]
    no_comments = re.sub(r'/\*.*?\*/', lambda m: re.sub(r'[^\n]', ' ', m.group(0)), text, flags=re.S)
    no_comments = re.sub(r'(?m)(?<![:\'"`\\])//.*$', lambda m: ' ' * len(m.group(0)), no_comments)
    for m in JS_STRING.finditer(no_comments):
        body = next(g for g in m.groups() if g is not None)
        if ' ' not in body.strip() or not re.search(r'[A-Za-z]{3,} [A-Za-z]{2,}', body):
            continue
        body = re.sub(r'\$\{[^}]*\}', lambda k: ' ' * len(k.group(0)), body)
        body = re.sub(r'<[^>]+>', lambda k: ' ' * len(k.group(0)), body)
        start = m.start() + 1
        for i, ch in enumerate(body):
            out[start + i] = ch
    return ''.join(out)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('paths', nargs='+')
    ap.add_argument('--off', default='')
    ap.add_argument('--only', default='')
    ap.add_argument('--js', action='store_true')
    a = ap.parse_args()
    off = {r for r in a.off.split(',') if r}
    only = {r for r in a.only.split(',') if r}
    unknown = (off | only) - set(RULES)
    if unknown:
        print('unknown rule: ' + ', '.join(sorted(unknown)), file=sys.stderr)
        sys.exit(2)

    exts = {'.md': strip_md, '.tex': strip_tex, '.html': strip_html, '.txt': lambda t: t}
    if a.js:
        for e in ('.js', '.mjs', '.ts'):
            exts[e] = js_prose

    files = []
    for p in a.paths:
        if os.path.isfile(p):
            files.append(p)
        else:
            for root, dirs, names in os.walk(p):
                dirs[:] = [d for d in dirs if d not in {'node_modules', '.git', 'dist', 'build'}]
                files += [os.path.join(root, n) for n in sorted(names) if os.path.splitext(n)[1] in exts]

    total = 0
    for path in files:
        ext = os.path.splitext(path)[1]
        if ext not in exts:
            continue
        with open(path, encoding='utf-8') as f:
            raw = f.read()
        raw_lines = raw.splitlines()
        text = exts[ext](raw)
        is_paper = ext == '.tex'
        for n, line in enumerate(text.splitlines(), 1):
            if n <= len(raw_lines) and 'lint-ok' in raw_lines[n - 1]:
                continue
            for name, (rx, msg) in RULES.items():
                if name in off or (only and name not in only):
                    continue
                if name in PAPER_ONLY and not is_paper and name not in only:
                    continue
                for m in rx.finditer(line):
                    hit = m.group(0)
                    if name == 'british':
                        msg2 = f'{msg}: "{hit}" -> "{BRITISH[hit.lower()]}"'
                    else:
                        msg2 = f'{msg}: "{hit.strip()}"'
                    print(f'{path}:{n}: [{name}] {msg2}')
                    total += 1
    print(f'\n{len(files)} files, {total} violations')
    sys.exit(1 if total else 0)


if __name__ == '__main__':
    main()
