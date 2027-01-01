"""content, src, assets를 합쳐 웹사이트를 만든다.

python build.py        dist/BSM.html      메일 등으로 보낼 수 있는 단일 파일
python build.py site   dist/site/         GitHub Pages 배포용. 이미지와 PDF를 필요할 때 불러온다.
"""
import base64
import hashlib
import html
import json
import os
import re
import shutil
import sys
import tomllib
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SRC, ASSETS, DIST, CONTENT = ROOT / 'src', ROOT / 'assets', ROOT / 'dist', ROOT / 'content'
MARK = r'@@([\w./-]+)@@'


def read(name):
    return (SRC / name).read_text(encoding='utf-8')


def asset(name):
    return ROOT / name if name.startswith('content/') else ASSETS / name


def stop(where, message):
    sys.exit(f'[확인 필요] {where}: {message}')


def toml(path):
    try:
        return tomllib.loads(path.read_text(encoding='utf-8-sig'))
    except tomllib.TOMLDecodeError as error:
        stop(path.relative_to(ROOT), f'따옴표나 쉼표가 빠졌는지 확인한다. ({error})')


# ---------- 글로 쓴 상세 화면(page.md) ----------
def inline(text, folder):
    text = html.escape(text, quote=False)
    text = re.sub(r'`([^`]+)`', r'<code>\1</code>', text)
    text = re.sub(r'\*\*(.+?)\*\*', r'<b>\1</b>', text)
    return re.sub(r'\[([^\]]+)\]\((https?://[^)\s]+)\)', r'<a href="\2" target="_blank" rel="noopener">\1 ↗</a>', text)


def blocks(text, folder):
    out, lines, i = [], text.strip('\n').split('\n'), 0
    while i < len(lines):
        line = lines[i]
        if not line.strip():
            i += 1
        elif line.startswith('```'):
            end = next((j for j in range(i + 1, len(lines)) if lines[j].startswith('```')), len(lines))
            out.append('<pre tabindex="0">' + html.escape('\n'.join(lines[i + 1:end]), quote=False) + '</pre>')
            i = end + 1
        elif line.startswith('|'):
            rows = []
            while i < len(lines) and lines[i].startswith('|'):
                rows.append([inline(c.strip(), folder) for c in lines[i].strip().strip('|').split('|')])
                i += 1
            body = [r for r in rows[1:] if not all(re.fullmatch(r':?-+:?', c) for c in r)]
            cells = lambda r, tag: ''.join(f'<{tag}>{c}</{tag}>' for c in r)
            out.append('<div class="scroll" tabindex="0"><table class="plain"><thead><tr>' + cells(rows[0], 'th') + '</tr></thead><tbody>' + ''.join('<tr>' + cells(r, 'td') + '</tr>' for r in body) + '</tbody></table></div>')
        elif re.match(r'[-*] ', line):
            items = []
            while i < len(lines) and re.match(r'[-*] ', lines[i]):
                items.append('<li>' + inline(lines[i][2:], folder) + '</li>')
                i += 1
            out.append('<ul>' + ''.join(items) + '</ul>')
        elif image := re.fullmatch(r'!\[([^\]]*)\]\(([^)]+)\)', line.strip()):
            caption, name = html.escape(image[1]), image[2]
            if not (folder / name).is_file(): stop((folder / 'page.md').relative_to(ROOT), f'{name} 파일이 폴더에 없다.')
            out.append(f'<figure><img loading="lazy" alt="{caption}" src="IMG{mark(folder, name)}"><figcaption>{caption}</figcaption></figure>')
            i += 1
        elif line.startswith('### '):
            out.append('<h3>' + inline(line[4:], folder) + '</h3>')
            i += 1
        else:
            part = []
            while i < len(lines) and lines[i].strip() and not re.match(r'```|\||[-*] |!\[|### ', lines[i]):
                part.append(lines[i].strip())
                i += 1
            if not part:
                part.append(lines[i].strip())
                i += 1
            out.append('<p>' + inline(' '.join(part), folder) + '</p>')
    return ''.join(out)


