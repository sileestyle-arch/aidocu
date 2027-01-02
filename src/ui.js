'use strict';
const $=s=>document.querySelector(s),esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* 예시 가이드: 모두 가상 내용 */
const tb=(rows,cls='')=>`<table class="ex ${cls}">${rows.map(r=>'<tr>'+r.map(c=>Array.isArray(c)?`<td ${c[1]}>${c[0]}</td>`:`<td>${c}</td>`).join('')+'</tr>').join('')}</table>`,on='class="on"';
const GUIDE={
  font:{b:'<p>휴먼명조, 중고딕, HY헤드라인M</p>',a:'<p>제목 □ → <b>함초롬돋움</b> 15pt<br>본문 ㅇ, - → 함초롬바탕 15pt<br>참고 *, 표 안 → 맑은 고딕 12~13pt</p>',t:['문서 제목은 함초롬돋움 22pt(표지 25pt)가 우본 표준양식입니다.','강조가 필요하면 글꼴을 바꾸지 말고 진하게, 밑줄, 글자색을 쓰세요.']},
  sp:{b:'<p style="letter-spacing:-1.6px">ㅇ (개요) 한 줄에 맞추려고 자간을 좁힌 문장은 읽기 어려움</p>',a:'<p>ㅇ (개요) 줄이 넘어가더라도 자간 0, 장평 100%를 그대로 둠</p>',t:['줄이 넘어가면 글자를 좁히지 말고 다음 줄로 넘기세요.','줄간격은 160%가 기준이며 필요하면 조정할 수 있습니다.']},
  wrap:{b:'<p>ㅇ 현장에서 바로 쓰기 쉬운 행정<br>문서 표준을 마련</p>',a:'<p><span style="letter-spacing:-.5px">ㅇ 현장에서 바로 쓰기 쉬운 행정문서</span><br>표준을 마련</p>',t:['자간을 10%까지만 줄입니다. 그보다 많이 줄여야 하면 단어를 통째로 다음 줄로 넘깁니다. 원본에서 한 줄이던 글은 제목과 표 안은 30%, 본문은 25%까지 줄여 한 줄을 지킵니다.','한글의 줄 나눔 기준도 “어절”로 바꿔, 다른 PC에서 열어도 단어가 잘리지 않게 합니다.']},
  page:{b:'<p>1쪽 끝에 2쪽 제목이 올라오거나, 1쪽 내용이 2쪽으로 넘어감</p>',a:'<p>각 쪽이 원본과 같은 문단에서 시작함</p>',t:['내용이 줄어 다음 쪽이 올라올 때는 쪽 나누기를 넣습니다.','내용이 넘칠 때는 그 쪽의 줄간격을 원본에 가깝게 줄입니다.','한글에서 쪽 나누기를 없애려면 문단 맨 앞에서 백스페이스를 누르세요.']},
  space:{b:'<p>일&emsp;정 / 성&emsp;명 / 참 석 자</p>',a:'<p>일정 / 성명 / 참석자</p>',t:['칸을 맞추려면 빈칸 대신 표의 가운데 정렬을 쓰세요.']},
  quote:{b:'<p>‘27. 1. 7. 까지, \'27년 상반기</p>',a:'<p>’27. 1. 7. 까지, ’27년 상반기</p>',t:['생략을 뜻하는 닫는 따옴표(’)를 씁니다.','말을 묶어 강조한 따옴표는 바꾸지 않습니다.']},
  compose:{b:'<p><span class="bx">11</span> 추진 배경, <span class="bx">1안</span> 직접 개발</p>',a:'<p>⑪ 추진 배경, (1안) 직접 개발</p>',t:['번호는 ①, ⑪처럼 완성된 기호나 (1안)처럼 괄호로 적으세요.']},
  pua:{b:'<p><span class="bx">?</span> 접수 건수 (다른 PC에서 깨진 모습)</p>',a:'<p>· 접수 건수</p>',t:['□ ㅇ - * ※ · 처럼 키보드나 기본 기호표에 있는 것을 쓰세요.']},
  box:{b:tb([['<b>1</b>','<b>추진 배경</b>']]),a:'<p><b><u>1. 추진 배경</u></b></p>',t:['번호와 제목은 한 줄에 이어 적습니다. 예: 참고 1. 세부 일정','꾸밈이 필요하면 상자 대신 제목 아래에 밑줄을 넣으세요.']},
  cap:{b:tb([[['&lt; 지정 개요 &gt;','colspan=2']],['대상','12개 우체국'],['절차','추천 후 지정']]),a:'<p class="c">&lt; 지정 개요 &gt;</p>'+tb([['대상','12개 우체국'],['절차','추천 후 지정']]),t:['제목만 읽어도 표 내용을 알 수 있게 적으세요. 예: &lt; 2027년 분기별 소요 예산 &gt;','단위는 제목 옆이나 항목 이름에 적으세요. 예: 예산(백만원)']},
  table:{b:tb([['항목','1월','2월','3월'],['수요조사',['',on],['',on],''],['화면 설계','',['',on],['',on]]]),a:tb([['주요일정','추진 시기'],['수요조사','’27.1월 ~ 2월'],['화면 설계','’27.2월 ~ 3월']]),t:['색을 지워도 뜻이 남는지 확인하세요.','여러 단계 분류는 “우편 → 접수 → 국내”처럼 이어 적으세요.','조직도는 “위원장: ○○○ / 간사: ○○○”처럼 두 칸짜리 표로 풀 수 있습니다.']},
  pic:{b:'<div class="chart"><i style="height:14px"></i><i style="height:22px"></i><i style="height:32px"></i></div>',a:'<div class="chart"><i style="height:14px"></i><i style="height:22px"></i><i style="height:32px"></i></div><p>(그림 설명) 이용자가 ’25년 40만 명에서 ’27년 90만 명으로 늘어난 막대그래프</p>',t:['무엇을 나타낸 그림인지, 핵심 수치와 변화 방향을 한 문장으로 적으세요.','순서도는 “① 접수 → ② 검토 → ③ 통보”처럼 글로 옮길 수 있습니다.']},
  edit:{b:'<p>ㅇ (개요) AI시대 대응, 문서 작성 체계 마련 필요</p>',a:'<p>ㅇ (개요) AI시대에 대응하여 사람과 AI가 모두 읽기 쉬운 문서 작성 체계를 마련할 필요가 있음</p>',t:['문장을 고칠 때는 누가, 무엇을 하는지 드러나게 적으면 AI가 문맥을 놓치지 않습니다.','문단 기호 순서는 □ → ㅇ → - → * 입니다.','한 문단에는 한 가지 내용만 담으세요.']},
};
/* 화면에 보이는 움직이는 예시는 되풀이해 보여 주고, 언제든 멈출 수 있게 한다 */
let moving=!matchMedia('(prefers-reduced-motion:reduce)').matches;
const replay=()=>{for(const m of document.querySelectorAll('.stage .mv')){const b=m.getBoundingClientRect(),top=document.querySelector('dialog[open]');if(b.width&&b.bottom>0&&b.top<innerHeight&&(!top||top.contains(m)))m.replaceWith(m.cloneNode(true))}};
setInterval(()=>{if(moving&&!document.hidden)replay()},6800);
/* 움직이는 예시: CSS 애니메이션. 움직임 줄이기 설정에서는 마지막 모습만 보인다 */
const MOTION={
  font:'<div class="m-swap"><span class="m-a">▯▯ ▯▯ ▯▯<small>다른 PC에서 깨진 글꼴</small></span><span class="m-b">추진 배경<small>어디서나 같은 글꼴</small></span></div>',
  sp:'<div class="m-sp">ㅇ (개요) 한 줄에 맞추려고 좁힌 자간을 원래대로 되돌립니다</div>',
  wrap:'<div class="m-wr"><p>바로 쓰기 쉬운 행정<b>문서</b></p><p><i>문서</i>&nbsp;표준을 마련</p></div>',
  space:'<div class="m-big">일<i class="m-gap"></i>정 &nbsp; 참<i class="m-gap g2"></i>석<i class="m-gap g2"></i>자</div>',
  quote:'<div class="m-wd"><s>‘</s><b>’</b>27. 1. 7. 까지</div>',
  compose:'<div class="m-big"><span class="m-num">11</span> 추진 배경</div>',
  pua:'<div class="m-big"><span class="m-pua"><i>?</i><b>·</b></span> 접수 건수</div>',
  box:'<div class="m-box"><b class="m-no">1<i>.</i></b><b class="m-ti">추진 배경</b><u></u></div>',
  cap:'<div class="m-cap"><p>&lt; 지정 개요 &gt;</p><div>대상 | 12개 우체국</div><div>절차 | 추천 후 지정</div></div>',
  table:'<div class="m-gt"><div><b>수요조사</b><span><i></i><em>’27.1월 ~ 2월</em></span></div><div><b>화면 설계</b><span><i class="r"></i><em>’27.2월 ~ 3월</em></span></div></div>',
  pic:'<div class="m-pic"><div class="chart"><i style="height:14px"></i><i style="height:22px"></i><i style="height:32px"></i></div><p>(그림 설명) 이용자가 해마다 늘어난 막대그래프</p></div>',
  words:'<div class="m-wd">’26.12.21.(<s>일</s><b>월</b>) 회의</div>',
  page:'<div class="m-pg"><div><b>1쪽</b><i></i><i></i><i></i></div><div><b>2쪽</b><em>2. 추진 계획</em><i></i><i></i></div></div>',
  tblop:'<div class="m-tb"><p><i>구분</i><i>1월</i><i class="nc">2월</i></p><p><i>접수</i><i>12건</i><i class="nc"></i></p><p class="nr"><i>배달</i><i></i><i class="nc"></i></p></div>',
  edit:'<div class="m-ed">AI시대<mark>에</mark> 대응<mark>하여</mark>, 문서 작성 체계<mark>를</mark> 마련</div>',
};
const HAND='<span class="hand"></span>';
const stage=k=>MOTION[k]?`<div class="stage" role="img" aria-label="${esc(RULES[k].t)}: 적용 전 모습이 적용 후 모습으로 바뀌는 예시"><div class="mv">${MOTION[k]}${HAND}</div><button data-mv>${moving?'멈추기':'움직이기'}</button></div>`:'';
RULES.tblop={t:'표 행·열 추가'};RULES.words={t:'날짜·표기 점검'};RULES.edit={n:'직접 수정',t:'글 고치기',q:'프로그램은 문장을 바꾸지 않습니다. 필요한 문장은 직접 고칠 수 있습니다.'};
const guideHtml=(k,ns)=>{const g=GUIDE[k],r=RULES[k];return `<div class="guide">${ns?'':stage(k)}<p class="q"><b>${r.n}</b> ${esc(r.q)}</p><details class="exb"><summary>예시 보기</summary><div class="ba"><div><h5>적용 전</h5>${g.b}</div><div><h5>적용 후</h5>${g.a}</div></div><ul>${g.t.map(x=>`<li>${x}</li>`).join('')}</ul></details></div>`};

/* 상태 */
let doc=null,list=[],fname='',sel=null,filt='',just=null,seq=0,view={},maps={},dirty=false,gen=0,editing=null,lastReport=null;
const vis=()=>list.filter(c=>!c.hide),pending=()=>list.filter(c=>c.st==='wait'),shown=c=>c.st==='ok'||(c.st==='wait'&&c.kind!=='input'&&$('#showWait').checked),done=c=>c.st==='ok';
const inputReady=c=>c.kind!=='input'||c.val.trim();

