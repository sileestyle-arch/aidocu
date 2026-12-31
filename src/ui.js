'use strict';
const $=s=>document.querySelector(s),esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* 예시 가이드: 모두 가상 내용 */
const tb=(rows,cls='')=>`<table class="ex ${cls}">${rows.map(r=>'<tr>'+r.map(c=>Array.isArray(c)?`<td ${c[1]}>${c[0]}</td>`:`<td>${c}</td>`).join('')+'</tr>').join('')}</table>`,on='class="on"';
const GUIDE={
  font:{b:'<p>휴먼명조, 중고딕, HY헤드라인M</p>',a:'<p>제목 □ → <b>함초롬돋움</b> 15pt<br>본문 ㅇ, - → 함초롬바탕 15pt<br>참고 *, 표 안 → 맑은 고딕 12~13pt</p>',t:['문서 제목은 함초롬돋움 22pt(표지 25pt)가 우본 표준양식입니다.','강조가 필요하면 글꼴을 바꾸지 말고 진하게, 밑줄, 글자색을 쓰세요.']},
  sp:{b:'<p style="letter-spacing:-1.6px">ㅇ (개요) 한 줄에 맞추려고 자간을 좁힌 문장은 읽기 어려움</p>',a:'<p>ㅇ (개요) 줄이 넘어가더라도 자간 0, 장평 100%를 그대로 둠</p>',t:['줄이 넘어가면 글자를 좁히지 말고 다음 줄로 넘기세요.','줄간격은 160%가 기준이며 필요하면 조정할 수 있습니다.']},
  space:{b:'<p>일&emsp;정 / 성&emsp;명 / 참 석 자</p>',a:'<p>일정 / 성명 / 참석자</p>',t:['칸을 맞추려면 빈칸 대신 표의 가운데 정렬을 쓰세요.']},
  compose:{b:'<p><span class="bx">11</span> 추진 배경, <span class="bx">1안</span> 직접 개발</p>',a:'<p>⑪ 추진 배경, (1안) 직접 개발</p>',t:['번호는 ①, ⑪처럼 완성된 기호나 (1안)처럼 괄호로 적으세요.']},
  pua:{b:'<p><span class="bx">?</span> 접수 건수 (다른 PC에서 깨진 모습)</p>',a:'<p>· 접수 건수</p>',t:['□ ㅇ - * ※ · 처럼 키보드나 기본 기호표에 있는 것을 쓰세요.']},
  box:{b:tb([['<b>1</b>','<b>추진 배경</b>']]),a:'<p><b><u>1. 추진 배경</u></b></p>',t:['번호와 제목은 한 줄에 이어 적습니다. 예: 참고 1. 세부 일정','꾸밈이 필요하면 상자 대신 제목 아래에 밑줄을 넣으세요.']},
  cap:{b:tb([[['&lt; 지정 개요 &gt;','colspan=2']],['대상','12개 우체국'],['절차','추천 후 지정']]),a:'<p class="c">&lt; 지정 개요 &gt;</p>'+tb([['대상','12개 우체국'],['절차','추천 후 지정']]),t:['제목만 읽어도 표 내용을 알 수 있게 적으세요. 예: &lt; 2027년 분기별 소요 예산 &gt;','단위는 제목 옆이나 항목 이름에 적으세요. 예: 예산(백만원)']},
  table:{b:tb([['항목','1월','2월','3월'],['수요조사',['',on],['',on],''],['화면 설계','',['',on],['',on]]]),a:tb([['주요일정','추진 시기'],['수요조사','’27.1월 ~ 2월'],['화면 설계','’27.2월 ~ 3월']]),t:['색을 지워도 뜻이 남는지 확인하세요.','여러 단계 분류는 “우편 → 접수 → 국내”처럼 이어 적으세요.','조직도는 “위원장: ○○○ / 간사: ○○○”처럼 두 칸짜리 표로 풀 수 있습니다.']},
  pic:{b:'<div class="chart"><i style="height:14px"></i><i style="height:22px"></i><i style="height:32px"></i></div>',a:'<div class="chart"><i style="height:14px"></i><i style="height:22px"></i><i style="height:32px"></i></div><p>(그림 설명) 이용자가 ’25년 40만 명에서 ’27년 90만 명으로 늘어난 막대그래프</p>',t:['무엇을 나타낸 그림인지, 핵심 수치와 변화 방향을 한 문장으로 적으세요.','순서도는 “① 접수 → ② 검토 → ③ 통보”처럼 글로 옮길 수 있습니다.']},
  edit:{b:'<p>ㅇ (개요) AI시대 대응, 문서 작성 체계 마련 필요</p>',a:'<p>ㅇ (개요) AI시대에 대응하여 사람과 AI가 모두 읽기 쉬운 문서 작성 체계를 마련할 필요가 있음</p>',t:['문장을 고칠 때는 누가, 무엇을 하는지 드러나게 적으면 AI가 문맥을 놓치지 않습니다.','문단 기호 순서는 □ → ㅇ → - → * 입니다.','한 문단에는 한 가지 내용만 담으세요.']},
};
/* 움직이는 예시: CSS 애니메이션. 움직임 줄이기 설정에서는 마지막 모습만 보인다 */
const MOTION={
  font:'<div class="m-swap"><span class="m-a">▯▯ ▯▯ ▯▯<small>다른 PC에서 깨진 글꼴</small></span><span class="m-b">추진 배경<small>어디서나 같은 글꼴</small></span></div>',
  sp:'<div class="m-sp">ㅇ (개요) 한 줄에 맞추려고 좁힌 자간을 원래대로 되돌립니다</div>',
  space:'<div class="m-big">일<i class="m-gap"></i>정 &nbsp; 참<i class="m-gap g2"></i>석<i class="m-gap g2"></i>자</div>',
  compose:'<div class="m-big"><span class="m-num">11</span> 추진 배경</div>',
  pua:'<div class="m-big"><span class="m-pua"><i>?</i><b>·</b></span> 접수 건수</div>',
  box:'<div class="m-box"><b class="m-no">1<i>.</i></b><b class="m-ti">추진 배경</b><u></u></div>',
  cap:'<div class="m-cap"><p>&lt; 지정 개요 &gt;</p><div>대상 | 12개 우체국</div><div>절차 | 추천 후 지정</div></div>',
  table:'<div class="m-gt"><div><b>수요조사</b><span><i></i><em>’27.1월 ~ 2월</em></span></div><div><b>화면 설계</b><span><i class="r"></i><em>’27.2월 ~ 3월</em></span></div></div>',
  pic:'<div class="m-pic"><div class="chart"><i style="height:14px"></i><i style="height:22px"></i><i style="height:32px"></i></div><p>(그림 설명) 이용자가 해마다 늘어난 막대그래프</p></div>',
  edit:'<div class="m-ed">AI시대<mark>에</mark> 대응<mark>하여</mark>, 문서 작성 체계<mark>를</mark> 마련</div>',
};
const stage=k=>MOTION[k]?`<div class="stage" role="img" aria-label="${esc(RULES[k].t)}: 적용 전 모습이 적용 후 모습으로 바뀌는 예시"><div class="mv">${MOTION[k]}</div><button data-replay aria-label="움직이는 예시 다시 보기">다시 보기</button></div>`:'';
RULES.edit={n:'직접 수정',t:'글 고치기',q:'프로그램은 문장을 바꾸지 않습니다. 필요한 문장은 직접 고칠 수 있습니다.'};
const guideHtml=(k,open=true)=>{const g=GUIDE[k],r=RULES[k];return `<div class="guide"><p class="q"><b>${r.n}</b> ${esc(r.q)}</p>${stage(k)}<div class="ba"><div><h5>적용 전</h5>${g.b}</div><div><h5>적용 후</h5>${g.a}</div></div><ul>${g.t.map(x=>`<li>${x}</li>`).join('')}</ul></div>`};

