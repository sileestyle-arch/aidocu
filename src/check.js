'use strict';
/* 저장 전 HWPX 점검과 표 행·열 편집.
   점검 항목과 행·열 편집 규칙은 python-hwpx 7.5.0(Apache-2.0, Copyright 2025-2026 airmang)의
   tools/package_validator.py, oxml/definition_order.py, table_patch.py를 참고해 JavaScript로 다시 작성했다. */

/* ───────── 저장 전 점검 ───────── */
const NSREQ={ha:'http://www.hancom.co.kr/hwpml/2011/app',hp:HP,hp10:'http://www.hancom.co.kr/hwpml/2016/paragraph',hs:'http://www.hancom.co.kr/hwpml/2011/section',hc:'http://www.hancom.co.kr/hwpml/2011/core',hh:'http://www.hancom.co.kr/hwpml/2011/head'};
const DEFS={charPr:['charProperties',0],paraPr:['paraProperties',0],borderFill:['borderFills',1],tabPr:['tabProperties',0],numbering:['numberings',1],bullet:['bullets',1],style:['styles',0],font:['fontface',0]};
const DEFN={charPr:'글자 모양',paraPr:'문단 모양',borderFill:'테두리·배경',tabPr:'탭',numbering:'번호 매기기',bullet:'글머리표',style:'스타일',font:'글꼴'};
const SHAPES=['line','rect','ellipse','arc','polygon','curve','connectLine','container','textart','ole','video'];
const PAIRS={fieldBegin:['누름틀·필드','id',1],fieldEnd:['누름틀·필드','beginIDRef',0],insertBegin:['삽입 추적','Id',1],insertEnd:['삽입 추적','Id',0],deleteBegin:['삭제 추적','Id',1],deleteEnd:['삭제 추적','Id',0]};
const whole=v=>/^-?\d+$/.test(v||'')?+v:null;
function tableProblem(t){
  const R=whole(t.getAttribute('rowCnt')),C=whole(t.getAttribute('colCnt')),trs=ch(t,'tr');
  if(R==null||C==null)return '표에 행 수나 열 수가 없습니다';
  if(!trs.length||trs.some(r=>!ch(r,'tc').length))return '표에 칸이 없는 행이 있습니다';
  if(R!==trs.length)return `표에 적힌 행 수(${R})와 실제 행 수(${trs.length})가 다릅니다`;
  const own=new Set();let reach=0;
  for(const tc of cells(t)){
    for(const n of ['subList','cellAddr','cellSpan','cellSz','cellMargin'])if(!c1(tc,n))return `표 칸에 필요한 정보(${n})가 없습니다`;
    const a=c1(tc,'cellAddr'),s=c1(tc,'cellSpan'),r=whole(a.getAttribute('rowAddr')),c=whole(a.getAttribute('colAddr')),rs=whole(s.getAttribute('rowSpan')),cs=whole(s.getAttribute('colSpan'));
    if(r==null||c==null||rs==null||cs==null||r<0||c<0)return '표 칸의 위치 정보가 잘못되었습니다';
    if(c+Math.max(cs,1)>C||r+Math.max(rs,1)>R)return `${r+1}행 ${c+1}열 칸이 표 밖으로 나갑니다`;
    for(let y=r;y<r+Math.max(rs,1);y++)for(let x=c;x<c+Math.max(cs,1);x++){const k=y+','+x;if(own.has(k))return `${y+1}행 ${x+1}열에 칸이 겹칩니다`;own.add(k)}
    reach=Math.max(reach,c+Math.max(cs,1));
  }
  return reach!==C?`표에 적힌 열 수(${C})와 실제 열 수(${reach})가 다릅니다`:null;
}
async function inspect(buf){ // 저장될 파일을 처음부터 다시 읽어 한글이 열지 못하는 것으로 알려진 구조를 찾는다
  const E=[],W=[],err=(w,m)=>E.push(`${w}: ${m}`),warn=(w,m)=>W.push(`${w}: ${m}`);let n=0;const ok=()=>n++;
  const es=await readZip(buf),names=new Set(es.map(e=>e.name)),raw={},X={},td=new TextDecoder();
  if(names.size!==es.length)err('파일 묶음','같은 이름의 파일이 두 번 들어 있습니다');
  for(const e of es){let b;try{b=await unpack(e)}catch(x){err(e.name,'압축을 풀 수 없습니다');continue}
    if(b.length!==e.us||crc32(b)!==e.crc)err(e.name,'파일 내용이 손상되었습니다');raw[e.name]=b;
    if(/\.(xml|hpf|rdf)$/i.test(e.name)){const d=new DOMParser().parseFromString(td.decode(b),'text/xml');if(d.getElementsByTagName('parsererror').length)err(e.name,'XML 형식이 잘못되었습니다');else X[e.name]=d.documentElement}}
  ok();
  if(!raw.mimetype||td.decode(raw.mimetype).trim()!=='application/hwp+zip')err('mimetype','문서 종류 표시가 없거나 다릅니다');
  else{if(es[0].name!=='mimetype')warn('mimetype','맨 앞에 있지 않습니다');if(es.find(e=>e.name==='mimetype').m!==0)warn('mimetype','압축되어 있습니다')}ok();
  const con=X['META-INF/container.xml'];if(!con)err('META-INF/container.xml','없습니다');else for(const r of all(con,'rootfile'))if(!r.hasAttribute('media-type'))err('META-INF/container.xml','문서 종류(media-type)가 빠졌습니다');ok();
  const ver=X['version.xml'];if(ver&&!ver.hasAttribute('tagetApplication'))err('version.xml','필수 표시(tagetApplication)가 없습니다');
  const hpf=X['Contents/content.hpf'];
  if(!hpf)err('Contents/content.hpf','없습니다');else{
    const it=all(hpf,'item');if(!it.length)err('Contents/content.hpf','구성 파일 목록이 비어 있습니다');
    for(const i of it){for(const a of ['id','href','media-type'])if(!i.hasAttribute(a))err('Contents/content.hpf',`구성 파일 항목에 ${a}가 없습니다`);const f=i.getAttribute('href')||'';if(!names.has(f)&&i.getAttribute('isEmbeded')!=='0')(/section|header/.test(f)?err:warn)('Contents/content.hpf',`목록에 있는 ${f} 파일이 없습니다`)}
    for(const i of all(hpf,'itemref'))if(!i.hasAttribute('idref'))err('Contents/content.hpf','순서 항목에 idref가 없습니다');
  }ok();
  const H=X['Contents/header.xml'],S=Object.keys(X).filter(k=>/^Contents\/section\d+\.xml$/.test(k)),ids={};
  if(!H)err('Contents/header.xml','없습니다');if(!S.length)err('본문','구역이 없습니다');
  for(const k of ['Contents/header.xml',...S])if(X[k]){const t=td.decode(raw[k].subarray(0,8192));if(!/^<\?xml[^>]*standalone\s*=\s*["']yes["']/.test(t))warn(k,'첫 줄 선언(standalone)이 없습니다');const miss=Object.keys(NSREQ).filter(p=>X[k].getAttribute('xmlns:'+p)!==NSREQ[p]);if(miss.length)warn(k,`이름공간 선언이 빠졌습니다(${miss.join(', ')})`)}ok();
  if(H){
    if(whole(H.getAttribute('secCnt'))!==S.length)err('Contents/header.xml',`적힌 구역 수(${H.getAttribute('secCnt')})와 실제 구역 수(${S.length})가 다릅니다`);
    for(const [k,[box,first]] of Object.entries(DEFS))for(const b of all(H,box)){const L=ch(b,k).map(e=>e.getAttribute('id'));if(k!=='font')ids[k]=new Set(L);const i=L.findIndex((v,j)=>v!==String(first+j));if(i>=0)warn('Contents/header.xml',`${DEFN[k]} 목록의 번호가 순서와 다릅니다. 한글이 다른 모양으로 읽을 수 있습니다`);
      const c=b.getAttribute(k==='font'?'fontCnt':'itemCnt');if(c!=null&&+c!==L.length)warn('Contents/header.xml',`${DEFN[k]} 개수 표시가 다릅니다`)}
    const ff={};for(const f of all(H,'fontface'))ff[(f.getAttribute('lang')||'').toLowerCase()]=new Set(ch(f,'font').map(x=>x.getAttribute('id')));
    for(const c of all(H,'charPr')){const r=c1(c,'fontRef');if(r)for(const l of LANGS)if(r.hasAttribute(l)&&ff[l]&&!ff[l].has(r.getAttribute(l))){err('Contents/header.xml',`글자 모양 ${c.getAttribute('id')}번이 없는 글꼴을 가리킵니다`);break}}
  }ok();
  const begins=new Set();for(const k of S)for(const b of all(X[k],'fieldBegin'))begins.add(b.getAttribute('id'));
  S.forEach((k,si)=>{
    const root=X[k],w=`본문 ${si+1}구역`,p0=c1(root,'p'),sp=all(root,'secPr')[0];
    if(!sp)warn(w,'쪽 설정이 없습니다');else{for(const n of ['startNum','visibility'])if(!c1(sp,n))err(w,`쪽 설정에 ${n}이 없습니다`);if(up(sp,'p')!==p0)warn(w,'쪽 설정이 첫 문단에 있지 않아 앞 문단의 여백이 달라질 수 있습니다');else if(!ch(p0,'run').some(r=>ch(r,'ctrl').some(c=>c1(c,'colPr'))))warn(w,'첫 문단에 단 설정이 없어 여백이 기본값으로 열릴 수 있습니다')}
    let ti=0;const opened=new Set(),miss=new Set();
    const need=(e,a,set,label)=>{const v=e.getAttribute(a);if(v!=null&&v!=='4294967295'&&set&&!set.has(v))miss.add(`없는 ${label} ${v}번을 가리킵니다`)};
    for(const e of root.getElementsByTagNameNS('*','*')){const N=e.localName;
      if(e.hasAttribute('charPrIDRef'))need(e,'charPrIDRef',ids.charPr,'글자 모양');if(e.hasAttribute('paraPrIDRef'))need(e,'paraPrIDRef',ids.paraPr,'문단 모양');if(e.hasAttribute('styleIDRef'))need(e,'styleIDRef',ids.style,'스타일');if(e.hasAttribute('borderFillIDRef'))need(e,'borderFillIDRef',ids.borderFill,'테두리·배경');
      if(N==='tbl'){ti++;const x=['sz','pos','outMargin','inMargin'].find(n=>!c1(e,n));if(x)err(w,`${ti}번째 표에 필요한 정보(${x})가 없습니다`);const m=tableProblem(e);if(m)err(w,`${ti}번째 표: ${m}`)}
      else if(N==='ctrl'){if(!e.children.length)err(w,'내용이 빈 조판 부호가 있습니다');for(const c of e.children)if(['header','footer'].includes(c.localName)&&!c1(c,'subList'))err(w,'머리말이나 꼬리말의 내용이 빠졌습니다')}
      else if(N==='subList'){if(!c1(e,'p'))err(w,'문단이 하나도 없는 칸이나 글상자가 있습니다')}
      else if(N==='lineseg'){if(!e.hasAttribute('textpos'))err(w,'줄 배치 정보가 잘못되었습니다')}
      else if(N==='fieldEnd'&&!e.hasAttribute('beginIDRef'))err(w,'필드 끝에 짝 정보가 없습니다');
      else if(N==='fieldEnd'&&!begins.has(e.getAttribute('beginIDRef'))){const c=e.parentElement,r=c.parentElement;(r.firstElementChild===c?err:warn)(w,'시작이 없는 필드 끝이 있습니다')}
      if(N==='fieldBegin'&&!e.hasAttribute('id'))err(w,'필드에 번호가 없습니다');
      if(PAIRS[N]){const [kind,a,o]=PAIRS[N],id=kind+e.getAttribute(a);if(o)opened.add(id);else if(!opened.has(id)&&N!=='fieldEnd')warn(w,`${kind}의 끝이 시작보다 앞에 있습니다`)}
      if((SHAPES.includes(N)||N==='pic')&&e.namespaceURI===HP&&!up(e,'container')){
        if(N!=='pic'){const x=['offset','orgSz','curSz','sz','pos'].filter(n=>!c1(e,n));if(x.length)err(w,`그리기 개체(${N})에 필요한 정보(${x.join(', ')})가 없습니다`)}
        const ri=c1(e,'renderingInfo');if(!ri||['transMatrix','scaMatrix','rotMatrix'].some(m=>!c1(ri,m)))err(w,`${N==='pic'?'그림':'그리기 개체'}의 배치 정보가 없습니다`);
        if(N==='pic'&&!c1(e,'img'))err(w,'그림 파일 연결이 없는 그림이 있습니다')}
      if(N==='pic'){const r=c1(e,'imgRect'),q=r?['pt0','pt1','pt2','pt3'].map(p=>c1(r,p)):[];if(q.length<4||q.some(p=>!p))warn(w,'모서리 정보가 없어 보이지 않을 그림이 있습니다');else{const xs=q.map(p=>num(p,'x')),ys=q.map(p=>num(p,'y')),z=c1(e,'sz');if((Math.max(...xs)===Math.min(...xs)||Math.max(...ys)===Math.min(...ys))&&num(z,'width')>1)warn(w,'크기가 0이어서 보이지 않을 그림이 있습니다')}}
      if(N==='rect'&&e.namespaceURI===HP&&['pt0','pt1','pt2','pt3'].some(p=>!c1(e,p)))err(w,'사각형의 모서리 정보가 없습니다');
    }
    for(const m of miss)err(w,m);
  });ok();
  if(!names.has('Preview/PrvText.txt'))warn('Preview/PrvText.txt','미리보기 글이 없습니다');
  return {err:[...new Set(E)],warn:[...new Set(W)]};
}
/* 원본에 이미 있던 문제와 변환하면서 생긴 문제를 나눈다. 표 번호와 자리는 바뀔 수 있어 종류로 비교한다 */
const kindOf=m=>m.replace(/\d+/g,'#');
function compareChecks(a,b){
  const left={};for(const m of [...a.err,...a.warn])left[kindOf(m)]=(left[kindOf(m)]||0)+1;
  const split=l=>{const o={old:[],neu:[]};for(const m of l){const k=kindOf(m);if(left[k]>0){left[k]--;o.old.push(m)}else o.neu.push(m)}return o};
  const e=split(b.err),w=split(b.warn);return {block:e.neu,oldErr:e.old,warn:w.neu,oldWarn:w.old};
}

/* ───────── 표 행·열 편집 ───────── */
function gridWidths(t){
  const {cs,C}=grid(t),w=Array(C).fill(0);for(const x of cs)if(x.cs===1&&x.w)w[x.c]=w[x.c]||x.w;
  for(const x of [...cs].sort((a,b)=>a.cs-b.cs)){const z=[];let k=0;for(let c=x.c;c<x.c+x.cs;c++)w[c]?k+=w[c]:z.push(c);if(z.length&&x.w>k)z.forEach(c=>w[c]=(x.w-k)/z.length)}
  const avg=(num(c1(t,'sz'),'width')||48000)/C;return w.map(v=>v||avg);
}
function rowH(t,r){const h=cells(t).map(cinfo).filter(x=>x.r===r&&x.rs===1).map(x=>x.h);if(h.length)return Math.max(...h);const y=cells(t).map(cinfo).filter(x=>x.r<=r&&x.r+x.rs>r).map(x=>x.h/x.rs);return Math.round(Math.min(...y))||1500}
const zones=(t,ax,fn)=>{const l=c1(t,'cellzoneList');if(!l)return;for(const z of [...l.children]){const v=fn(num(z,`start${ax}Addr`),num(z,`end${ax}Addr`));if(!v||v[1]<v[0])z.remove();else{z.setAttribute(`start${ax}Addr`,v[0]);z.setAttribute(`end${ax}Addr`,v[1])}}if(!l.children.length)l.remove()};
const zIns=(t,ax,at)=>zones(t,ax,(a,b)=>[a>=at?a+1:a,b>=at?b+1:b]),zDel=(t,ax,at)=>zones(t,ax,(a,b)=>a===at&&b===at?null:[a>at?a-1:a,b>=at?b-1:b]);
const OPP={top:'bottom',bottom:'top',left:'right',right:'left'};
function joinSide(set,tc,side){ // 새로 생긴 경계의 선을 맞은편 선과 같게
  const id=tc.getAttribute('borderFillIDRef'),b=headInfo(set.head).fills.get(id);if(!b)return;const a=c1(b,side+'Border'),o=c1(b,OPP[side]+'Border');if(!a||!o||['type','width','color'].every(k=>a.getAttribute(k)===o.getAttribute(k)))return;
  tc.setAttribute('borderFillIDRef',derive(set,'b',id,'join:'+side,n=>{const x=c1(n,side+'Border'),y=c1(n,OPP[side]+'Border');for(const k of ['type','width','color'])if(y.hasAttribute(k))x.setAttribute(k,y.getAttribute(k))}));
}
function blankCell(set,tc,cid){ // 모양만 같은 빈 칸
  const n=tc.cloneNode(true),s=c1(n,'subList'),p=ch(s,'p')[0],r=ch(p,'run').find(x=>all(x,'t').some(t=>t.textContent.trim()))||ch(p,'run')[0]||p.appendChild(mk(tc.ownerDocument,'run'));
  [...s.children].forEach(x=>x!==p&&x.remove());[...p.children].forEach(x=>x!==r&&x.remove());[...r.children].forEach(x=>x.remove());if(!r.hasAttribute('charPrIDRef'))r.setAttribute('charPrIDRef','0');
  r.append(mk(tc.ownerDocument,'t'));n.setAttribute('name','');p.setAttribute(K,nk(set,cid));p.removeAttribute('data-c');p.setAttribute('id','2147483648');mark(p,cid);return n;
}
const addr=(tc,r,c)=>{const a=c1(tc,'cellAddr');if(r!=null)a.setAttribute('rowAddr',r);if(c!=null)a.setAttribute('colAddr',c)};
const span=(tc,rs,cs)=>{const s=c1(tc,'cellSpan');if(rs!=null)s.setAttribute('rowSpan',rs);if(cs!=null)s.setAttribute('colSpan',cs)};
const putSorted=(tr,tc)=>{const c=cinfo(tc).c,n=ch(tr,'tc').find(x=>cinfo(x).c>c);n?n.before(tc):tr.append(tc)};
const setH=(t,d)=>{const z=c1(t,'sz');z.setAttribute('height',Math.max(500,num(z,'height')+d))};
const applyW=(t,w)=>{const tot=num(c1(t,'sz'),'width')||w.reduce((a,b)=>a+b,0),s=w.reduce((a,b)=>a+b,0),e=[0];let k=0;for(const v of w)e.push(Math.round((k+=v)*tot/s));for(const x of cells(t).map(cinfo))c1(x.tc,'cellSz').setAttribute('width',e[x.c+x.cs]-e[x.c])};
function dropEmptyRows(t){for(let i;(i=ch(t,'tr').findIndex(r=>!ch(r,'tc').length))>=0;){if(ch(t,'tr').length<2)return;const h=rowH(t,i);ch(t,'tr')[i].remove();for(const x of cells(t).map(cinfo)){if(x.r<i&&x.r+x.rs>i){span(x.tc,x.rs-1);c1(x.tc,'cellSz').setAttribute('height',Math.max(1,x.h-h))}else if(x.r>i)addr(x.tc,x.r-1)}zDel(t,'Row',i);setH(t,-h)}t.setAttribute('rowCnt',ch(t,'tr').length)}
const TBLACT={rowUp:'위에 행 추가',rowDown:'아래에 행 추가',colLeft:'왼쪽에 열 추가',colRight:'오른쪽에 열 추가',rowDel:'행 지우기',colDel:'열 지우기'};
function tblTarget(p){const tc=up(p,'tc'),t=tc&&up(tc,'tbl');return t?{tc,t,...cinfo(tc),R:num(t,'rowCnt'),C:num(t,'colCnt')}:null}
OPS.tblop=(set,p,c)=>{
  const x=tblTarget(p);if(!x){c.lost=true;return}const {t}=x,d=t.ownerDocument;
  if(c.act==='rowUp'||c.act==='rowDown'){
    const below=c.act==='rowDown',ref=below?x.r+x.rs-1:x.r,at=below?ref+1:ref,h=rowH(t,ref),tr=ch(t,'tr')[ref].cloneNode(false),L=cells(t).map(cinfo),edge=below?at===x.R:at===0;
    const src=L.filter(y=>below?y.r+y.rs-1===ref:y.r===ref).sort((a,b)=>a.c-b.c),grow=L.filter(y=>y.r<at&&y.r+y.rs>at);
    const neu=src.map(y=>{const n=blankCell(set,y.tc,c.id);span(n,1);addr(n,at);c1(n,'cellSz').setAttribute('height',h);if(edge)joinSide(set,y.tc,below?'bottom':'top');else joinSide(set,n,below?'top':'bottom');return n});
    for(const y of grow){span(y.tc,y.rs+1);c1(y.tc,'cellSz').setAttribute('height',y.h+h)}
    for(const y of L)if(y.r>=at)addr(y.tc,y.r+1);
    neu.forEach(n=>tr.append(n));const rows=ch(t,'tr');below?rows[ref].after(tr):rows[ref].before(tr);
    t.setAttribute('rowCnt',x.R+1);zIns(t,'Row',at);setH(t,h);
  }else if(c.act==='colLeft'||c.act==='colRight'){
    const right=c.act==='colRight',ref=right?x.c+x.cs-1:x.c,at=right?ref+1:ref,w=gridWidths(t),L=cells(t).map(cinfo),edge=right?at===x.C:at===0;
    const src=L.filter(y=>right?y.c+y.cs-1===ref:y.c===ref).sort((a,b)=>a.r-b.r),grow=L.filter(y=>y.c<at&&y.c+y.cs>at),trs=ch(t,'tr');
    const neu=src.map(y=>{const n=blankCell(set,y.tc,c.id);span(n,null,1);if(edge)joinSide(set,y.tc,right?'right':'left');else joinSide(set,n,right?'left':'right');return [n,y.r]});
    for(const y of grow)span(y.tc,null,y.cs+1);for(const y of L)if(y.c>=at)addr(y.tc,null,y.c+1);
    for(const [n,r] of neu){addr(n,r,at);putSorted(trs[r],n)}
    w.splice(at,0,w[ref]);t.setAttribute('colCnt',x.C+1);zIns(t,'Col',at);applyW(t,w);
  }else if(c.act==='rowDel'){
    if(x.R-x.rs<1)return;
    for(let r=x.r+x.rs-1;r>=x.r;r--){const h=rowH(t,r),trs=ch(t,'tr');
      for(const y of cells(t).map(cinfo)){
        if(y.r<=r&&y.r+y.rs>r){if(y.rs===1||y.tc===x.tc&&r===x.r){y.tc.remove();continue}span(y.tc,y.rs-1);c1(y.tc,'cellSz').setAttribute('height',Math.max(1,y.h-h));if(y.r===r&&trs[r+1])putSorted(trs[r+1],y.tc)}
        else if(y.r>r)addr(y.tc,y.r-1)}
      trs[r].remove();zDel(t,'Row',r);setH(t,-h)}
    t.setAttribute('rowCnt',ch(t,'tr').length);dropEmptyRows(t);
  }else if(c.act==='colDel'){
    if(x.C-x.cs<1)return;const w=gridWidths(t);
    for(let k=x.c+x.cs-1;k>=x.c;k--){for(const y of cells(t).map(cinfo)){if(y.c<=k&&y.c+y.cs>k){if(y.cs===1)y.tc.remove();else span(y.tc,null,y.cs-1)}else if(y.c>k)addr(y.tc,null,y.c-1)}w.splice(k,1);zDel(t,'Col',k)}
    t.setAttribute('colCnt',w.length);dropEmptyRows(t);applyW(t,w);
  }
};
/* 지울 행·열에 든 글 */
function tblCovered(p,act){const x=tblTarget(p);if(!x)return '';return cells(x.t).map(cinfo).filter(y=>act==='rowDel'?y.r>=x.r&&y.r+y.rs<=x.r+x.rs:y.c>=x.c&&y.c+y.cs<=x.c+x.cs).map(y=>ctext(y.tc)).filter(Boolean).join(' | ')}