/* 한글 쪽 보기(rhwp) */
let ctx,lf='';globalThis.measureTextWidth=(f,t)=>{ctx=ctx||document.createElement('canvas').getContext('2d');if(f!==lf){ctx.font=f;lf=f}return ctx.measureText(t).width};
let engine;
function loadEngine(){return engine=engine||(async()=>{const t=$('#wasm').textContent.trim(),b=Uint8Array.from(atob(t),c=>c.charCodeAt(0));$('#wasm').textContent='';await RHWP.init({module_or_path:await new Response(new (globalThis['xz-decompress'].XzReadableStream)(new Blob([b]).stream())).arrayBuffer()})})()}
function keyMap(set){ // 쪽 보기의 문단 위치 → 원본 XML 문단
  const secs=set.secs.map(s=>ch(s.documentElement,'p')),memo=new Map(),cellsOf=o=>memo.get(o)||memo.set(o,cells(o)).get(o); // 큰 표에서 글 조각마다 칸을 다시 세지 않게 한다
  return (r,any)=>{
    let p=secs[r.secIdx]&&secs[r.secIdx][r.cellPath&&r.cellPath.length?r.parentParaIdx:r.paraIdx];if(!p)return null;
    const has=q=>any||r.text.trim()===''?ptext(q).trim()==='':ptext(q).includes(r.text.trim());
    if(!r.cellPath||!r.cellPath.length)return has(p)?p:null;
    let cand=[p];
    for(const c of r.cellPath){const nx=[];for(const q of cand)for(const run of ch(q,'run'))for(const o of run.children){
      if(o.localName==='tbl'){const tc=cellsOf(o)[c.cellIndex],x=tc&&cps(tc)[c.cellParaIndex];if(x)nx.push(x)}
      else if(o.localName==='rect'){const x=boxPs(o)[c.cellParaIndex];if(x)nx.push(x)}
      else if(o.localName==='ctrl')for(const t of all(o,'tbl').slice(0,1)){const tc=cells(t)[c.cellIndex],x=tc&&cps(tc)[c.cellParaIndex];if(x)nx.push(x)}}cand=nx}
    return cand.find(has)||null;
  };
}
function objsOn(d,i,km,out){ // 쪽에 놓인 표와 그림의 자리. 원본 XML의 표·그림과 짝짓는다
  const by=new Map();for(const o of JSON.parse(d.getPageControlLayout(i)).controls){const t={table:'tbl',image:'pic'}[o.type];if(!t||o.headerFooter)continue;const h=km(o,true);if(h)(by.get(h)||by.set(h,{tbl:[],pic:[]}).get(h))[t].push(o)}
  for(const [h,x] of by)for(const t of ['tbl','pic']){const E=all(h,t).filter(e=>hostP(e)===h),ids=[...new Set(x[t].map(o=>o.controlIdx))].sort((a,b)=>a-b);if(E.length===ids.length)for(const o of x[t]){const kk=E[ids.indexOf(o.controlIdx)].getAttribute(K);if(!out.has(kk))out.set(kk,{i,x:o.x,y:o.y,w:o.w,h:o.h})}}
}
async function showDoc(side,blob,set){
  await loadEngine();const box=$('#'+side),old=view[side];
  const d=new RHWP.HwpDocument(new Uint8Array(await blob.arrayBuffer())),n=d.pageCount(),km=keyMap(set),v={d,n,pages:[],keys:new Map(),objs:new Map(),urls:[],txt:new Map()};
  for(let i=0;i<n;i++){
    const inf=JSON.parse(d.getPageInfo(i)),pg={w:inf.width||793.7,h:inf.height||1122.5,rects:[],runs:[]},lines=new Map();
    for(const r of JSON.parse(d.getPageTextLayout(i)).runs){if(!r.text&&(side==='before'||r.w<4))continue;const p=km(r);if(!p)continue;if(!r.text){const al=c1(headInfo(set.head).paras.get(p.getAttribute('paraPrIDRef'))||p,'align'),h=al&&al.getAttribute('horizontal');r.x-=h==='CENTER'?r.w/2:h==='RIGHT'?r.w:0}if(side==='after'&&r.text){const kk=p.getAttribute(K),T=v.txt.get(kk)||v.txt.set(kk,{t:ptext(p),pos:0}).get(kk),at=T.t.indexOf(r.text,T.pos);if(at>=0){T.pos=at+r.text.length;pg.runs.push({k:kk,at,n:r.text.length,cx:r.charX||[],x:r.x,y:r.y,w:r.w,h:r.h,f:r.fontFamily,s:r.fontSize,b:r.bold,it:r.italic,u:r.underline,ls:r.letterSpacing,c:r.textColor})}}const k=p.getAttribute(K),lk=k+'|'+Math.round((r.y+r.h)/6);const l=lines.get(lk);
      if(l){const x2=Math.max(l.x+l.w,r.x+r.w);l.x=Math.min(l.x,r.x);l.w=x2-l.x;l.y=Math.min(l.y,r.y);l.h=Math.max(l.h,r.h)}else lines.set(lk,{k,x:r.x,y:r.y,w:r.w,h:r.h,e:!r.text})}
        objsOn(d,i,km,v.objs);
    pg.rects=[...lines.values()];for(const l of pg.rects)if(!v.keys.has(l.k))v.keys.set(l.k,{i,y:l.y});v.pages.push(pg);
  }
  view[side]=v;while(box.children.length>n)box.lastChild.remove();
  const w=()=>Math.max(300,box.clientWidth-28);
  v.pages.forEach((pg,i)=>{let e=box.children[i];if(!e){e=document.createElement('div');e.className='page';e.innerHTML='<img alt=""><div class="ov"></div><span class="pn"></span>';box.append(e)}
    e.style.aspectRatio=`${pg.w}/${pg.h}`;e.dataset.i=i;e.querySelector('.pn').textContent=`${i+1} / ${n}`;e.querySelector('img').alt=`${side==='before'?'원본':'변환본'} ${i+1}쪽`;delete e.dataset.r});
  if(v.obs)v.obs.disconnect();if(old){old.obs&&old.obs.disconnect();old.urls.forEach(u=>setTimeout(()=>URL.revokeObjectURL(u),1500));old.d.free()}
  v.obs=new IntersectionObserver(es=>{for(const e of es)if(e.isIntersecting&&!e.target.dataset.r&&view[side]===v){e.target.dataset.r=1;const u=URL.createObjectURL(new Blob([d.renderPageSvg(+e.target.dataset.i)],{type:'image/svg+xml'}));v.urls.push(u);e.target.querySelector('img').src=u}},{root:box,rootMargin:'900px'});
  for(const e of box.children)v.obs.observe(e);
}
/* 문단별로 어떤 수정이 걸려 있는지 */
function keysOf(c,set,side){
  const o=new Set();if(c.items)c.items.forEach(x=>!x.off&&o.add(x.k));
  if(c.k){const e=byKey(set,c.k);if(e){if(e.localName==='p')o.add(c.k);else{all(e,'p').forEach(p=>o.add(p.getAttribute(K)));if(!o.size||c.op==='pic'||c.op==='addcap'){let h=hostP(e);if(c.op==='pic'||!all(e,'p').length)for(let n=h;n;n=n.previousElementSibling)if(ptext(n).trim()){o.add(n.getAttribute(K));break}}}}}
  if(side==='after')for(const s of set.secs)for(const p of s.querySelectorAll('[data-c]'))if(p.getAttribute('data-c').split(' ').includes(c.id))o.add(p.getAttribute(K));
  if(c.to)o.add(c.to);return o;
}
function paint(){
  for(const side of ['before','after']){
    const v=view[side],set=side==='before'?doc:maps.set;if(!v||!set)continue;
    const km=new Map(),sb=sel&&!filt&&sel.k&&v.objs.get(sel.k);for(const c of list){if(c===sel&&sb)continue;if(c!==sel&&!(c.kind==='edit'||c.kind==='check'&&c.st==='ok'&&filt==='check'))continue;for(const k of keysOf(c,set,side)){(km.get(k)||km.set(k,[]).get(k)).push(c)}}
    const ps=new Map(),fl=fontOn;if(fl)for(const s of set.secs)for(const p of all(s,'p'))ps.set(p.getAttribute(K),p);
    v.pages.forEach((pg,i)=>{const ov=$('#'+side).children[i].querySelector('.ov');let lastF='';
      ov.innerHTML=pg.rects.map(r=>{const cs=(km.get(r.k)||[]).filter(c=>!r.e||c.kind==='edit'),hit=sel&&cs.includes(sel),c=hit?sel:cs[0];
        let lb='',bg='';if(fl&&ps.get(r.k)){const f=fontRuns(set,ps.get(r.k))[0],n=f&&`${f.face} ${f.size}pt`;if(f&&!r.e)bg=`;background:${faceCol(f.face)}2e`;if(n&&n!==lastF){lastF=n;lb=`<b class="fl" style="background:${faceCol(f.face)};left:${r.x/pg.w*100}%;top:${r.y/pg.h*100}%">${esc(n)}</b>`}}
        return lb+`<i data-k="${esc(r.k)}" ${c?`data-c="${esc(c.id)}"`:''} class="${c?(c.kind==='edit'?'':c.st==='wait'?'wt':c.st==='no'?'no':'ok'):''}${hit?' hit':''}${editing&&editing.k===r.k&&side==='after'?' cur':''}" style="left:${r.x/pg.w*100}%;top:${r.y/pg.h*100}%;width:${r.w/pg.w*100}%;height:${r.h/pg.h*100}%${c?'':bg}"></i>`}).join('')+(side==='after'?($('#showWord').checked?wordMarks(pg):'')+pinMarks(pg,i):sb&&sb.i===i?markBox(sb,pg,just?'fin':'on'):'')});
  }
  const G=$('#after .gh');if(G)typing(G,'',G.dataset.t,true,250);
  place();
}
function scrollTo(side,ks,at){const f=at?.1:.3;const v=view[side];if(!v)return;let b=at||null;if(!b)for(const k of ks){const a=v.keys.get(k);if(a&&(!b||a.i<b.i||a.i===b.i&&a.y<b.y))b=a}if(!b)return;const box=$('#'+side),e=box.children[b.i];if(!e)return;lock=performance.now()+700;box.scrollTo({top:e.offsetTop+b.y/v.pages[b.i].h*e.offsetHeight-box.clientHeight*f,behavior:'smooth'})}
let lock=0;
function sync(from,to){if(performance.now()<lock||!$('#sync').checked)return;const v=view[from],w=view[to];if(!v||!w)return;const A=$('#'+from),B=$('#'+to),pos=(vv,box,a)=>box.children[a.i].offsetTop+a.y/vv.pages[a.i].h*box.children[a.i].offsetHeight;
  let best=null,bd=1e9;for(const [k,a] of v.keys){if(!w.keys.has(k)||!A.children[a.i])continue;const d=Math.abs(pos(v,A,a)-A.scrollTop-A.clientHeight*.25);if(d<bd){bd=d;best=k}}
  if(best){const t=pos(w,B,w.keys.get(best))-(pos(v,A,v.keys.get(best))-A.scrollTop);syncing=to;B.scrollTop=t;requestAnimationFrame(()=>requestAnimationFrame(()=>syncing=null))}}
let syncing=null;

/* 다시 만들기: 결정이 바뀔 때마다 원본에서 새로 변환한다 */
let timer;const refresh=(ms=60)=>{clearTimeout(timer);timer=setTimeout(()=>editing&&performance.now()-typed<1100?refresh(400):rebuild(),ms)};let typed=0;
async function rebuild(){
  const g=++gen;$('#busy').hidden=false;await new Promise(r=>setTimeout(r));
  try{const plan=await computeFit(shown);if(!plan||g!==gen)return;useFit(plan);renderKeep();const set=build(doc,list,shown),p=await pack(doc,set,doc.seg);if(g!==gen)return;maps.set=set;await showDoc('after',p.blob,set);if(g===gen){document.querySelectorAll('.frz').forEach(x=>x.remove());placeEt();runWords();renderList();paint();renderPop(true);if(fresh&&just)morph(just);else if(sel&&sel.st==='wait'&&!filt)morph(sel);fresh=false;$('#pgs').textContent=`${view.before.n}쪽 → ${view.after.n}쪽`;$('#pgs').className=view.before.n===view.after.n?'same':'diff';fontLegend()}}
  catch(e){console.error(e);toast('변환본을 그리지 못했습니다: '+(e.message||e)+' 방금 바꾼 항목을 되돌려 보세요.')}
  if(g===gen)$('#busy').hidden=true;
}

/* 입력 중인 칸을 건드리지 않고 목록을 새로 그린다 */
function renderKeep(){if($('#side').contains(document.activeElement)&&/TEXTAREA|INPUT/.test(document.activeElement.tagName))return;const t=$('#list').scrollTop;renderList();$('#list').scrollTop=t}
/* 글꼴 표시: 글에 마우스를 올리면 바로 옆에, [글꼴 표시]를 켜면 문서 전체에 색과 이름으로 */
let fontOn=false,tipT=0,tipE=null;
const FC=['#1f6fb2','#b3541e','#2c7a4b','#8a3ea8','#a11d4b','#5b6b00','#00797a','#5a5a5a'],faceNo=new Map(),faceCol=f=>{if(!faceNo.has(f))faceNo.set(f,faceNo.size);return FC[Math.min(faceNo.get(f),FC.length-1)]};
function fontLegend(){
  $('#showFont').setAttribute('aria-pressed',fontOn);
  for(const e of document.querySelectorAll('.fleg')){e.hidden=!fontOn||!maps.set;if(e.hidden)continue;const st=fontStat(e.dataset.s==='before'?doc:maps.set);
    e.innerHTML=st.slice(0,7).map(([f,x])=>{const z=[...x.size.keys()].map(Number).sort((a,b)=>a-b);return `<span><i style="background:${faceCol(f)}"></i>${esc(f)} <small>${z[0]===z.at(-1)?z[0]:z[0]+'~'+z.at(-1)}pt${OKF.includes(f)?'':', 한글 전용 등'}</small></span>`}).join('')+(st.length>7?`<small>외 ${st.length-7}개</small>`:'')+(e.dataset.s==='after'?'<small>화면에만 보이는 색입니다</small><button data-fonts style="padding:0 8px;font-size:12px">자세히</button>':'')}
  place();
}
function hideTip(){clearTimeout(tipT);tipE=null;$('#tip').hidden=true}
function fontTip(i){ // 줄 오른쪽에 자리가 있으면 그 옆에, 없으면 줄 위에. 오른쪽 여백의 결정 표시는 가리지 않는다
  const k=i.dataset.k;let p=byKey(doc,k),q=maps.set&&byKey(maps.set,k);const big=e=>e&&(e.localName==='p'?e:all(e,'p').sort((a,b)=>ptext(b).trim().length-ptext(a).trim().length)[0]);
  if(!p&&q){const c=list.find(c=>c.k&&c.op!=='addcap'&&c.op!=='pic'&&c.kind!=='edit'&&(q.getAttribute('data-c')||'').split(' ').includes(c.id));p=c&&big(byKey(doc,c.k))}
  else if(p&&!q&&maps.set){const c=list.find(c=>{const e=c.st==='ok'&&c.k&&byKey(doc,c.k);return e&&e!==p&&e.contains(p)});q=c&&marked(maps.set,c)[0]}
  const x=p&&fontText(doc,p),y=q&&fontText(maps.set,q),t=$('#tip');if(!x&&!y||!i.isConnected)return;
  const no=[...new Set([...(x?fontRuns(doc,p):[]),...(y?fontRuns(maps.set,q):[])].map(r=>r.face))].filter(f=>!hasFont(f));
  t.innerHTML=(x&&y&&x===y?`<div><span>글꼴</span><b>${esc(x)}</b><span></span><span>원본과 같습니다</span></div>`:`<div><span>원본</span><b>${esc(x||'없음')}</b><span>변환본</span><b class="to">${esc(y||'없음')}</b></div>`)+(no.length?`<p>이 PC에 없어 비슷한 글꼴로 보이는 중: ${esc(no.join(', '))}</p>`:'')+(i.closest('#after')?`<p class="cl">${list.some(c=>c.kind==='edit'&&(c.k===k&&c.op==='edit'||k===`n1_${c.id}`))?'직접 고친 글입니다. ':''}누르면 바로 고칠 수 있습니다</p>`:'');t.hidden=false;
  const r=i.getBoundingClientRect(),g=i.closest('.page').getBoundingClientRect(),w=t.offsetWidth,h=t.offsetHeight,R=Math.min(g.right-g.width*.085,innerWidth-8);
  let l=r.right+10,a=r.top+r.height/2-h/2;if(l+w>R){l=Math.min(r.left,R-w);a=r.top-h-5;if(a<g.top&&a<120||a<100)a=r.bottom+5}
  t.style.left=Math.max(6,l)+'px';t.style.top=Math.max(6,Math.min(a,innerHeight-h-6))+'px';
}
function fontList(){
  const T=(n,set)=>`<h3>${n}</h3><table class="t"><tr><th>글꼴</th><th>크기</th><th>글자 수</th><th>호환</th><th>이 PC</th></tr>${fontStat(set).map(([f,e])=>`<tr><td>${esc(f)}</td><td>${[...e.size].sort((a,b)=>b[1]-a[1]).slice(0,8).map(x=>x[0]+'pt').join(', ')}${e.size.size>8?` 외 ${e.size.size-8}가지`:''}</td><td>${e.n.toLocaleString('ko-KR')}</td><td>${OKF.includes(f)?'범용':'<b class="red">한글 전용 등</b>'}</td><td>${hasFont(f)?'있음':'없음'}</td></tr>`).join('')}</table>`;
  $('#ftBody').innerHTML='<p class="muted">파일에 지정된 글꼴입니다. “이 PC: 없음”인 글꼴은 화면에서 비슷한 글꼴로 대신 그리지만, 저장되는 파일에는 여기 적힌 글꼴이 그대로 들어갑니다.</p>'+T('원본',doc)+T('변환본',maps.set||doc);$('#ft').showModal();
}

