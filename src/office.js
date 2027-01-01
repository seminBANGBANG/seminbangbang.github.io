// 공유오피스 상세 화면. 수치는 공개 저장소 Shared-Office-Analytics의 README와 notebooks 기준.
const officeRepo='https://github.com/seminBANGBANG/Shared-Office-Analytics/'
const officeTypes=[['반복 단시간',170],['반복 장시간',653],['단회 단시간',464],['단회 장시간',809]]

// 이용 단위 설명용 가상 사례
const officeSession={chart:'같은 하루, 같은 총 이용 시간',keys:['방문일 기준','이용 세션 기준'],
 reads:['두 고객 모두 하루 90분 이용으로 기록된다. 날짜로만 집계하면 이용 방식의 차이가 사라진다.','한 번에 90분 머문 고객과 30분씩 세 번 방문한 고객이 구분된다.'],
 source:'이용 단위 설명용 가상 사례 · 실제 고객 기록 제외'}
function officeDay(k){
 let s=''
 const a='#2356ba'
 if(k)for(let j=0;j<5;j++){let x=86+j*100;s+=path('M'+x+' 36V186','#becfed')+txt(x,216,(9+j*2)+'시',16,'#4c618a','middle')}
 for(let j=0;j<2;j++){
  let y=78+j*80
  s+=txt(2,y+5,'고객 '+(j?'B':'A'),18)+path('M86 '+y+'h400','#c3d1eb',2)
 if(!k){s+='<rect x="86" y="'+(y-21)+'" width="400" height="42" fill="#c1d5fd"/>'+txt(286,y+6,'방문 1일   ·   총 90분',18,'#143571','middle')}
 else{for(let x of j?[86,273.5,461]:[86])s+=path('M'+x+' '+y+'h'+(j?25:75),a,28);s+=txt(486,y-25,j?'30분씩 세 번':'90분 한 번',18,a,'end')}
}
 if(!k)s+=txt(286,214,'하루 합계 · 방문 시각은 알 수 없음',16,'#4c618a','middle')
 return '<svg viewBox="0 0 502 240" role="img" aria-label="'+officeSession.reads[k]+'">'+s+'</svg>'
}

const officeModel={
 keys:['K-means 3군집','조건부 GMM','유형별 결제 기록'],
 title:['반복 단시간 고객이 세 군집으로 나뉜다','반복 단시간 고객이 하나의 유형으로 남는다','반복 단시간 유형의 결제 기록 비율이 가장 높다'],
 reads:['다른 세 유형은 각각 한 군집에 93% 이상 모였지만, 반복 단시간 고객은 가장 많이 모인 군집에도 60.6%(170건 중 103건)만 배정됐다. 이 구분으로는 이들에게 별도의 안내를 설계하기 어렵다.',
  '이용 횟수로 먼저 분기한 뒤 각 집단을 두 유형으로 나눈다. 비교 대상 2,096건의 8.1%인 170건이 단일 유형으로 구분된다.',
  '반복 단시간 유형은 58.2%로, 같은 반복 이용인 장시간 유형(44.1%)보다 높다. 결제 시점이 없어 연관성으로만 해석하며, 군집의 입력 변수로는 사용하지 않았다.']
}

