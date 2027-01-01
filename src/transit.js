// 서울 심야 버스 상세 화면. 기준과 기간을 바꾸어도 남는 정류장을 확인하는 순서.
// 수치는 공개 저장소 Seoul-Bus-Night-Transit-Analysis의 README, docs, 원본 노트북 기준.
const busRepo='https://github.com/seminBANGBANG/Seoul-Bus-Night-Transit-Analysis/'
const busNight={
 keys:['승차가 많은 528곳','운행당 승차가 많은 528곳','두 목록에 모두 있는 곳'],
 on:[[0,1],[1,2],[1]],
 reads:['승차 상위 5%인 528곳이다. 버스가 자주 오는 정류장은 승차가 많아도 한 대에 타는 승객이 적을 수 있다.',
  '운행당 승차 상위 5%도 528곳이지만 절반이 넘는 283곳이 다른 정류장으로 바뀐다. 운행이 드물면 적은 승차로도 값이 커진다.',
  '두 목록에 모두 있는 정류장은 245곳, 46.4%에 그친다. 지표 하나로 점검 순서를 정하면 결과가 지표 선택에 좌우된다.']
}
const busMonths=[66.6,93.8,101.9,103.5,102.7,95.7,101.0,101.7,106.6,99.0,88.8,56.0]
const busTests=['기본','비율 −5%p','비율 +5%p','비율 −10%p','비율 +10%p','변동성 제외','생활인구 반영','두 달 제외']
const busRanks=[['강북구',1,1,1,1,2,2,1,1],['관악구',3,2,3,3,3,4,2,2],['마포구',2,3,2,4,1,1,3,3],['광진구',5,5,5,5,5,0,5,4],['용산구',5,0,4,0,4,3,4,0],['강서구',4,4,0,2,0,0,0,5],['구로구',0,0,0,0,0,5,0,0]]

// B와 C의 상위 비율을 함께 바꾼 결과(2027-01-01 실데이터 추가 검증). n은 B만, B와 C만, 세 기준 모두, C만.
const busCuts=[
 {key:'상위 3%',n:[90,193,34,94],read:'더 엄격한 3%로 좁히면 두 기준이 함께 고른 후보는 227곳으로 줄지만, 먼저 확인할 34곳은 모두 남는다.'},
 {key:'상위 5% (채택)',n:[175,319,34,175],read:'색을 칠한 319곳과 34곳을 더한 353곳이 후보다. B나 C를 빼고 나머지 둘을 요구하면 34곳만 남는다.'},
 {key:'상위 10%',n:[310,711,34,310],read:'10%로 넓히면 후보는 745곳으로 늘어난다. 범위를 넓히면 기존 후보가 모두 포함되는 구조이므로 안정성의 근거로 보지 않는다.'}
]

