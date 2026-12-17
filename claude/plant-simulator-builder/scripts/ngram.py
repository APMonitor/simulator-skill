#!/usr/bin/env python3
"""ngram.py: check that a document is independently written.

Counts the word n-grams (default 8 words) that a target file shares with any
file in a corpus. Use it on every paper against the other papers of the round,
on app guide text against sibling apps, and on anything written from company
documents against the extracted text of those documents.

Usage:
  ngram.py TARGET CORPUS_PATH [CORPUS_PATH ...] [-n 8] [--max 0] [--ignore FILE]

  --max N       shared n-grams allowed before the exit status is 1 (default 0)
  --ignore F    file of boilerplate lines (license text, fixed headings) whose
                n-grams do not count

LaTeX commands, math, comments and citations are removed before counting, so
shared macros and a shared preamble do not register. Overlapping n-grams are
merged into runs, and each run is printed once with the corpus file it matches.

Exit status: 0 at or under --max, 1 over, 2 usage.
"""
import argparse
import os
import re
import sys

EXT = {'.tex', '.md', '.txt', '.html', '.js', '.mjs'}


def words(text, is_tex):
    if is_tex:
        m = re.search(r'\\begin\{document\}', text)
        if m:
            text = text[m.end():]
        text = re.sub(r'(?<!\\)%.*', ' ', text)
        text = re.sub(r'\\begin\{(tikzpicture|equation\*?|align\*?|thebibliography)\}.*?\\end\{\1\}', ' ', text, flags=re.S)
        text = re.sub(r'(?<!\\)\$.*?(?<!\\)\$', ' ', text, flags=re.S)
        text = re.sub(r'\\(?:cite[a-z]*|ref|eqref|label|includegraphics)\*?(?:\[[^\]]*\])*\{[^{}]*\}', ' ', text)
        text = re.sub(r'\\[A-Za-z@]+\*?', ' ', text)
    return re.findall(r"[a-z0-9]+(?:'[a-z]+)?", text.lower())


def grams(ws, n):
    return {tuple(ws[i:i + n]) for i in range(len(ws) - n + 1)}


def read(path):
    try:
        with open(path, encoding='utf-8') as f:
            return f.read()
    except (UnicodeDecodeError, OSError):
        return ''


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('target')
    ap.add_argument('corpus', nargs='+')
    ap.add_argument('-n', type=int, default=8)
    ap.add_argument('--max', type=int, default=0)
    ap.add_argument('--ignore')
    a = ap.parse_args()

    target_abs = os.path.abspath(a.target)
    tw = words(read(a.target), a.target.endswith('.tex'))
    if len(tw) < a.n:
        print('target has fewer words than n', file=sys.stderr)
        sys.exit(2)
    ignore = grams(words(read(a.ignore), False), a.n) if a.ignore else set()

    corpus = []
    for p in a.corpus:
        if os.path.isfile(p):
            corpus.append(p)
        else:
            for root, dirs, names in os.walk(p):
                dirs[:] = [d for d in dirs if d not in {'node_modules', '.git', 'dist', 'build'}]
                corpus += [os.path.join(root, x) for x in sorted(names) if os.path.splitext(x)[1] in EXT]
    corpus = [c for c in corpus if os.path.abspath(c) != target_abs]

    owner = {}
    for c in corpus:
        for g in grams(words(read(c), c.endswith('.tex')), a.n):
            owner.setdefault(g, c)

    shared = 0
    i = 0
    while i <= len(tw) - a.n:
        g = tuple(tw[i:i + a.n])
        if g in owner and g not in ignore:
            src = owner[g]
            j = i
            while j + 1 <= len(tw) - a.n and tuple(tw[j + 1:j + 1 + a.n]) in owner:
                j += 1
            run = tw[i:j + a.n]
            shared += j - i + 1
            print(f'{src}: "{" ".join(run)}"')
            i = j + a.n
        else:
            i += 1

    print(f'\n{len(tw)} words, {len(corpus)} corpus files, {shared} shared {a.n}-grams (allowed {a.max})')
    sys.exit(1 if shared > a.max else 0)


if __name__ == '__main__':
    main()