/* 날짜·표기 점검: 표시만 하고, 고칠지는 사람이 정한다 */
let words=[],wsel=null,wopen=false;const wskip=new Set();
function runWords(){if(!maps.set)return;words=checkWords(maps.set,wskip);const n=words.length;$('#wbtn').innerHTML=`날짜·표기 점검 ${n?`<b class="wn">${n}</b>`:0}`;if(wsel)wsel=words.find(x=>x.k===wsel.k&&x.a===wsel.a&&x.w===wsel.w)||null;if(wopen)renderWords()}
/* 문서 위 문구 표시: 확실한 오류는 꼬리표로, 단순 의심은 작은 물음표로 띄운다. 글자에는 색을 입히지 않는다 */
const seenW=new Set(),wid=x=>x.k+'|'+x.a+'|'+x.w,tagText=x=>x.day?`요일 확인: ${x.day}요일`:x.t==='날짜'&&!x.fix?'없는 날짜':`→ ${x.fix||'확인'}`;
const wordSpan=(pg,x)=>{const o=[];for(const r of pg.runs){if(r.k!==x.k)continue;const a=Math.max(x.a,r.at)-r.at,b=Math.min(x.b,r.at+r.n)-r.at;if(a>=b)continue;const X=i=>r.cx[i]??r.w,l=o.at(-1),n={x:r.x+X(a),y:r.y,w:X(b)-X(a),h:r.h};if(l&&Math.abs(l.y+l.h-n.y-n.h)<6){l.w=n.x+n.w-l.x;l.h=Math.max(l.h,n.h);l.y=Math.min(l.y,n.y)}else o.push(n)}return o};
function wordMarks(pg){
  const ks=new Set(pg.runs.map(r=>r.k)),P=(v,t)=>v/t*100+'%';let h='',n=0;const pw=$('#after').children[0],z=pg.w/((pw&&pw.offsetWidth)||pg.w),row=new Map(),spot=(b,t)=>{const half=([...t].reduce((a,c)=>a+(/[가-힣]/.test(c)?11:6),0)+18)/2*z,r=Math.round(b.y/8),c=Math.max(b.x+b.w/2,(row.get(r)??-1e9)+half);row.set(r,c+half+3*z);return c};
  for(const x of words){if(!ks.has(x.k)||editing&&editing.k===x.k)continue;const B=wordSpan(pg,x),b=B[0];if(!b)continue;const i=words.indexOf(x),on=x===wsel?' on':'',nw=seenW.has(wid(x))?'':' new';
    h+=B.map(b=>`<u class="wm${on}" style="left:${P(b.x-2,pg.w)};top:${P(b.y-1,pg.h)};width:${P(b.w+4,pg.w)};height:${P(b.h+3,pg.h)}"></u>`).join('');
    h+=`<button class="wtag${on}${nw}" data-wt="${i}" style="left:${P(spot(b,tagText(x)),pg.w)};top:${P(b.y,pg.h)};${nw?`animation-delay:${Math.min(n++,8)*70}ms`:''}" title="${esc(x.m)}. 출력되지 않는 표시입니다">${esc(tagText(x))}</button>`;
    if(nw)setTimeout(()=>seenW.add(wid(x)),1600)}
  return h;
}
const wordBox=x=>{const v=view.after;if(v)for(let i=0;i<v.pages.length;i++){const b=wordSpan(v.pages[i],x)[0];if(b)return{i,...b}}return null};
const wordActs=x=>`<div class="act">${(x.fix?[x.fix]:[]).map(f=>`<button class="yes" data-w="fix" data-f="${esc(f)}">‘${esc(f)}’로 고치기</button>`).join('')}<button data-w="edit">직접 고치기</button><button data-w="skip">이곳만 넘어가기</button></div>`;
/* 사람이 고치는 것처럼: 틀린 글자만 지우고 새 글자를 쳐 넣은 뒤, 고친 모습을 오래 보여 준다 */
const nap=ms=>new Promise(r=>setTimeout(r,ms));
async function typing(el,from,to,loop,first=450){
  const show=(t,c)=>{el.textContent=t;if(c)el.insertAdjacentHTML('beforeend','<span class="tc"></span>')};if(!moving){show(to);return}
  const me=el._t={},on=()=>el._t===me&&el.isConnected;let p=0;while(p<from.length&&p<to.length&&from[p]===to[p])p++;let q=0;while(q<from.length-p&&q<to.length-p&&from.at(-1-q)===to.at(-1-q))q++;
  const A=from.slice(0,p),Z=q?from.slice(-q):'',mid=(m,ok)=>{el.innerHTML=esc(A)+(m?`<mark class="${ok?'ok':''}">${esc(m)}</mark>`:'')+'<span class="tc"></span>'+esc(Z)};
  do{mid(from.slice(p,from.length-q));await nap(first);for(let i=from.length-q-p-1;i>=0&&on();i--){mid(from.slice(p,p+i));await nap(80)}
    const n=to.slice(p,to.length-q);for(let i=1;i<=n.length&&on();i++){mid(n.slice(0,i),true);await nap(n.length>14?45:110)}
    if(!on())return;if(!loop)return;await nap(3600)}while(on()&&moving);
}
async function typeOn(x,b,to){ // 문서의 그 자리에서 고쳐 쓴다
  if(!b||!moving)return;const e=$('#after').children[b.i],pg=view.after.pages[b.i],r=pg.runs.find(r=>r.k===x.k&&r.at<=x.a&&r.at+r.n>x.a);if(!e||!r)return;const z=e.offsetHeight/pg.h,d=document.createElement('div');d.className='frz tyn';
  d.style.cssText=`left:${b.x*z-2}px;top:${b.y*z-3}px;min-width:${b.w*z+4}px;height:${b.h*z+6}px;line-height:${b.h*z+6}px;font-size:${r.s*z}px;letter-spacing:${(r.ls||0)*z}px;font-family:${family(r.f)};font-weight:${r.b?700:400}`;e.append(d);await typing(d,x.w,to,false,260);await nap(500);
}
function openWords(){if(editing)closeEdit();sel=just=null;wopen=true;setPanel('');$('#side').classList.add('wording');renderWords()}
function closeWords(){wopen=false;wsel=null;$('#side').classList.remove('wording');setPanel(filt);paint()}
function renderWords(){
  const box=$('#words'),top=box.scrollTop;
  box.innerHTML=`<div class="eh"><h2>날짜·표기 점검</h2><button data-w="close">닫기</button></div>${stage('words')}<p class="muted">날짜와 요일, 없는 날짜, 시간과 금액 표기, 자주 틀리는 말을 찾습니다. 일반 오타는 찾지 않습니다.</p>${words.length?'':'<p><b>틀린 곳을 찾지 못했습니다.</b></p>'}<ul class="wl">${words.map((x,i)=>{const t=ptext(byKey(maps.set,x.k));
    return `<li class="wi ${x===wsel?'on':''}"><button class="wg" data-w="go" data-i="${i}">${esc(t.slice(Math.max(0,x.a-10),x.a))}<mark>${esc(x.w)}</mark>${esc(t.slice(x.b,x.b+10))}</button>${x===wsel?`<p>${esc(x.m)}</p>${wordActs(x)}`:''}</li>`}).join('')}</ul>`;
  box.scrollTop=top;
}
function setTextOf(k,val){ // 사용자가 고르거나 적은 글로 문단을 바꾼다
  snap();const own=list.find(c=>c.op==='insp'&&k===`n1_${c.id}`),cur=list.find(c=>c.op==='edit'&&c.k===k),t0=ptext(byKey(maps.set,k));
  if(own)Object.assign(own,{val,a:val});else if(cur)Object.assign(cur,{val,a:val});else list.push({id:'edit'+(++seq),op:'edit',k,rule:'edit',kind:'edit',st:'ok',memo:'',title:'글 고침',val,f:{},del:false,b0:t0,b:t0,a:val});dirty=true;
}
function wordClick(e){
  const b=e.target.closest('[data-w]');if(!b)return;const w=b.dataset.w,x=wsel;
  if(w==='close'){if(wopen)return closeWords();wsel=null;renderPop();paint();return}
  if(w==='go'){wsel=words[+b.dataset.i];renderWords();paint();scrollTo('after',[wsel.k]);scrollTo('before',[wsel.k]);return}
  if(w==='edit'){closeWords();openEdit(x.k);caret(x.a,x.b);return}
  if(w==='fix'){const t=ptext(byKey(maps.set,x.k));setTextOf(x.k,t.slice(0,x.a)+b.dataset.f+t.slice(x.b));toast(`‘${x.w}’을(를) ‘${b.dataset.f}’로 고쳤습니다. [직접 고친 곳]에서 취소할 수 있습니다.`);const box=wordBox(x),to=b.dataset.f;wsel=null;renderPop();renderList();paint();typeOn(x,box,to).then(()=>rebuild());return}
  if(w==='skip')wskip.add(x.k+'|'+x.w);wsel=null;runWords();renderPop();paint();
}

