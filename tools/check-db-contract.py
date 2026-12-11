#!/usr/bin/env python3
"""
Checks the frontend <-> database contract. Stdlib only.

Reads:
  supabase/schema.sql, supabase/migrations/*.sql   -> what the database defines
  client files (app.js, index.html, admin.html, errlog.js, rum.js,
  analytics.js, supabase-lite.js, sw.js) and src/   -> what the client calls

Reports:
  ERROR  client calls an RPC or table the database does not define
  ERROR  src/ calls fetch() directly (must go through src/services/http.js)
  WARN   direct table access from a legacy file (should move into src/services/)
  INFO   function defined in more than one migration (last one wins)
  INFO   database function not called by any client (triggers and helpers are skipped)

Exit code 1 if there is any ERROR. Use --json for machine output.
Two roots:
  --app DIR   the Wallzz app folder that holds app.js, admin.html and supabase/
              (default: this package's parent is NOT assumed; default is this package's root)
  the package itself (src/, api/, tools/) is always scanned from its own root.

Examples:
  python3 tools/check-db-contract.py --app ~/walls-pwa
  python3 tools/check-db-contract.py --app ~/walls-pwa --json
"""
import glob
import json
import os
import re
import sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))   # this package
APP = ROOT  # the app folder (legacy files + supabase/); set with --app


def _arg(name):
    if name in sys.argv:
        i = sys.argv.index(name)
        if i + 1 < len(sys.argv):
            return sys.argv[i + 1]
    return None


if _arg('--app'):
    APP = os.path.abspath(_arg('--app'))
LEGACY_CLIENT = ['app.js', 'index.html', 'errlog.js', 'rum.js', 'analytics.js', 'supabase-lite.js', 'sw.js', 'admin.html']
ADMIN_FILES = {'admin.html'}  # privileged editor: direct table access is allowed by RLS, but still reported

RE_CREATE_FN = re.compile(r'create\s+or\s+replace\s+function\s+([a-z_][a-z0-9_]*)\s*\(', re.I)
RE_CREATE_TBL = re.compile(r'create\s+table\s+if\s+not\s+exists\s+([a-z_][a-z0-9_]*)', re.I)
RE_IS_TRIGGER = re.compile(r'^\s*trigger\b', re.I)
RE_RPC = re.compile(r"""rpc\(\s*['"]([a-z_][a-z0-9_]*)['"]|rpc/([a-z_][a-z0-9_]*)['"]""")
RE_REST_PATH = re.compile(r"/rest/v1/(?!rpc/)([a-z_][a-z0-9_]*)")
RE_REST_CALL = re.compile(r"(?:rest|REST|R|CL\.rest|SB\.rest|http|db)\.(?:get|post|upsert|del)\(\s*['\"]([a-z_][a-z0-9_]*)['\"]")
RE_ADMIN_G = re.compile(r"\bg\(\s*'([a-z_][a-z0-9_]*)'\s*,\s*'select")
RE_RAW_FETCH = re.compile(r"\bfetch\s*\(")


def read(path):
    with open(path, encoding='utf-8', errors='replace') as f:
        return f.read()


def db_objects():
    files = [os.path.join(APP, 'supabase', 'schema.sql')] + sorted(glob.glob(os.path.join(APP, 'supabase', 'migrations', '*.sql')))
    fns, tables, defs = {}, set(), {}
    for path in files:
        if not os.path.exists(path):
            continue
        text = read(path)
        rel = os.path.relpath(path, APP)
        for m in re.finditer(r'create\s+or\s+replace\s+function\s+([a-z_][a-z0-9_]*)\s*\((.*?)\)\s*returns\s+([a-z_ ]+?)(?=\s+language|\s+security|\s+stable|\s+as|\s*\$|;|\n)',
                             text, re.I | re.S):
            name = m.group(1).lower()
            is_trigger = bool(RE_IS_TRIGGER.search(m.group(3) or ''))
            fns[name] = {'trigger': is_trigger}
            defs.setdefault(name, []).append(rel)
        for m in RE_CREATE_FN.finditer(text):
            name = m.group(1).lower()
            if name not in fns:
                fns[name] = {'trigger': False}
                defs.setdefault(name, []).append(rel)
        for m in RE_CREATE_TBL.finditer(text):
            tables.add(m.group(1).lower())
    return fns, tables, defs


