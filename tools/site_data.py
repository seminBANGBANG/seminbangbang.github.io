"""세 공개 저장소의 자료로 웹사이트 데이터(슬라이드, PDF, 코드와 결과)를 만든다.

실행: python tools/site_data.py <저장소들이 있는 폴더> <website 폴더>
"""
import html, json, re, shutil, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import quote
from pygments import highlight
from pygments.formatters import HtmlFormatter
from pygments.lexers import PythonLexer

root, web = Path(sys.argv[1]), Path(sys.argv[2])
fmt, lex = HtmlFormatter(nowrap=True), PythonLexer()
REAL = '실제 데이터로 실행, 집계 결과만 공개'

def table(raw):
    t = re.search(r'<table.*?</table>', raw, re.S)[0]
    span = lambda m: '<' + m[1] + ''.join(f' {k}="{v}"' for k, v in re.findall(r'\b(rowspan|colspan)="(\d+)"', m[2]) if v != '1') + '>'
    return re.sub(r'<(table|tr|th|td|thead|tbody|caption)\b([^>]*)>', span, re.sub(r'\n\s*', '', t))

class Case:
    def __init__(self, name, repo):
        self.name, self.repo, self.assets = name, root / repo, web / 'assets' / name
        self.assets.mkdir(parents=True, exist_ok=True)
        for old in self.assets.glob('*'): old.unlink()
        shutil.copy(self.repo / 'deliverables/team-presentation.pdf', self.assets / 'team.pdf')
        shutil.copy(self.repo / 'deliverables/presentation.pdf', self.assets / 'personal.pdf')

    def page(self, pdf, n, name, width=1500):
        subprocess.run(['pdftoppm', '-f', str(n), '-l', str(n), '-singlefile', '-scale-to-x', str(width), '-scale-to-y', '-1',
                        '-jpeg', '-jpegopt', 'quality=86', str(self.assets / pdf), str(self.assets / name)], check=True)
        return f'@@{self.name}/{name}.jpg@@'

    def snip(self, label, nb, cells, ex, note='', folder='notebooks'):
        book = json.loads((self.repo / folder / nb).read_text(encoding='utf-8'))
        code, out = [], []
        for n in cells:
            cell = book['cells'][n - 1]
            assert cell['cell_type'] == 'code'
            code.append(''.join(cell['source']))
            for o in cell.get('outputs', []):
                d = o.get('data', {})
                if 'text/html' in d: out.append(table(''.join(d['text/html'])))
                elif 'text' in o and ''.join(o['text']).strip(): out.append('<pre>' + html.escape(''.join(o['text']).strip()) + '</pre>')
        return {'label': label, 'source': f"{nb} · 셀 {', '.join(map(str, cells))}", 'url': quote(f'{folder}/{nb}'), 'ex': ex,
                'code': highlight('\n\n'.join(code), lex, fmt), 'html': ''.join(out), 'cat': note or REAL}

    def save(self, stamp, title, title2, slides, preview, snips, **extra):
        with ThreadPoolExecutor() as pool:
            images = list(pool.map(lambda s: self.page('team.pdf', s[0], f'slide-{s[0]:02d}'), slides))
        data = {'stamp': stamp, 'title': title, 'title2': title2,
                'slides': [[n, img, cap] for (n, cap), img in zip(slides, images)],
                'team': f'@@{self.name}/team.pdf@@', 'pdf': f'@@{self.name}/personal.pdf@@',
                'preview': self.page('personal.pdf', preview, 'preview', 1200), 'snips': snips, **extra}
        (web / f'src/data/{self.name}.json').write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding='utf-8')