/* 왼쪽 목록 */
const KN={auto:'서식',check:'확인',input:'입력',see:'직접 확인',edit:'직접 수정'},SN=c=>c.kind==='see'?{ok:c.touched?'확인함':'참고',wait:'확인 전',no:'확인함'}[c.st]:{ok:!c.touched&&['auto','check'].includes(c.kind)?'자동 적용':'승인',wait:'결정 전',no:'원문 유지'}[c.st];
function card(c){
  const o=c===sel,r=RULES[c.rule];
  let h=`<li class="card ${c.st} ${o?'open':''}" data-id="${esc(c.id)}"><button class="hd" aria-expanded="${o}"><span class="tag k-${c.kind}">${KN[c.kind]}</span><span class="tt">${esc(c.title)}${c.items&&c.items.length>1?` <small>${c.items.filter(x=>!x.off).length}곳</small>`:''}</span><span class="st">${SN(c)}</span></button>`;
  return h+(o?`<div class="bd">${body(c)}</div></li>`:(c.b&&c.kind!=='auto'?`<p class="pv">${esc(cut(c.b,44))}</p>`:'')+'</li>');
}
/* 항목 내용: 목록에서 펼친 모습과 문서 위에 뜬 창이 같이 쓴다 */
function body(c,pop){
  let h='';const r=RULES[c.rule];
  if(c.lost)h+='<p class="warn">고친 문단이 지금 변환본에 없습니다. 연결된 다른 항목을 되돌렸는지 확인하세요.</p>';
  if(c.kind==='input')h+=`<p class="muted">${esc(c.b||'')}</p>${!pop&&c.img&&doc.imgs[c.img]?`<img class="thumb" src="${doc.imgs[c.img]}" alt="설명이 필요한 그림">`:''}<label>넣을 글<textarea class="val" rows="2" placeholder="${esc(c.ph)}">${esc(c.val)}</textarea></label>`;
  else if(c.b||c.a)h+=`<dl class="ch"><dt>전</dt><dd>${esc(c.b)}</dd>${c.a?`<dt>후</dt><dd>${esc(c.a)}</dd>`:''}</dl>`;
  if(c.ways)h+=`<fieldset class="ways"><legend>바꾸는 방법</legend>${Object.entries(c.ways).map(([k,v])=>`<label><input type="radio" name="way" value="${k}" ${c.way===k?'checked':''}>${esc(v)}</label>`).join('')}</fieldset>`;
  if(c.rows)h+=(pop?`<details class="rw"><summary>옮긴 내용 ${c.rows.length}줄 확인</summary>`:'')+`<div class="rows"><table>${c.rows.map(x=>`<tr><td>${esc(x[0])}</td><td>${esc(x[1])}</td></tr>`).join('')}</table></div>`+(pop?'</details>':'');
  if(c.items&&c.items.length)h+=`<details ${c.text?'open':''}><summary>해당하는 곳 ${c.items.length}곳 ${c.kind==='see'?'':'(체크를 풀면 그곳만 원문 유지)'}</summary><ul class="its">${c.items.slice(0,300).map((x,i)=>`<li>${c.kind==='see'?'':`<input type="checkbox" data-i="${i}" ${x.off?'':'checked'} aria-label="적용">`}<button data-go="${esc(x.k)}">${x.b?`<s>${esc(x.b)}</s><br>${esc(x.a)}`:esc(x.t)}${x.d?`<small>${esc(x.d)}</small>`:''}</button></li>`).join('')}</ul>${c.items.length>300?`<p class="muted">나머지 ${c.items.length-300}곳은 목록에서 줄였습니다. 모두 함께 적용됩니다.</p>`:''}</details>`;
  if(c.note)h+=`<p class="note">${esc(c.note)}</p>`;
  h+=c.kind==='see'?`<div class="act"><button class="yes" data-a="ok">확인했음</button></div>`:c.kind==='edit'?`<div class="act">${c.op==='tblop'?'':'<button data-a="reedit">다시 고치기</button>'}<button class="nob" data-a="del">수정 취소</button></div>`:`<div class="act"><button class="yes" data-a="ok" ${c.st==='ok'?'disabled':''}>${c.kind==='input'?'이 글로 적용':'적용'}</button><button class="nob" data-a="no" ${c.st==='no'?'disabled':''}>원문 유지</button></div>`;
  const memo=`<label class="memo">검토 메모<input class="mm" value="${esc(c.memo)}" placeholder="선택 사항. 검토 기록에 남습니다"></label>`;
  if(pop)return h+(GUIDE[c.rule]&&r?`<details class="exb gx"><summary>예시 보기</summary>${guideHtml(c.rule).replace(/<details.*?<\/summary>|<\/details>/g,'')}</details>`:'')+`<details><summary>메모 남기기</summary>${memo}</details>`;
  return h+memo+(GUIDE[c.rule]&&r?`<h4>안내</h4>${guideHtml(c.rule)}`:'');
}
const GR={auto:'auto',check:'check',input:'check',see:'check',edit:'edit'},GN={auto:'자동 적용된 서식',check:'구조·표기',edit:'직접 고친 곳'};
function setPanel(f){ // 왼쪽 칸은 누를 때만 연다. 폭이 바뀌어도 보던 곳을 지킨다
  filt=f;const m=$('main'),o=!!f||wopen;if(m.classList.contains('open')===o)return;
  const P=['before','after'].map(s=>{const b=$('#'+s);return[b,b.scrollTop/(b.scrollHeight||1)]});m.classList.toggle('open',o);lock=performance.now()+200;for(const [b,r] of P)b.scrollTop=r*b.scrollHeight;place();
}
function togglePanel(f){if(wopen)closeWords();if(editing)closeEdit();sel=just=null;setPanel(filt===f?'':f);renderList();paint();renderPop()}
function renderList(){
  if(!doc)return;const n=pending().length,V=vis();
  $('#prog').innerHTML=n?`<b>결정할 곳 ${n}곳</b><button data-n="-1">이전</button><button class="pri" data-n="1">${sel&&sel.st==='wait'?'다음':'차례로 보기'}</button><button data-n="0">남은 곳 모두 원문 유지</button>`:'<b class="dn">결정할 곳이 없습니다</b><span class="muted">오른쪽 위 [최종본 만들기]를 누르세요.</span>';
  document.querySelectorAll('#filt [data-f]').forEach(b=>{const f=b.dataset.f,m=V.filter(c=>GR[c.kind]===f).length;b.setAttribute('aria-pressed',f===filt);b.textContent=`${GN[f]} ${m}`;b.hidden=f==='edit'&&!m&&filt!==f});$('#wbtn').setAttribute('aria-pressed',wopen);
  $('#undo').disabled=!undoS.length;$('#redo').disabled=!redoS.length;
  if(!filt)return;$('#sht').textContent=GN[filt];
  $('#list').innerHTML=(filt==='auto'?'<li class="grp">원문 모양을 지키며 자동으로 바꾼 내용입니다. <button data-rc="again">요약 다시 보기</button></li>':'')+V.filter(c=>GR[c.kind]===filt).map(card).join('')||'<li class="empty">해당하는 항목이 없습니다.</li>';
}
/* 문서 위 표시: 결정할 곳마다 번호를 띄우고, 누르면 그 자리에서 고른다 */
const textBox=(ks,s='after')=>{const v=view[s];if(!v)return null;for(let i=0;i<v.pages.length;i++){const R=v.pages[i].rects.filter(r=>ks.has(r.k));if(R.length){const x=Math.min(...R.map(r=>r.x)),y=Math.min(...R.map(r=>r.y));return{i,x,y,w:Math.max(...R.map(r=>r.x+r.w))-x,h:Math.max(...R.map(r=>r.y+r.h))-y}}}return null};
const boxOf=(c,s='after')=>{const v=view[s],set=s==='after'?maps.set:doc;if(!v||!set)return null;let b=c.k&&v.objs.get(c.k);
  if(s==='after'&&c.st==='ok'){const t=textBox(new Set(marked(set,c).map(p=>p.getAttribute(K))));if(b&&t&&t.i===b.i){const x=Math.min(b.x,t.x),y=Math.min(b.y,t.y);b={i:b.i,x,y,w:Math.max(b.x+b.w,t.x+t.w)-x,h:Math.max(b.y+b.h,t.y+t.h)-y}}}
  return b||textBox(keysOf(c,set,s),s)};
const marked=(set,c)=>set.secs.flatMap(s=>[...s.querySelectorAll('[data-c]')].filter(p=>p.getAttribute('data-c').split(' ').includes(c.id)));
const posOf=c=>{const b=boxOf(c);return b?b.i*1e5+b.y:1e9},todo=()=>pending().map(c=>[posOf(c),c]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]);
const PN={addcap:'제목',pic:'설명',gantt:'일정표',see:'확인'};
const markBox=(b,pg,k)=>`<em class="${k}" style="left:${(b.x-4)/pg.w*100}%;top:${(b.y-3)/pg.h*100}%;width:${(b.w+8)/pg.w*100}%;height:${(b.h+6)/pg.h*100}%"></em>`;
function pinMarks(pg,i){
  let h='',last=-99;const Y=[],L=todo(),H=$('#after').children[i].offsetHeight||1000,at=(b,k)=>markBox(b,pg,k);
  L.forEach((c,n)=>{const b=boxOf(c);if(!b||b.i!==i)return;const on=c===sel?'on':'',y=Math.max(b.y/pg.h*100,last+2600/H);last=y;Y.push(y);h+=at(b,on)+`<button class="pin ${on}" data-pin="${esc(c.id)}" style="top:${y}%" aria-label="${n+1}번 ${esc(c.title)}"><b>${n+1}</b>${PN[c.op]||'확인'}</button>`});
  if(just){const b=boxOf(just);if(b&&b.i===i)h+=at(b,'fin')}
  for(const c of list){if(c.st!=='ok'||!c.touched||!['check','input','see'].includes(c.kind)||c.hide)continue;const b=boxOf(c);if(!b||b.i!==i)continue;let y=b.y/pg.h*100;while(Y.some(v=>Math.abs(v-y)<2500/H))y+=2600/H;Y.push(y);h+=`<button class="pin dn ${c===just?'on':''}" data-pin="${esc(c.id)}" style="top:${y}%" aria-label="적용함: ${esc(c.title)}" title="적용함. 누르면 되돌릴 수 있습니다">✓</button>`}
  const E=new Set();for(const c of list){if(c.kind!=='edit')continue;for(const k of keysOf(c,maps.set,'after')){const r=pg.rects.find(r=>r.k===k);if(!r||E.has(Math.round(r.y)))continue;E.add(Math.round(r.y));h+=`<button class="pen" data-pen="${esc(k)}" style="top:${r.y/pg.h*100}%" aria-label="직접 고친 곳" title="직접 고친 곳. 출력되지 않는 표시입니다">✎</button>`;break}}
  // 들어갈 글이 들어갈 자리에 미리 써진다
  if(sel&&sel.kind==='input'&&sel.st==='wait'&&!filt){const b=boxOf(sel);if(b&&b.i===i)h+=`<span class="gh" style="left:${b.x/pg.w*100}%;width:${b.w/pg.w*100}%;font-size:${H*.0135}px;${sel.op==='pic'?`top:${(b.y+b.h+5)/pg.h*100}%`:`bottom:${100-(b.y-5)/pg.h*100}%`}" data-t="${ghost(sel)}">${ghost(sel)}</span>`}
  return h;
}
const ghost=c=>esc(c.val.trim()||(c.op==='pic'?'(그림 설명) 여기에 들어갑니다':'< 여기에 표 제목이 들어갑니다 >'));
/* 문서 위에서 원본 모습이 변환본 모습으로 바뀌는 움직임. 짧게 한 번만 보이고, 기다리지 않고 바로 넘어갈 수 있다 */
let morN=0,fresh=false;
async function morph(c,wait=0){
  const n=++morN;if(c&&c.st==='wait')return preview(c,n);document.querySelectorAll('.mor,.mbar').forEach(x=>x.remove());if(!moving||!c||document.hidden)return;
  const v=view.before,g=gen,b=boxOf(c,'before');if(!b||!boxOf(c))return;const A=$('#after'),src=$('#before').children[b.i].querySelector('img');
  let u=src.src;if(!u){u=URL.createObjectURL(new Blob([v.d.renderPageSvg(b.i)],{type:'image/svg+xml'}));v.urls.push(u)}
  const im=new Image();im.src=u;try{await im.decode()}catch(e){return}if(wait)await new Promise(r=>setTimeout(r,wait));
  const a=boxOf(c);if(n!==morN||g!==gen||!a||v!==view.before)return;const e=A.children[a.i],s=e.offsetHeight/view.after.pages[a.i].h,P=6,w=Math.max(a.w,b.w)+P*2,h=Math.max(a.h,b.h)+P*2,x=Math.min(a.x,b.x)-P,y=a.y-P;
  const m=document.createElement('div'),r=document.createElement('div');m.className='mor';r.className='mbar';m.style.cssText=`left:${x*s}px;top:${y*s}px;width:${w*s}px;height:${Math.min(h*s,e.offsetHeight-y*s)}px`;
  im.style.cssText=`width:${v.pages[b.i].w*s}px;height:${v.pages[b.i].h*s}px;left:${-x*s}px;top:${-(b.y-P)*s}px`;m.append(im);r.style.cssText=`top:${y*s}px;height:${m.style.height};--a:${x*s}px;--b:${(x+w)*s}px`;
  e.append(m,r);r.onanimationend=()=>{m.remove();r.remove()};
}
function renderPop(keep){
  const p=$('#pop'),c=sel;if(!c&&wsel&&!wopen&&!editing){const x=wsel;p.dataset.id='';p.innerHTML=`<div class="eh"><h2>${x.day?'날짜와 요일이 맞지 않습니다':esc(x.t)+' 확인'}</h2><div class="nv"><button data-w="close">닫기</button></div></div><p class="ww" data-from="${esc(x.w)}" data-to="${esc(x.fix||'')}"><mark>${esc(x.w)}</mark></p><p class="muted">${esc(x.m)}</p>${wordActs(x)}`;p.hidden=false;const q=p.querySelector('.ww');if(q.dataset.to)typing(q,x.w,q.dataset.to,true);return place()}
  if(!c||filt||wopen||editing){p.hidden=true;return}
  if(keep&&p.contains(document.activeElement)&&/TEXTAREA|INPUT/.test(document.activeElement.tagName)&&p.dataset.id===c.id)return place();
  const L=todo(),i=L.indexOf(c),same=p.dataset.id===c.id&&!p.hidden,top=p.scrollTop;p.dataset.id=c.id;
  p.innerHTML=just===c?`<div class="eh"><h2>${esc(c.title)}</h2><div class="nv"><button data-n="x">닫기</button></div></div><p class="done">✓ ${c.kind==='see'?'확인했습니다.':'문서에 적용했습니다.'}</p><div class="act">${L.length?`<button class="yes" data-n="1">다음 (남은 곳 ${L.length}곳)</button>`:''}<button data-a="undo">되돌리기</button></div>${L.length?'':'<p class="muted">결정할 곳을 모두 마쳤습니다.</p>'}`
    :`<div class="eh"><h2>${esc(c.title)}</h2><div class="nv">${i>=0?`<span>${i+1} / ${L.length}</span><button data-n="-1" aria-label="이전">‹</button><button data-n="1" aria-label="다음">›</button>`:''}<button data-n="x">닫기</button></div></div>${body(c,true)}`;
  p.hidden=false;p.scrollTop=same?top:0;place();
}
function place(){ // 뜬 창을 대상 바로 아래나 위에 둔다
  const e=editing?$('#edit'):$('#pop'),t=$('#et');if(e.hidden)return;const A=$('#after'),b=editing?textBox(new Set([editing.k])):sel?boxOf(sel):wsel&&wordBox(wsel),W=$('#layer').clientWidth,H=A.clientHeight,w=e.offsetWidth,h=e.offsetHeight,fit=(v,m)=>Math.max(8,Math.min(v,m-8));
  let x=W-w-8,y=12,off=false;const g=b&&A.children[b.i];
  if(editing&&t&&!e.contains(t)){const r=t.getBoundingClientRect(),o=A.getBoundingClientRect(),y0=r.top-o.top,y1=r.bottom-o.top;x=fit(r.left-o.left,W-w);y=fit(y1+16+h<=H-8?y1+16:y0-16-h>=8?y0-16-h:H-h-8,H-h)}
  else   if(g){const s=g.offsetHeight/view.after.pages[b.i].h,y0=g.offsetTop+b.y*s-A.scrollTop,y1=y0+b.h*s+(sel&&sel.op==='pic'&&sel.st==='wait'&&!editing?26:0);off=!editing&&(y1<0||y0>H);x=fit(g.offsetLeft+(b.x+b.w)*s-w,W-w);y=y1+10+h<=H-8?y1+10:y0-10-h>=8?y0-10-h:H-h-8;y=fit(y,H-h)}
  e.style.left=x+'px';e.style.top=y+'px';e.style.visibility=off?'hidden':'';
}
function select(c,scroll=true){sel=c;just=null;if(!wopen)wsel=null;if(c&&editing)closeEdit();renderList();paint();renderPop();if(c&&scroll){const b=boxOf(c);scrollTo('before',keysOf(c,doc,'before'),filt?null:boxOf(c,'before'));scrollTo('after',keysOf(c,maps.set||doc,'after'),filt?null:b)}const e=c&&filt&&$(`#list .card[data-id="${CSS.escape(c.id)}"]`);if(e)e.scrollIntoView({block:'nearest'});if(c&&filt&&c.st==='ok'&&GR[c.kind]==='check')morph(c,scroll?450:0);else morph(c&&!filt&&c.st==='wait'?c:null)}
/* 적용하기 전에, 적용하면 어떻게 되는지 그 자리에 미리 그려 보인다. 저장되는 내용에는 영향이 없다 */
async function preview(c,n){
  document.querySelectorAll('.mor,.mbar').forEach(x=>x.remove());const a=boxOf(c),g=gen;if(c.kind!=='check'||!a||!moving||$('#showWait').checked)return;
  await new Promise(r=>setTimeout(r,420));if(n!==morN||g!==gen)return;let d;
  try{const set=build(doc,list,x=>shown(x)||x===c),p=await pack(doc,set,doc.seg);d=new RHWP.HwpDocument(new Uint8Array(await p.blob.arrayBuffer()));const km=keyMap(set),O=new Map(),q=marked(set,c)[0],t=byKey(set,c.k)||q&&up(q,'tbl');if(!t||n!==morN||g!==gen)return;
    for(let i=a.i;i<Math.min(a.i+2,d.pageCount())&&!O.has(t.getAttribute(K));i++)objsOn(d,i,km,O);const b=O.get(t.getAttribute(K));if(!b)return;
    const u=URL.createObjectURL(new Blob([d.renderPageSvg(b.i)],{type:'image/svg+xml'}));view.after.urls.push(u);const im=new Image();im.src=u;await im.decode();if(n!==morN||g!==gen)return;
    const e=$('#after').children[a.i],pg=view.after.pages[a.i],s=e.offsetHeight/pg.h,m=document.createElement('div');m.className='mor prv';m.style.cssText=`left:${(a.x-2)*s}px;top:${(a.y-2)*s}px;width:${(Math.max(a.w,b.w)+4)*s}px;height:${(Math.max(a.h,b.h)+4)*s}px`;im.style.cssText=`width:${pg.w*s}px;height:${pg.h*s}px;left:${-(b.x-2)*s}px;top:${-(b.y-2)*s}px`;m.append(im);e.append(m)}
  catch(x){console.error(x)}finally{d&&d.free()}
}
function goPop(c){if(wopen)closeWords();setPanel('');select(c);if(c.st==='ok'&&c.kind!=='edit'){just=c;paint();renderPop();morph(c,350)}}
function nav(d){const L=todo();if(!L.length)return;const i=L.indexOf(sel);let c;if(i>=0)c=L[(i+d+L.length)%L.length];else{const p=sel?posOf(sel):-1;c=d>0?L.find(x=>posOf(x)>=p)||L[0]:[...L].reverse().find(x=>posOf(x)<p)||L.at(-1)}goPop(c)}
function navClick(e){const b=e.target.closest('[data-n]');if(!b)return false;const n=b.dataset.n;
  if(n==='x')select(null);else if(n==='0'){snap();for(const c of pending())c.st=c.kind==='see'?'ok':'no';dirty=true;sel=just=null;renderList();paint();renderPop();refresh();toast('남은 곳을 모두 원문대로 두었습니다. [구조·표기]에서 다시 바꿀 수 있습니다.')}else nav(+n);return true}
