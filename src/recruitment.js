// 채용 상세 화면. 전체 공고에서 직무, 공고 조건, 실험으로 대상을 좁혀 가는 순서.
// 수치는 공개 저장소 Recruitment-Platform-Analytics의 README와 notebooks 기준.
const jobRepo='https://github.com/seminBANGBANG/Recruitment-Platform-Analytics/'
const jobFields=[['SW 개발',13216,6972],['기획/PM',4053,2591],['마케팅',3905,2461],['디자인',3797,2194],['운영',2512,1778],['경영지원',2292,1561],['비즈니스',1986,1330],['HW 개발',275,229],['게임 개발',215,157],['투자',171,125]]
const comma=v=>v.toLocaleString('ko-KR')

const jobRank={
 keys:['미확보 비율','미확보 공고 수','1%p 낮출 때 줄어드는 공고'],
 value:[r=>r[2]/r[1]*100,r=>r[2],r=>r[1]/100],
 label:[v=>v.toFixed(1)+'%',v=>comma(v)+'건',v=>'약 '+Math.round(v)+'건'],
 reads:['비율로 정렬하면 HW 개발이 83.3%로 가장 높고 SW 개발은 52.8%로 가장 낮다. 그러나 HW 개발은 전체 공고가 275건에 그친다.',
  '공고 수로 정렬하면 순서가 뒤집힌다. SW 개발의 미확보 공고는 6,972건으로 두 번째인 기획/PM의 약 2.7배다.',
  '모든 직무의 미확보 비율을 똑같이 1%p 낮춘다고 가정하면 SW 개발은 약 132건, HW 개발은 약 3건이 해당한다. 개선의 영향을 받는 공고 수를 우선순위의 기준으로 정했다.']
}

const jobConditions=[
 {name:'경력 전용',field:'SW 개발',versus:'신입·경력 공고와 비교',all:[23.0,14.7],same:[20.0,17.1],firms:'비교 기업 174곳 · 75곳',verdict:['두 해 모두 불리','차이 유지'],keep:true},
 {name:'연봉 미표시',field:'SW 개발',versus:'연봉 표시 공고와 비교',all:[13.1,14.0],same:[-3.3,3.3],firms:'비교 기업 103곳 · 30곳',verdict:['두 해 모두 불리','방향 엇갈림']},
 {name:'원격근무 불가',field:'디자인',versus:'원격근무 가능 공고와 비교',all:[18.7,9.7],same:null,firms:'비교 기업 10곳 · 2곳',verdict:['두 해 모두 불리','비교 기업 부족']}
]

// 비교 방식마다 그 비교에서 계산한 결과만 보여준다. 전체 공고는 정리본 02번, 같은 기업 안의 경력조건은 원본 10번 33·36·42셀(기업 정보가 연결된 공고).
// 연봉과 원격근무의 기업 안 비교는 2027-01-01 실데이터 추가 검증값(기업 정보가 연결된 공고). 당시 값은 정리본 02번 13셀(연결 전, 105·30곳, -2.9·3.3%p).
const jobTests=[[
 ['기업 단위 재표집에서도 격차가 확인됐다','전체 공고의 경력 전용 격차를 기업 단위로 2,000번 재표집했다. 95% 신뢰구간은 2022년 19.0~26.9%p, 2023년 10.7~19.1%p다.'],
 ['공고가 많은 기업을 제외해도 격차가 유지됐다','공고 수 상위 5% 기업을 제외한 전체 공고의 차이는 2022년 18.6%p, 2023년 14.9%p다.'],
 ['기업 구성의 차이는 아직 남아 있다','경력 전용과 신입·경력 공고는 올린 기업이 서로 다르다. 그래서 두 공고를 모두 올린 기업만 남겨 한 번 더 비교했다.']
],[
 ['기업별 차이를 재표집해도 격차가 확인됐다','같은 174곳과 75곳의 기업별 차이를 2,000번 재표집했다. 평균 격차의 95% 신뢰구간은 2022년 14.1~26.4%p, 2023년 8.0~27.1%p다.'],
 ['기업별 차이의 방향은 일관되지 않았다',[[2022,103,26,45],[2023,42,13,20]].map(([y,a,t,b])=>'<span class="ways" role="img" aria-label="'+y+'년 경력 전용이 불리한 기업 '+a+'곳, 차이 없음 '+t+'곳, 반대 '+b+'곳"><em>'+y+'년</em><i style="flex:'+a+'">'+a+'</i><i style="flex:'+t+'">'+t+'</i><i style="flex:'+b+'">'+b+'</i></span>').join('')+'왼쪽부터 경력 전용이 불리한 기업, 차이가 없는 기업, 반대인 기업의 수다. 불리한 기업은 59.2%와 56.0%다.'],
 ['같은 기업 안에서도 남은 차이가 있다','세부 직무, 노출 위치, 요구 경력, 공고 구성은 통제하지 못했다. 경력 전용 여부가 격차의 원인이라고 판단하지 않는다.']
]]