def office():
    case = Case('office', 'Shared-Office-Analytics'); snip = case.snip
    slides = [
        (23, '신청·출입 기록을 모아 고객을 판단하고, 안내 결과를 다음 기준에 반영하는 운영 흐름'),
        (8, '첫 방문 고객의 54.0%가 다음 날 방문하지 않아, 관리 지표를 결제에서 다음 날 방문으로 전환'),
        (17, '방문 횟수와 체류시간으로 나눈 네 유형 중 ‘여러 번 · 짧게’의 결제율이 56.3%로 최고 (2023년)'),
        (32, '선별 기준과 모델을 함께 쓰면 다음 날 방문하지 않은 고객 55건을 추가로 포착 (2023년)'),
        (26, '방문 빈도를 중심으로 운영하고, 첫날 저녁과 체험 종료에 서로 다른 안내를 제공'),
    ]
    snips = [
        snip('시각 보정', '00_data_quality.ipynb', [9], '출입 시각에 9시간을 더하기 전과 후를 방문 요약과 대조했다. 보정 전에는 1초 이내로 일치하는 기록이 한 건도 없다.'),
        snip('로그 연결', '01_data_integration.ipynb', [12], '신청일이 없는 출입 이벤트를 가장 최근의 과거 신청에 연결하고, 연결 전후의 이벤트 수가 같은지 확인했다.'),
        snip('통합 검증', '01_data_integration.ipynb', [19], '통합한 뒤에도 기록 수, 키, 체류시간 합계가 처음과 같은지 한 표에서 확인했다.'),
        snip('조건부 GMM', '02_customer_segmentation.ipynb', [12, 13], '단회와 반복을 먼저 나누고 각 집단에서 두 유형을 찾았다. 분리도는 K-means보다 낮지만 반복 단시간 고객(R1)이 하나의 유형으로 남는다.'),
        snip('유형 교차표', '02_customer_segmentation.ipynb', [14], 'R1 170건은 3군집에서 C1에 62건, C2에 5건, C3에 103건으로 나뉜다. 두 모델이 고객을 다르게 구분한다는 뜻이며 어느 쪽이 정답인지를 나타내지는 않는다.'),
        snip('재표집 안정성', '02_customer_segmentation.ipynb', [17], '학습 고객을 80%씩 30번 다시 뽑아 배정이 유지되는지 확인했다. 5군집은 최저 일치도가 0.521까지 떨어진다.'),
        snip('이후 방문 검증', '11-12_business_evidence.ipynb', [16], '체험 마지막 날의 방문 여부와 다음 날의 요일에 군집 정보를 더해, 체험이 끝난 다음 날의 방문 기록을 예측했다. context_A2는 K-means, context_B는 조건부 GMM을 더한 결과다. Brier 점수는 낮을수록 좋으며, 두 해 모두 차이의 95% 신뢰구간이 0을 포함한다.', '프로젝트 당시 원본 노트북의 저장된 결과', 'original'),
        snip('동일 인원 비교', '03_policy_comparison.ipynb', [10], '날짜마다 규칙과 같은 인원을 모델로 선별했다. hits는 실제로 다음 날 방문하지 않은 고객 수다.'),
        snip('차이의 신뢰구간', '03_policy_comparison.ipynb', [14], '날짜를 10,000번 재표집했다. 선별 100명당 차이의 95% 신뢰구간이 0을 포함해 어느 쪽의 우위도 단정할 수 없다.'),
        snip('실험 기간', '04_ab_test_design.ipynb', [8], '실험 대상을 규칙 대상에서 첫 방문 고객 전체로 넓히면 5%p 차이의 검증 기간이 10.2년에서 1.6년으로 줄어든다.', '가정값에 따른 설계 계산'),
    ]
    case.save('2026.12　/　CUSTOMER SEGMENTATION', '공유오피스 무료체험', '고객 관리 시스템 제안', slides, 15, snips)