function decide(c,st,next=true){
  if(st==='ok'&&!inputReady(c)){toast('넣을 글을 먼저 입력해 주세요.');return}
  snap();if(st==='undo'){c.st='wait';c.touched=false;dirty=true;select(c,false);refresh();return}
  c.st=st;c.touched=true;dirty=true;refresh();
  if(filt||!next){select(c,false);return}
  if(st==='ok'){sel=just=c;fresh=true;renderList();paint();renderPop();return}
  if(pending().length)nav(1);else{select(null);toast('결정할 곳을 모두 마쳤습니다. [최종본 만들기]를 눌러 확인하세요.')}
}
/* 되돌리기: 결정과 수정을 하기 직전의 상태를 쌓아 둔다 */
let undoS=[],redoS=[];
const state=()=>list.map(c=>[c,{...c},c.items&&c.items.map(x=>x.off)]);
function snap(){undoS.push(state());if(undoS.length>100)undoS.shift();redoS=[]}
function stepBack(from,to,msg){
  if(editing)closeEdit();const s=from.pop();if(!s)return;to.push(state());
  list=s.map(([c,v,o])=>{for(const k of Object.keys(c))if(!(k in v))delete c[k];Object.assign(c,v);if(o)c.items.forEach((x,i)=>x.off=o[i]);return c});
  sel=just=null;dirty=true;renderList();renderPop();paint();refresh();toast(msg);
}
const undo=()=>stepBack(undoS,redoS,'되돌렸습니다.'),redo=()=>stepBack(redoS,undoS,'다시 적용했습니다.');
/* 본문에서 바로 고치기: 누른 문단 위에 같은 모양의 입력 칸을 겹쳐 놓는다. 저장은 원본 XML에서 달라진 글자만 바꾼다 */
const etVal=()=>$('#et').textContent.replace(/[\r\u200b]/g,'');
function caret(a,b=a){const t=$('#et'),r=document.createRange(),w=document.createTreeWalker(t,NodeFilter.SHOW_TEXT);let n,p=0,s=0;r.selectNodeContents(t);r.collapse(false);
  while(n=w.nextNode()){const e=p+n.length;if(!(s&1)&&a<=e){r.setStart(n,a-p);s|=1}if(b<=e){r.setEnd(n,b-p);break}p=e}
  t.focus({preventScroll:true});const q=getSelection();q.removeAllRanges();q.addRange(r)}
function caretPos(){const q=getSelection(),t=$('#et');if(!q.rangeCount||!t.contains(q.anchorNode))return etVal().length;const r=q.getRangeAt(0).cloneRange();r.setStart(t,0);return r.toString().length}
let famG=null,fam=new Map();
function family(f){const v=view.after;if(famG!==v){famG=v;fam=new Map()}if(!fam.has(f)){for(let i=0;i<v.n&&!fam.has(f);i++)if(v.pages[i].runs.some(r=>r.f===f))for(const m of v.d.renderPageSvg(i).matchAll(/font-family="([^"]*)"/g)){const s=m[1].replace(/&apos;/g,"'"),n=s.split(',')[0].replace(/'/g,'').trim();if(!fam.has(n))fam.set(n,s)}if(!fam.has(f))fam.set(f,`'${f.replace(/'/g,'')}',sans-serif`)}return fam.get(f)}
function lookOf(k){ // 문단이 놓인 자리와 글자 모양
  const v=view.after,ks=new Set([k]),b=textBox(ks),p=byKey(maps.set,k);if(!b||!p)return null;const pg=v.pages[b.i],R=pg.rects.filter(r=>r.k===k).sort((x,y)=>x.y-y.y),runs=pg.runs.filter(r=>r.k===k).sort((x,y)=>x.at-y.at);
  const a=c1(headInfo(maps.set.head).paras.get(p.getAttribute('paraPrIDRef'))||p,'align'),al=a?a.getAttribute('horizontal'):'';let L,X;
  if(up(p,'tc')){const cx=b.x+b.w/2,cy=b.y+b.h/2;let m=null;for(const o of JSON.parse(v.d.getPageControlLayout(b.i)).controls)for(const c of o.cells||[])if(cx>=c.x-1&&cx<=c.x+c.w+1&&cy>=c.y-1&&cy<=c.y+c.h+1&&(!m||c.w*c.h<m.w*m.h))m=c;if(m){L=m.x+7;X=m.x+m.w-7}}
  else if(!up(p,'drawText')){const g=all(p.ownerDocument,'pagePr')[0],m=g&&c1(g,'margin');if(m){L=(+m.getAttribute('left')+(+m.getAttribute('gutter')||0))/75;X=L+bodyW(p)}}
  if(L===undefined||b.x<L-3||b.x+b.w>X+12){L=b.x;X=b.x+b.w}const mid=al==='CENTER',end=al==='RIGHT',x0=mid||end?L:R.length>1?Math.min(R[0].x,R[1].x):R[0].x,h=Math.max(...R.map(r=>r.h));
  return{i:b.i,x:x0,w:Math.max(X-x0,b.w,30),y:R[0].y,h:R[0].h,lh:R.length>1&&R[1].y-R[0].y>h*.9?R[1].y-R[0].y:h*1.45,ind:!mid&&!end&&R.length>1?R[0].x-x0:0,al:mid?'center':end?'right':al==='JUSTIFY'?'justify':'left',runs,s:runs[0]?runs[0].s:R[0].h};
}
function placeEt(){ // 다시 그린 뒤에도 입력 칸을 제자리에 둔다
  const t=$('#et');if(!t||!editing||$('#edit').contains(t))return;const o=lookOf(editing.k);if(!o)return;const e=$('#after').children[o.i];if(!e)return;const z=e.offsetHeight/view.after.pages[o.i].h;
  if(t.parentNode!==e){const at=t.isConnected&&t.contains(document.activeElement)?caretPos():-1;e.append(t);if(at>=0)caret(at)}
  Object.assign(t.style,{left:o.x*z-3+'px',top:(o.y-(o.lh-o.h)/2)*z+'px',width:o.w*z+6+'px',lineHeight:o.lh*z+'px',minHeight:o.lh*z+'px',textIndent:o.ind*z+'px',textAlign:o.al,fontSize:o.s*z+'px'});
  t.querySelectorAll('span').forEach(s=>{s.style.fontSize=s.dataset.s*z+'px';s.style.letterSpacing=s.dataset.l*z+'px'});
}
function openEdit(k,pt){
  if(editing)finishEdit();if(wopen)closeWords();
  const p=byKey(maps.set,k);if(!p)return;const cur=list.find(c=>c.op==='edit'&&c.k===k),own=list.find(c=>c.op==='insp'&&p.getAttribute(K)===`n1_${c.id}`),t=own?own.val:cur&&!cur.del?cur.val:ptext(p),f=(cur&&cur.f)||(own&&own.f)||{};
  hideTip();sel=just=null;if(filt)setPanel('');$('#pop').hidden=true;document.querySelectorAll('.coach').forEach(x=>x.remove());editing={k,c:cur,own,t0:cur?cur.b0:ptext(p),t};
  const inT=!!up(p,'tc'),g=RX_CAP.test(t)?'cap':inT?'table':'edit',W=words.filter(x=>x.k===k);
  $('#edit').innerHTML=`<div class="act" style="margin:0"><button class="yes" data-e="save">완료</button><button data-e="close">취소</button><button data-e="add">아래에 문단 추가</button><button class="nob" data-e="rm">문단 지우기</button>${cur||own?'<button class="nob" data-e="undo">원래대로</button>':''}</div>
   <p class="key"><b>다른 곳을 누르면</b> 저장, <b>Esc</b> 취소, <b>Enter</b> 새 문단</p>${segs(p).some(s=>s.t==='c')?'<p class="note">겹친 글자가 들어 있습니다. 그 글자를 고치면 일반 글자로 바뀝니다.</p>':''}
   ${W.map(x=>{const F=x.fix?[x.fix]:[];return `<p class="note"><b>${esc(x.w)}</b> ${esc(x.m)} ${F.slice(0,3).map(f=>`<button data-fw="${esc(x.w)}" data-ff="${esc(f)}">‘${esc(f)}’로</button>`).join(' ')}</p>`}).join('')}
   <details><summary>글자 모양 바꾸기 <span class="muted">(${esc(fontText(maps.set,p)||'글이 없습니다')})</span></summary><div class="fm"><label>굵게<select id="eb"><option value="">그대로</option><option value="on">굵게</option><option value="off">보통</option></select></label><label>밑줄<select id="eu"><option value="">그대로</option><option value="on">넣기</option><option value="off">빼기</option></select></label><label>크기(pt)<input id="es" type="number" min="6" max="40" step="0.5" placeholder="그대로" value="${f.size||''}"></label><label>정렬<select id="ea"><option value="">그대로</option><option value="LEFT">왼쪽</option><option value="CENTER">가운데</option><option value="RIGHT">오른쪽</option><option value="JUSTIFY">양쪽</option></select></label></div></details>
   ${tblUi(p)}<details><summary>작성 안내</summary><div class="chips">${Object.keys(GUIDE).map(x=>`<button data-g="${x}" aria-pressed="${x===g}">${RULES[x].t}</button>`).join('')}</div><div id="eg">${guideHtml(g)}</div></details>`;
  $('#eb').value=f.bold||'';$('#eu').value=f.ul||'';$('#ea').value=f.align||'';editing.f0=JSON.stringify(formOf());
  const o=lookOf(k),e=document.createElement('div');e.id='et';e.contentEditable='plaintext-only';e.spellcheck=false;e.setAttribute('role','textbox');e.setAttribute('aria-label','본문 글 고치기');
  if(o){const at=(s,r)=>{if(!s)return;const q=document.createElement('span');q.textContent=s;q.dataset.s=r.s;q.dataset.l=r.ls||0;q.style.cssText=`font-family:${family(r.f)};font-weight:${r.b?700:400};${r.it?'font-style:italic;':''}${r.u?'text-decoration:underline;':''}color:${/^#[0-9a-f]{6}$/i.test(r.c)?r.c:'#000'}`;e.append(q)};
    let pos=0;const L=t===ptext(p)?o.runs:o.runs.slice(0,1);L.forEach((r,n)=>{const z=n+1<L.length?L[n+1].at:t.length;at(t.slice(pos,z),r);pos=z});if(!L.length)e.textContent=t;$('#after').children[o.i].append(e)}
  else{e.textContent=t;$('#edit').prepend(e)}
  $('#edit').hidden=false;$('#edit').scrollTop=0;renderList();placeEt();paint();
  let n=t.length;if(typeof pt==='number')n=pt;else if(pt&&o&&o.runs.length&&t===ptext(p)){ // 누른 글자 바로 옆에 커서를 둔다
    const q=$('#after').children[o.i].getBoundingClientRect(),z=q.height/view.after.pages[o.i].h,X=(pt.x-q.left)/z,Y=(pt.y-q.top)/z;let d=1e9;for(const r of o.runs)for(let j=0;j<=r.n;j++){const e=Math.abs(Y-r.y-r.h/2)*50+Math.abs(X-r.x-(r.cx[j]??r.w));if(e<d){d=e;n=r.at+j}}}
  else if(pt&&o){const r=document.caretRangeFromPoint?document.caretRangeFromPoint(pt.x,pt.y):null;if(r&&e.contains(r.startContainer)){const q=r.cloneRange();q.setStart(e,0);n=q.toString().length}}caret(n);place();
}
const formOf=()=>({bold:$('#eb').value,ul:$('#eu').value,size:+$('#es').value||0,align:$('#ea').value});
/* 고친 것이 있으면 반영하고, 없으면 그냥 닫는다 */
function finishEdit(){const e=editing;if(!e||!$('#et'))return;if(etVal()===e.t&&JSON.stringify(formOf())===e.f0){closeEdit();renderList()}else saveEdit('save')}
function tblUi(p){const x=tblTarget(p);if(!x)return '';const b=(a,o)=>`<button data-t="${a}" ${o?'disabled':''}>${TBLACT[a]}</button>`;
  return `<details class="td" ${tOpen?'open':''}><summary>표 행·열 추가, 지우기 <span class="muted">(지금 칸: ${x.r+1}행 ${x.c+1}열, 전체 ${x.R}행 ${x.C}열)</span></summary>${stage('tblop')}<div class="act tb">${b('rowUp')}${b('rowDown')}${b('colLeft')}${b('colRight')}${b('rowDel',x.R-x.rs<1)}${b('colDel',x.C-x.cs<1)}</div></details>`}