function officeChart(k){
 const hot='#1748ab',rest='#afc3ec',ink='#102958',sub='#4c618a',W=560
 const rect=(x,y,w,c,tip)=>'<rect x="'+x+'" y="'+y+'" width="'+Math.max(w,1.5)+'" height="24" rx="2" fill="'+c+'"><title>'+tip+'</title></rect>'
 let s=''
 if(k===0){
  const scale=390/785
  ;[['군집 1','반복 장시간 중심',62,644],['군집 2','단회 장시간 중심',5,780],['군집 3','단회 단시간 중심',103,502]].forEach(([n,d,hit,other],j)=>{
   const y=20+j*76,a=hit*scale
   s+=txt(0,y+11,n,17,ink)+txt(0,y+31,d,14,sub)
   s+=rect(134,y,a,hot,n+' · 반복 단시간 '+hit+'건')+rect(134+a+2,y,other*scale-2,rest,n+' · 다른 유형 '+other+'건')
   s+=txt(134,y+46,'반복 단시간 '+hit+'건',15,ink)
  })
 }else if(k===1){
  const scale=350/809
  officeTypes.forEach(([n,v],j)=>{const y=14+j*56
   s+=txt(0,y+18,n,17,ink)+rect(134,y,v*scale,j?rest:hot,n+' '+v+'건')+txt(134+v*scale+10,y+18,v+'건',17,ink)})
 }else{
  const px=v=>134+v*5
  for(const v of [0,20,40,60])s+=path('M'+px(v)+' 4V216','#cdd9ef')+txt(px(v),235,v+'%',14,sub,'middle')
  ;[[58.2,50.7,65.4],[44.1,40.3,47.9],[39.4,35.1,44],[36.8,33.6,40.2]].forEach(([v,lo,hi],j)=>{const y=14+j*52,n=officeTypes[j][0],m=y+12
   s+=txt(0,y+18,n,17,ink)+rect(134,y,v*5,j?rest:hot,n+' '+v+'% (95% 신뢰구간 '+lo+'~'+hi+'%)')
   s+=path('M'+px(lo)+' '+m+'H'+px(hi)+'M'+px(lo)+' '+(m-5)+'v10M'+px(hi)+' '+(m-5)+'v10','#0b1c3d',1.5)+txt(px(hi)+9,y+18,v+'%',17,ink)})
 }
 return '<svg viewBox="0 0 '+W+' 242" role="img" aria-label="'+officeModel.reads[k]+'">'+s+'</svg>'
}

function officeOverlap(){
 const ink='#102958',sub='#4c618a',u=528/388
 let s='',x=0
 ;[['규칙만',99,62,'#5b83d6'],['둘 다',190,126,'#1748ab'],['모델만',99,55,'#5b83d6']].forEach(([n,all,hit,c])=>{
  const w=all*u-3
  s+='<rect x="'+x+'" y="82" width="'+w+'" height="64" rx="2" fill="#cfdcf5"><title>'+n+' 선별 '+all+'명</title></rect>'
  s+='<rect x="'+x+'" y="82" width="'+w*hit/all+'" height="64" rx="2" fill="'+c+'"><title>'+n+' 선별 중 다음 날 미방문 '+hit+'명</title></rect>'
  s+=txt(x+10,109,n,16,'#fff')+txt(x+10,133,hit+'명',19,'#fff')
  x+=all*u
 })
 const a=99*u,b=289*u-3,end=388*u-3
 s+=path('M0 70V60H'+b+'V70',sub,1.3)+txt(0,24,'규칙 289명 선별',16,sub)+txt(0,48,'미방문 188명',19,ink)
 s+=path('M'+a+' 158V168H'+end+'V158',sub,1.3)+txt(end,192,'로지스틱 회귀 289명 선별',16,sub,'end')+txt(end,216,'미방문 181명',19,ink,'end')
 return '<svg viewBox="0 0 528 224" role="img" aria-label="2023년에 각각 289명을 선별했을 때 다음 날 미방문 고객은 규칙 188명, 로지스틱 회귀 181명이다. 규칙만 62명, 둘 다 126명, 모델만 55명을 포착했다.">'+s+'</svg>'
}