def mark(folder, name):
    path = f'{folder.relative_to(ROOT).as_posix()}/{name}'
    if not re.fullmatch(r'[\w./-]+', path): stop(path, '파일 이름에는 띄어쓰기와 괄호를 쓰지 않는다.')
    if not (folder / name).is_file(): stop(path, '파일이 폴더에 없다.')
    return f'@@{path}@@'


def written(folder):
    path = folder / 'page.md'
    if not path.is_file(): stop(folder.relative_to(ROOT), 'page.md가 없다.')
    text = path.read_text(encoding='utf-8-sig').replace('\r\n', '\n')
    lead, *parts = re.split(r'^## (?=\S)', text, flags=re.M)
    note, kept, code = [], [], False
    for chunk in parts:
        lines = []
        for line in chunk.split('\n'):
            if line.startswith('```'): code = not code
            if line.startswith('> ') and not code: note.append(line[2:])
            else: lines.append(line)
        kept.append('\n'.join(lines))
    body = []
    for n, part in enumerate(kept, 1):
        head, _, rest = part.partition('\n')
        title, nav, *tone = [v.strip() for v in head.split('|')] + ([''] if '|' not in head else [])
        body.append(f'<section class="written{" dark" if "어둡게" in tone else ""}" id="part{n}" data-nav="{html.escape(nav or title)}"><div class="inner"><h2>{inline(title, folder)}</h2><div class="prose">{blocks(rest, folder)}</div></div></section>')
    if note: body.append('<div class="inner endnote"><b>데이터와 해석 범위</b><p>' + inline(' '.join(note), folder) + '</p></div>')
    return blocks(lead, folder), ''.join(body)


# ---------- 프로젝트 ----------
def check(figure, where):
    items, count = figure.get('items') or [], len(figure.get('items') or [])
    if figure.get('kind') not in ('groups', 'columns', 'rings', 'routes'): stop(where, '[figure]의 kind는 groups, columns, rings, routes 중 하나다.')
    if not items or any('label' not in v or not v.get('n') for v in items): stop(where, '[figure]의 items마다 label과 n이 있어야 한다.')
    figure.setdefault('per', 1), figure.setdefault('unit', ''), figure.setdefault('read', '')
    total = items[-1]['n'] if figure['kind'] in ('rings', 'routes') else sum(v['n'] for v in items)
    if total / figure['per'] > 6000: stop(where, f'점이 너무 많다. per를 {round(total / 4000)} 이상으로 올린다.')
    steps = figure.get('steps', [])
    if steps and not figure.get('title'): figure['title'] = figure['read']
    for step in steps:
        show, labels = step.get('show', 'items'), step.get('labels', [])
        if show in ('hit', 'part') and any('part' not in v for v in items): stop(where, f'"{step.get("name")}" 단계를 쓰려면 items마다 part가 있어야 한다.')
        if isinstance(show, list) and (len(labels) != len(show) or any(k >= count for g in show for k in g)): stop(where, f'"{step.get("name")}" 단계의 묶음과 labels 수를 맞춘다. 항목 번호는 0부터 센다.')
        if show == 'hit' and len(labels) != 2: stop(where, f'"{step.get("name")}" 단계에는 labels가 두 개 필요하다.')