/* 상태 */
let doc=null,list=[],fname='',sel=null,filt='todo',seq=0,view={},maps={},dirty=false,gen=0,editing=null,lastReport=null;
const vis=()=>list.filter(c=>!c.hide),pending=()=>list.filter(c=>c.st==='wait'),shown=c=>c.st==='ok'||(c.st==='wait'&&c.kind!=='input'&&$('#showWait').checked),done=c=>c.st==='ok';
const inputReady=c=>c.kind!=='input'||c.val.trim();

/* 한글 쪽 보기(rhwp) */
let ctx,lf='';globalThis.measureTextWidth=(f,t)=>{ctx=ctx||document.createElement('canvas').getContext('2d');if(f!==lf){ctx.font=f;lf=f}return ctx.measureText(t).width};
let engine;
function loadEngine(){return engine=engine||(async()=>{const t=$('#wasm').textContent.trim(),b=Uint8Array.from(atob(t),c=>c.charCodeAt(0));$('#wasm').textContent='';await RHWP.init({module_or_path:await pipe(b,new DecompressionStream('gzip'))})})()}
function keyMap(set){ // 쪽 보기의 문단 위치 → 원본 XML 문단
  const secs=set.secs.map(s=>ch(s.documentElement,'p'));
  return r=>{
    let p=secs[r.secIdx]&&secs[r.secIdx][r.cellPath&&r.cellPath.length?r.parentParaIdx:r.paraIdx];if(!p)return null;
    const has=q=>r.text.trim()===''||ptext(q).includes(r.text.trim());
    if(!r.cellPath||!r.cellPath.length)return has(p)?p:null;
    let cand=[p];
    for(const c of r.cellPath){const nx=[];for(const q of cand)for(const run of ch(q,'run'))for(const o of run.children){
      if(o.localName==='tbl'){const tc=cells(o)[c.cellIndex],x=tc&&cps(tc)[c.cellParaIndex];if(x)nx.push(x)}
      else if(o.localName==='rect'){const x=boxPs(o)[c.cellParaIndex];if(x)nx.push(x)}
      else if(o.localName==='ctrl')for(const t of all(o,'tbl').slice(0,1)){const tc=cells(t)[c.cellIndex],x=tc&&cps(tc)[c.cellParaIndex];if(x)nx.push(x)}}cand=nx}
    return cand.find(has)||null;
  };
}
async function showDoc(side,blob,set){
  await loadEngine();const box=$('#'+side),old=view[side];
  const d=new RHWP.HwpDocument(new Uint8Array(await blob.arrayBuffer())),n=d.pageCount(),km=keyMap(set),v={d,n,pages:[],keys:new Map(),urls:[]};
  for(let i=0;i<n;i++){
    const inf=JSON.parse(d.getPageInfo(i)),pg={w:inf.width||793.7,h:inf.height||1122.5,rects:[]},lines=new Map();
    for(const r of JSON.parse(d.getPageTextLayout(i)).runs){if(!r.text)continue;const p=km(r);if(!p)continue;const k=p.getAttribute(K),lk=k+'|'+Math.round((r.y+r.h)/6);const l=lines.get(lk);
      if(l){const x2=Math.max(l.x+l.w,r.x+r.w);l.x=Math.min(l.x,r.x);l.w=x2-l.x;l.y=Math.min(l.y,r.y);l.h=Math.max(l.h,r.h)}else lines.set(lk,{k,x:r.x,y:r.y,w:r.w,h:r.h})}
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
    const km=new Map();for(const c of list){if(c.kind==='auto'&&c!==sel)continue;if(c.st==='no'&&c!==sel)continue;for(const k of keysOf(c,set,side)){(km.get(k)||km.set(k,[]).get(k)).push(c)}}
    v.pages.forEach((pg,i)=>{const ov=$('#'+side).children[i].querySelector('.ov');
      ov.innerHTML=pg.rects.map(r=>{const cs=km.get(r.k)||[],hit=sel&&cs.includes(sel),c=hit?sel:cs[0];if(!c&&side==='before')return '';
        return `<i data-k="${esc(r.k)}" ${c?`data-c="${esc(c.id)}"`:''} class="${c?(c.op==='edit'||c.op==='insp'?'ed':c.st==='wait'?'wt':c.st==='no'?'no':'ok'):''}${hit?' hit':''}${editing&&editing.k===r.k&&side==='after'?' cur':''}" style="left:${r.x/pg.w*100}%;top:${r.y/pg.h*100}%;width:${r.w/pg.w*100}%;height:${r.h/pg.h*100}%"></i>`}).join('')});
  }
}
function scrollTo(side,ks){const v=view[side];if(!v)return;let b=null;for(const k of ks){const a=v.keys.get(k);if(a&&(!b||a.i<b.i||a.i===b.i&&a.y<b.y))b=a}if(!b)return;const box=$('#'+side),e=box.children[b.i];if(!e)return;lock=performance.now()+700;box.scrollTo({top:e.offsetTop+b.y/v.pages[b.i].h*e.offsetHeight-box.clientHeight*.3,behavior:'smooth'})}
let lock=0;
function sync(from,to){if(performance.now()<lock||!$('#sync').checked)return;const v=view[from],w=view[to];if(!v||!w)return;const A=$('#'+from),B=$('#'+to),pos=(vv,box,a)=>box.children[a.i].offsetTop+a.y/vv.pages[a.i].h*box.children[a.i].offsetHeight;
  let best=null,bd=1e9;for(const [k,a] of v.keys){if(!w.keys.has(k)||!A.children[a.i])continue;const d=Math.abs(pos(v,A,a)-A.scrollTop-A.clientHeight*.25);if(d<bd){bd=d;best=k}}
  if(best){const t=pos(w,B,w.keys.get(best))-(pos(v,A,v.keys.get(best))-A.scrollTop);syncing=to;B.scrollTop=t;requestAnimationFrame(()=>requestAnimationFrame(()=>syncing=null))}}