function officePage(c){
 const {d,link,download,reader,slides,bench,personal,team,cover,onward}=c
 const chartblock='<div class="figure"><h3>'+officeSession.chart+'</h3><div class="choice">'+officeSession.keys.map(k=>'<button>'+k+'</button>').join('')+'</div><div class="plot"></div><div class="read" aria-live="polite"></div><small>'+officeSession.source+'</small></div>'
 const blob=officeRepo+'blob/main/'
 const row=cells=>'<div class="ledgerRow">'+cells.map(v=>'<div>'+v+'</div>').join('')+'</div>'
 return `${cover}
 <section class="teamhero" id="deck"><div class="inner">
 <div class="introgrid"><div class="teamtext"><small>팀 발표</small>
  <p class="teamlead">체험 방문율은 57.3%에서 69.3%로 올랐으나 결제율은 42.4%에서 31.8%로 떨어졌다. 팀은 관리 지표를 다음 날 방문으로 바꾸고, <b>첫날 저녁과 체험 종료에 서로 다른 안내를 제공하는 운영안</b>을 제안했다.</p>
  <span class="basis">2021년과 2023년의 5~12월 비교 · 5인 팀 프로젝트</span>
  <div class="teamlinks">${link(team,'팀 발표자료 35장','solid')}${link(officeRepo,'GitHub 저장소')}</div></div>
 ${slides}</div>
 <div class="teamend"><div><small>팀의 결론</small><p>첫날 저녁에는 다음 날 방문하지 않을 위험이 높은 고객을 선별하고, 체험이 끝나면 이용 유형에 따라 결제 안내를 달리한다. 선별은 규칙으로 시작하고 모델로 대상을 넓힌다.</p></div><div><small>담당 범위</small><p>데이터 품질 진단과 통합, 행동 변수와 군집 모델 설계, 동일 인원 조건의 규칙·모델 비교, A/B 테스트 설계</p></div></div>
 </div></section>
 <section class="opener" id="decision"><div class="inner"><div class="introgrid"><div class="decisionText"><small>개인 분석</small><h2>같은 날 세 번 들른 사람과<br>한 번 머문 사람은 같을까?</h2><p>방문일로 집계하면 두 고객은 모두 ‘하루 90분’으로 기록된다. 이용 방식에 맞는 안내를 설계하기 위해 팀이 함께 만든 세션 기준(퇴실 후 공백 3시간 이상이면 별도의 이용)을 바탕으로 행동 변수를 설계했다.</p></div>${chartblock}</div></div></section>
 <div class="inner jump">${reader('#model','모델 선택')}${reader('#policy','운영 방식 비교')}${reader('#quality','데이터 품질')}${reader('#team','협업')}${reader('#bench','코드와 결과')}${reader('#evidence','개인 분석자료 ↓')}</div>

 <section class="stageblock"><div class="inner"><h2>체험 신청 2,096건을 네 유형으로 나누는 과정</h2>${c.stage}</div></section>
 <section class="inner modelpick" id="model"><div class="modeltext"><h2>점수보다 세분화의 목적을 기준으로 모델을 선택했다</h2>
  <p>세분화의 목적은 이용 방식이 다른 고객에게 서로 다른 안내를 제공하는 것이다. 분리도는 <span style="white-space:nowrap">K-means가</span> 더 높았지만, 짧게 여러 번 이용하는 고객을 하나의 유형으로 구분하는 모델은 조건부 GMM이었다. 짧은 이용의 경계를 미리 정하지 않고 데이터에서 찾기 위해 이 모델을 선택했다. 팀은 이 제안을 최종 모델로 채택했다.</p>
  <p>총 이용 시간은 평균 이용 시간과 겹쳐(반복 고객의 순위 상관 0.92) 제외했다. 한 번만 이용한 고객에게는 이용 간 변동폭이 정의되지 않으므로, 이용 횟수로 먼저 나눈 뒤 단회 고객은 평균 이용 시간만, 반복 고객은 변동폭까지 사용했다. 결제 기록은 학습에 쓰지 않고, 완성된 유형을 비교하는 데만 사용했다.</p>
  <table class="candidates"><caption>2021년 학습, 2022년 검증 기준 후보 비교</caption><thead><tr><th scope="col">후보</th><th scope="col">분리도</th><th scope="col">재표집 최저 일치도</th></tr></thead><tbody>
  <tr><th scope="row">K-means 3군집</th><td>0.471</td><td>0.968</td></tr><tr><th scope="row">K-means 5군집</th><td>0.478</td><td>0.521</td></tr><tr class="chosen"><th scope="row">조건부 GMM <em>채택</em></th><td>0.453</td><td>0.959</td></tr></tbody></table>
  <p class="guides"><b>유형별 안내 가설</b>팀 발표에서는 반복 단시간에 시간제 이용권, 반복 장시간에 정기 이용, 단회 단시간에 불편 확인, 단회 장시간에 추가 수요 확인과 결제 혜택을 연결했다.</p></div>
  <div class="board" id="modelboard"><h3></h3><div class="pick">${officeModel.keys.map(k=>'<button>'+k+'</button>').join('')}</div><div class="boardplot"></div><p class="boardread" aria-live="polite"></p><small>2022년 신청 2,096건 · 진한 색은 반복 단시간 고객 · 유형은 조건부 GMM의 구분이며 정답 라벨이 아니다</small></div></section>

 <section class="later"><div class="inner"><div><h3>이용 유형을 구분하면 이후 방문도 더 잘 설명할 수 있을까?</h3>
  <p>모델을 정한 뒤 프로젝트 기간에 이어서 확인했다. 군집에 사용하지 않은, 체험이 끝난 다음 날의 방문 기록으로 두 세분화 방식의 설명력을 비교했다. 두 해 모두 예측 오차의 차이가 작았고 신뢰구간이 0을 포함했다. 조건부 GMM을 채택한 이유는 예측력이 아니라, 짧은 이용의 경계를 데이터에서 찾아 안내를 나누는 데 있다.</p></div>
  <div><table class="candidates"><caption>예측 오차(Brier 점수) · 예측 확률과 실제 결과의 평균 제곱 오차, 낮을수록 좋다</caption><thead><tr><th scope="col">평가 연도</th><th scope="col">K-means</th><th scope="col">조건부 GMM</th><th scope="col">차이의 95% 신뢰구간</th></tr></thead><tbody>
  <tr><th scope="row">2022년 <em>2,085건</em></th><td>0.1977</td><td>0.1969</td><td>-0.00004~0.0018</td></tr><tr><th scope="row">2023년 <em>2,217건</em></th><td>0.2015</td><td>0.2015</td><td>-0.0009~0.0009</td></tr></tbody></table>
  <small>2021년 자료로 학습했고 2023년은 탐색적 비교다. <span style="white-space:nowrap">K-means는</span> 이용 횟수와 평균 이용 시간을 쓴 별도 사양으로 위의 3군집과 다르다. 방문 요약 기록이므로 실제 재이용, 결제, 안내 효과를 뜻하지 않는다.</small></div></div>
  <div class="inner"><div><h3>단순한 시간 규칙으로도 고객을 나눌 수 있을까?</h3>
  <p>프로젝트 이후의 추가 검증에서 2021년 평균 이용 시간의 중앙값(단회 3.24시간, 반복 4.31시간)으로 나눈 규칙과 비교했다. 안정성과 예측 오차에서 조건부 GMM이 더 낫다는 근거는 나오지 않았다.</p>
  <p>두 방법은 경계의 위치가 달랐다. 배정이 다른 408건은 모두 규칙이 단시간, 모델이 장시간으로 분류한 신청이다. 모델이 찾은 경계는 단회 2.26시간, 반복 2.40시간의 기준만으로도 거의 재현되므로, 운영에서는 설명하기 쉬운 시간 기준으로 바꾸는 방안도 검토할 수 있다.</p></div>
  <div><table class="candidates"><caption>2022년 신청 2,096건 비교</caption><thead><tr><th scope="col">비교 항목</th><th scope="col">중앙값 규칙</th><th scope="col">조건부 GMM</th></tr></thead><tbody>
  <tr><th scope="row">반복 단시간 고객</th><td>407건</td><td>170건</td></tr><tr><th scope="row">그중 결제 기록 비율</th><td>55.0%</td><td>58.2%</td></tr><tr><th scope="row">반복 고객의 재표집 평균 일치도</th><td>0.972</td><td>0.966</td></tr><tr><th scope="row">이후 방문 예측 오차</th><td>0.1962</td><td>0.1969</td></tr></tbody></table>
  <small>예측 오차는 2,085건으로 계산했으며 차이의 95% 신뢰구간은 -0.0019~0.0005로 0을 포함한다. 2.26시간과 2.40시간은 모델의 결과에 맞춰 찾은 값이므로 독립적인 규칙의 성능이 아니다. 이 기준과 모델의 배정은 2,096건 중 16건만 달랐다. <a href="${blob}src/segment_baseline.py" target="_blank" rel="noopener">비교 코드 ↗</a></small></div></div></section>

 <section class="policy" id="policy"><div class="inner"><div class="policyhead"><h2>단순한 규칙과 예측 모델을 같은 인원으로 비교했다</h2></div>
  <div class="policygrid"><div class="overlap">${officeOverlap()}<small>2023년 첫 방문 고객 1,907명 중 일별 동일 인원 선별 · 선별 인원은 규칙만 99명, 둘 다 190명, 모델만 99명이며 막대 안 숫자는 그중 미방문 고객</small></div>
  <div class="policytext"><h3>전체 선별 성과에는 뚜렷한 우위가 없었다</h3><p>같은 날 같은 인원을 골라 각각 289명을 선별했다. 그중 미방문 고객은 규칙이 188명, 모델이 181명이며, 선별 100명당 차이의 95% 신뢰구간은 -6.8~1.9명으로 0을 포함한다.</p><h3>두 방법은 서로 다른 고객을 포착했다</h3><p>126명은 양쪽이 모두 찾았고, 62명은 규칙만, 55명은 모델만 찾았다. 팀 발표는 규칙으로 시작해 모델로 대상을 넓히는 혼합 운영을 제안했다. 개인 분석에서는 설명하기 쉬운 규칙을 기본으로 두고, 모델로 추가 선별하는 효용은 따로 검증해야 한다고 판단했다.</p><h3>안내의 효과는 아직 확인되지 않았다</h3><p>미방문을 잘 예측하는 것과 안내가 방문을 늘리는 것, 결제로 이어지는 것은 서로 다른 문제다. 방문율 5%p 차이를 검정력 80%로 확인하는 기간은 규칙 대상만으로 10.2년, 첫 방문 고객 전체로는 1.6년으로 계산됐다. 설계상의 계산이며 실제 발송과 실험은 수행하지 않았다.</p></div></div></div></section>

 <section class="inner quality" id="quality"><div><h2>제거하기 전에 기록이 다른 이유를 확인했다</h2><p>신청, 방문, 출입, 결제 기록은 집계 단위와 시각 기준이 서로 달랐다. 원본은 보존하고, 판단 근거가 확인된 항목만 보정했다.</p></div>
  <div class="checks">
  <div class="check"><h3>출입 시각의 9시간 차이</h3><p class="shift"><span>신청일 이전 출입</span><b>164건</b><i>→</i><b>0건</b></p><p>9시간을 더하면 최초 입실의 89.3%가 방문 요약과 1초 이내로 일치한다. 두 근거가 같은 방향이므로 보정 열을 추가했다.</p></div>
  <div class="check"><h3>결합할 때 늘어나는 행</h3><p class="shift"><span>신청 9,631건을 직접 결합</span><b>142,197행</b></p><p>방문이 잦은 고객이 반복 집계되는 문제다. 신청 회차와 체험일로 먼저 집계해 38,524행의 공통 테이블로 통합했다.</p></div>
  <div class="check"><h3>비어 있는 입퇴실 시각</h3><p class="shift"><span>2021년 방문 기록</span><b>555건</b></p><p>체류시간이 남아 있어 제거하면 이용 사실이 사라진다. 결측으로 유지하고 시각이 필요한 계산에서만 제외했다.</p></div>
  </div></section>

 <section class="inner teamwork" id="team"><h2>서로 다른 기준을 하나의 의사결정으로 연결했다</h2>
  <div class="ledger">${row(['문제 상황','판단과 실행','결과']).replace('ledgerRow','ledgerRow ledgerHead')}
  ${row(['<h3>전처리 기준이 합의되지 않은 상태</h3>','데이터로 확정할 항목과 팀이 합의할 항목을 구분해 논의 목록을 작성했다. 방문 정의에 따라 고객 511명이 달라진다는 점을 수치로 제시했다.','공통 통합 데이터와 명세를 구축해 팀 분석의 입력을 통일'])}
  ${row(['<h3>두 팀원의 서로 다른 세션 복원 방식</h3>','같은 지표로 두 방식을 비교하고 장점을 결합한 기준을 제안했다.','세션 V2 확정, 출입 이벤트 활용률 93.5% → 94.1%'])}
  ${row(['<h3>별도의 결과로 남은 군집과 예측</h3>','첫날 저녁은 미방문 위험, 체험 종료는 이용 유형으로 역할을 나누었다.','두 시점 운영안의 근거와 통합 노트북 작성'])}
  ${row(['<h3>발표 흐름에 대한 강사의 지적</h3>','문제, 근거, 운영안의 순서로 재구성한 수정안을 작성해 팀에 공유했다.','팀 논의를 거쳐 최종 발표자료에 반영'])}
  </div>
  <p class="credit">세션 V2 구축과 운영안 구성은 공동 작업이다. 팀 발표의 다음 날 방문 예측 모델(그래디언트 부스팅)과 결제 기록 탐색은 팀원이 담당했다.</p></section>

 ${bench('판단의 근거가 된 코드','정리본 노트북 5개에서 판단이 바뀐 지점을 발췌했다. 프로젝트 기간에 작성한 원본 노트북 36개는 GitHub에서 확인할 수 있다.',link(officeRepo+'tree/main/notebooks','정리본 노트북')+link(officeRepo+'tree/main/original','원본 노트북 36개')+link(blob+'src/policy.py','선별 함수'))}

 <section class="paperblock" id="evidence"><div class="inner"><a class="pdfview" href="${personal}#page=15" target="_blank" rel="noopener"><img alt="개인 분석자료 15장. 실험 대상을 첫 방문 고객 전체로 넓히면 계산상 검증 기간이 10.2년에서 1.6년으로 줄어든다"></a><div><span class="sectionTitle">개인 분석자료　16장</span><h2>팀 발표에서 다루지 못한 근거를 보완했다</h2>
 <ul class="added"><li><b>품질 진단 재구성</b>시각 보정부터 결합까지의 판단을 발표 이후 독립된 노트북으로 정리하고 재실행했다.</li><li><b>선택 연도와 평가 연도의 분리</b>프로젝트 기간의 분석으로 팀 발표 부록에 실었다. 2022년에 나타난 모델의 우위(231명 대 218명)는 2023년에 재현되지 않았다.</li><li><b>실험 기간 재산정</b>대상을 넓힐 때 줄어드는 검증 기간을 발표 이후 계산했다.</li></ul>
 ${link(personal,'개인 분석자료 보기','openpdf')}<span class="save">${download(personal,'shared-office-semin.pdf','PDF 저장')}</span><div class="links">${link(blob+'docs/case.md','상세 사례')}${link(officeRepo,'저장소')}</div></div></div></section>
 <div class="inner"><aside class="caution officeLimit"><b>데이터와 해석 범위</b><p>코드잇 부트캠프에서 계약에 따라 제공받은 실제 기업의 마스킹 데이터다. 기업의 전체 데이터가 아닐 수 있으므로 수치를 실제 규모나 성과로 해석하지 않는다. 결제 시점과 금액이 없어 매출 효과는 산정할 수 없고, 2023년은 프로젝트 중 이미 탐색한 기간이므로 독립적인 검증이 아니다.</p></aside></div>
 ${onward}`
}