function transitPage(c){
 const {d,link,download,reader,slides,bench,personal,team,cover,onward}=c
 const blob=busRepo+'blob/main/'
 const criteria=[
  ['A','세 조건 동시 충족','승차와 운행당 승차는 상위 25%, 운행은 하위 25%','34곳','조건을 직관적으로 설명할 수 있다','경계값에 민감하다'],
  ['B','백분위 점수','승차 순위, 낮은 운행 순위, 운행당 승차 순위를 합산한 상위 5%','528곳','단위가 다른 지표를 함께 비교할 수 있다','상대 순위만 나타낸다'],
  ['C','표준화 격차','로그 변환한 승차와 운행을 표준화한 차이의 상위 5%','528곳','극단값의 영향이 작다','표준화 방식에 민감하다']]
 const log=[
  ['8. 28 – 31','주제에 대한 의견이 나뉜 상태','데이터 확보 가능성, 분석 기간, 의사결정과의 연결을 평가 기준으로 정하고 재투표하는 방식을 제안했다.','실현 가능한 범위로 주제 확정'],
  ['9. 1','팀별로 다른 가설과 분석 단위','분석에 앞서 가설, 단위, 방법론을 통일할 것을 제안했다.','공통 데이터 담당이 분석 기준까지 정리하도록 역할 재편'],
  ['9. 2','계속 바뀌는 공통 데이터 구조','입력 경로만 교체하면 재결합과 품질 검사가 실행되는 스크립트를 작성했다.','데이터가 바뀌어도 분석 지속'],
  ['9. 4','월 누계를 합산해 과대 계산된 지표','관측한 달의 달력일수로 나눈 일평균 기준으로 수정했다.','관측 기간이 다른 정류장의 비교 가능'],
  ['9. 7 – 9','서로 다른 주간과 심야의 분석 방법','한 방법을 강제하지 않고 각 결과를 공통 점검 기준으로 연결하는 절충안을 제안했다.','두 분석을 연결한 발표 통일본 제작']]
 return `${cover}
 <section class="teamhero" id="deck"><div class="inner">
 <div class="introgrid"><div class="teamtext"><small>팀 발표</small>
  <p class="teamlead">팀은 승차 수요와 운행 기록을 비교해 우선 점검할 지역을 찾았다. 주간은 12개월 동안 운행당 승차가 높게 유지된 정류장을, 심야는 <b>여러 기준에서 반복 선정된 353곳</b>을 먼저 점검하도록 제안했다.</p>
  <span class="basis">2025년 서울 버스 · 주간과 심야 중 심야 분석 담당</span>
  <div class="teamlinks">${link(team,'팀 발표자료 51장','solid')}${link(busRepo,'GitHub 저장소')}</div></div>${slides}</div>
 <p class="roleline"><b>담당 범위</b>월 누계의 일평균 보정, 세 가지 점검 기준과 자치구 순위 설계, 민감도 검증, 심야 발표자료와 대본(25~41쪽). 주간 분석과 심야 탐색 분석, N버스 시각화, 최종 코드 통합은 팀원이 담당했다.</p>
 </div></section>

 <section class="night" id="decision"><div class="inner"><div class="nighthead"><small>개인 분석</small><h2>승객이 많은 정류장부터 점검하면 될까?</h2></div>
  <div class="pick" id="nightpick">${busNight.keys.map(k=>'<button>'+k+'</button>').join('')}</div>
  <div class="stopfield" role="img" aria-label="승차 상위 528곳과 운행당 승차 상위 528곳의 관계. 공통 245곳, 각 목록에만 있는 정류장 283곳씩"></div>
  <div class="nightread"><p aria-live="polite"></p><small>여러 기준을 함께 쓴 이유를 발표 이후 다시 확인한 비교다.<br>점 하나가 정류장 한 곳이다. 배치는 실제 위치와 무관하다.<br>2025년 23:00~04:59, 정류장 10,547곳 중 두 목록에 포함된 811곳</small></div></div></section>
 <div class="inner jump">${reader('#question','질문의 전환')}${reader('#criteria','선정 기준')}${reader('#stops','최우선 34곳')}${reader('#stable','민감도 검증')}${reader('#fieldlog','협업')}${reader('#bench','코드와 결과')}${reader('#evidence','개인 분석자료 ↓')}</div>

 <section class="inner question" id="question"><h2>막차를 놓친 승객은 승차 기록에 남지 않는다</h2>
  <div class="turnover"><div class="was"><small>처음의 질문</small><h3>버스 연착이 막차 환승 실패로 이어지는가?</h3><p>공개 데이터는 정류장별·시간대별 월 합계다. 실제 도착 시각과 환승, 대기하다 타지 못한 승객은 관측할 수 없다.</p></div><div class="now"><small>답할 수 있는 질문</small><h3>승차 수요에 비해 운행 기록이 적은 정류장은 어디인가?</h3><p>관측 가능한 승차와 운행 기록으로 질문을 바꾸고, 분석의 역할을 현장에서 먼저 확인할 곳을 좁히는 일로 정했다.</p></div></div></section>

 <section class="inner criteria" id="criteria"><div class="criteriahead"><h2>약점이 다른 세 기준에서 두 번 이상 나온 곳만 남겼다</h2></div>
  <table class="abc"><thead><tr><th scope="col">기준</th><th scope="col">계산</th><th scope="col">강점</th><th scope="col">약점</th><th scope="col">선정</th></tr></thead><tbody>${criteria.map(([k,n,how,n2,good,bad])=>`<tr><th scope="row"><i>${k}</i>${n}</th><td data-h="계산">${how}</td><td data-h="강점">${good}</td><td data-h="약점">${bad}</td><td class="count">${n2}</td></tr>`).join('')}</tbody></table>
  ${c.stage}
  <div class="parts"><div><h3>세 기준은 각각 어떤 역할을 했을까?</h3><p>B와 C가 공통으로 선정한 정류장은 353곳이고, A를 충족한 34곳은 모두 그 안에 있었다. 이번 데이터에서 B와 C는 점검 후보의 범위를 정했고, A는 그중 9.6%를 먼저 확인하도록 순서를 구분했다.</p><p>후보의 수는 기준값에 따라 크게 달라진다. 353곳은 5%를 기준으로 정한 결과이며, 먼저 확인할 34곳은 기준을 좁혀도 바뀌지 않았다.</p></div>
   <div><div class="pick" id="cutpick">${busCuts.map(x=>'<button>'+x.key+'</button>').join('')}</div><div class="partbar" role="img"></div>
   <p class="partread" aria-live="polite"></p>
   <p class="partnote">기준값을 바꾼 비교는 프로젝트 이후 실제 데이터로 계산한 추가 검증이다. A의 조건은 고정하고 B와 C의 범위만 바꾸었다. 막대는 B나 C가 선정한 정류장 안에서의 비율이다. <a href="${blob}src/threshold_sweep.py" target="_blank" rel="noopener">계산 코드 ↗</a></p></div></div>
  <p class="aside">세 기준은 같은 승차·운행 데이터를 사용하므로 서로 독립적인 검증이 아니며, 25%와 5%는 탐색을 위해 정한 기준값이다.</p></section>

 <section class="stops" id="stops"><div class="inner"><div class="stopshead"><div><h2>먼저 확인할 34곳</h2></div><p>증편 대상이 아니라 실제 배차 간격과 막차 시각을 확인할 순서다. 운행 기록이 적을수록 운행당 승차는 작은 변화에도 크게 달라진다.</p></div>
  <div class="pick" id="stoppick"><button>운행당 승차가 많은 순</button><button>승차가 많은 순</button><button>운행이 적은 순</button></div>
  <div class="stoptable"><table><thead><tr><th scope="col">정류장</th><th scope="col">일평균 승차</th><th scope="col">일평균 운행</th><th scope="col">운행당 승차</th></tr></thead><tbody></tbody></table></div>
  <div class="stopfoot"><button id="morestops" aria-expanded="false">34곳 모두 보기 ＋</button><small>신도림역은 6개월분, 나머지는 12개월분 기록. 이름이 같은 정류장은 번호로 위치와 방향을 구분한다.</small></div></div></section>

 <section class="inner stable" id="stable"><div class="stablehead"><h2>조건을 바꾸어도 결론이 유지되는지 확인했다</h2></div>
  <div class="stablegrid"><div class="months"><h3>운행 기록이 유난히 적은 두 달을 빼고 다시 선정했다</h3>
   <div class="monthbars" role="img" aria-label="월별 심야 운행 합계의 중앙값 대비 비율. 1월 66.6%, 12월 56.0%로 80% 기준에 미치지 못한다"><i class="limit"></i>${busMonths.map((v,m)=>`<div class="${v<80?'low':''}" title="${m+1}월 ${v.toFixed(1)}%"><em>${v<80?v.toFixed(1)+'%':''}</em><b style="height:${v/1.1}%"></b><span>${m+1}${m===0||m===11?'월':''}</span></div>`).join('')}</div><small>월별 심야 운행 합계, 연중 중앙값을 100%로 환산. 점선은 80%</small>
   <p>실제 감편인지 수집 누락인지 구분할 수 없어, 두 달을 제거하지 않고 포함한 결과와 제외한 결과를 함께 제시했다. 두 달을 빼고 다시 선정한 350곳 중 <b>346곳이 기존 후보와 같다.</b></p></div>
  <div class="matrix"><h3>여덟 가지 조건에서 자치구 순위를 비교했다</h3><div class="scroll" tabindex="0"><table><thead><tr><th scope="col">자치구</th><th scope="col">5위 안</th>${busTests.map(t=>'<th scope="col">'+t.replace(/ (?=\S+$)/,'<br>')+'</th>').join('')}</tr></thead><tbody>${busRanks.map(([gu,...r])=>{const n=r.filter(Boolean).length;return '<tr class="'+(n===8?'always':'')+'"><th scope="row">'+gu+'</th><td class="sum">'+n+'/8</td>'+r.map(v=>'<td class="'+(v?'in':'')+'">'+(v||'<span aria-label="5위 밖">·</span>')+'</td>').join('')+'</tr>'}).join('')}</tbody></table></div><small>숫자는 각 조건에서의 순위, 점은 5위 밖. ‘비율’은 후보 정류장 비율의 가중치(기본 30%)</small>
   <p>후보 비율, 점수, 승차량, 월별 변동성을 종합한 순위에서 <b>강북구, 관악구, 마포구</b>는 여덟 조건 모두 5위 안에 남았다.</p></div></div>
  <dl class="handled"><div><dt>완전 중복 11,461행</dt><dd>월 전체를 기준으로 판정해 제거</dd></div><div><dt>승차는 있으나 운행이 0인 2,869행</dt><dd>수요 현황에는 유지하고 비율 계산에서만 제외</dd></div><div><dt>정류장마다 다른 관측 기간</dt><dd>승차와 운행에 같은 달력일수를 적용해 일평균 산출</dd></div></dl></section>

 <section class="fieldlog" id="fieldlog"><div class="inner"><div><h2>의견이 갈릴 때 기준과 초안을 먼저 제시했다</h2></div>
  <ol>${log.map(([day,q,t,r])=>'<li class="entry"><time>'+day+'</time><div><h3>'+q+'</h3><p>'+t+'</p><b>'+r+'</b></div></li>').join('')}</ol></div></section>

 ${bench('353곳을 선정하고 검증한 코드','프로젝트 기간의 원본 심야 노트북에서 담당한 부분을 발췌했으며, 결과는 서울 공공데이터로 실행한 실제 출력이다.',link(blob+'original/%EC%8B%AC%EC%95%BC%20%EC%B5%9C%EC%A2%85%20%EB%B6%84%EC%84%9D.ipynb','원본 심야 노트북')+link(busRepo+'tree/main/original','원본 코드 18개')+link(blob+'src/analysis.py','재현 코드'))}

 <section class="paperblock" id="evidence"><div class="inner"><a class="pdfview" href="${personal}#page=9" target="_blank" rel="noopener"><img alt="개인 분석자료 9장. 의심 월을 제외한 뒤에도 후보 346곳이 유지된다"></a><div><span class="sectionTitle">개인 분석자료　11장</span><h2>발표 이후 결론을 다시 계산했다</h2>
 <ul class="added"><li><b>단일 지표의 한계</b>승차 상위와 운행당 승차 상위를 대조해 여러 지표를 함께 써야 하는 근거를 보강했다.</li><li><b>원본 결과의 재현</b>별도 코드로 후보를 다시 계산해 정류장 ID 353개와 25개 자치구 순위가 원본과 일치함을 확인했다.</li><li><b>집계 범위의 구분</b>24시간 전체와 심야 6시간의 품질 수치를 나누어 발표와 다른 이유를 밝혔다.</li></ul>
 ${link(personal,'개인 분석자료 보기','openpdf')}<span class="save">${download(personal,'seoul-night-bus-semin.pdf','PDF 저장')}</span><div class="links">${link(blob+'docs/methodology.md','분석 방법')}${link(blob+'deliverables/analysis-report.pdf','분석 보고서')}${link(busRepo,'저장소')}</div></div></div></section>
 <div class="inner"><aside class="caution endnote"><b>데이터와 해석 범위</b><p>차내 혼잡도와 승객의 이동 행동을 관측하지 못한 점이 가장 큰 한계다. 353곳은 혼잡 정류장이 아닌 점검 후보이며, 실제 배차 이력과의 대조와 정책 효과의 측정은 후속 과제다.<br>출처: 서울 열린데이터광장 정류장별 시간대 승하차, 자치구 생활인구(서울특별시·KT, 서울시 통신데이터)</p></aside></div>
 ${onward}`
}