def projects():
    found = []
    for path in sorted((CONTENT / 'projects').glob('*/project.toml')):
        folder = path.parent
        if folder.name.startswith('_'): continue
        item = toml(path)
        if item.get('draft'): continue
        where = path.relative_to(ROOT)
        for key in ('slug', 'date', 'field', 'name', 'title', 'summary', 'color'):
            if not item.get(key): stop(where, f'{key} 값이 비어 있다.')
        if not re.fullmatch(r'[a-z][a-z0-9-]*', item['slug']) or item['slug'] in ('top', 'work'): stop(where, 'slug는 영문 소문자와 -만 쓴다. top과 work는 쓸 수 없다.')
        color, custom = item['color'], item.get('page')
        data = json.loads(read(f'data/{custom}.json')) if custom else {}
        data |= {k: item.get(k, '') for k in ('slug', 'date', 'field', 'team', 'name', 'summary', 'role', 'mine', 'repo', 'figure')}
        data['teamlabel'] = data.pop('team')
        data['pin'] = bool(item.get('pin'))
        data |= {'page': custom or '', 'tile': color['tile'], 'text': color['text']}
        data['title'], data['title2'] = (item['title'] + [''])[:2]
        accent = color.get('accent', color['text'])
        data['colors'] = color.get('palette') or [color['text'], '#fafaf8', color['tile'], '#eef0f2', '#f1f2f0', color['text'], accent]
        for key, stem in (('art', 'art'), ('lit', 'art-on')):
            image = next((f for ext in ('webp', 'png', 'jpg') if (f := folder / f'{stem}.{ext}').is_file()), None)
            data[key] = mark(folder, image.name) if image else ''
        if custom:
            data['team'] = json.loads(read(f'data/{custom}.json'))['team']
        else:
            data['lead'], data['body'] = written(folder)
            data['team'] = mark(folder, item['team_pdf']) if item.get('team_pdf') else ''
            data['pdf'] = mark(folder, item['personal_pdf']) if item.get('personal_pdf') else ''
            data['slides'] = [[n, mark(folder, name), caption] for n, name, caption in item.get('slides', [])]
        if not data['art'] and not data['figure']: stop(where, '그림(art.webp)이나 [figure] 중 하나는 있어야 한다.')
        if data['figure']: check(data['figure'], where)
        found.append(data)
    if len({p['slug'] for p in found}) < len(found): stop('content/projects', 'slug가 겹치는 프로젝트가 있다.')
    # 최근 프로젝트가 먼저. pin = true로 둔 프로젝트는 날짜와 상관없이 앞에 온다.
    return sorted(found, key=lambda p: (p.pop('pin'), p['date'][:7]), reverse=True)


def script(items):
    data = json.dumps(items, ensure_ascii=False).replace('</', '<\\/')
    pages = [p['page'] for p in items if p['page']]
    return '\n'.join([read(f'{page}.js') for page in pages] + [read('main.js').replace('/*DATA*/', data)])


def index(items):
    me, esc = toml(CONTENT / 'profile.toml'), html.escape
    rows = ''.join(f'<dt>{esc(s["title"])}</dt>' + ''.join(f'<dd>{esc(v)}</dd>' for v in s['lines']) for s in me['section'])
    rows += '<dt>프로젝트 경험</dt>' + ''.join(f'<dd>{esc(p["date"])}　{esc(p["role"])}</dd>' for p in items if p['role'])
    mail = f'<a class="mail" href="mailto:{esc(me["email"])}">{esc(me["email"])}</a>' if me.get('email') else ''
    values = {'name': esc(me['name']), 'role': esc(me['role']), 'github': esc(me['github']), 'mail': mail, 'profile': rows,
              'name_en': esc(' '.join(w.capitalize() for w in me['name_en'])), 'words': ''.join(f'<span class="word">{esc(w)}</span>' for w in me['name_en']),
              'intro': '<br>'.join(map(esc, me['intro'])), 'description': esc(' '.join(me['intro']))}
    return re.sub(r'\{\{(\w+)\}\}', lambda m: values[m[1]], read('index.html'))


def write(path, text):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(text, encoding='utf-8', newline='\n')


def single():
    items = projects()
    page = index(items).replace('/*STYLE*/', read('style.css')).replace('/*SCRIPT*/', script(items))
    page = page.replace('IMG@@', 'data:image/jpeg;base64,@@')
    page = re.sub(MARK, lambda m: base64.b64encode(asset(m[1]).read_bytes()).decode(), page)
    assert '@@' not in re.sub(r'[A-Za-z0-9+/=]{200,}', '', page), '치환되지 않은 자산이 있다'
    write(DIST / 'BSM.html', page)