function recruitmentPage(c){
 const {d,link,download,reader,slides,bench,personal,team,cover,onward}=c
 const blob=jobRepo+'blob/main/',pos=v=>(v+5)/30*100
 const funnel=[['등록 공고',32422,'30일을 모두 관찰한 공고'],['첫 지원 확보',13024,'등록 공고의 40.17%'],['복수 지원자 확보',6577,'등록 공고의 20.29%, 첫 지원 공고의 50.50%']]
 const solved=[
  ['조회와 지원 기록이 공고 단위로 연결되지 않음','조회 대비 전환율 분석을 멈추고, 등록 공고를 분모로 한 30일 첫 지원 확보율로 지표를 바꿀 것을 제안했다.','무지원 공고 19,398건을 팀의 핵심 문제로 정의'],
  ['중간 발표에서 흐름과 역할이 불명확하다는 피드백','공고 등록, 첫 지원, 복수 지원으로 이어지는 퍼널을 설계하고 분석마다 맡은 질문을 구분했다.','후속 분석의 기준과 순서 정리'],
  ['분석이 여러 파일로 흩어진 상태','원본 CSV부터 결론까지 순서대로 실행되는 통합 노트북을 구성하고, 팀원이 다시 실행할 수 있는 공유본을 만들었다.','첫 지원 40.17%, 복수 지원 20.29%의 재현 확인'],
  ['분석 간 공고 집계가 257건 다름','원인을 단정하지 않고 차이를 기록한 뒤 집계 기준과 제외 조건을 다시 점검했다.','공고 모집단과 제외 기준을 결과와 함께 명시'],
 ['플랫폼 밖의 노동시장 상황을 알 수 없음','공공 직업분류(KECO)와 내부 직무의 대응 범위를 점검하고, 비교 가능한 직종의 구인배수를 계산했다.','모집단이 달라 원인의 근거가 아닌 참고 자료로 사용']]
 return `${cover}
 <section class="teamhero" id="deck"><div class="inner">
 <div class="introgrid"><div class="teamtext"><small>팀 발표</small>
  <p class="teamlead">공고 10건 중 6건은 등록 후 30일이 지나도 지원자가 한 명도 없었다. 팀은 <b>공고 작성 가이드라인, 기간별 노출 전략, 공고 유형별 차별화</b>의 세 가지 개선안을 제안했다.</p>
  <span class="basis">2022~2023년 공고 32,422건 · 5인 팀 프로젝트</span>
  <div class="teamlinks">${link(team,'팀 발표자료 31장','solid')}${link(jobRepo,'GitHub 저장소')}</div></div>${slides}</div>
 <p class="roleline"><b>담당 범위</b>30일 관찰 기준과 첫 지원 지표 설계, 직무별 우선순위 비교, 경력조건 분석과 층화 검증, 공공 직업분류 매핑과 외부 통계 검토. 공고 유형 분류는 초기 설계 뒤 팀원에게 인계했다. 전처리와 통합 노트북, 발표 구성은 공동 작업이며 조회·북마크·모집기간 검정과 최종 공고 유형 분류는 팀원이 담당했다.</p>
 </div></section>

 <section class="ranking" id="decision"><div class="inner"><div class="rankhead"><div><small>개인 분석</small><h2>첫 지원을 확보하지 못하는 공고,<br>어디부터 개선해야 하는가?</h2></div><p>팀 발표에서는 개별 분석이 나열되어 중심 질문이 드러나지 않았다. 담당한 분석을 이 질문 아래 다시 연결했고, 첫 단계로 직무의 우선순위를 비교했다.</p></div>
  ${c.stage}
  <div class="pick" id="rankpick">${jobRank.keys.map(k=>'<button>'+k+'</button>').join('')}</div>
  <div class="rankrows" role="list">${jobFields.map(([n,all])=>'<div class="rankrow" role="listitem"><span>'+n+'</span><i><b></b></i><strong></strong><em>전체 '+comma(all)+'건</em></div>').join('')}</div>
  <p class="rankread" aria-live="polite"></p></div></section>
 <div class="inner jump">${reader('#metric','지표 설계')}${reader('#filter','조건 검증')}${reader('#trial','개선안과 실험')}${reader('#solved','협업')}${reader('#bench','코드와 결과')}${reader('#evidence','개인 분석자료 ↓')}</div>

 <section class="inner metric" id="metric"><div class="metrichead"><h2>조회에서 지원으로 이어지는 전환율은 계산할 수 없었다</h2>
  <p>상세 조회 주소와 공고 ID가 안정적으로 연결되지 않았다. 연결된 기록만으로 전환율을 추정하는 대신, 모든 등록 공고가 같은 30일 동안 첫 지원을 받았는지를 지표로 정했다.</p></div>
  <div class="window" role="img" aria-label="등록 시각은 포함하고 30일이 되는 시각은 제외하는 관찰 구간"><div class="windowbar"></div><div class="windowlabel"><span><b>등록 시각</b>포함</span><span><b>고유 지원자 집계</b>재지원은 한 명으로 계산</span><span><b>30일 뒤</b>제외</span></div></div>
  <div class="metricgrid"><div class="funnel">${funnel.map(([n,v,t])=>'<div class="stage"><p><b>'+n+'</b><strong>'+comma(v)+'건</strong></p><i><b style="width:'+v/324.22+'%"></b></i><span>'+t+'</span></div>').join('')}</div>
  <div class="why30"><h3>30일을 관찰 기간으로 정한 이유</h3><p>등록 시점이 다른 공고를 같은 조건으로 비교하면서 가장 많은 공고를 남기는 기간이다. 기간을 늘려도 절반이 넘는 공고가 첫 지원을 확보하지 못한다.</p>
  <table class="plain"><thead><tr><th scope="col">관찰 기간</th><th scope="col">관찰 완료 공고</th><th scope="col">미확보 비율</th></tr></thead><tbody><tr class="chosen"><th scope="row">30일</th><td>32,422</td><td>59.8%</td></tr><tr><th scope="row">60일</th><td>31,976</td><td>55.8%</td></tr><tr><th scope="row">90일</th><td>31,564</td><td>54.2%</td></tr></tbody></table>
  <small>첫 지원을 받은 공고는 중앙값 3.35일 만에 받았다. 기간마다 대상 공고가 달라 비율의 차이를 시간의 효과로 해석하지 않는다.</small></div></div></section>

 <section class="filter" id="filter"><div class="inner"><div class="filterhead"><h2>같은 기업 안에서도 차이가 확인된 조건은 경력조건이었다</h2>
  <p>전체 공고를 비교하면 세 조건 모두 첫 지원 확보율이 낮다. 다만 이 차이는 공고를 올린 기업이 서로 달라서 생긴 것일 수 있다. 비교할 두 조건의 공고를 각각 2건 이상 게시한 기업만 남겨, 프로젝트 기간에 다시 비교했다.</p></div>
  <div class="filterboard"><div class="pick" id="filterpick"><button>전체 공고 비교</button><button>같은 기업 안 비교</button></div>
  <div class="conds">${jobConditions.map((x,j)=>`<div class="cond" data-j="${j}"><div class="condname"><b>${x.name}</b><span>${x.field} · ${x.versus}</span></div><div class="track-pp"><i class="zero" style="left:${pos(0)}%"></i>${[0,1].map(y=>`<span class="dot y${y}"><b></b><em></em></span>`).join('')}<p class="empty">수치로 판단할 수 없음</p></div><div class="verdict"><b></b><span></span></div></div>`).join('')}
  <div class="axis"><span style="left:${pos(0)}%">차이 없음</span><span style="left:${pos(10)}%">10%p</span><span style="left:${pos(20)}%">20%p</span></div></div>
  <p class="legend"><span class="y0">2022년</span><span class="y1">2023년</span>오른쪽으로 갈수록 해당 조건의 첫 지원 확보율이 낮다. 두 해 모두 1~11월에 등록한 공고로 비교했다.</p><p class="basisnote" aria-live="polite"></p></div>
  <div class="testset" aria-live="polite">${jobTests.map(set=>'<div class="tests">'+set.map(([t,p])=>'<div><h3>'+t+'</h3><p>'+p+'</p></div>').join('')+'</div>').join('')}</div></div></section>

 <section class="trial" id="trial"><div class="inner"><div class="trialgrid"><div><h2>SW 개발 경력 전용 공고를<br>첫 실험 대상으로 선정했다</h2>
  <p>직무마다 같은 폭으로 개선할 수 있다고 가정하면 SW 개발에서 영향을 받는 공고가 가장 많다. 실제 개선 가능성과 비용은 직무별로 확인하지 못했다.</p>
  <p>경력 전용 여부는 기업의 채용 요건이므로 조건을 바꾸자고 제안하지 않았다. 필수·우대 조건, 실제 업무, 경력을 요구하는 이유를 구체적으로 쓰도록 돕는 작성 가이드를 첫 개선 가설로 정했다.</p>
  <p>정보 부족이 격차의 원인인지는 확인되지 않아 효과를 실험으로 확인하도록 설계했다. 첫 지원 확보가 채용 성공을 뜻하지도 않는다. 실제 실험은 수행하지 않았다.</p></div>
  <dl><div><dt>대상</dt><dd>새로 등록하는 SW 개발 경력 전용 공고</dd></div><div><dt>배정</dt><dd>기업 단위 무작위 배정. 같은 기업의 공고가 두 집단에 섞이지 않게 한다.</dd></div><div><dt>비교</dt><dd>현재 작성 방식과 작성 가이드 제공</dd></div><div><dt>핵심 지표</dt><dd>30일 첫 지원 확보율</dd></div><div><dt>함께 확인</dt><dd>복수 지원 확보율, 지원자 적합성, 작성 완료율</dd></div></dl></div></div></section>

 <section class="inner solved" id="solved"><h2>막힌 분석은 질문을 바꾸고, 흩어진 결과는 하나로 연결했다</h2>
  <div class="solvedgrid">${solved.map(([q,t,r])=>'<div class="entry"><h3>'+q+'</h3><p>'+t+'</p><b>'+r+'</b></div>').join('')}</div></section>

 <section class="inner dataline" id="quality"><div><span class="sectionTitle">공동 작업</span><h2>연결 오류가 무지원 공고로 집계되지 않도록 먼저 확인했다</h2></div>
  <dl><div><dt>공고와 지원의 연결</dt><dd>키 결측과 중복 0건, 지원의 97.6%(2022년)와 99.6%(2023년)가 공고와 연결</dd></div><div><dt>같은 사용자의 재지원</dt><dd>896건과 1,796건을 유지하되 고유 지원자로 집계</dd></div><div><dt>관찰이 끝나지 않은 공고</dt><dd>32,677건 중 255건을 제외해 등록 시점에 따른 편향 방지</dd></div><div><dt>지원이 없는 공고</dt><dd>0명으로 기록하고 분모에 유지</dd></div></dl></section>

 ${bench('대상을 좁힌 코드','첫 지원 지표를 만든 과정과 세 조건을 비교한 과정을 정리본 노트북 2개에서 발췌했다. 프로젝트 기간의 원본 노트북 21개와 스크립트 18개는 GitHub에서 확인할 수 있다.',link(jobRepo+'tree/main/notebooks','정리본 노트북')+link(jobRepo+'tree/main/original','원본 코드 39개')+link(jobRepo+'tree/main/tests','경계 사례 테스트'))}

 <section class="paperblock" id="evidence"><div class="inner"><a class="pdfview" href="${personal}#page=10" target="_blank" rel="noopener"><img alt="개인 분석자료 10장. 기업 구성을 통제해도 경력 전용과 신입·경력 공고의 확보율 격차가 유지된다"></a><div><span class="sectionTitle">개인 분석자료　13장</span><h2>흩어진 분석을 하나의 질문으로 다시 구성했다</h2>
 <p>팀 발표의 결과를 지표 정의, 문제 규모, 대상 직무, 공고 조건, 대안 설명 검증의 다섯 단계로 연결했다. 발표 이후에는 분모가 0인 재표집을 지표별로 제외하도록 코드를 보완했고, 결론이 달라지지 않음을 확인했다.</p>
 ${link(personal,'개인 분석자료 보기','openpdf')}<span class="save">${download(personal,'recruitment-semin.pdf','PDF 저장')}</span><div class="links">${link(blob+'docs/case.md','상세 사례')}${link(jobRepo,'저장소')}</div></div></div></section>
 <div class="inner"><aside class="caution endnote"><b>데이터와 해석 범위</b><p>코드잇 부트캠프에서 계약에 따라 제공받은 실제 기업의 마스킹 데이터다. 기업의 전체 데이터가 아닐 수 있으므로 수치를 실제 규모나 성과로 해석하지 않는다. 마지막 지원 기록 시각을 관측 종료의 대리 기준으로 사용했으며 실제 노출 기간은 확인되지 않는다. 지원 기록이 없다는 사실만으로 채용 실패를 판단하지 않는다.</p></aside></div>
 ${onward}`
}

