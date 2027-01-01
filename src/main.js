const $=s=>document.querySelector(s),clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>clamp(x)**2*(3-2*clamp(x)),mix=(a,b,p)=>a+(b-a)*p
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
const siteTitle=document.title
let paused=reduce,t=0,progress=0,goal=0,prev=0,mx=0,my=0,tx=0,ty=0,visible=true
document.querySelectorAll('.word').forEach(w=>w.innerHTML=[...w.textContent].map(ch=>'<span>'+ch+'</span>').join(''))
const letters=[...document.querySelectorAll('.word span')],words=[...document.querySelectorAll('.word')],c=$('canvas'),g=c.getContext('2d'),track=$('.track')
let W,H,Q=1
// 기기가 느리면 1: 점을 줄이고, 2: 해상도와 초당 횟수도 줄인다.
let level=(navigator.hardwareConcurrency||4)<=2?1:0,slow=0,running=false
function size(){if(hero.hidden)return;const r=c.getBoundingClientRect(),q=level>1?1:Math.min(devicePixelRatio,2);W=r.width;H=r.height;Q=q;c.width=W*q;c.height=H*q;g.setTransform(q,0,0,q,0,0);scrollUpdate();paint();wake()}
function scrollUpdate(){goal=clamp(scrollY/Math.max(1,track.offsetHeight*.8));$('#meter').style.transform='scaleX('+clamp(scrollY/(document.documentElement.scrollHeight-innerHeight))+')'}
let scrolling=false
addEventListener('resize',size);addEventListener('scroll',()=>{if(!scrolling){scrolling=true;requestAnimationFrame(()=>{scrolling=false;scrollUpdate();spy()})}},{passive:true})
c.onpointermove=e=>{tx=e.offsetX/W-.5;ty=e.offsetY/H-.5};c.onpointerleave=()=>tx=ty=0
function stroke(points,color,weight){g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.strokeStyle=color;g.lineWidth=weight;g.stroke()}
// ---------- 첫 화면 그래픽 ----------
// 점으로 된 곡면 하나. 흩어진 점이 모여 형태를 갖추고, 손이 가는 곳의 단면을 잰다.
let proximity=0,hoverGoal=0,intro=reduce?1:0,cols=0,rows=0,middle=0,PX,PY,seed,ripples=[],lastX=0,lastY=0,beat=0
c.addEventListener('pointermove',e=>{
 if(e.pointerType==='touch')return
 hoverGoal=1
 if(Math.hypot(e.offsetX-lastX,e.offsetY-lastY)>110){lastX=e.offsetX;lastY=e.offsetY;ripple(e.offsetX,e.offsetY,.32)}
})
c.addEventListener('pointerleave',()=>{hoverGoal=0});c.addEventListener('pointercancel',()=>{hoverGoal=0})
c.addEventListener('pointerdown',e=>ripple(e.offsetX,e.offsetY,1))
const fit=()=>Math.min(W/700,H/510)
function ripple(x,y,a){const s=fit();ripples.push({x:(x-W/2)/s,y:(y-H/2)/s,a,age:0});if(ripples.length>6)ripples.shift()}
function mesh(){
 const small=W<520||level>0,n=small?88:124,m=small?41:57;if(n===cols)return
 cols=n;rows=m;middle=(m-1)/2;PX=new Float32Array((n+1)*m);PY=new Float32Array((n+1)*m);seed=new Float32Array((n+1)*m*3);next_=new Int32Array((n+1)*m);size_=new Float32Array((n+1)*m)
 for(let i=0;i<seed.length;i+=3){const a=Math.random()*6.283,r=Math.sqrt(Math.random());seed[i]=Math.cos(a)*r*338;seed[i+1]=Math.sin(a)*r*235;seed[i+2]=Math.random()*.35}
}
const tones=Array.from({length:10},(_,i)=>{const k=(i/9)**.8,m=(a,b)=>Math.round(a+(b-a)*k);return m(214,13)|m(218,17)<<8|m(222,24)<<16})
// 점 수천 개를 원 도형으로 그리면 느려서, 픽셀 버퍼에 직접 찍고 한 번에 옮긴다.
function dotLayer(){
 const e=document.createElement('canvas'),x=e.getContext('2d');let image,px,w=0,h=0
 return {
  start(W,H){W=Math.max(1,W|0);H=Math.max(1,H|0);if(W!==w||H!==h){w=e.width=W;h=e.height=H;image=x.createImageData(w,h);px=new Uint32Array(image.data.buffer)}else px.fill(0)},
  // 색은 0xBBGGRR. 가장자리는 덮는 넓이만큼 투명하게 한다.
  dot(cx,cy,r,ink){
   const x0=Math.max(0,Math.floor(cx-r-.5)),x1=Math.min(w-1,Math.ceil(cx+r-.5)),y0=Math.max(0,Math.floor(cy-r-.5)),y1=Math.min(h-1,Math.ceil(cy+r-.5)),out=(r+.5)**2,full=Math.max(0,r-.5)**2
   for(let y=y0;y<=y1;y++){const dy=y+.5-cy;for(let x=x0,i=y*w+x0;x<=x1;x++,i++){
    const dx=x+.5-cx,d=dx*dx+dy*dy;if(d>=out)continue
    if(d<=full){px[i]=ink|0xff000000;continue}
    const a=(r+.5-Math.sqrt(d))*Math.min(1,2*r),old=px[i]
    if(!old){px[i]=ink|(a*255)<<24;continue}
    const oa=(old>>>24)/255*(1-a),na=a+oa,k=a/na,l=1-k
    px[i]=((ink&255)*k+(old&255)*l)|((ink>>8&255)*k+(old>>8&255)*l)<<8|((ink>>16&255)*k+(old>>16&255)*l)<<16|(na*255)<<24
   }}
  },
  onto(g){x.putImageData(image,0,0);g.save();g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.drawImage(e,0,0);g.restore()}
 }
}
const heroDots=dotLayer(),order=new Int32Array(tones.length)
let next_,size_
function paint(){
 if(!W||!H)return
 mesh()
 const p=ease(progress),q=1-p,s=fit(),{sin,cos,abs,exp}=Math,half=311,n=cols,m=rows
 g.clearRect(0,0,W,H);g.save();g.translate(W/2,H/2);g.scale(s,s)
 const ready=ease(intro*5-4)
 g.globalAlpha=ready;g.lineWidth=.9;g.strokeStyle='rgba(32,34,38,'+(.05+.055*p)+')';g.beginPath()
 for(let i=0;i<=8;i++){const x=(-1+i/4)*half;g.moveTo(x,-216);g.lineTo(x,216)}
 for(let i=0;i<=6;i++){const y=-216+72*i;g.moveTo(-half,y);g.lineTo(half,y)}
 g.stroke()
 for(const x of [-half,half])for(const y of [-216,216]){stroke([[x-4.5,y],[x+4.5,y]],'#888e93',1.05);stroke([[x,y-4.5],[x,y+4.5]],'#888e93',1.05)}
 const focus=mix(.53+.277*sin(t*.48+.5),clamp(.5+mx*W/(2*half*s)),proximity)
 const yaw=(mx*.5+.09*sin(t*.23))*q,pitch=my*.34*q,cy=cos(yaw),sy=sin(yaw),cp=cos(pitch),sp=sin(pitch),light=mx*1.7-t*.16
 const scale=s*Q;order.fill(-1)
 for(let k=0;k<=n;k++){
  const u=k/n,x0=half*(2*u-1),h=sin(u*7.4+t*.57)*72+sin(u*15.2-t*.38)*36+sin(29*u+t*.15)*17-90*(u-.5),near=exp(-((u-focus)**2)*(900-500*proximity))
  for(let j=0;j<m;j++){
   const i=k*m+j,v=(j-middle)/middle,depth=1-abs(v),a=6.6*u-1.4+1.55*v+t*.41
   const x=mix(x0+v*66*(1-.66*abs(u-.5)),x0,p);let y=mix(121*sin(a)*cos(2.8*v-t*.235)+42*cos(12*u+3*v+t*.28)+v*105-x0*.112,h+v*31,p),z=(96*cos(a)+v*80)*q,lift=0
   for(const r of ripples){const d=Math.hypot(x-r.x,(y-r.y)*1.2)-r.age*300;if(d<130&&d>-130)lift+=r.a*exp(-d*d/2200)*exp(-r.age*1.5)}
   y-=lift*26;z+=lift*70
   const X=x*cy+z*sy,Z=z*cy-x*sy,Y=y*cp-Z*sp,f=1/(1-Z/1150),e=ease(intro*1.35-seed[3*i+2])
   PX[i]=mix(seed[3*i],X*f,e);PY[i]=mix(seed[3*i+1],Y*f,e)
   const shine=.5+.5*sin(a*1.15+v*.8+light),dark=clamp((.16+.84*depth)*(.5+.5*shine)*(.8+.2*f)+lift*.5+near*.28*ready)*(1-.45*p)
   const r=(.72+1.35*depth)*(.82+.3*shine)*f*f*(1-.66*p)*(1+near*(.35+.4*proximity)+lift*.5)*(n<100?1.3:1),tone=Math.min(9,Math.floor(dark*10))
   size_[i]=r*scale;next_[i]=order[tone];order[tone]=i
  }
 }
 const row=(j,ink,w,alpha)=>{g.globalAlpha=alpha;g.strokeStyle=ink;g.lineWidth=w;g.beginPath();for(let k=0;k<=n;k++)k?g.lineTo(PX[k*m+j],PY[k*m+j]):g.moveTo(PX[j],PY[j]);g.stroke()}
 for(let j=1;j<m;j+=p>.02?2:6)row(j,'#39414a',1,ready*(1-abs(j-middle)/middle*.7)*(.1*q+.2*p))
 const ox=W*Q/2,oy=H*Q/2
 heroDots.start(c.width,c.height)
 for(let tone=0;tone<tones.length;tone++)for(let i=order[tone];i>=0;i=next_[i])heroDots.dot(ox+PX[i]*scale,oy+PY[i]*scale,size_[i],tones[tone])
 heroDots.onto(g);g.globalAlpha=1
 if(ready>.01){
  // 재는 자리: 곡면의 단면과 가운데 줄이 만나는 점
  const at=focus*n,k=Math.min(n-1,Math.floor(at)),b=at-k,cut=j=>[mix(PX[k*m+j],PX[(k+1)*m+j],b),mix(PY[k*m+j],PY[(k+1)*m+j],b)]
  row(middle,'#fafaf8',6,.8*ready);row(middle,'#14181e',2.9,ready)
  g.globalAlpha=ready*(.35+.65*proximity)*q;stroke(Array.from({length:m},(_,j)=>cut(j)),'#14181e',1.5)
  g.globalAlpha=ready
  const [x,y]=cut(middle)
  g.setLineDash([3,5]);stroke([[x,-216],[x,216]],'#262b3366',1.1);g.setLineDash([])
  for(const Y of [-216,216])stroke([[x-4,Y],[x+4,Y]],'#323943',1.35)
  const dot=(r,col)=>{g.beginPath();g.arc(x,y,r,0,6.2832);g.fillStyle=col;g.fill()}
  dot(15.5+1.3*sin(t*1.9)+proximity*4,'#1219231c');dot(8.6,'#fafaf8');dot(6.9,'#14171b')
 }
 g.restore()
}
const active=()=>!hero.hidden&&!bio.open&&!paused&&visible&&!document.hidden
function frame(ms){
 // 보이지 않거나 멈춘 동안에는 아무 일도 하지 않는다. wake가 다시 시작한다.
 if(!active()){running=false;return}
 const gap=ms-prev
 if(gap>(level>1?30:14)){
  const dt=Math.min(.05,Math.max(.001,gap/1000)),blend=1-Math.exp(-dt*6)
  prev=ms;t+=dt;intro=Math.min(1,intro+dt/2.1)
  progress=mix(progress,goal,1-Math.exp(-dt*11))
  mx=mix(mx,tx,blend);my=mix(my,ty,blend);proximity=mix(proximity,hoverGoal,blend)
  ripples=ripples.filter(r=>(r.age+=dt)<2.6)
  // 손을 대지 않을 때는 재는 점에서 가끔 파문이 퍼진다
  if((beat+=dt)>6.5&&intro===1){beat=0;const k=Math.round((.53+.277*Math.sin(t*.48+.5))*cols)*rows+middle;if(!hoverGoal)ripples.push({x:PX[k],y:PY[k],a:.7,age:0})}
  paint()
  // 1초쯤 계속 밀리면 한 단계 가볍게 그린다
  if(level<2&&intro===1&&gap<400){slow=Math.max(0,slow+(gap>26?1:-2));if(slow>40){slow=0;level++;size()}}
 }
 requestAnimationFrame(frame)
}
function wake(){if(!running&&active()){running=true;prev=performance.now()-16;requestAnimationFrame(frame)}}
document.addEventListener('visibilitychange',wake)
new IntersectionObserver(([e])=>{visible=e.isIntersecting;wake()}).observe(c)
function label(){let e=$('#pause');e.textContent=paused?'▷':'Ⅱ';e.title=paused?'애니메이션 재생':'애니메이션 멈춤';e.setAttribute('aria-label',e.title)}
$('#pause').onclick=()=>{paused=!paused;label();wake();if(paused)letters.forEach(v=>v.getAnimations().forEach(a=>a.finish()))}
document.fonts.ready.then(()=>{size();label();if(!paused)letters.forEach((l,i)=>l.animate([{opacity:0,transform:'translateY(.18em)'},{opacity:1,transform:'translateY(0)'}],{duration:930,fill:'backwards',delay:i*30,easing:'cubic-bezier(.18,.75,.14,1)'}));wake()})