def site():
    from fontTools import subset
    from PIL import Image
    out = DIST / 'site'
    shutil.rmtree(out, ignore_errors=True)
    items = projects()
    css, js, page = read('style.css'), script(items).replace('IMG@@', '@@'), index(items)
    chars = {ord(c) for c in html.unescape(css + js + page)} | set(range(32, 127))

    def place(name):
        # 자산을 복사하고, 내용이 바뀌면 주소도 바뀌도록 해시를 붙인다.
        target = out / 'assets' / name.removeprefix('content/')
        if name.endswith('.png'): target = target.with_suffix('.webp')
        if not target.exists():
            target.parent.mkdir(parents=True, exist_ok=True)
            if name.endswith('.png'):
                Image.open(asset(name)).save(target, quality=92, method=6)
            elif name == 'fonts/noto-sans-kr.woff2':
                options = subset.Options(flavor='woff2', layout_features=['*'])
                font = subset.load_font(asset(name), options)
                cutter = subset.Subsetter(options)
                cutter.populate(unicodes=chars)
                cutter.subset(font)
                subset.save_font(font, target, options)
            else:
                shutil.copyfile(asset(name), target)
        return f"{target.relative_to(out).as_posix()}?v={hashlib.sha256(target.read_bytes()).hexdigest()[:8]}"

    css = re.sub(r'data:[\w/]+;base64,' + MARK, lambda m: place(m[1]), css).replace("format('woff2')}", "format('woff2');font-display:swap}")
    js = re.sub(MARK, lambda m: place(m[1]), js)
    assert '@@' not in css + js, '치환되지 않은 자산이 있다'
    write(out / 'style.css', css)
    write(out / 'app.js', js)
    version = lambda name: f"{name}?v={hashlib.sha256((out / name).read_bytes()).hexdigest()[:8]}"
    head = ''.join(f'<link rel="preload" as="font" type="font/woff2" href="{place(f)}" crossorigin>' for f in ('fonts/manrope.woff2', 'fonts/noto-sans-kr.woff2'))
    head += '<meta property="og:title" content="' + re.search('<title>(.*?)</title>', page)[1] + '"><meta property="og:type" content="website">'
    head += re.search(r'<meta name="description"[^>]*>', page)[0].replace('name="description"', 'property="og:description"')
    page = page.replace('<style>\n/*STYLE*/\n</style>', head + f'<link rel="stylesheet" href="{version("style.css")}">')
    page = page.replace('<script>\n/*SCRIPT*/\n</script>', f'<script src="{version("app.js")}"></script>')
    page = page.replace('이 HTML 파일을 Chrome 또는 Edge에서 열어 주세요.', '브라우저에서 JavaScript를 켜 주세요.')
    assert '/*' not in page and '켜 주세요' in page
    write(out / 'index.html', page)
    # 저장소 이름이 계정.github.io이면 주소의 맨 앞, 아니면 저장소 이름 아래에 놓인다.
    owner, _, repo = os.environ.get('GITHUB_REPOSITORY', '').partition('/')
    home = f'/{repo}/' if repo and repo.lower() != f'{owner.lower()}.github.io' else '/'
    write(out / '404.html', '<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>페이지를 찾을 수 없음 — 방세민</title><style>body{margin:12vh 8vw;font:17px/1.8 sans-serif;color:#12151a;background:#fafaf8}a{color:inherit}</style><h1>페이지를 찾을 수 없음</h1><p>주소가 바뀌었거나 없는 페이지다.</p><a href="' + home + '">첫 화면으로 이동</a></html>\n')
    write(out / '.nojekyll', '')


site() if sys.argv[1:] == ['site'] else single()