let syncing=null;

/* 다시 만들기: 결정이 바뀔 때마다 원본에서 새로 변환한다 */
let timer;const refresh=()=>{clearTimeout(timer);timer=setTimeout(rebuild,60)};
async function rebuild(){
  const g=++gen;$('#busy').hidden=false;await new Promise(r=>setTimeout(r));
  try{const set=build(doc,list,shown),p=await pack(doc,set);if(g!==gen)return;maps.set=set;await showDoc('after',p.blob,set);if(g===gen){paint();$('#pgs').textContent=`${view.before.n}쪽 → ${view.after.n}쪽`}}
  catch(e){console.error(e);toast('변환본을 그리지 못했습니다: '+(e.message||e)+' 방금 바꾼 항목을 되돌려 보세요.')}
  if(g===gen)$('#busy').hidden=true;
}

/* 왼쪽 목록 */
const KN={auto:'서식',check:'확인',input:'입력',see:'직접 확인',edit:'직접 수정'},SN=c=>c.kind==='see'?{ok:'확인함',wait:'확인 전',no:'확인함'}[c.st]:{ok:c.kind==='auto'&&!c.touched?'자동 적용':'승인',wait:'검토 전',no:'원문 유지'}[c.st];
function card(c){
  const o=c===sel,r=RULES[c.rule];
  let h=`<li class="card ${c.st} ${o?'open':''}" data-id="${esc(c.id)}"><button class="hd" aria-expanded="${o}"><span class="tag k-${c.kind}">${KN[c.kind]}</span><span class="tt">${esc(c.title)}${c.items&&c.items.length>1?` <small>${c.items.filter(x=>!x.off).length}곳</small>`:''}</span><span class="st">${SN(c)}</span></button>`;
  if(!o)return h+(c.b&&c.kind!=='auto'?`<p class="pv">${esc(cut(c.b,44))}</p>`:'')+'</li>';
  h+='<div class="bd">';
  if(c.lost)h+='<p class="warn">고친 문단이 지금 변환본에 없습니다. 연결된 다른 항목을 되돌렸는지 확인하세요.</p>';
  if(c.kind==='input')h+=`<p class="muted">${esc(c.b||'')}</p>${c.img&&doc.imgs[c.img]?`<img class="thumb" src="${doc.imgs[c.img]}" alt="설명이 필요한 그림">`:''}<label>넣을 글<textarea class="val" rows="2" placeholder="${esc(c.ph)}">${esc(c.val)}</textarea></label>`;
  else if(c.b||c.a)h+=`<dl class="ch"><dt>전</dt><dd>${esc(c.b)}</dd>${c.a?`<dt>후</dt><dd>${esc(c.a)}</dd>`:''}</dl>`;
  if(c.rows)h+=`<div class="rows"><table>${c.rows.map(x=>`<tr><td>${esc(x[0])}</td><td>${esc(x[1])}</td></tr>`).join('')}</table></div>`;
  if(c.items&&c.items.length)h+=`<details ${c.text?'open':''}><summary>해당하는 곳 ${c.items.length}곳 ${c.kind==='see'?'':'(체크를 풀면 그곳만 원문 유지)'}</summary><ul class="its">${c.items.slice(0,300).map((x,i)=>`<li>${c.kind==='see'?'':`<input type="checkbox" data-i="${i}" ${x.off?'':'checked'} aria-label="적용">`}<button data-go="${esc(x.k)}">${x.b?`<s>${esc(x.b)}</s><br>${esc(x.a)}`:esc(x.t)}${x.d?`<small>${esc(x.d)}</small>`:''}</button></li>`).join('')}</ul>${c.items.length>300?`<p class="muted">나머지 ${c.items.length-300}곳은 목록에서 줄였습니다. 모두 함께 적용됩니다.</p>`:''}</details>`;
  if(c.note)h+=`<p class="note">${esc(c.note)}</p>`;
  h+=c.kind==='see'?`<div class="act"><button class="yes" data-a="ok">확인했음</button></div>`:c.kind==='edit'?`<div class="act"><button data-a="reedit">다시 고치기</button><button class="nob" data-a="del">수정 취소</button></div>`:`<div class="act"><button class="yes" data-a="ok" ${c.st==='ok'?'disabled':''}>${c.kind==='input'?'이 글로 넣기':'이대로 바꾸기'}</button><button class="nob" data-a="no" ${c.st==='no'?'disabled':''}>원문 유지</button></div>`;
  h+=`<label class="memo">검토 메모<input class="mm" value="${esc(c.memo)}" placeholder="선택 사항. 검토 기록에 남습니다"></label>`;
  if(GUIDE[c.rule]&&r)h+=`<h4>참고 예시</h4>${guideHtml(c.rule)}`;
  return h+'</div></li>';
}
function renderList(){
  if(!doc)return;const n=pending().length,tot=vis().length;
  $('#prog').innerHTML=`<b>${n?`검토할 곳 ${n}건 남음`:'검토를 마쳤습니다'}</b><span>전체 ${tot}건 중 승인 ${vis().filter(done).length}, 원문 유지 ${list.filter(c=>c.st==='no').length}</span><div class="bar"><i style="width:${tot?(tot-n)/tot*100:100}%"></i></div>`;
  const F={todo:c=>c.st==='wait'||c===sel,all:()=>true,ok:c=>c.st==='ok',no:c=>c.st==='no'};
  document.querySelectorAll('#filt button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.f===filt));
  const L=vis().filter(F[filt]);let h='',last='';
  for(const c of L){const g={auto:'서식: 자동으로 적용됨',check:'구조·표기: 확인이 필요함',input:'제목·설명: 입력하면 들어감',see:'바꾸지 않음: 직접 확인',edit:'직접 고친 곳'}[c.kind];if(g!==last){h+=`<li class="grp">${g}</li>`;last=g}h+=card(c)}
  $('#list').innerHTML=h||`<li class="empty">${filt==='todo'?'남은 항목이 없습니다. 오른쪽 위 [최종본 만들기]를 누르세요.':'해당하는 항목이 없습니다.'}</li>`;
  $('#bulk').hidden=!list.some(c=>c.st==='wait'&&c.kind==='check');$('#bulkno').hidden=list.filter(c=>c.st==='wait'&&c.kind==='input').length<2;
}
function select(c,scroll=true){sel=c;if(c&&editing)closeEdit();renderList();paint();if(c&&scroll){scrollTo('before',keysOf(c,doc,'before'));scrollTo('after',keysOf(c,maps.set||doc,'after'))}const e=c&&$(`.card[data-id="${CSS.escape(c.id)}"]`);if(e)e.scrollIntoView({block:'nearest'})}
function decide(c,st,next=true){
  if(st==='ok'&&!inputReady(c)){toast('넣을 글을 먼저 입력해 주세요.');return}
  c.st=st;c.touched=true;dirty=true;const i=list.indexOf(c),nx=next&&(list.slice(i+1).find(x=>x.st==='wait')||list.find(x=>x.st==='wait'));
  refresh();select(nx||c,!!nx);
}
/* 직접 수정 */
function openEdit(k){
  const p=byKey(maps.set,k);if(!p)return;const cur=list.find(c=>c.op==='edit'&&c.k===k),own=list.find(c=>c.op==='insp'&&p.getAttribute(K)===`n1_${c.id}`);
  sel=null;editing={k,c:cur,own,t0:cur?cur.b0:ptext(p)};const t=ptext(p),f=(cur&&cur.f)||{};
  const inT=!!up(p,'tc'),g=RX_CAP.test(t)?'cap':inT?'table':'edit';
  $('#edit').innerHTML=`<div class="eh"><h2>글 고치기</h2><button data-e="close">닫기</button></div>
   <label>이 문단의 글<textarea id="et" rows="6">${esc(t)}</textarea></label>${segs(p).some(s=>s.t==='c')?'<p class="note">겹친 글자가 들어 있습니다. 그 글자를 고치면 일반 글자로 바뀝니다.</p>':''}
   <div class="fm"><label>굵게<select id="eb"><option value="">그대로</option><option value="on">굵게</option><option value="off">보통</option></select></label><label>밑줄<select id="eu"><option value="">그대로</option><option value="on">넣기</option><option value="off">빼기</option></select></label><label>크기(pt)<input id="es" type="number" min="6" max="40" step="0.5" placeholder="그대로" value="${f.size||''}"></label><label>정렬<select id="ea"><option value="">그대로</option><option value="LEFT">왼쪽</option><option value="CENTER">가운데</option><option value="RIGHT">오른쪽</option><option value="JUSTIFY">양쪽</option></select></label></div>
   <div class="act"><button class="yes" data-e="save">고친 내용 반영</button><button data-e="add">아래에 문단 추가</button><button class="nob" data-e="rm">문단 지우기</button></div>
   <h4>참고 예시</h4><div class="chips">${Object.keys(GUIDE).map(x=>`<button data-g="${x}" aria-pressed="${x===g}">${RULES[x].t}</button>`).join('')}</div><div id="eg">${guideHtml(g)}</div>`;
  $('#eb').value=f.bold||'';$('#eu').value=f.ul||'';$('#ea').value=f.align||'';
  $('#side').classList.add('editing');renderList();paint();$('#et').focus();
}
function closeEdit(){editing=null;$('#side').classList.remove('editing');$('#edit').innerHTML='';paint()}
function saveEdit(mode){
  const e=editing,val=$('#et').value.replace(/\r/g,''),f={bold:$('#eb').value,ul:$('#eu').value,size:+$('#es').value||0,align:$('#ea').value};
  const put=(op,k,x)=>{const c={id:op+(++seq),op,k,rule:'edit',kind:'edit',st:'ok',memo:'',...x};list.push(c);return c};
  let go;
  if(mode==='add'){go=put('insp',e.k,{title:'문단 추가',val:'새 문단',b:'(없음)',a:'새 문단'});dirty=true;closeEdit();rebuild().then(()=>{openEdit(`n1_${go.id}`);$('#et').select()});return}
  if(e.own&&mode!=='rm'){Object.assign(e.own,{val,f,a:val});go=e.own}
  else if(e.own){list.splice(list.indexOf(e.own),1);list=list.filter(c=>c.k!==e.k)}
  else if(e.c){Object.assign(e.c,{val,f,a:mode==='rm'?'(지움)':val,del:mode==='rm',title:mode==='rm'?'문단 지움':'글 고침'});go=e.c}
  else{if(mode!=='rm'&&val===e.t0&&!Object.values(f).some(Boolean)){toast('바뀐 내용이 없습니다.');return}go=put('edit',e.k,{title:mode==='rm'?'문단 지움':val===e.t0?'글자 모양 바꿈':'글 고침',val,f,del:mode==='rm',b0:e.t0,b:e.t0,a:mode==='rm'?'(지움)':val})}
  dirty=true;closeEdit();filt='all';rebuild().then(()=>{if(go)select(go)});renderList();toast(mode==='rm'?'문단을 지웠습니다. 목록에서 취소할 수 있습니다.':'고친 내용을 반영했습니다.');
}
/* 검증·저장 */
function report(){
  const conv=c=>done(c)&&c.kind!=='edit',s1=build(doc,list,conv),v=verify(doc,s1,list,conv),fin=build(doc,list,done),A=analyze(doc),B=analyze(fin),cnt=L=>{const o={};for(const c of L){if(c.keep)continue;o[c.rule]=(o[c.rule]||0)+(c.items?c.items.length:1)}return o};
  return {v,fin,a:cnt(A),b:cnt(B),edits:list.filter(c=>c.kind==='edit'&&done(c)).map(c=>{const x=facts(c.b0||''),y=c.del?[]:facts(c.val);return{c,lost:x.filter(t=>!y.includes(t)),add:y.filter(t=>!x.includes(t))}})};
}
function reportHtml(r){
  const v=r.v,bad=v.gone.filter(x=>!x.c),str=v.gone.filter(x=>x.c),n=pending().length;
  return `<div class="sum"><div class="${bad.length?'bad':'good'}"><b>${bad.length?`내용이 달라진 문단 ${bad.length}개`:r.edits.length?'자동 변환에서 바뀐 문장은 없습니다':'문장은 원문 그대로입니다'}</b><span>글이 있는 문단 ${v.total}개 중 ${v.same}개는 제자리, ${v.moved}개는 상자 밖이나 새 표로 옮겨졌습니다.${r.edits.length?` 직접 고친 ${r.edits.length}건은 아래에 따로 적었습니다.`:''} 띄어쓰기, 겹친 글자, 기호 모양과 괄호는 비교에서 뺐습니다.</span></div>
  <div class="${n?'mid':'good'}"><b>${n?`검토하지 않은 항목 ${n}건`:'모든 항목을 검토했습니다'}</b><span>${n?'검토하지 않은 항목은 최종본에서 원문대로 둡니다.':'승인한 항목만 최종본에 들어갑니다.'}</span></div></div>
  <p>쪽 수: 원본 ${view.before.n}쪽, 지금 화면의 변환본 ${view.after.n}쪽. 자간과 줄간격을 되돌리면 쪽이 늘 수 있습니다. 정확한 쪽 수는 한글에서 확인하세요.</p>
  ${bad.length?`<h3>원인을 확인해야 할 문단</h3><ul>${bad.map(x=>`<li>${esc(x.t)}</li>`).join('')}</ul>`:''}
  ${str.length?`<h3>표 구조를 바꾸면서 없어지거나 합쳐진 글 (${str.length})</h3><p class="muted">일정표의 월 이름이나 분류 열처럼 새 표에 다른 형태로 들어간 글입니다. 빠진 내용이 없는지 확인하세요.</p><ul class="cols">${str.map(x=>`<li>${esc(cut(x.t,40))} <small>${esc(x.c.title)}</small></li>`).join('')}</ul>`:''}
  ${v.added.length?`<h3>원문에 없던 글 (${v.added.length})</h3><ul class="cols">${v.added.map(x=>`<li>${esc(cut(x.t,70))} <small>${esc(x.c?x.c.title:'')}</small></li>`).join('')}</ul>`:''}
  <h3>숫자·날짜·금액·영문·한자 대조</h3>${v.fdiff.length?`<table class="t"><tr><th>표기</th><th>원본</th><th>변환본</th></tr>${v.fdiff.slice(0,60).map(x=>`<tr><td>${esc(x[0])}</td><td>${x[1]}번</td><td>${x[2]}번</td></tr>`).join('')}</table><p class="muted">표 구조 변경이나 입력한 제목·설명 때문에 횟수가 달라질 수 있습니다.</p>`:`<p>원본의 ${v.facts}개 표기가 변환본에도 같은 횟수로 있습니다.</p>`}
  ${r.edits.length?`<h3>직접 고친 곳 (${r.edits.length})</h3><table class="t"><tr><th>전</th><th>후</th><th>숫자 등 변화</th></tr>${r.edits.map(e=>`<tr><td>${esc(e.c.b)}</td><td>${esc(e.c.a)}</td><td>${e.lost.length||e.add.length?`<b class="red">빠짐: ${esc(e.lost.join(', ')||'없음')}<br>추가: ${esc(e.add.join(', ')||'없음')}</b>`:'없음'}</td></tr>`).join('')}</table>`:''}
  <h3>원칙별로 고칠 곳</h3><table class="t"><tr><th>항목</th><th>원본</th><th>최종본</th></tr>${Object.keys(RULES).filter(k=>r.a[k]||r.b[k]).map(k=>`<tr><td>${RULES[k].n} ${RULES[k].t}</td><td>${r.a[k]||0}곳</td><td>${r.b[k]||0}곳</td></tr>`).join('')}</table>`;
}
function openFinal(){lastReport=report();$('#finBody').innerHTML=reportHtml(lastReport);$('#fin').showModal();$('#finBody').scrollTop=0}
const save=(b,n)=>{const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=n;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)};
const base=()=>fname.replace(/\.(hwpx|hwp)$/i,'');
async function finalize(){
  const b=$('#dl');b.disabled=true;
  try{const p=await pack(doc,lastReport.fin);if(!await recheck(p))throw Error('저장한 파일을 다시 열어 보니 글이 달라 저장을 멈췄습니다.');save(p.blob,base()+'_AI시대양식.hwpx');dirty=false;toast('저장했습니다. 저장본을 다시 열어 글이 같은지도 확인했습니다.')}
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
    await step(1);const nd=await openDoc(buf);await step(2);const nl=analyze(nd);await step(3);if(doc)Object.values(doc.imgs).forEach(x=>URL.revokeObjectURL(x));
    doc=nd;list=nl;fname=name;sel=null;editing=null;dirty=false;lastReport=null;filt='todo';seq=0;$('#side').classList.remove('editing');$('#edit').innerHTML='';
    document.body.classList.add('loaded');$('#fn').textContent=name;$('#hwpnote').hidden=!isHwp;
    ['before','after'].forEach(s=>$('#'+s).scrollTop=0);renderList();
    await showDoc('before',new Blob([buf]),doc);await rebuild();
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
  $('#filt').onclick=e=>{if(e.target.dataset.f){filt=e.target.dataset.f;renderList()}};
  $('#bulk').onclick=()=>{list.forEach(c=>{if(c.st==='wait'&&c.kind==='check')c.st='ok'});dirty=true;renderList();refresh()};
  $('#bulkno').onclick=()=>{list.forEach(c=>{if(c.st==='wait'&&c.kind==='input')c.st='no'});dirty=true;renderList();refresh()};
  document.addEventListener('click',e=>{const b=e.target.closest('[data-replay]');if(!b)return;const m=b.parentElement.querySelector('.mv');m.replaceWith(m.cloneNode(true))});
  $('#list').onclick=e=>{const li=e.target.closest('.card');if(!li)return;const c=list.find(x=>x.id===li.dataset.id),a=e.target.closest('[data-a]'),g=e.target.closest('[data-go]');
    if(a){const w=a.dataset.a;if(w==='reedit')openEdit(c.op==='insp'?`n1_${c.id}`:c.k);else if(w==='del'){list=list.filter(x=>x!==c&&x.k!==`n1_${c.id}`);sel=null;refresh();renderList()}else decide(c,w)}
    else if(g){scrollTo('before',[g.dataset.go]);scrollTo('after',[g.dataset.go])}
    else if(e.target.closest('.hd'))select(c===sel?null:c)};
  $('#list').addEventListener('change',e=>{const li=e.target.closest('.card');if(!li)return;const c=list.find(x=>x.id===li.dataset.id);if(e.target.dataset.i){c.items[+e.target.dataset.i].off=!e.target.checked;c.touched=dirty=true;refresh();li.querySelector('.tt small')&&(li.querySelector('.tt small').textContent=c.items.filter(x=>!x.off).length+'곳')}if(e.target.classList.contains('mm'))c.memo=e.target.value});
  $('#list').addEventListener('input',e=>{const li=e.target.closest('.card');if(li&&e.target.classList.contains('val')){const c=list.find(x=>x.id===li.dataset.id);c.val=e.target.value;dirty=true;if(c.st==='ok'){c.st='wait';li.querySelector('[data-a=ok]').disabled=false;li.querySelector('.st').textContent=SN(c);refresh()}}});
  $('#edit').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.g){document.querySelectorAll('.chips button').forEach(x=>x.setAttribute('aria-pressed',x===b));$('#eg').innerHTML=guideHtml(b.dataset.g)}else if(b.dataset.e==='close'){closeEdit();renderList()}else saveEdit(b.dataset.e)};
  $('#edit').addEventListener('keydown',e=>{if(e.target.id==='et'&&e.key==='Enter'&&!e.isComposing){e.preventDefault();toast('새 문단은 [아래에 문단 추가]로 넣어 주세요.')}});
  for(const s of ['before','after']){$('#'+s).addEventListener('click',e=>{const i=e.target.closest('i[data-k]');if(!i)return;if(s==='after'&&(!i.dataset.c||e.detail===2))return openEdit(i.dataset.k);const c=list.find(x=>x.id===i.dataset.c);if(c){if(filt!=='all'&&!(filt==='todo'&&c.st==='wait'))filt='all';select(c,true)}});
    $('#'+s).addEventListener('dblclick',e=>{const i=e.target.closest('i[data-k]');if(i&&s==='after')openEdit(i.dataset.k)});
    $('#'+s).addEventListener('scroll',()=>{if(syncing!==s)sync(s,s==='before'?'after':'before')},{passive:true})}
  $('#showWait').onchange=()=>rebuild();$('#final').onclick=openFinal;$('#dl').onclick=finalize;$('#log').onclick=saveLog;
  addEventListener('keydown',e=>{if(!doc||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||document.querySelector('dialog[open]')||e.ctrlKey||e.metaKey||e.altKey)return;const L=vis().filter(c=>filt==='all'||c.st==='wait'),i=L.indexOf(sel);
    if(e.code==='KeyJ'||e.code==='ArrowDown'){e.preventDefault();L.length&&select(L[Math.min(L.length-1,i+1)])}else if(e.code==='KeyK'||e.code==='ArrowUp'){e.preventDefault();L.length&&select(L[Math.max(0,i-1)])}else if(sel&&sel.kind!=='edit'&&e.code==='KeyA')decide(sel,'ok');else if(sel&&sel.kind!=='edit'&&sel.kind!=='see'&&e.code==='KeyR')decide(sel,'no')});
  addEventListener('beforeunload',e=>{if(dirty)e.preventDefault()});
});