def client_files():
    out = []
    for name in LEGACY_CLIENT:
        p = os.path.join(APP, name)
        if os.path.exists(p):
            out.append(('legacy', name, read(p)))
    for p in sorted(glob.glob(os.path.join(ROOT, 'src', '**', '*.js'), recursive=True)) + sorted(glob.glob(os.path.join(ROOT, 'api', '*.mjs'))):
        out.append(('src', os.path.relpath(p, ROOT), read(p)))
    for p in sorted(glob.glob(os.path.join(APP, 'tools', '*.py'))):
        out.append(('build', os.path.relpath(p, APP), read(p)))  # build-time reads: RPC use only
    return out


def scan():
    fns, tables, defs = db_objects()
    findings = {'error': [], 'warn': [], 'info': []}
    used_rpc = {}
    used_tbl = {}

    for kind, rel, text in client_files():
        for m in RE_RPC.finditer(text):
            fn = (m.group(1) or m.group(2)).lower()
            used_rpc.setdefault(fn, set()).add(rel)
        for m in RE_REST_PATH.finditer(text):
            used_tbl.setdefault(m.group(1).lower(), set()).add(rel)
        for m in RE_REST_CALL.finditer(text):
            used_tbl.setdefault(m.group(1).lower(), set()).add(rel)
        if kind == 'build':
            continue  # build scripts may call RPCs only; table names are not checked there
        if rel in ADMIN_FILES:
            for m in RE_ADMIN_G.finditer(text):
                used_tbl.setdefault(m.group(1).lower(), set()).add(rel)
        if kind == 'src' and RE_RAW_FETCH.search(text) and not rel.endswith(os.path.join('services', 'http.js')):
            findings['error'].append(f'{rel}: calls fetch() directly; use src/services/http.js')

    for fn, where in sorted(used_rpc.items()):
        if fn not in fns:
            findings['error'].append(f'RPC "{fn}" used in {", ".join(sorted(where))} but not defined in supabase/')
    for tb, where in sorted(used_tbl.items()):
        if tb not in tables:
            findings['error'].append(f'table "{tb}" used in {", ".join(sorted(where))} but not created in supabase/')

    for tb, where in sorted(used_tbl.items()):
        if tb not in tables:
            continue
        for f in sorted(where):
            if f.startswith('src' + os.sep) or f.startswith('src/') or f.startswith('api' + os.sep) or f.startswith('api/'):
                continue
            tag = 'admin' if f in ADMIN_FILES else 'legacy'
            findings['warn'].append(f'{f}: direct table access to "{tb}" ({tag}); move behind a service or RPC')

    for name, paths in sorted(defs.items()):
        if len(paths) > 1:
            findings['info'].append(f'{name}: defined in {len(paths)} files ({", ".join(paths)}); last definition wins')
        if name not in used_rpc and not fns[name]['trigger']:
            findings['info'].append(f'{name}: not called by any client (ok if used by build, cron or admin SQL)')

    # de-duplicate admin-only warnings per file (one line per file is enough)
    summary = {
        'database': {'functions': len(fns), 'tables': len(tables)},
        'client_rpc': sorted(used_rpc),
        'client_tables': sorted(used_tbl),
    }
    return findings, summary


def main():
    as_json = '--json' in sys.argv
    findings, summary = scan()
    if as_json:
        print(json.dumps({'summary': summary, 'findings': findings}, ensure_ascii=False, indent=2))
    else:
        db = summary['database']
        print(f"DB: {db['functions']} functions, {db['tables']} tables")
        print(f"Client RPCs: {', '.join(summary['client_rpc'])}")
        print(f"Client tables: {', '.join(summary['client_tables'])}")
        for level in ('error', 'warn', 'info'):
            for line in findings[level]:
                print(f'{level.upper():5} {line}')
        print(f"\n{len(findings['error'])} error(s), {len(findings['warn'])} warning(s), {len(findings['info'])} info")
    sys.exit(1 if findings['error'] else 0)


if __name__ == '__main__':
    main()