function officeBind(motion,d,rise){
 const board=$('#modelboard'),tabs=[...board.querySelectorAll('.pick button')]
 const pick=k=>{
  tabs.forEach((b,j)=>b.setAttribute('aria-pressed',j===k))
  board.querySelector('h3').textContent=officeModel.title[k]
  board.querySelector('.boardplot').innerHTML=officeChart(k)
  board.querySelector('.boardread').textContent=officeModel.reads[k]
  board.querySelectorAll('rect').forEach((el,j)=>{el.style.transformBox='fill-box';el.style.transformOrigin='left center';motion(el,[{transform:'scaleX(0)'},{transform:'scaleX(1)'}],560,j*45)})
 }
 tabs.forEach((b,k)=>b.onclick=()=>pick(k));pick(0)
 const units=[...article.querySelectorAll('.choice button')]
 const draw=()=>{
  $('.plot').querySelectorAll('path,rect').forEach((el,j)=>{if(el.tagName==='path'&&+el.getAttribute('stroke-width')<3)return;el.style.transformBox='fill-box';el.style.transformOrigin='left center';motion(el,[{transform:'scaleX(0)'},{transform:'scaleX(1)'}],650,j*40)})
  $('.plot').querySelectorAll('text').forEach(el=>motion(el,[{opacity:0},{opacity:1}],420,110));rise($('.read'))
 }
 const choose=k=>{units.forEach((b,j)=>b.setAttribute('aria-pressed',j===k));$('.plot').innerHTML=officeDay(k);$('.read').textContent=officeSession.reads[k];draw()}
 units.forEach((b,k)=>b.onclick=()=>choose(k));choose(1)
 return draw
}