let tOpen=false;
/* 어떤 수정을 취소하면, 그 수정으로 생긴 문단이나 칸에 걸린 수정도 함께 취소한다 */
function dropChange(c){list=list.filter(x=>x!==c);for(const x of [...list])if(x.kind==='edit'&&/^n\d+_/.test(x.k)&&x.k.slice(x.k.indexOf('_')+1)===c.id&&list.includes(x))dropChange(x)}
function closeEdit(keep){const t=$('#et');editing=null;$('#edit').hidden=true;if(t){if(keep&&!$('#edit').contains(t)){t.removeAttribute('id');t.className='frz';t.contentEditable='false'}else t.remove()}$('#edit').innerHTML='';paint()}
function saveEdit(mode){
  const e=editing,val=etVal(),f=formOf(),at=mode==='add'?val.length:mode==='split'?caretPos():0;
  const put=(op,k,x)=>{const c={id:op+(++seq),op,k,rule:'edit',kind:'edit',st:'ok',memo:'',...x};list.push(c);return c};
  const write=v=>{if(e.own)Object.assign(e.own,{val:v,f,a:v||'(빈 문단)'});else if(e.c)Object.assign(e.c,{val:v,f,a:v,del:false,title:'글 고침'});else if(v!==e.t0||Object.values(f).some(Boolean))e.c=put('edit',e.k,{title:v===e.t0?'글자 모양 바꿈':'글 고침',val:v,f,del:false,b0:e.t0,b:e.t0,a:v});
    if(e.c&&!e.own&&e.c.val===e.t0&&!Object.values(e.c.f||{}).some(Boolean))list=list.filter(x=>x!==e.c)};
  snap();dirty=true;
  if(TBLACT[mode]){
    const p=byKey(maps.set,e.k),del=/Del$/.test(mode),b0=del?tblCovered(p,mode):'';if(val!==e.t&&!del)write(val);
    const go=put('tblop',e.k,{act:mode,title:`표 ${TBLACT[mode]}`,b0,val:'',b:del?b0||'(빈 칸)':'(없음)',a:del?'(지움)':'빈 칸 추가'});
    closeEdit();rebuild().then(()=>{if(!del&&byKey(maps.set,`n1_${go.id}`)){openEdit(`n1_${go.id}`);scrollTo('after',[`n1_${go.id}`])}});toast(del?'지웠습니다. [되돌리기]로 취소할 수 있습니다.':'빈 칸을 넣었습니다. 첫 칸부터 글을 적어 주세요.');return}
  if(mode==='add'||mode==='split'){ // Enter: 커서 뒤의 글을 새 문단으로 옮긴다
    const L=val.slice(0,at),R=val.slice(at);if(L!==e.t||JSON.stringify(f)!==e.f0)write(L);const go=put('insp',e.k,{title:'문단 추가',val:R,f:{},b:'(없음)',a:R||'(빈 문단)'});
    closeEdit(true);rebuild().then(()=>{const k=`n1_${go.id}`;if(!editing&&byKey(maps.set,k)){openEdit(k,0);if(!view.after.keys.has(k)||mode==='add')scrollTo('after',[k])}});return}
  if(mode==='join'){ // 새 문단 맨 앞에서 백스페이스: 앞 문단에 다시 붙인다
    const k=e.own.k,q=list.find(c=>c.op==='edit'&&c.k===k),w=list.find(c=>c.op==='insp'&&k===`n1_${c.id}`),t=w?w.val:q?q.val:ptext(byKey(maps.set,k)),v=t+val;
    if(w)Object.assign(w,{val:v,a:v});else if(q){if(v===q.b0&&!Object.values(q.f||{}).some(Boolean))list=list.filter(x=>x!==q);else Object.assign(q,{val:v,a:v,del:false})}else if(val)put('edit',k,{title:'글 고침',val:v,f:{},del:false,b0:t,b:t,a:v});
    for(const x of list)if(x.op==='insp'&&x.k===`n1_${e.own.id}`)x.k=k;dropChange(e.own);closeEdit();rebuild().then(()=>{if(!editing)openEdit(k,t.length)});return}
  if(mode==='undo')dropChange(e.own||e.c);
  else if(mode==='rm'){if(e.own)dropChange(e.own);else if(e.c)Object.assign(e.c,{a:'(지움)',del:true,title:'문단 지움'});else put('edit',e.k,{title:'문단 지움',val,f,del:true,b0:e.t0,b:e.t0,a:'(지움)'})}
  else{if(val===e.t&&JSON.stringify(f)===e.f0){undoS.pop();closeEdit();renderList();return}write(val)}
  closeEdit(mode==='save');renderList();refresh();if(mode!=='save')toast(mode==='rm'?'문단을 지웠습니다. [되돌리기]로 취소할 수 있습니다.':'이 문단의 수정을 취소했습니다.');
}
/* 처음 열었을 때, 본문을 바로 고칠 수 있다는 것을 잠깐 보여 준다 */
/* 문서를 열면 무엇을 바꿨는지 짧게 보여 준다. 실제로 바뀐 것만 적고, 잠시 뒤 저절로 닫힌다 */
let rcT=0;
function recapRows(){
  const R=[],on=list.filter(c=>c.st==='ok'&&!c.hide),n=c=>c.items?c.items.filter(x=>!x.off).length:1;
  const F=on.filter(c=>c.rule==='font'&&c.face).sort((a,b)=>n(b)-n(a));for(const c of F.slice(0,3))R.push({ic:'가',from:c.face,to:mapFont(c.face),sub:`${n(c)}곳`});if(F.length>3)R.push({ic:'가',t:`그 밖의 글꼴 ${F.length-3}가지도 범용 글꼴로`});
  const sp=on.filter(c=>c.rule==='sp'&&c.kind==='auto').reduce((a,c)=>a+n(c),0);if(sp)R.push({ic:'↔',t:`좁힌 자간·장평을 원래대로`,sub:`${sp}곳`});
  const tidy=on.filter(c=>['unbox','cat','caprow'].includes(c.op)||['space','compose','pua'].includes(c.rule)&&c.kind==='check').reduce((a,c)=>a+n(c),0);const yq=on.find(c=>c.rule==='quote');if(yq)R.push({ic:'’',t:'연도 앞 따옴표를 ’로 통일',sub:`${n(yq)}곳`});if(tidy)R.push({ic:'①',t:'제목 상자·빈칸·특수 기호 정리',sub:`${tidy}곳`});
  const w=on.find(c=>c.id==='wrap');if(w&&w.items.length)R.push({ic:'⇤',t:'단어가 잘리지 않게 줄 맞춤',sub:`${n(w)}곳`});const it=on.find(c=>c.id==='indent');if(it&&it.items.length)R.push({ic:'⇥',t:'둘째 줄 앞머리를 첫 줄 글자에 맞춤',sub:`${n(it)}곳`});
  if(fitPlan&&fitPlan.res){const {n0,n1}=fitPlan.res;R.push({ic:'❐',t:n0===n1?`쪽 수 그대로 ${n1}쪽`:`쪽 수 ${n0}쪽 → ${n1}쪽`})}
  return R;
}
async function recap(){
  const e=$('#rc'),R=recapRows(),k=pending().length,d=words.length;clearTimeout(rcT);
  e.innerHTML=`<div class="eh"><h2>${R.length>1?'이렇게 바꿨습니다':'바꿀 곳이 거의 없습니다'}</h2><button data-rc="x">닫기</button></div><ul>${R.map((r,i)=>`<li style="animation-delay:${i*.32}s"><i>${r.ic}</i><span class="rt">${r.from?`<s>${esc(r.from)}</s> <b class="ft"></b>`:esc(r.t)}</span>${r.sub?`<small>${r.sub}</small>`:''}</li>`).join('')}</ul>${k||d?`<div class="act" style="animation-delay:${R.length*.32}s">${k?`<button class="yes" data-rc="go">결정할 곳 ${k}곳 보기</button>`:''}${d?`<button data-rc="w">날짜·표기 확인 ${d}곳</button>`:''}</div>`:''}<div class="rbar"><i></i></div>`;
  e.hidden=false;const T=[...e.querySelectorAll('.ft')],F=R.filter(r=>r.from),run=e._r={},total=3200+R.length*320+F.length*500;
  e.querySelector('.rbar i').style.animationDuration=total+4500+'ms';e.querySelector('.rbar i').onanimationend=()=>closeRecap(true);
  F.forEach(async(r,i)=>{if(moving)await nap(350+i*320);if(e._r!==run)return;T[i].style.fontFamily=`'${r.to}',sans-serif`;typing(T[i],'',r.to,false,200).then(()=>{const c=T[i].querySelector('.tc');c&&c.remove()});T[i].previousElementSibling.classList.add('out')});
}
function closeRecap(then){const e=$('#rc');if(e.hidden)return;e._r=null;e.hidden=true;e.innerHTML='';if(then)coach()}
function coach(){
  const v=view.after,pg=v&&v.pages[0],r=pg&&pg.rects.find(r=>!r.e&&r.w<pg.w*.62&&r.w>pg.w*.25&&r.y>pg.h*.25);if(!r||editing)return;const d=document.createElement('div');d.className='coach';d.style.cssText=`left:${r.x/pg.w*100}%;top:${r.y/pg.h*100}%;width:${r.w/pg.w*100}%;height:${r.h/pg.h*100}%`;d.innerHTML='<b>글을 누르면 바로 고칠 수 있습니다</b><u></u>';$('#after').children[0].append(d);setTimeout(()=>d.remove(),6000);
}
/* 검증·저장 */
function report(){
  const conv=c=>done(c)&&c.kind!=='edit',s1=build(doc,list,conv),v=verify(doc,s1,list,conv),fin=build(doc,list,done),A=analyze(doc),B=analyze(build(doc,list,done,null)),cnt=L=>{const o={};for(const c of L){if(c.keep)continue;o[c.rule]=(o[c.rule]||0)+(c.items?c.items.length:1)}return o};
  return {v,fin,a:cnt(A),b:cnt(B),edits:list.filter(c=>c.kind==='edit'&&done(c)).map(c=>{const x=facts(c.b0||''),y=c.del?[]:facts(c.val||'');return{c,lost:x.filter(t=>!y.includes(t)),add:y.filter(t=>!x.includes(t))}})};
}
function reportHtml(r){
  const v=r.v,bad=v.gone.filter(x=>!x.c),str=v.gone.filter(x=>x.c),n=pending().length;
  return `<div class="sum"><div class="${bad.length?'bad':'good'}"><b>${bad.length?`내용이 달라진 문단 ${bad.length}개`:r.edits.length?'자동 변환에서 바뀐 문장은 없습니다':'문장은 원문 그대로입니다'}</b><span>글이 있는 문단 ${v.total}개 중 ${v.same}개는 제자리, ${v.moved}개는 상자 밖이나 새 표로 옮겨졌습니다.${r.edits.length?` 직접 고친 ${r.edits.length}건은 아래에 따로 적었습니다.`:''} 띄어쓰기, 겹친 글자, 기호 모양과 괄호는 비교에서 뺐습니다.</span></div>
  <div class="${n?'mid':'good'}"><b>${n?`결정하지 않은 항목 ${n}건`:'모든 항목을 결정했습니다'}</b><span>${n?'결정하지 않은 항목은 최종본에서 원문대로 둡니다.':'승인한 항목만 최종본에 들어갑니다.'}</span></div></div>
  <div class="sum one">${checkHtml(r.check)}</div>
  ${r.fit?`<p><b>쪽 수: 원본 ${r.fit.n0}쪽, 최종본 ${r.fit.n1}쪽.</b> ${r.fit.miss.length?`원본과 쪽이 다른 곳: 원본 ${r.fit.miss.join(', ')}쪽.`:'원본과 같은 문단에서 각 쪽이 시작합니다.'} 화면에서 잰 결과이니 한글에서 한 번 확인하세요.</p>${r.fit.fail?`<p class="red">원본에서 한 줄이던 글 ${r.fit.fail}곳이 두 줄로 남았습니다. [검토로 돌아가기]를 누르고 [자동 적용된 서식]의 ‘자간을 줄여 한 줄로’ 항목에서 확인하세요.</p>`:''}`:''}
  ${bad.length?`<h3>원인을 확인해야 할 문단</h3><ul>${bad.map(x=>`<li>${esc(x.t)}</li>`).join('')}</ul>`:''}
  ${str.length?`<h3>표 구조를 바꾸면서 없어지거나 합쳐진 글 (${str.length})</h3><p class="muted">일정표의 월 이름이나 분류 열처럼 새 표에 다른 형태로 들어간 글입니다. 빠진 내용이 없는지 확인하세요.</p><ul class="cols">${str.map(x=>`<li>${esc(cut(x.t,40))} <small>${esc(x.c.title)}</small></li>`).join('')}</ul>`:''}
  ${v.added.length?`<h3>원문에 없던 글 (${v.added.length})</h3><ul class="cols">${v.added.filter((x,i,l)=>l.findIndex(y=>y.t===x.t&&y.c===x.c)===i).map(x=>`<li>${esc(cut(x.t,70))}${(n=>n>1?` ${n}곳`:'')(v.added.filter(y=>y.t===x.t&&y.c===x.c).length)} <small>${esc(x.c?x.c.title:'')}</small></li>`).join('')}</ul>`:''}
  <h3>숫자·날짜·금액·영문·한자 대조</h3>${v.fdiff.length?`<table class="t"><tr><th>표기</th><th>원본</th><th>변환본</th></tr>${v.fdiff.slice(0,60).map(x=>`<tr><td>${esc(x[0])}</td><td>${x[1]}번</td><td>${x[2]}번</td></tr>`).join('')}</table><p class="muted">표 구조 변경이나 입력한 제목·설명 때문에 횟수가 달라질 수 있습니다.</p>`:`<p>원본의 ${v.facts}개 표기가 변환본에도 같은 횟수로 있습니다.</p>`}
  ${r.edits.length?`<h3>직접 고친 곳 (${r.edits.length})</h3><table class="t"><tr><th>전</th><th>후</th><th>숫자 등 변화</th></tr>${r.edits.map(e=>`<tr><td>${esc(e.c.b)}</td><td>${esc(e.c.a)}</td><td>${e.lost.length||e.add.length?`<b class="red">빠짐: ${esc(e.lost.join(', ')||'없음')}<br>추가: ${esc(e.add.join(', ')||'없음')}</b>`:'없음'}</td></tr>`).join('')}</table>`:''}
  <p>날짜·표기 점검: 확인할 곳이 ${words.length}곳 있습니다.${words.length?' 고치지 않은 곳은 적힌 그대로 저장됩니다.':''}</p>
  <h3>원칙별로 고칠 곳</h3><table class="t"><tr><th>항목</th><th>원본</th><th>최종본</th></tr>${Object.keys(RULES).filter(k=>r.a[k]||r.b[k]).map(k=>`<tr><td>${RULES[k].n} ${RULES[k].t}</td><td>${r.a[k]||0}곳</td><td>${r.b[k]||0}곳</td></tr>`).join('')}</table>`;
}
const plainErr=l=>`<ul>${l.map(m=>`<li>${esc(m)}</li>`).join('')}</ul>`;
function checkHtml(k){
  if(!k)return '<div class="mid"><b>파일 점검 중</b><span>저장될 파일을 다시 열어 확인하고 있습니다.</span></div>';
  const bad=k.block.length,odd=k.oldErr.length+k.warn.length+k.oldWarn.length;
  return `<div class="${bad?'bad':odd?'mid':'good'}"><b>${bad?'이대로는 저장할 수 없습니다':odd?'저장할 수 있지만 확인할 점이 있습니다':'파일 점검을 통과했습니다'}</b><span>${bad?'한글이 열지 못할 수 있는 구조가 변환하면서 생겼습니다.':'한글이 열지 못하는 것으로 알려진 구조를 찾는 점검입니다. 한글에서 열리는 것까지 보장하지는 않습니다.'}</span>
    ${bad?plainErr(k.block)+(k.cause&&k.cause.length?`<span>원인으로 보이는 항목: ${k.cause.map(c=>`<button data-cause="${esc(c.id)}">${esc(c.title)}</button>`).join(' ')} 이 항목을 원문 유지로 돌리거나 수정을 취소해 보세요.</span>`:''):''}
    ${k.warn.length?`<span>변환하면서 생긴 것</span>${plainErr(k.warn)}`:''}${k.oldErr.length+k.oldWarn.length?`<span>원본에도 있던 것</span>${plainErr([...k.oldErr,...k.oldWarn])}`:''}</div>`}