const cases=/*DATA*/,assets=cases
// 자산 값은 단일 파일에서는 Base64, 배포용에서는 assets/ 경로다.
const isPath=v=>v.startsWith('assets/')
const imageUrl=v=>isPath(v)?v:'data:image/jpeg;base64,'+v
const sets=['ink','paper','bright','soft','ground','pen','accent']
const hero=$('main'), article=$('#case'),bio=$('#bio'),viewer=$('#viewer'),reading=$('#reader')
$('#profile').onclick=()=>bio.showModal();$('#hideBio').onclick=()=>bio.close();bio.addEventListener('close',wake)
bio.onclick=e=>{if(e.target===bio&&e.clientX<bio.getBoundingClientRect().left)bio.close()}
// ---------- 프로젝트의 점 그래픽 ----------
// project.toml의 [figure]를 점으로 바꾼다. 같은 점이 단계(steps)마다 자리를 옮긴다.
const comma_=new Intl.NumberFormat('ko-KR'),num=n=>comma_.format(n),golden=2.399963
// 안쪽 항목이 바깥 항목에 들어 있는 그래픽: n은 그 안에 든 전체 수다
const nested=f=>f.kind==='rings'||f.kind==='routes'
// 노선도처럼 가로로 달리다 45도로 자리를 바꾸는 선들 위에 같은 간격으로 count개의 자리를 만든다.
function stopsOn(w,h,count){
 const many=Math.round(Math.min(26,Math.max(13,Math.sqrt(count*h/w)/2.1))),gap=h/(many-1),turns=w<600?2:4,lanes=[...Array(many).keys()],paths=lanes.map(j=>[[0,j*gap]]),spots=[]
 for(let t=0;t<turns;t++){
  let j=(t*2)%3
  for(let g=0;j<many;g++){
   const len=Math.min(many-j,2+(t*3+g*2)%4),group=lanes.slice(j,j+len),at=w*(t+.62)/turns+((g*37+t*53)%5-2)*w*.022/turns*2
   group.forEach((line,k)=>{const from=(j+k)*gap,to=(j+len-1-k)*gap,half=Math.abs(to-from)/2;paths[line].push([at-half,from],[at+half,to]);lanes[j+len-1-k]=line})
   j+=len+(g+t)%2
  }
 }
 paths.forEach((path,line)=>path.push([w,lanes.indexOf(line)*gap]))
 const span=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]),all=paths.reduce((a,q)=>a+q.reduce((b,v,k)=>b+(k?span(q[k-1],v):0),0),0),each=all/count;let rest=each/2
 for(const q of paths)for(let k=1;k<q.length;k++){const a=q[k-1],b=q[k],d=span(a,b);while(rest<d&&spots.length<count){const e=rest/d;spots.push([a[0]+(b[0]-a[0])*e,a[1]+(b[1]-a[1])*e]);rest+=each}rest-=d}
 while(spots.length<count)spots.push([w,lanes.length*gap/2])
 return {spots,each,gap}
}
function dotsOf(f){
 if(f.dots)return f.dots
 const out=[],rings=nested(f),count=n=>Math.round(n/(f.per||1));let before=0
 f.items.forEach((v,item)=>{const n=Math.max(1,count(v.n)-before),hit=v.part==null?0:count(v.part);if(rings)before+=n;for(let k=0;k<n;k++)out.push({item,hit:k<hit})})
 // 섞인 상태의 자리. 매번 같은 모양이 나오도록 계산으로 섞는다.
 out.map((_,i)=>[Math.sin(i*12.9898)*43758.5453%1,i]).sort((a,b)=>a[0]-b[0]).forEach(([,i],k)=>out[i].mix=k)
 return f.dots=out
}
// 한 단계의 자리, 색(0 바탕, 1 강조, 2 더 강조), 이름표를 계산한다.
function arrange(f,step,w,h,bare){
 const dots=dotsOf(f),X=new Float32Array(dots.length),Y=new Float32Array(dots.length),L=new Uint8Array(dots.length),zones=[],show=step.show??'items',ids=dots.map((_,i)=>i),rings=nested(f),sum=(list,k)=>list.reduce((a,v)=>a+v[k],0)
 ids.forEach(i=>{const d=dots[i];L[i]=show==='all'?0:show==='part'||show==='hit'?+d.hit:step.on?+step.on.includes(d.item):f.items[d.item].on||0})
 const total=rings?f.items.at(-1).n:sum(f.items,'n'),pad=bare?0:52,share=n=>(100*n/total).toFixed(1)+'%'
 let size
 if(f.kind==='routes'){
  // 정류장이 노선을 따라 놓이고, 고른 곳만 가운데 길로 모인다
  const H=h-pad-8,{spots,each,gap}=stopsOn(w,H,dots.length),picked=show==='items',chosen=picked?ids.filter(i=>dots[i].item<f.items.length-1):[],step2=Math.max(5.6,Math.min(11,w/(chosen.length+2))),per=Math.max(1,Math.floor((w-4)/step2)),rows=Math.ceil(chosen.length/per),mid=H/2,up=mid-(bare?16:50),down=mid+12+rows*13
  size=Math.min(each*.36,gap*.3,2.6)
  ids.forEach(i=>{let [x,y]=spots[dots[i].mix];if(picked)y=y<mid?y*up/mid:down+(y-mid)*(H-down)/(H-mid);X[i]=x;Y[i]=y+4})
  chosen.forEach((i,k)=>{const line=Math.floor(k/per),c=k%per;X[i]=4+(line%2?per-1-c:c)*step2;Y[i]=mid+8+line*13})
  if(!bare){
   let first=0
   f.items.forEach((v,j)=>{
    const last=j===f.items.length-1,tip=v.label+' '+num(v.n)+(last?'':' · 전체의 '+share(v.n)),n=picked&&!last?dots.filter(d=>d.item===j).length:0
    if(last)zones.push({x:w/2+(step.on?64:0),y:H+28,align:'center',name:v.label,value:num(v.n),tip,box:[0,0,w,h]})
    else if(picked){const x=4+first*step2;zones.push({x:first?Math.max(x,92):x-4,y:mid-24,align:'left',name:v.label,value:num(v.n),on:v.on,tip,box:rows>1&&first?[0,mid-40,w,mid+4+rows*13]:[first?Math.max(x,92)-4:0,mid-40,first?w:Math.max(x+n*step2,84),mid+4+(first?rows:1)*13]});first+=n}
    else if(step.on?.at(-1)===j)zones.push({x:w/2-64,y:H+28,align:'center',name:v.label,value:num(v.n),on:v.on,tip,skip:true,box:[0,0,w,h]})
   })
  }
 }else if(rings){
  const inner=show==='items',R=Math.min(h/2-4,(w-(bare?0:150))/2),c=(R-(inner?7*(f.items.length-1):0))/Math.sqrt(dots.length),cx=bare?w/2:Math.max(R+2,w/2-90),cy=h/2;size=c*.5
  ids.forEach(i=>{const k=inner?i:dots[i].mix,d=c*Math.sqrt(k+.5)+(inner?dots[i].item*7:0),a=k*golden;X[i]=cx+d*Math.cos(a);Y[i]=cy+d*Math.sin(a)})
  if(!bare)f.items.forEach((v,j)=>{
   const last=j===f.items.length-1;if(!inner&&!last&&step.on?.at(-1)!==j)return
   const d=inner?c*Math.sqrt(Math.round(v.n/(f.per||1)))+j*7:R,a=[-.55,0,.55][j]??.9,y=cy+([-.52,0,.56][j]??.85)*R
   zones.push({x:cx+R+30,y,align:'left',name:v.label,value:num(v.n),on:v.on,line:inner||last?[cx+(d-c)*Math.cos(a),cy+(d-c)*Math.sin(a)]:null,r:d,cx,cy,ring:true,skip:!inner&&!last,tip:v.label+' '+num(v.n)+(last?'':' · 전체의 '+share(v.n))})
  })
 }else if(f.kind==='columns'&&(show==='items'||show==='part')){
  const m=f.items.length,flat=w<700,gap=flat?10:Math.min(18,100/m),side=flat&&!bare?74:0,bottom=flat||bare?0:pad,long=flat?w-side:h-bottom,wide=((flat?h:w)-gap*(m-1))/m,most=Math.max(...f.items.map(v=>Math.round(v.n/(f.per||1))))
  let d=16;while(d>1.6&&Math.ceil(most/Math.max(1,Math.floor(wide/d)))*d>long)d-=.05
  size=d*.38;const per=Math.max(1,Math.floor(wide/d)),seen=Array(m).fill(0)
  ids.forEach(i=>{const j=dots[i].item,k=seen[j]++,a=j*(wide+gap)+(wide-(per-1)*d)/2+(k%per)*d,b=d/2+Math.floor(k/per)*d;if(flat){X[i]=side+b;Y[i]=a}else{X[i]=a;Y[i]=h-bottom-b}})
  if(!bare)f.items.forEach((v,j)=>{const mid=j*(wide+gap)+wide/2,len=Math.ceil(seen[j]/per)*d,tip=v.label+' '+num(v.n)+(v.part==null?'':' 중 '+num(v.part)+' ('+(100*v.part/v.n).toFixed(1)+'%)')
   zones.push(flat?{x:side-10,y:mid,align:'right',name:v.label,on:v.on,tip,box:[0,mid-wide/2-gap/2,w,mid+wide/2+gap/2]}:{x:mid,y:h-bottom+17,align:'center',name:v.label,value:num(v.n),on:v.on,tip,box:[mid-wide/2,h-bottom-Math.max(len,24)-2,mid+wide/2,h]})})
 }else{
  // 묶음: 전체, 해당 여부, 합친 묶음, 항목별. 막대형은 목록처럼 네모난 판으로, 나머지는 둥글게 모은다
  const pick=test=>ids.filter(i=>test(dots[i]));let sets
  if(show==='all')sets=[{ids:ids.slice().sort((a,b)=>dots[a].mix-dots[b].mix),name:step.labels?.[0]||'전체',n:total}]
  else if(show==='hit'){const hit=sum(f.items,'part');sets=[{ids:pick(d=>d.hit),name:step.labels[0],n:hit,on:1},{ids:pick(d=>!d.hit),name:step.labels[1],n:total-hit}]}
  else if(Array.isArray(show))sets=show.map((list,j)=>({ids:pick(d=>list.includes(d.item)),name:step.labels[j],n:sum(list.map(k=>f.items[k]),'n')}))
  else sets=f.items.map((v,j)=>({ids:pick(d=>d.item===j),name:v.label,n:v.n,part:v.part,on:v.on}))
  if(f.kind==='columns'){
   // 판 하나가 전체이고, 나누면 너비가 비율이 된다
   const H=h-pad,space=26,room=w-space*(sets.length-1),rowsAt=d=>Math.max(1,Math.floor(H/d));let left=0,d=Math.sqrt(room*H/dots.length);while(d>1.6&&sets.reduce((a,v)=>a+Math.ceil(v.ids.length/rowsAt(d)),0)*d>room)d-=.02
   const tall=rowsAt(d);size=d*.36
   sets.forEach(v=>{const wide=Math.ceil(v.ids.length/tall)*d;v.ids.forEach((i,k)=>{X[i]=left+d/2+Math.floor(k/tall)*d;Y[i]=d/2+(k%tall)*d})
    if(!bare)zones.push({x:left,y:H+29,align:'left',name:v.name,value:num(v.n),on:v.on,tip:v.name+' '+num(v.n)+(show==='all'?'':' · 전체의 '+share(v.n)),box:[left-2,0,left+wide+2,h]})
    left+=wide+space})
   return {X,Y,L,zones,size:Math.max(.8,size)}
  }
  const m=sets.length;let best=0,use=1
  for(let k=1;k<=m;k++){const ch=h/Math.ceil(m/k),b=Math.min(6,...sets.map(v=>(Math.min(w/k-14,ch-pad-10)/2)/Math.sqrt(v.ids.length)));if(b>best+.01){best=b;use=k}}
  const ch=h/Math.ceil(m/use);size=best*.55
  sets.forEach((v,j)=>{
   const line=Math.floor(j/use),inLine=Math.min(use,m-line*use),cw=Math.min(w/inLine,Math.max(300,h*.95)),x=w/2+(j%use-(inLine-1)/2)*cw,R=best*Math.sqrt(v.ids.length),y=line*ch+(ch-pad)/2
   v.ids.forEach((i,k)=>{const d=best*Math.sqrt(k+.5),a=k*golden;X[i]=x+d*Math.cos(a);Y[i]=y+d*Math.sin(a)})
   const rate=show==='part'?(100*v.part/v.n).toFixed(1)+'%':''
   if(!bare)zones.push({x,y:y+R+20,align:'center',name:v.name,value:rate||num(v.n),on:v.on,box:[x-Math.max(R,50),y-R-2,x+Math.max(R,50),y+R+pad],tip:v.name+' '+num(v.n)+(rate?' 중 '+rate:show==='all'?'':' · 전체의 '+share(v.n))})
  })
 }
 return {X,Y,L,zones,size:Math.max(.8,size)}
}
// 그림이 없는 프로젝트는 점 그래픽을 표지로 쓴다.
function dotArt(a){
 const f=a.figure,e=document.createElement('canvas'),x=e.getContext('2d'),k=arrange(f,{},640,860,true);e.width=768;e.height=1020;x.translate(64,80);x.fillStyle=a.text
 k.X.forEach((px,i)=>{x.globalAlpha=k.L[i]?1:.34;x.beginPath();x.arc(px,k.Y[i],k.size,0,7);x.fill()})
 return e.toDataURL()
}
const stageHtml=a=>!a.figure?'':'<div class="dotstage"><div class="steps" role="group" aria-label="단계">'+(a.figure.steps||[]).map(s=>'<button>'+s.name+'</button>').join('')+'</div><p class="stageread" aria-live="polite"></p><div class="field"><canvas role="img"></canvas><span class="tip" hidden></span></div><small>'+a.figure.unit+'</small></div>'
let leave=()=>{}
function mountDots(box,a){
 const f=a.figure,steps=f.steps?.length?f.steps:[{read:f.read}],field=box.querySelector('.field'),e=field.querySelector('canvas'),x=e.getContext('2d'),tip=box.querySelector('.tip'),tabs=[...box.querySelectorAll('.steps button')],dots=dotsOf(f),ink=['#aeb5bc',f.color||a.colors[6],f.strong||f.color||a.colors[6]]
 const layer=dotLayer(),inks=ink.map(v=>parseInt(v.slice(5,7)+v.slice(3,5)+v.slice(1,3),16))
 let w=0,h=0,at=-1,was,now,T=1,start=0,focus=-1,timer,raf=0
 const spot=i=>{const e1=ease(T*1.5-.5*was.X[i]/w);return [mix(was.X[i],now.X[i],e1),mix(was.Y[i],now.Y[i],e1),e1]}
 const inside=(z,px,py)=>z.ring?Math.hypot(px-z.cx,py-z.cy)<=z.r+2:px>=z.box[0]&&px<=z.box[2]&&py>=z.box[1]&&py<=z.box[3]
 const draw=()=>{
  const q=Math.min(devicePixelRatio,2),paths=[0,1,2].map(()=>[new Path2D(),new Path2D()]),size=mix(was.size,now.size,ease(T)),z=now.zones[focus],grown=nested(f)?(f.kind==='routes'?2:1.55):1
  x.setTransform(q,0,0,q,0,0);x.clearRect(0,0,w,h)
  if(T<1){
   // 움직이는 동안에는 점을 픽셀로 찍어 가볍게 그린다
   layer.start(e.width,e.height)
   for(const top of [0,1])for(let i=0;i<dots.length;i++){const [px,py,e1]=spot(i),k=(e1>.5?now:was).L[i];if(!!k==top)layer.dot(px*q,py*q,size*(k?grown:1)*q,inks[k])}
   layer.onto(x)
  }else for(let i=0;i<dots.length;i++){const [px,py,e1]=spot(i),path=paths[(e1>.5?now:was).L[i]][z&&!inside(z,px,py)?1:0];const r=size*((e1>.5?now:was).L[i]?grown:1);path.moveTo(px+r,py);path.arc(px,py,r,0,6.2832)}
  paths.forEach((pair,k)=>pair.forEach((path,dim)=>{x.globalAlpha=dim?.25:1;x.fillStyle=ink[k];x.fill(path)}))
  const show=clamp(T*3-2),small=w<520;x.textBaseline='middle'
  now.zones.forEach((v,k)=>{
   x.globalAlpha=show*(z&&k!==focus?.45:1);x.textAlign=v.align
   if(v.line){x.strokeStyle='#12151a66';x.lineWidth=1;x.beginPath();x.moveTo(...v.line);x.lineTo(v.x-18,v.y);x.lineTo(v.x-7,v.y);x.stroke()}
   x.fillStyle=v.on?'#12151a':'#4b535c';x.font=(v.on?680:550)+' '+(small?12.5:13)+'px Manrope,Noto,sans-serif';x.fillText(v.name,v.x,v.align==='left'?v.y-9:v.y)
   if(v.value){x.font='700 '+(small?16:17)+'px Manrope,Noto,sans-serif';x.fillText(v.value,v.x,v.align==='left'?v.y+12:v.y+21)}
  })
  x.globalAlpha=1
 }
 const tick=ms=>{T=clamp((ms-start)/1150);draw();raf=T<1?requestAnimationFrame(tick):0}
 const go=(k,user)=>{
  if(user)clearTimeout(timer)
  if(k===at)return
  const next=arrange(f,steps[k],w,h)
  // 움직이는 중에 누르면 지금 자리에서 이어 간다
  if(now&&T<1){const X=now.X.slice(),Y=now.Y.slice();for(let i=0;i<X.length;i++)[X[i],Y[i]]=spot(i);was={X,Y,L:now.L,size:now.size}}else was=now||next
  now=next;at=k;focus=-1;tip.hidden=true
  tabs.forEach((b,j)=>b.setAttribute('aria-pressed',j===k));box.style.setProperty('--done',tabs[k]?(tabs[k].offsetLeft+6)/tabs[k].parentNode.offsetWidth:0)
  const say=steps[k].read||f.read;box.querySelector('.stageread').textContent=say;e.setAttribute('aria-label',say+' '+next.zones.map(v=>v.tip).join(', '))
  cancelAnimationFrame(raf)
  if(paused||was===now){T=1;draw()}else{T=0;start=performance.now();raf=requestAnimationFrame(tick)}
 }
 const measure=()=>{const r=field.getBoundingClientRect(),q=Math.min(devicePixelRatio,2);if(!r.width||(r.width===w&&r.height===h))return;w=r.width;h=r.height;e.width=w*q;e.height=h*q;const k=at;at=-1;was=now=null;go(k<0?(paused?steps.length-1:0):k)}
 tabs.forEach((b,k)=>b.onclick=()=>go(k,true))
 const size=new ResizeObserver(measure);size.observe(field);if(!document.documentElement.hasAttribute('data-hold'))measure() // 여는 중이면 움직임이 끝난 뒤 잰다
 // 처음 보일 때 한 번만 단계를 차례로 보여준다
 const play=()=>{if(at<steps.length-1)timer=setTimeout(()=>{go(at+1);play()},at?3000:1600)}
 const seen=new IntersectionObserver(r=>{if(r[0].isIntersecting){seen.disconnect();if(!paused)play()}},{threshold:.5});seen.observe(field)
 const find=ev=>{
  if(T<1||!now)return
  const r=e.getBoundingClientRect(),px=ev.clientX-r.left,py=ev.clientY-r.top,k=now.zones.findIndex(v=>!v.skip&&inside(v,px,py))
  tip.hidden=k<0;if(k>=0){tip.textContent=now.zones[k].tip;tip.style.left=Math.max(0,Math.min(w-tip.offsetWidth,px-tip.offsetWidth/2))+'px';tip.style.top=Math.max(0,py-48)+'px'}
  if(k!==focus){focus=k;draw()}
 }
 e.onpointermove=e.onpointerdown=find;e.onpointerleave=()=>{tip.hidden=true;if(focus>=0&&T===1){focus=-1;draw()}}
 leave=()=>{clearTimeout(timer);cancelAnimationFrame(raf);size.disconnect();seen.disconnect();leave=()=>{}}
}
const sheet=document.createElement('style')
sheet.textContent=cases.map(a=>'.tone-'+a.slug+'{--tile:'+a.tile+';--on:'+a.text+'}').join('')
document.head.append(sheet)
// 그림은 화면에 가까워질 때, 불이 켜진 그림은 손이 가거나 프로젝트를 열 때 불러온다.
const loaded=new Set
function picture(i,lit){
 const a=cases[i];for(const kind of lit&&a.lit?['art','lit']:['art']){const key=kind+i;if(loaded.has(key))continue;loaded.add(key)
  const rule=document.createElement('style');rule.textContent='.tone-'+a.slug+'{--'+kind+':url("'+(a[kind]?imageUrl(a[kind]):dotArt(a))+'")}';document.head.append(rule)}
}
const artwork='<div class="artwork"><i></i></div>'
// 여섯 개부터는 앞의 네 개만 그림으로 크게 보이고, 나머지는 한 줄 목록으로 내려간다.
const big=cases.length>5?4:cases.length
const card=(a,line)=>'<a class="proj'+(line?' line':'')+' tone-'+a.slug+'" href="#'+a.slug+'"><div class="tile">'+artwork+'</div><div class="info"><h3>'+a.name+'</h3><p>'+a.summary+'</p>'+(line?'<small><span>'+a.date+'</span><span>'+a.field+'</span><span>'+a.teamlabel+'</span></small>':'')+'</div></a>'
$('.projects').innerHTML=cases.slice(0,big).map(a=>card(a)).join('')
if(big<cases.length)$('.projects').insertAdjacentHTML('afterend','<div class="older"><h3>지난 프로젝트</h3>'+cases.slice(big).map(a=>card(a,true)).join('')+'</div>')
const cards=[...document.querySelectorAll('.proj')]
const near=new IntersectionObserver(list=>list.forEach(e=>{if(e.isIntersecting){near.unobserve(e.target);picture(cases.findIndex(a=>'#'+a.slug===e.target.hash))}}),{rootMargin:'700px 0px'})
cards.forEach((el,i)=>{near.observe(el);el.addEventListener('pointerenter',()=>picture(i,true),{once:true});el.addEventListener('focus',()=>picture(i,true),{once:true})})
// 그림이 손의 움직임을 조금 따라온다.
document.addEventListener('pointermove',e=>{
 const box=e.target.closest?.('.proj .tile,.proj,.cover');if(!box||paused||e.pointerType==='touch')return
 const r=box.getBoundingClientRect(),art=box.querySelector('.artwork');art.style.setProperty('--x',((e.clientX-r.left)/r.width-.5).toFixed(3));art.style.setProperty('--y',((e.clientY-r.top)/r.height-.5).toFixed(3))
})
// 카드에 손을 올리면 첫 슬라이드를 미리 받아 열릴 때 비어 보이지 않게 한다.
cards.forEach((el,i)=>el.addEventListener('pointerenter',()=>{const v=cases[i].slides[0]?.[1];for(const u of [v,cases[i].lit])if(u&&isPath(u))new Image().src=u},{once:true}))
const txt=(x,y,v,sz=19,col='currentColor',anchor='start')=>'<text x="'+x+'" y="'+y+'" font-size="'+sz+'" font-weight="550" fill="'+col+'" text-anchor="'+anchor+'">'+v+'</text>'
const path=(d,color,w=1)=>'<path d="'+d+'" stroke="'+color+'" stroke-width="'+w+'" fill="none"/>'
let last=-1,backY=0,opened=-1
function fileUrl(a,key){
 if(isPath(a[key]))return a[key]
 return a['url'+key]??=URL.createObjectURL(new Blob([Uint8Array.from(atob(a[key]),c=>c.charCodeAt(0))],{type:'application/pdf'}))
}
let watching,spy=()=>{}
// 직접 만든 상세 화면. 여기에 없는 프로젝트는 page.md로 만든 화면을 쓴다.
const PAGES={}
if(typeof officePage==='function')PAGES.office={mode:0,page:officePage,bind:officeBind,snip:3}
if(typeof recruitmentPage==='function')PAGES.recruitment={mode:1,page:recruitmentPage,bind:recruitmentBind,snip:6}
if(typeof transitPage==='function')PAGES.transit={mode:2,page:transitPage,bind:transitBind,snip:2}
const plainPage=({d,a,link,download,slides,personal,team,cover,onward,repo,stage})=>cover+'<section class="teamhero" id="deck"><div class="inner"><div class="'+(d.slides.length?'introgrid':'solo')+'"><div class="teamtext"><div class="teamlead">'+d.lead+'</div><div class="teamlinks">'+(team?link(team,'팀 발표자료','solid'):'')+(personal?link(personal,'분석자료',team?'':'solid'):'')+(a.repo?link(repo,'GitHub 저장소'):'')+'</div></div>'+(d.slides.length?slides:'')+'</div></div></section>'+(a.figure?.steps?.length?'<section class="stageblock" id="stage" data-nav="한눈에 보기"><div class="inner"><h2>'+a.figure.title+'</h2>'+stage+'</div></section>':'')+d.body+onward
function detail(i){
 const a=cases[i],d=assets[i],after=(i+1)%cases.length,own=a.page&&PAGES[a.page]
 const repo=document.querySelector('nav a[target]').href+'/'+a.repo,blob=repo+'/blob/main/'
 sets.forEach((k,j)=>article.style.setProperty('--'+k,a.colors[j]))
 article.className=own?'mode'+own.mode:'plainpage tone-'+a.slug
 const personal=d.pdf&&fileUrl(d,'pdf'),team=d.team&&fileUrl(d,'team')
 const link=(url,txt,cl='')=>'<a class="'+cl+'" target="_blank" rel="noopener" href="'+url+'">'+txt+' ↗</a>'
 const download=(url,f,txt)=>'<a download="'+f+'" href="'+url+'">'+txt+' ↓</a>'
 const reader=(k,txt)=>'<button data-dest="'+k+'">'+txt+'</button>'
 const slides='<div class="slides"><button class="screen" aria-label="슬라이드 크게 보기"><img alt=""></button><p class="slidecap"></p><div class="slidebar"><span aria-live="polite"></span><button class="prev" aria-label="이전 슬라이드">←</button><button class="forward" aria-label="다음 슬라이드">→</button></div></div>'
 const face=(k,tag)=>'<div class="covertitle"><'+tag+'>'+assets[k].title+'<br>'+assets[k].title2+'</'+tag+'>'+(tag==='h1'&&cases[k].mine?'<p class="mine"><b>맡은 역할</b>'+cases[k].mine+'</p>':'')+'</div>'+artwork
 const cover='<section class="cover opened tone-'+a.slug+'"><div class="inner"><a class="tolist" href="#work">← 프로젝트 목록</a>'+face(i,'h1')+'</div></section>'
 const onward=cases.length<2?'':'<a class="cover onward tone-'+cases[after].slug+'" href="#'+cases[after].slug+'"><div class="inner"><span class="tolist">다음 프로젝트 →</span>'+face(after,'h2')+'</div></a>'
 const bench=(title,text,links)=>`<section id="bench"><div class="inner"><h2>${title}</h2>
 <p>${text}</p>
 <div class="snips">${d.snips.map(t=>'<button>'+t.label+'</button>').join('')}</div>
 <div class="ide"><div class="editor"><div class="fileline"></div><pre tabindex="0"></pre></div><div class="results"><h3></h3><p></p><div class="outlabel"></div><div class="output" tabindex="0"></div></div></div>
 <div class="codelinks"><button id="expand" aria-expanded="false">코드 펼치기 ＋</button>${links}</div>
 </div></section>`
 article.innerHTML=(own?.page||plainPage)({a,d,link,download,reader,slides,bench,personal,team,cover,onward,repo,stage:stageHtml(a)})
 picture(i,true);const upNext=$('.onward');if(upNext){near.observe(upNext);upNext.addEventListener('pointerenter',()=>picture(after,true),{once:true})}
 leave();if($('.dotstage'))mountDots($('.dotstage'),a)
 if(d.preview){$('.paperblock img').loading='lazy';$('.paperblock img').src=imageUrl(d.preview)}
 const motion=(el,frames,ms=540,delay=0)=>{if(!paused&&el)el.animate(frames,{duration:ms,delay,easing:'cubic-bezier(.2,.7,.2,1)',fill:'backwards'})}
 const rise=el=>motion(el,[{opacity:0,transform:'translateY(16px)'},{opacity:1,transform:'translateY(0)'}])
 if(d.slides.length){
 const strip=document.createElement('div');strip.className='thumbs'
 strip.innerHTML=d.slides.map(([n,img])=>'<button aria-label="팀 발표 '+n+'쪽"><img alt="" loading="lazy" src="'+imageUrl(img)+'"></button>').join('')
 $('.slidebar').before(strip)
 let pg=0
 const slideIn=v=>[{opacity:0,transform:'translateX('+v*5+'%)'},{opacity:1,transform:'none'}]
 function turn(to,v=0){
  pg=(to+d.slides.length)%d.slides.length
  const [n,img,cap]=d.slides[pg],place='팀 발표 '+n+'쪽　 ·　발췌 '+(pg+1)+' / '+d.slides.length
  for(const el of [$('.screen img'),$('#viewer img')]){el.src=imageUrl(img);el.alt=a.name+' 팀 발표 '+n+'쪽. '+cap;if(v)motion(el,slideIn(v),420)}
  $('.slidecap').textContent=$('.viewfoot p').textContent=cap
  $('.slidebar span').textContent=$('.viewbar span').textContent=place
  $('.viewbar a').href=team+'#page='+n
  ;[...strip.children].forEach((b,j)=>b.setAttribute('aria-current',j===pg))
 }
 turn(0);[...strip.children].forEach((b,j)=>b.onclick=()=>j!==pg&&turn(j,Math.sign(j-pg)))
 $('.screen').onclick=()=>viewer.showModal();$('.viewclose').onclick=()=>viewer.close()
 viewer.onclick=e=>{if(e.target===viewer)viewer.close()}
 for(const box of [$('.slides'),viewer]){
  box.querySelector('.prev').onclick=()=>turn(pg-1,-1);box.querySelector('.forward').onclick=()=>turn(pg+1,1)
  box.onkeydown=e=>{const v={ArrowRight:1,ArrowLeft:-1}[e.key];if(v){e.preventDefault();turn(pg+v,v)}}
  let touch=0;box.ontouchstart=e=>touch=e.touches[0].clientX
  box.ontouchend=e=>{const delta=touch-e.changedTouches[0].clientX;if(Math.abs(delta)>48)turn(pg+Math.sign(delta),Math.sign(delta))}
 }
 }
 const jump=$('.jump'),stops=[$('#deck')]
 $('.sections').innerHTML='<button data-dest="#deck">'+(d.team?'팀 발표':'요약')+'</button>'+(jump?jump.innerHTML:[...article.querySelectorAll('[data-nav]')].map(e=>'<button data-dest="#'+e.id+'">'+e.dataset.nav+'</button>').join(''));jump?.remove()
 reading.className='tone-'+a.slug
 const marks=[...document.querySelectorAll('.sections button')]
 marks.forEach((b,j)=>{b.textContent=b.textContent.replace(' ↓','');stops[j]=$(b.dataset.dest);b.onclick=()=>stops[j].scrollIntoView({behavior:paused?'instant':'smooth'})})
 let here=-1,drawn
 spy=()=>{
  const on=$('.cover').getBoundingClientRect().bottom<90
  reading.inert=!on;document.documentElement.classList.toggle('reading',on)
  let k=0;stops.forEach((el,j)=>{if(el.getBoundingClientRect().top<innerHeight*.35)k=j})
  if(k===here)return
  here=k;marks.forEach((b,j)=>j===k?b.setAttribute('aria-current','true'):b.removeAttribute('aria-current'))
  const list=$('.sections'),b=marks[k],room=list.clientWidth*.86,end=b.offsetLeft+b.offsetWidth
  const from=list.scrollWidth<=list.clientWidth?marks[0]:marks.find((m,j)=>j>=k-1&&end-m.offsetLeft<=room)||b // 왼쪽 글자가 잘리지 않게 메뉴의 시작에 맞춘다
  list.classList.toggle('end',k===marks.length-1);list.scrollTo({left:from.offsetLeft,behavior:paused?'instant':'smooth'})
 }
 if(own){
 $('#expand').onclick=()=>{let f=$('.ide').classList.toggle('unfold');$('#expand').setAttribute('aria-expanded',String(f));$('#expand').textContent=f?'코드 접기 −':'코드 펼치기 ＋';$('.ide').scrollIntoView({behavior:paused?'instant':'smooth'})}
 const tabs=[...article.querySelectorAll('.snips button')]
 function show(k,first){
  $('.ide').classList.remove('unfold');$('#expand').textContent='코드 펼치기 ＋';$('#expand').setAttribute('aria-expanded',false)
  const x=d.snips[k];tabs.forEach((b,j)=>b.setAttribute('aria-pressed',k===j))
  $('.fileline').innerHTML='<span>'+x.source+'</span>'+link(blob+x.url,'GitHub')
  $('.editor pre').innerHTML=x.code;if(!first)$('.editor pre').scrollTo(0,0)
  $('.results h3').textContent=x.label;$('.results p').textContent=x.ex
  $('.outlabel').textContent='실행 결과　/　'+x.cat
  const out=$('.results .output');out.innerHTML=x.html||'<pre>출력 없음. 다음 단계에서 이 표를 사용한다.</pre>';if(first)return
  out.scrollTo(0,0);rise($('.editor pre'));rise($('.results'))
 }
 tabs.forEach((b,k)=>b.onclick=()=>show(k));show(own.snip,true);drawn=own.bind(motion,d,rise)
 }
 watching?.disconnect()
 // 떠오르는 효과는 쓰지 않는다. 화면에 들어온 차트만 그 자리에서 그려진다.
 const grow=(list,axis,origin)=>list.forEach((el,j)=>{el.style.transformBox='fill-box';el.style.transformOrigin=origin;motion(el,[{transform:axis+'(0)'},{transform:axis+'(1)'}],700,j*45)})
 const draw={'.figure':drawn,'.boardplot':el=>grow(el.querySelectorAll('rect'),'scaleX','left'),'.overlap':el=>grow(el.querySelectorAll('rect'),'scaleX','left'),
  '.rankrows':el=>grow(el.querySelectorAll('i b'),'scaleX','left'),'.windowbar':el=>grow([el],'scaleX','left'),'.funnel':el=>grow(el.querySelectorAll('i b'),'scaleX','left'),
  '.monthbars':el=>grow(el.querySelectorAll('div>b'),'scaleY','bottom')}
 watching=new IntersectionObserver(rows=>{for(const e of rows)if(e.isIntersecting){Object.entries(draw).find(([k])=>e.target.matches(k))[1](e.target);watching.unobserve(e.target)}},{threshold:.25})
 article.querySelectorAll(Object.keys(draw).join()).forEach(v=>watching.observe(v))
}
try{history.scrollRestoration='manual'}catch{}
// 지금 화면의 주소(#office 등). 앱 미리보기처럼 주소를 바꿀 수 없는 곳에서는 기억만 해 두고 화면을 바꾼다.
let held=null
const at=()=>held??location.hash
const go=hash=>{if(at()===hash)return;try{history.pushState(null,'',hash);held=null}catch{held=hash}}
const slugOf=()=>cases.findIndex(a=>a.slug===at().slice(1))
const inView=el=>{const r=el.getBoundingClientRect();return r.bottom>90&&r.top<innerHeight}
// 화면을 바꾸는 부분. 움직임은 아래 route가 맡는다.
function render(i){
 if(i>=0){
  if(last===-1){backY=scrollY;opened=i}
  hero.hidden=true;article.hidden=false;detail(i)
  document.title=cases[i].name+' — '+siteTitle.split(' — ')[0];scrollTo(0,0);article.focus({preventScroll:true});last=i
 }else{
  const old=last,id=at().slice(1);last=-1;spy=()=>{};reading.inert=true;document.documentElement.classList.remove('reading')
  leave();article.hidden=true;hero.hidden=false;document.title=siteTitle;size()
  if(id==='work'||(!id&&old>=0&&backY>0)){
   if(old===opened&&backY>0&&backY>=$('#work').offsetTop-innerHeight)scrollTo(0,backY)
   else if(old>=0&&innerWidth<=800)cards[old].scrollIntoView({behavior:'instant',block:'center'})
   else $('#work').scrollIntoView({behavior:old>=0||paused?'instant':'smooth'})
   if(old>=0){if(!inView(cards[old]))cards[old].scrollIntoView({behavior:'instant',block:'center'});cards[old].focus({preventScroll:true})}
  }else scrollTo(0,0)
 }
 scrollUpdate();spy()
}
// 카드가 프로젝트로 열리고, 닫으면 같은 카드로 돌아온다. 다음 프로젝트는 아래 표지가 그대로 위로 올라온다.
let moving
// 휴대폰에서는 화면이 통째로 밀려 올라온다. 크기를 바꾸며 펼치는 움직임은 매 장면을 다시 그려서 끊긴다.
const narrow=matchMedia('(max-width:800px)')
function route(e){
 const i=slugOf(),old=last,root=document.documentElement
 if(bio.open)bio.close();if(viewer.open)viewer.close()
 const next=article.querySelector('.onward'),kind=i>=0?(old<0?'open':next&&next.hash===at()&&inView(next)?'next':'swap'):old>=0&&at()!=='#top'?'close':''
 if(!kind||paused||!document.startViewTransition||e?.hasUAVisualTransition||(kind==='open'&&!inView(cards[i]))||(kind==='swap'&&old===i)){render(i);return}
 moving?.skipTransition()
 const named=[],name=(el,v)=>{if(el){el.style.viewTransitionName=v;named.push(el)}},clear=()=>{while(named.length)named.pop().style.viewTransitionName=''}
 const edge=el=>{const r=el.getBoundingClientRect(),w=root.clientWidth;root.style.setProperty('--edge',[r.top,w-r.right,innerHeight-r.bottom,r.left].map(v=>Math.max(0,v)+'px').join(' '))}
 const tile=k=>cards[k].querySelector('.tile'),art=k=>cards[k].querySelector('.artwork')
 root.dataset.move=kind;root.style.setProperty('--moving',cases[i>=0?i:old].tile)
 const grow=!narrow.matches
 if(grow&&kind==='open'){edge(tile(i));name(art(i),'art')}
 if(grow&&kind==='next')name(next,'cover')
 if(grow&&kind==='close')name(inView($('#case .artwork'))?$('#case .artwork'):$('.readertile'),'art')
 const run=moving=document.startViewTransition(()=>{
  // 움직이는 동안 화면 밖 구역은 배치하지 않는다(style.css의 data-hold)
  clear();root.toggleAttribute('data-hold',i>=0);render(i);if(!grow)return
  if(kind==='open')name($('#case .artwork'),'art')
  if(kind==='next')name($('.cover'),'cover')
  if(kind==='close'){edge(tile(old));name(art(old),'art')}
 })
 run.ready.catch(()=>{});run.finished.finally(()=>{clear();if(moving===run){moving=null;delete root.dataset.move;if(root.hasAttribute('data-hold')){root.removeAttribute('data-hold');scrollUpdate();spy()}}})
}
document.addEventListener('click',e=>{let a=e.target.closest('a');if(!a||!a.getAttribute('href')?.startsWith('#')||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;e.preventDefault();if(a.hash==='#top'&&last>=0&&a.closest('footer')){scrollTo({top:0,behavior:paused?'instant':'smooth'});return}go(a.hash);route()})
addEventListener('popstate',e=>{held=null;route(e)})
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&last>=0&&!bio.open&&!viewer.open){go('#work');route()}})
route()