function transitBind(motion,d){
 const field=$('.stopfield'),groups=[...Array(283).fill(0),...Array(245).fill(1),...Array(283).fill(2)]
 let seed=7;for(let i=groups.length-1;i>0;i--){seed=seed*16807%2147483647;const j=seed%(i+1);[groups[i],groups[j]]=[groups[j],groups[i]]}
 field.innerHTML=groups.map(g=>'<i data-g="'+g+'"></i>').join('')
 const picks=[...$('#nightpick').children],dots=[...field.children]
 const light=(k,first)=>{
  picks.forEach((b,j)=>b.setAttribute('aria-pressed',j===k))
  dots.forEach((el,j)=>{const g=groups[j],on=busNight.on[k].includes(g),was=el.classList.contains('lit');el.className=on?'lit'+(g===1?' both':''):'';if(on&&!was&&!first)motion(el,[{opacity:.15,transform:'scale(.4)'},{opacity:1,transform:'none'}],380,j%29*14)})
  $('.nightread p').textContent=busNight.reads[k]
 }
 picks.forEach((b,k)=>b.onclick=()=>light(k));light(0,true)
 const cuts=[...$('#cutpick').children],bar=$('.partbar'),parts=[['B만',''],['B와 C만','in'],['A까지 모두','top'],['C만','']]
 const cut=k=>{
  const {n,read}=busCuts[k]
  cuts.forEach((b,j)=>b.setAttribute('aria-pressed',j===k))
  if(!bar.children.length)bar.innerHTML=parts.map(([t,c])=>'<i class="'+c+'"><b></b><span>'+t+'</span></i>').join('')
  ;[...bar.children].forEach((el,j)=>{el.style.flexGrow=n[j];el.firstChild.textContent=n[j]})
  bar.setAttribute('aria-label',parts.map(([t],j)=>t+' '+n[j]+'곳').join(', '));$('.partread').textContent=read
 }
 cuts.forEach((b,k)=>b.onclick=()=>cut(k));cut(1)
 const sorts=[...$('#stoppick').children],body=$('.stoptable tbody'),more=$('#morestops'),col=[5,3,4]
 let mode=0,open=false
 const max=[3,4,5].map(i=>Math.max(...d.stops.map(s=>s[i])))
 const list=()=>{
  sorts.forEach((b,j)=>b.setAttribute('aria-pressed',j===mode))
  const rows=[...d.stops].sort((x,y)=>mode===2?x[4]-y[4]:y[col[mode]]-x[col[mode]]).slice(0,open?34:10)
  body.innerHTML=rows.map(s=>'<tr><th scope="row"><b>'+s[1].replace('.',' · ')+'</b><span>'+s[0]+' · '+s[2]+'</span></th>'+[3,4,5].map((i,j)=>'<td class="'+(i===col[mode]?'sorted':'')+'"><em>'+s[i].toFixed(1)+'</em><i><b style="width:'+s[i]/max[j]*100+'%"></b></i></td>').join('')+'</tr>').join('')
  article.querySelectorAll('.stoptable thead th').forEach((h,j)=>{if(j)h.setAttribute('aria-sort',j+2===col[mode]?(mode===2?'ascending':'descending'):'none')})
  ;[...body.rows].forEach((r,j)=>motion(r,[{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'none'}],320,Math.min(j,10)*24))
 }
 sorts.forEach((b,k)=>b.onclick=()=>{mode=k;list()})
 more.onclick=()=>{open=!open;more.setAttribute('aria-expanded',open);more.textContent=open?'상위 10곳만 보기 −':'34곳 모두 보기 ＋';list();if(!open)$('#stops').scrollIntoView({behavior:'instant'})}
 list()
}