def recruitment():
    case = Case('recruitment', 'Recruitment-Platform-Analytics'); snip = case.snip
    first, check = '01_first_application.ipynb', '02_condition_check.ipynb'
    slides = [
        (31, '공고 특성, 모집기간, 공고 유형의 세 분석에서 도출한 결과와 개선안을 정리한 최종 요약'),
        (14, '같은 30일을 관찰한 공고 32,422건 중 19,398건(59.83%)이 첫 지원을 확보하지 못함'),
        (15, '첫 지원을 확보하지 못한 공고가 가장 많은 직무는 6,972건의 SW 개발'),
        (30, 'SW 개발 경력 전용 공고에 작성 가이드를 제공하고 기업 단위로 무작위 배정하는 실험 설계'),
        (21, '모집기간에 따라 지원 유입이 약해지는 시점을 구분해 서로 다른 재활성화 방안을 제안'),
    ]
    snips = [
        snip('30일 관찰', first, [5], '30일이 모두 지난 공고만 남기고 등록 시각부터 30일 직전까지의 지원을 연결했다. 관찰이 끝나지 않은 255건은 제외된다.'),
        snip('무지원 공고 보존', first, [8], '지원을 고유 지원자로 집계한 뒤 전체 공고에 왼쪽 조인했다. 지원이 없는 공고도 0명으로 분모에 남는다.'),
        snip('단계별 확보율', first, [10], '첫 지원과 복수 지원의 확보율을 분모와 함께 계산했다. 첫 지원을 받은 공고의 절반은 두 번째 지원자도 확보한다.'),
        snip('직무 비교', first, [13], '미확보 건수와 비율을 함께 구했다. SW 개발은 비율이 가장 낮지만 건수는 가장 많다.'),
        snip('조건별 차이', check, [10], '세 공고 조건의 무지원 비율 차이를 같은 방식으로 계산했다. 전체 공고에서는 세 조건 모두 차이가 난다.'),
        snip('같은 기업 안 비교', check, [13], '두 조건의 공고를 각각 2건 이상 게시한 기업 안에서 다시 비교했다. 경력조건만 두 해 모두 같은 방향의 차이가 유지된다. 기업 정보가 연결되지 않은 공고까지 포함해 경력조건의 기업 수가 176곳과 76곳이다.'),
        snip('경력조건 기업 검증', '10_SW개발_경력조건_층화검증.ipynb', [33, 36, 42], '기업 정보가 연결된 공고만 남겨 경력조건을 다시 비교했다. 2022년 174곳, 2023년 75곳의 방향별 기업 수와 평균 격차, 재표집 구간을 같은 집단에서 계산했다. 값은 무지원 비율의 차이라서 양수일 때 경력 전용이 불리하다.', '프로젝트 당시 원본 노트북의 저장된 결과', 'original'),
        snip('대형 기업 제외', check, [18], '공고 수 상위 5% 기업을 제외해도 18.6%p와 14.9%p의 차이가 남는다.'),
        snip('기업 단위 재표집', check, [20], '같은 기업의 공고는 서로 독립이 아니므로 기업을 단위로 2,000번 다시 뽑았다. 95% 구간이 모두 0보다 크다.'),
    ]
    case.save('2026.10–11　/　PRODUCT ANALYTICS', '채용 플랫폼의', '첫 지원 확보 문제', slides, 10, snips)

def transit():
    case = Case('transit', 'Seoul-Bus-Night-Transit-Analysis')
    nb, note = '심야 최종 분석.ipynb', '서울 공공데이터로 실행한 원본 노트북'
    snip = lambda label, cells, ex: case.snip(label, nb, cells, ex, note, 'original')
    slides = [
        (42, '주간은 12개월 지속 후보를, 심야는 여러 기준에서 반복된 353곳을 우선 점검하는 팀의 결론'),
        (26, '승차량이 많은 곳과 운행 대비 승차가 많은 곳이 다르다는 심야 분석의 출발점'),
        (36, '계산 방식이 다른 세 기준을 적용하고 두 기준 이상에서 반복된 정류장만 후보로 선정'),
        (37, '10,547곳 중 353곳이 두 기준 이상을, 34곳이 세 기준을 모두 충족'),
        (32, '심야 승차는 23시에 가장 많고 새벽 4시에 다시 증가 (팀원이 담당한 탐색 분석)'),
    ]
    snips = [
        snip('의심 월 진단', [14], '월별 행 수, 정류장 수, 운행 합계를 중앙값과 비교했다. 80%에 미치지 못한 1월과 12월을 완전성 의심 월로 표시했다.'),
        snip('일평균 보정', [17], '월 누계를 관측한 달의 달력일수로 나누었다. 기록이 있는 달이 서로 다른 정류장을 같은 단위로 비교할 수 있다.'),
        snip('세 가지 기준', [30, 31], '승차, 운행, 운행당 승차를 세 방식으로 조합했다. 두 기준 이상을 충족한 정류장은 353곳, 세 기준은 34곳이다.'),
        snip('두 달 제외', [37], '의심 월을 제외하고 경계값부터 다시 계산했다. 350곳이 선정되고 그중 346곳이 기존 후보와 같다.'),
        snip('여덟 가지 조건', [47], '자치구 점수의 가중치와 입력을 바꾸어 순위를 다시 매겼다. 여덟 조건에서 모두 5위 안에 든 자치구는 강북, 관악, 마포다.'),
    ]
    rows = re.findall(r'^\| (\S+구) \| (.+?) \| (\d{5}) \| ([\d.]+) \| ([\d.]+) \| ([\d.]+) \|$',
                      (case.repo / 'docs/priority-stops.md').read_text(encoding='utf-8'), re.M)
    assert len(rows) == 34
    stops = [[gu, name, no, float(a), float(b), float(c)] for gu, name, no, a, b, c in rows]
    case.save('2026.08–09　/　MOBILITY ANALYTICS', '서울시 심야 버스', '수요·운행 불균형 분석', slides, 9, snips, stops=stops)

for build in (office, recruitment, transit): build()