/* 저장 화면: 한 줄 결과와 꼭 알아야 할 문제만 보이고, 나머지는 [자세히 보기]에 둔다 */
function finHtml(r){
  const v=r.v,k=r.check,L=[],few=(a,n=3)=>a.slice(0,n).join(', ')+(a.length>n?` 외 ${a.length-n}건`:''),gone=v.gone.filter(x=>!x.c),ed=r.edits.filter(e=>e.lost.length),n=pending().length,open=$('#finBody .fd[open]');
  if(gone.length)L.push(`빠지거나 달라진 문장 ${gone.length}개: ${esc(few(gone.map(x=>cut(x.t,24)),2))}`);
  if(v.fdiff.length)L.push(`횟수가 달라진 숫자·표기 ${v.fdiff.length}개: ${esc(few(v.fdiff.map(x=>x[0])))}`);
  if(ed.length)L.push(`직접 고치면서 빠진 숫자·표기: ${esc(few(ed.flatMap(e=>e.lost)))}`);
  if(r.fit&&r.fit.n0!==r.fit.n1)L.push(`쪽 수가 달라짐: ${r.fit.n0}쪽 → ${r.fit.n1}쪽`);
  if(r.fit&&r.fit.fail)L.push(`한 줄에 넣지 못한 글 ${r.fit.fail}곳`);
  if(k&&k.warn.length)L.push(`파일 점검에서 새로 생긴 점 ${k.warn.length}건`);
  const stop=k&&k.block.length,st=!k?['busy','…','확인하는 중입니다']:stop?['stop','!','이대로는 저장할 수 없습니다']:L.length?['care','!',`확인할 곳 ${L.length}건`]:['','✓','이상 없습니다. 저장하세요'];
  return `<div id="chk"><div class="fs ${st[0]} ${stop?'bad':''}"><i>${st[1]}</i><div><b>${st[2]}</b>${stop?plainErr(k.block)+(k.cause&&k.cause.length?`<p>원인으로 보이는 항목: ${k.cause.map(c=>`<button data-cause="${esc(c.id)}">${esc(c.title)}</button>`).join(' ')}</p>`:''):k&&L.length?`<ul>${L.map(x=>`<li>${x}</li>`).join('')}</ul>`:k?`<p>문장은 원문 그대로이고${r.edits.length?`(직접 고친 ${r.edits.length}건 제외)`:''}, 쪽 수도 ${r.fit?r.fit.n1+'쪽으로 ':''}같습니다.</p>`:''}${k&&n?`<p>결정하지 않은 ${n}곳은 원문대로 저장합니다.</p>`:''}</div></div></div>
  <details class="fd" ${open?'open':''}><summary>자세히 보기</summary><div class="act"><button id="log">검토 기록 저장</button></div>${reportHtml(r)}</details>`;
}
let origCheck=null;
async function runCheck(r){
  const p=await pack(doc,r.fin),same=await recheck(p),b=await inspect(await p.blob.arrayBuffer());origCheck=origCheck||await inspect(await (new Blob([doc.src])).arrayBuffer());
  const k=compareChecks(origCheck,b);if(!same)k.block.push('본문: 저장한 파일을 다시 열어 보니 글이 다릅니다');
  if(k.block.length){k.cause=[];for(const c of list.filter(c=>done(c)&&!c.hide)){const q=await pack(doc,build(doc,list,x=>done(x)&&x!==c)),z=compareChecks(origCheck,await inspect(await q.blob.arrayBuffer()));if(z.block.length<k.block.length)k.cause.push(c)}build(doc,list,done)}
  k.blob=p.blob;return k;
}
async function openFinal(){
  clearTimeout(timer);$('#busy').hidden=false;$('#final').disabled=true;let r;
  try{gen++;const plan=await computeFit(done);if(!plan)return;useFit(plan);r=lastReport=report();r.fit=plan.res}finally{$('#busy').hidden=true;$('#final').disabled=false}
  $('#finBody').innerHTML=finHtml(r);$('#dl').disabled=true;if(!$('#fin').open)$('#fin').showModal();$('#finBody').scrollTop=0;
  try{r.check=await runCheck(r)}catch(e){console.error(e);r.check={block:['파일: 점검하지 못했습니다. '+(e.message||e)],oldErr:[],warn:[],oldWarn:[]}}
  if(lastReport!==r)return;$('#finBody').innerHTML=finHtml(r);$('#dl').disabled=!!r.check.block.length;
}
const save=(b,n)=>{const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=n;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)};
const base=()=>fname.replace(/\.(hwpx|hwp)$/i,'');
async function finalize(){
  const b=$('#dl');b.disabled=true;
  try{const k=lastReport.check;if(!k||k.block.length)throw Error('파일 점검을 통과해야 저장할 수 있습니다.');save(k.blob,base()+'_AI시대양식.hwpx');dirty=false;toast('점검을 마친 파일을 저장했습니다.')}
  catch(e){toast(e.message||String(e))}b.disabled=false;
}
function saveLog(){
  const r=lastReport||report(),d=new Date().toLocaleString('ko-KR');
  save(new Blob([`<!doctype html><html lang="ko"><meta charset="utf-8"><title>검토 기록</title><style>body{font:14px/1.6 "맑은 고딕","Malgun Gothic",sans-serif;max-width:960px;margin:32px auto;padding:0 20px}table{border-collapse:collapse;width:100%}td,th{border:1px solid #999;padding:5px 8px;text-align:left;vertical-align:top}th{background:#eee}h3{margin-top:28px}small,.muted{color:#555}.sum b{display:block}.sum div{margin:8px 0}</style><h1>검토 기록</h1><p>문서: ${esc(fname)}<br>작성: ${esc(d)}</p>${reportHtml(r)}<h3>항목별 결정</h3><table><tr><th>번호</th><th>근거</th><th>항목</th><th>전</th><th>후</th><th>결정</th><th>메모</th></tr>${vis().map((c,i)=>`<tr><td>${i+1}</td><td>${RULES[c.rule].n}</td><td>${esc(c.title)}${c.items?` (${c.items.filter(x=>!x.off).length}/${c.items.length}곳)`:''}</td><td>${esc(c.b||(c.items||[]).slice(0,5).map(x=>x.b||x.d||'').filter(Boolean).join(' / '))}</td><td>${esc(c.kind==='input'?c.val:c.a||(c.items||[]).slice(0,5).map(x=>x.a||'').filter(Boolean).join(' / ')||(c.rows||[]).map(x=>x.join(': ')).join(' / '))}</td><td>${SN(c)}</td><td>${esc(c.memo)}</td></tr>`).join('')}</table></html>`],{type:'text/html'}),base()+'_검토기록.html');
}
/* 열기 */
const step=n=>{document.querySelectorAll('#load li').forEach((l,i)=>l.className=i+1<n?'d':i+1===n?'n':'');return new Promise(r=>setTimeout(r,matchMedia('(prefers-reduced-motion:reduce)').matches?0:180))};
let tt;function toast(m){const t=$('#toast');t.textContent=m;t.hidden=false;clearTimeout(tt);tt=setTimeout(()=>t.hidden=true,5200)}
async function openFile(buf,name){
  if(dirty&&!confirm('지금 문서의 검토 내용이 사라집니다. 새 문서를 열까요?'))return;
  $('#load').hidden=false;$('#err').textContent='';$('#hwpnote').hidden=true;
  try{
    if(typeof DecompressionStream==='undefined'||typeof WebAssembly==='undefined')throw Error('이 브라우저에서는 쓸 수 없습니다. 크롬, 엣지, 웨일 최신판에서 열어 주세요.');
    const u=new Uint8Array(buf);let isHwp=false;
    if(u[0]===0xD0&&u[1]===0xCF){await loadEngine();let d;try{d=new RHWP.HwpDocument(u)}catch(x){throw Error('hwp 파일을 열지 못했습니다. 한글에서 [다른 이름으로 저장 → hwpx]로 저장한 뒤 넣어 주세요.')}buf=d.exportHwpx().slice().buffer;d.free();isHwp=true}
    await step(1);const nd=await openDoc(buf);nd.src=buf;origCheck=null;fitPlan=null;fitGen++;faceNo.clear();wskip.clear();closeWords();await step(2);const nl=analyze(nd);await step(3);if(doc)Object.values(doc.imgs).forEach(x=>URL.revokeObjectURL(x));
    doc=nd;list=nl;fname=name;sel=null;editing=null;dirty=false;lastReport=null;seq=0;just=null;undoS=[];redoS=[];setPanel('');$('#edit').hidden=$('#pop').hidden=$('#rc').hidden=true;$('#edit').innerHTML='';
    document.body.classList.add('loaded');$('#fn').textContent=name;$('#hwpnote').hidden=!isHwp;
    ['before','after'].forEach(s=>$('#'+s).scrollTop=0);renderList();
    await showDoc('before',new Blob([buf]),doc);await rebuild();$('#load').hidden=true;recap();
  }catch(e){console.error(e);const m=e.message||String(e);$('#err').textContent=m;if(doc)toast(m)}
  $('#busy').hidden=true;$('#load').hidden=true;
}
const b64=t=>Uint8Array.from(atob(t),c=>c.charCodeAt(0)).buffer;
addEventListener('DOMContentLoaded',()=>{
  $('#gall').innerHTML=Object.keys(GUIDE).map(k=>`<section><h3>${RULES[k].t}</h3>${guideHtml(k)}</section>`).join('');
  $('#file').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(f)openFile(await f.arrayBuffer(),f.name)};
  document.querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>$('#file').click());
  document.querySelectorAll('[data-sample]').forEach(b=>b.onclick=()=>openFile(b64($('#smp').textContent.trim()),'예시_디지털 안내 서비스 도입 계획.hwpx'));
  document.querySelectorAll('[data-dlg]').forEach(b=>b.onclick=()=>$(b.dataset.dlg).showModal());
  document.querySelectorAll('dialog [data-x]').forEach(b=>b.onclick=()=>b.closest('dialog').close());
  addEventListener('dragover',e=>{e.preventDefault();document.body.classList.add('drag')});addEventListener('dragleave',e=>{if(!e.relatedTarget)document.body.classList.remove('drag')});
  addEventListener('drop',async e=>{e.preventDefault();document.body.classList.remove('drag');const f=e.dataTransfer.files[0];if(f)openFile(await f.arrayBuffer(),f.name)});
  $('#filt').addEventListener('click',e=>{if(e.target.dataset.f)togglePanel(e.target.dataset.f)});$('#shx').onclick=()=>togglePanel(filt);$('#prog').onclick=navClick;
  document.addEventListener('click',e=>{const m=$('#vm');if(m.open&&!m.contains(e.target))m.open=false});addEventListener('resize',place);
  $('#edit').addEventListener('toggle',e=>{if(e.target.classList.contains('td'))tOpen=e.target.open;place()},true);$('#pop').addEventListener('toggle',place,true);
  document.addEventListener('click',e=>{const b=e.target.closest('[data-mv]');if(!b)return;moving=!moving;document.body.classList.toggle('still',!moving);document.querySelectorAll('[data-mv]').forEach(x=>x.textContent=moving?'멈추기':'움직이기');if(moving)replay()});
  document.addEventListener('click',e=>{const b=e.target.closest('[data-rc]'),r=$('#rc');if(!b){if(!r.hidden&&!r.contains(e.target))closeRecap();return}const v=b.dataset.rc;if(v==='again')return recap();closeRecap(v==='x');if(v==='go')nav(1);if(v==='w')openWords()});
  const onCard=e=>{if(e.target.closest('[data-w]'))return wordClick(e);if(navClick(e))return;const li=e.target.closest('.card');if(!li)return;const c=list.find(x=>x.id===li.dataset.id),a=e.target.closest('[data-a]'),g=e.target.closest('[data-go]');
    if(a){const w=a.dataset.a;if(w==='reedit')openEdit(c.op==='insp'?`n1_${c.id}`:c.k);else if(w==='del'){snap();dropChange(c);sel=null;dirty=true;refresh();renderList();renderPop()}else decide(c,w)}
    else if(g){scrollTo('before',[g.dataset.go]);scrollTo('after',[g.dataset.go])}
    else if(e.target.closest('.hd'))select(c===sel?null:c)};
  for(const L of ['#list','#pop']){$(L).onclick=onCard;$(L).addEventListener('change',e=>{const li=e.target.closest('.card');if(!li)return;const c=list.find(x=>x.id===li.dataset.id);if(e.target.dataset.i||e.target.name==='way')snap();if(e.target.dataset.i){c.items[+e.target.dataset.i].off=!e.target.checked;c.touched=dirty=true;refresh();li.querySelector('.tt small')&&(li.querySelector('.tt small').textContent=c.items.filter(x=>!x.off).length+'곳')}if(e.target.name==='way'){c.way=e.target.value;dirty=true;refresh()}if(e.target.classList.contains('mm'))c.memo=e.target.value});
  $(L).addEventListener('input',e=>{const li=e.target.closest('.card');if(li&&e.target.classList.contains('val')){const c=list.find(x=>x.id===li.dataset.id);c.val=e.target.value;dirty=true;const G=$('#after .gh');if(G&&c===sel){G._t=null;G.innerHTML=ghost(c)}if(c.st==='ok'){c.st='wait';li.querySelector('[data-a=ok]').disabled=false;const s=li.querySelector('.st');if(s)s.textContent=SN(c);refresh()}}})}
  $('#edit').onclick=e=>{const b=e.target.closest('button');if(!b||b.hasAttribute('data-mv'))return;if(b.dataset.ff){const a=etVal().indexOf(b.dataset.fw);if(a>=0){caret(a,a+b.dataset.fw.length);document.execCommand('insertText',false,b.dataset.ff)}b.closest('.note').remove();place();return}if(b.dataset.t)saveEdit(b.dataset.t);else if(b.dataset.g){document.querySelectorAll('.chips button').forEach(x=>x.setAttribute('aria-pressed',x===b));$('#eg').innerHTML=guideHtml(b.dataset.g)}else if(b.dataset.e==='close'){closeEdit();renderList();renderPop()}else saveEdit(b.dataset.e)};
  document.addEventListener('click',e=>{if(editing&&!e.target.closest('#et,#edit')&&!e.target.closest('dialog'))finishEdit()},true);
  document.addEventListener('keydown',e=>{if(e.target.id!=='et'||e.isComposing)return;if(e.key==='Enter'){e.preventDefault();e.stopPropagation();if(e.ctrlKey||e.metaKey)finishEdit();else saveEdit('split')}else if(e.key==='Backspace'&&editing.own&&caretPos()===0&&getSelection().isCollapsed){e.preventDefault();saveEdit('join')}});
  document.addEventListener('input',e=>{if(e.target.id==='et'){typed=performance.now();place()}});
  document.addEventListener('paste',e=>{if(e.target.closest&&e.target.closest('#et')){e.preventDefault();document.execCommand('insertText',false,e.clipboardData.getData('text/plain').replace(/\s*[\r\n]+\s*/g,' '))}});
  for(const s of ['before','after']){$('#'+s).addEventListener('click',e=>{const wt=e.target.closest('[data-wt]');if(wt){const x=words[+wt.dataset.wt];if(!x)return;if(wopen){wsel=x;renderWords();paint();const o=$('#words .wi.on');if(o)o.scrollIntoView({block:'nearest'});return}const same=wsel===x;select(null);if(filt)setPanel('');wsel=same?null:x;renderPop();paint();return}const pe=e.target.closest('[data-pen]');if(pe){const c=list.find(c=>c.op==='tblop'&&keysOf(c,maps.set,'after').has(pe.dataset.pen));return c?goPop(c):openEdit(pe.dataset.pen)}const q=e.target.closest('[data-pin]');if(q){const c=list.find(x=>x.id===q.dataset.pin);return c===sel?select(null):goPop(c)}const i=e.target.closest('i[data-k]');if(!i)return;const c=list.find(x=>x.id===i.dataset.c);if(c&&c.op==='tblop')return goPop(c);if(c&&filt&&GR[c.kind]===filt)return select(c);if(s==='after')openEdit(i.dataset.k,{x:e.clientX,y:e.clientY})});
    $('#'+s).addEventListener('scroll',()=>{if(s==='after')place();if(syncing!==s)sync(s,s==='before'?'after':'before')},{passive:true})}
  $('#wbtn').onclick=()=>wopen?closeWords():openWords();$('#words').onclick=wordClick;$('#showWord').onchange=()=>paint();
  $('#showWait').onchange=()=>rebuild();$('#showFont').onclick=()=>{fontOn=!fontOn;fontLegend();paint()};document.addEventListener('click',e=>{if(e.target.closest('[data-fonts]'))fontList()});$('#fin').addEventListener('close',()=>rebuild());
  for(const s of ['before','after'])$('#'+s).addEventListener('mouseover',e=>{const i=e.target.closest('i[data-k]');if(i===tipE)return;hideTip();if(!i||editing&&s==='after')return;tipE=i;tipT=setTimeout(()=>fontTip(i),280)});for(const s of ['before','after']){$('#'+s).addEventListener('mouseleave',hideTip);$('#'+s).addEventListener('scroll',hideTip,{passive:true})}
  $('#final').onclick=openFinal;$('#dl').onclick=finalize;$('#finBody').onclick=e=>{if(e.target.id==='log')return saveLog();const b=e.target.closest('[data-cause]');if(b){$('#fin').close();const c=list.find(c=>c.id===b.dataset.cause);if(wopen)closeWords();setPanel(GR[c.kind]);select(c)}};
  $('#undo').onclick=undo;$('#redo').onclick=redo;
  addEventListener('keydown',e=>{if(doc&&(e.ctrlKey||e.metaKey)&&!e.altKey&&!document.querySelector('dialog[open]')&&!(e.target.isContentEditable||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))){if(e.code==='KeyZ'){e.preventDefault();return e.shiftKey?redo():undo()}if(e.code==='KeyY'){e.preventDefault();return redo()}}if(e.key==='Escape'&&doc&&!document.querySelector('dialog[open]')&&!e.isComposing){if(editing)closeEdit();else if(sel||wsel)select(null);renderPop();renderList();return}if(!doc||e.target.isContentEditable||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||document.querySelector('dialog[open]')||e.ctrlKey||e.metaKey||e.altKey)return;if(!filt&&!wopen&&/^(KeyJ|KeyK|ArrowDown|ArrowUp)$/.test(e.code)){if(!sel&&/^A/.test(e.code))return;e.preventDefault();return nav(/J|Down/.test(e.code)?1:-1)}const L=vis().filter(c=>GR[c.kind]===filt),i=L.indexOf(sel);
    if(e.code==='KeyJ'||e.code==='ArrowDown'){e.preventDefault();L.length&&select(L[Math.min(L.length-1,i+1)])}else if(e.code==='KeyK'||e.code==='ArrowUp'){e.preventDefault();L.length&&select(L[Math.max(0,i-1)])}else if(sel&&sel.kind!=='edit'&&e.code==='KeyA')decide(sel,'ok');else if(sel&&sel.kind!=='edit'&&sel.kind!=='see'&&e.code==='KeyR')decide(sel,'no')});
  addEventListener('beforeunload',e=>{if(dirty)e.preventDefault()});
});