function recruitmentBind(motion){
 const box=$('.rankrows'),rows=[...box.children],ranks=[...$('#rankpick').children]
 const rank=k=>{
  const f=jobRank.value[k],max=Math.max(...jobFields.map(f)),before=rows.map(r=>r.getBoundingClientRect().top),first=!ranks[0].hasAttribute('aria-pressed')
  ranks.forEach((b,j)=>b.setAttribute('aria-pressed',j===k))
  rows.forEach((r,j)=>{const v=f(jobFields[j]);r.querySelector('i b').style.width=v/(k?max:100)*100+'%';r.querySelector('strong').textContent=jobRank.label[k](v);r.classList.toggle('on',!j)})
  rows.map((r,j)=>[r,f(jobFields[j])]).sort((x,y)=>y[1]-x[1]).forEach(([r])=>box.append(r))
  $('.rankread').textContent=jobRank.reads[k]
  rows.forEach((r,j)=>{const move=before[j]-r.getBoundingClientRect().top;if(!first&&move)motion(r,[{transform:'translateY('+move+'px)'},{transform:'none'}],620)})
 }
 ranks.forEach((b,k)=>b.onclick=()=>rank(k));rank(0)
 const picks=[...$('#filterpick').children],pos=v=>(v+5)/30*100
 const compare=k=>{
  picks.forEach((b,j)=>b.setAttribute('aria-pressed',j===k))
  const src=(path,name)=>' <a href="'+jobRepo+'blob/main/'+path+'" target="_blank" rel="noopener">'+name+' ↗</a>'
  $('.basisnote').innerHTML=k?'기업마다 구한 차이를 단순 평균했으며, 세 조건 모두 기업 정보가 연결된 공고만 비교했다. 경력 전용은 프로젝트 기간의 결과다. 연봉과 원격근무는 프로젝트 이후 같은 기준으로 다시 계산한 추가 검증이며, 당시의 판단과 같았다. 연봉 미표시의 95% 신뢰구간은 두 해 모두 0을 포함한다.'+src('original/10_SW%EA%B0%9C%EB%B0%9C_%EA%B2%BD%EB%A0%A5%EC%A1%B0%EA%B1%B4_%EC%B8%B5%ED%99%94%EA%B2%80%EC%A6%9D.ipynb','경력 전용의 계산')+src('src/paired_gap.py','재현 코드')+src('notebooks/02_condition_check.ipynb','연봉·원격근무의 당시 결과'):'조건별 전체 공고의 확보율을 그대로 비교했다. 공고가 많은 기업의 영향을 더 크게 받는다.'+src('notebooks/02_condition_check.ipynb','세 조건의 계산')
  article.querySelectorAll('.tests').forEach((el,j)=>el.classList.toggle('off',j!==k))
  article.querySelectorAll('.cond').forEach((el,j)=>{
   const x=jobConditions[j],v=k?x.same:x.all
   el.classList.toggle('out',!!k&&!x.keep);el.classList.toggle('none',!v)
   const close=v&&Math.abs(v[0]-v[1])<5
   el.querySelectorAll('.dot').forEach((dot,y)=>{if(!v)return
    const w=dot.parentNode.clientWidth,from=parseFloat(dot.style.left),to=pos(v[y])
    dot.style.left=to+'%';dot.querySelector('em').textContent=v[y].toFixed(1)+'%p'
    dot.classList.toggle('left',!!close&&v[y]<v[1-y]);dot.classList.toggle('right',!!close&&v[y]>v[1-y])
    if(from===from&&from!==to)motion(dot,[{transform:'translateX('+(from-to)/100*w+'px)'},{transform:'none'}],700)})
   el.querySelector('.verdict b').textContent=x.verdict[k];el.querySelector('.verdict span').textContent=k?x.firms:'전체 공고'
  })
 }
 picks.forEach((b,k)=>b.onclick=()=>compare(k));compare(0)
}
