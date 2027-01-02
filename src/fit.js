'use strict';
/* 줄 끝 단어 잘림 방지와 쪽 맞추기, 글꼴 정보.
   쪽 보기 엔진(rhwp)으로 실제 줄·쪽 배치를 재서 필요한 곳만 조정한다. */

const TIGHT=10; // 줄 끝에서 잘리는 단어 하나를 넣으려고 줄일 수 있는 자간의 한도(%)
const LOOSE=8; // 단어를 다음 줄로 넘겨 헐거워진 줄에서 넓힐 수 있는 자간의 한도(%)
const WIDE=15; // 긴 낱말을 알맞은 자리에서 끊으려고 넓힐 수 있는 자간의 한도(%)
const ONE={title:30,body:25,cell2:5,title2:20}; // 한 줄로 맞출 때의 한도: 원본에서 한 줄이던 제목·표 칸, 본문, 원본에서도 두 줄이던 표 칸, 제목
/* 참고자료에 남은 한글의 줄 배치와 견주면 화면에서 잰 폭은 한글보다 최대 0.6%쯤 작다. 그래서 꽉 찬 줄에는 1.5% 여유를 둔다 */
const ROOM=.985;
const flat=s=>s.replace(/[^\S\n]/g,' ');
const titleLike=(p,T)=>T.trim().length<=45&&(RX_CAPL.test(T)||RX_CAP.test(T)||/^\s*(□|■|\d+\s*\.|[ⅠⅡⅢⅣⅤⅥ]|참고|붙임|별첨)/.test(T));
/* 자간은 글자마다 제 폭에 비례해 듣는다(좁은 괄호·숫자·빈칸은 조금만 줄어든다). 글자마다 지금 걸린 자간의 배율 */
const nowSp=(set,p)=>{const o=[];for(const r of ch(p,'run')){const n=segs({children:[r],__proto__:null}).reduce((x,y)=>x+y.v.length,0),c=headInfo(set.head).chars.get(r.getAttribute('charPrIDRef')),e=c&&c1(c,'spacing'),k=Math.max(.5,1+(e?+e.getAttribute('hangul')||0:0)/100);for(let i=0;i<n;i++)o.push(k)}return o};
/* 문단 전체(강제 줄바꿈이 있으면 그 사이)를 한 줄에 넣는 데 필요한 자간 */
function oneLine(T,w,fs,A0,A1){
  const r=[];let a=0,worst=0;for(const seg of T.split('\n')){const e=a+seg.trimEnd().length,A=a?A1:A0;let W=0,F=0;for(let i=a;i<e;i++){W+=w[i];F+=fs[i]}if(W>A*ROOM){const s=Math.max(1,Math.ceil(100*(W-A*ROOM)/Math.max(1,F)));r.push([a,e,s]);worst=Math.max(worst,s)}a+=seg.length+1}
  return {r,worst};
}
/* 원본에서 이 문단이 몇 줄이었는지. 상자에서 나온 제목은 상자 안의 줄 수를, 새로 넣은 제목은 한 줄을 기준으로 한다 */
function wasLines(p){
  const k=p.getAttribute(K),x=doc.lines0.get(k);if(x)return x;
  const id=(p.getAttribute('data-c')||'').split(' ').pop(),c=list.find(c=>c.id===id);if(!c)return null;
  if(c.op==='addcap')return {n:1,sp:0,title:true};
  if(c.op==='unbox'&&c.bk!=='summary'){const o=byKey(doc,c.k),l=o?boxPs(o).filter(q=>ptext(q).trim()).map(q=>doc.lines0.get(q.getAttribute(K))).filter(Boolean):[];if(l.length)return {n:Math.max(...l.map(y=>y.n)),sp:Math.max(...l.map(y=>y.sp)),title:c.bk!=='meta'}}
  return null;
}
let fitPlan=null; // {wrap:Map(문단→{r,orph,push}), page:{starts,lv,off}, wrapOff:Set}
const topPs=set=>set.secs.flatMap(s=>ch(s.documentElement,'p'));

/* 둘째 줄 앞머리: 기호(□ ㅇ - * ※ 등) 뒤 글이 시작하는 자리와 둘째 줄 첫 글자가 얼마나 어긋나는지 잰다.
   글꼴이 바뀌거나 양쪽 정렬로 첫 줄의 빈칸이 늘고 줄면 문단마다 다르게 어긋난다. d>0이면 둘째 줄이 오른쪽으로 나가 있다 */
const RX_HEAD=/^[^\S\n]*(?:[□■○◯ㅇ◇◆▷▶▸►※*\-–·•▪☐⇨→☞]|[①-⑳]|\d{1,2}[.)]|[가-하][.)])[^\S\n]*/;
function headOff(set,v){
  if(v.lines.length<2)return null;const T=ptext(v.p),h=RX_HEAD.exec(T),pr=headInfo(set.head).paras.get(v.p.getAttribute('paraPrIDRef')),al=pr&&c1(pr,'align');if(!h||!T.slice(h[0].length).trim()||!al||!['JUSTIFY','LEFT'].includes(al.getAttribute('horizontal')))return null;
  const tab=h[0].indexOf('\t'),n=tab<0?h[0].length:tab,Q=v.lines[0].runs,q=v.lines[1].runs[0];let at=0;
  for(const r of Q){const i=flat(T).indexOf(flat(r.text),at);if(i<0||i>n&&i-at>3)return null;if(n<i+r.text.length||tab>=0&&n===i+r.text.length){const x=r.x+(n>i?r.charX[n-i]??r.w:0);const m=tab<0?null:Q.find(z=>z.x>x+.1&&z.text.trim());return {d:q.x-x-(tab<0?0:q.fontSize*.25),fs:q.fontSize,tab:tab>=0,far:m?m.x-q.x:0}}at=i+r.text.length}
  return null;
}
/* 어긋난 문단의 내어쓰기를 얼마나 옮길지(px). ok: 원본에서 맞춰져 있던 문단만 고른다 */
function planIndent(set,L,ok,sum,first){
  let hit=false;for(const [k,v] of linesOf(set,L)){if(!ok(k))continue;const o=headOff(set,v);if(o&&o.tab&&o.far>o.fs&&!sum.tabs.has(k)){sum.tabs.add(k);hit=true;continue}if(!o)continue;const s=(sum.get(k)||0)+o.d;if(first)sum.base.set(k,!o.tab&&Math.abs(o.d)>o.fs?null:s);const b=sum.base.get(k);if(b===null)continue;
    const v2=b!=null&&isJust(set,v.p)&&Math.abs(s-b)>o.fs*(doc.lines0&&doc.lines0.get(k)&&up(v.p,'tc')?1.2:1)?b:s;if(Math.abs(v2-(sum.get(k)||0))<.35)continue;sum.set(k,v2);hit=true}
  return hit;
}
// 두 배 단위 값이 홀수면 rhwp가 둘째 줄을 엉뚱한 자리에 놓는다. 그래서 늘 짝수로 쓴다
const moveIndent=(set,p,d)=>{const id=p.getAttribute('paraPrIDRef'),e=headInfo(set.head).paras.get(id);if(!e||!all(e,'intent').length)return;
  p.setAttribute('paraPrIDRef',derive(set,'p',id,'in:'+d.toFixed(2),n=>{for(const x of all(n,'intent')){const u=up(x,'case')?1:2;x.setAttribute('value',String(Math.min(0,u*Math.round(((+x.getAttribute('value')||0)+d*75*u)/u))))}}))};

/* 배치 재기 */
async function layoutOf(set,src){ // src: 한글이 저장한 줄 배치가 들어 있는 원본 파일 그대로
  await loadEngine();const h=new RHWP.HwpDocument(new Uint8Array(src?src.slice(0):await (await pack(doc,set,doc.seg)).blob.arrayBuffer())),o={n:h.pageCount(),runs:[]};
  for(let i=0;i<o.n;i++)for(const r of JSON.parse(h.getPageTextLayout(i)).runs){r.pg=i;o.runs.push(r)}h.free();return o;
}
const withPara=(set,fn)=>{const head=set.head.cloneNode(true);for(const e of all(head,'paraPr'))fn(e);return {...set,head}};
function linesOf(set,L){ // 문단 → 줄 → 글 조각
  const km=keyMap(set),m=new Map();
  for(const r of L.runs){if(!r.text)continue;const p=km(r);if(!p||up(p,'header')||up(p,'footer'))continue;const k=p.getAttribute(K),v=m.get(k)||m.set(k,{p,lines:[]}).get(k),b=r.y+r.h,l=v.lines[v.lines.length-1];
    if(l&&l.pg===r.pg&&Math.abs(l.b-b)<Math.max(4,r.h*.4)&&r.x>=l.r-2){l.runs.push(r);l.r=r.x+r.w;l.b=Math.max(l.b,b)}else v.lines.push({pg:r.pg,b,r:r.x+r.w,runs:[r]})}
  return m;
}
/* 글자별 폭을 알고 있을 때 단어가 잘리지 않는 줄 나눔을 계산한다 */
function planLines(T,w,fs,A0,A1,lim=TIGHT,tight=TIGHT,just=false){
  const r=[],push=[],n=T.length,sp=c=>/\s/.test(c),sum=(a,b,x)=>{let s=0;for(let i=a;i<b;i++)s+=x[i];return s};let ls=0,first=true,last=null;
  const need=(a,b,A)=>Math.ceil(100*(sum(a,b,w)-A*ROOM)/Math.max(1,sum(a,b,fs)));
  // 한 줄보다 긴 낱말은 가운뎃점 뒤나 괄호 앞에서 나뉘게 한다. 조금 좁혀 다음 자리까지 넣거나, 조금 넓혀 앞 자리에서 끊는다
  const soft=q=>softAt(T,q);
  const longWord=(ls,b,we,A)=>{
    let q=b;while(q<we&&!soft(q))q++;if(q>b){const z=q<we?need(ls,q,A):99;if(z<=tight){r.push([ls,q,Math.max(1,z)]);return q}}
    q=b;while(q>ls+2&&!soft(q))q--;if(q<=ls+2)return b;const W=sum(ls,q,w),rem=A-W;if(rem<w[q]*.7)return q;
    const s=Math.floor(100*(rem-w[q]*.45)/Math.max(1,sum(ls,q,fs)));if(s<1)return q;if(s>WIDE)return b;r.push([ls,q,-s]);return q};
  while(ls<n){
    const A=first?A0:A1;let x=0,b=ls;while(b<n&&T[b]!=='\n'&&x+w[b]<=A+.3)x+=w[b++];
    if(b>=n)break;if(T[b]==='\n'){last=null;ls=b+1;first=false;continue}
    let end=b;
    if(!sp(T[b])&&b>ls&&!sp(T[b-1])){
      let ws=b;while(ws>ls&&!sp(T[ws-1]))ws--;let we=b;while(we<n&&!sp(T[we]))we++;
      const s=need(ls,we,A);
      const Wp=ws>ls?sum(ls,ls+T.slice(ls,ws).trimEnd().length,w):A;
      if(s<=tight||s<=tight+6&&just&&Wp<A*.9){r.push([ls,we,Math.max(1,s)]);end=we}else if(ws>ls&&T.slice(ls,ws).trim()){push.push(ws);end=ws;const e=ls+T.slice(ls,ws).trimEnd().length,W=sum(ls,e,w),z=Math.min(LOOSE,Math.floor(100*(A*ROOM-W)/Math.max(1,sum(ls,e,fs))));if(just&&z>0&&W<A*.97)r.push([ls,e,-z,'fill'])} // 단어를 넘겨 헐거워진 줄은 빈칸만 벌어지지 않게 자간을 조금 넓힌다
     
      else end=longWord(ls,b,we,A);
    }
    last=[ls,A];while(end<n&&T[end]===' ')end++;if(end<=ls)end=ls+1;ls=end;first=false;
  }
  let orph=null;if(last&&ls<n&&T.slice(ls).trim()&&!T.slice(last[0]).includes('\n')){const e=T.trimEnd().length,s=need(last[0],e,last[1]);if(s<=lim)orph=[...r.filter(x=>x[0]!==last[0]),[last[0],e,Math.max(1,s)]]}
  return {r,push,orph};
}
const lineStarts=(T,L)=>{let pos=0;const o=[];for(const l of L){let a=-1;for(const q of l.runs){const i=T.indexOf(flat(q.text),pos);if(i<0||i-pos>12)continue;if(a<0)a=i;pos=i+q.text.length}if(a<0)return null;o.push(a)}return o};
// 빈칸이나 따옴표만 달라진 글이면 원본의 줄 시작 자리를 옮겨 온다
const moveAt=(was,T)=>{if(was.t===T)return was.at;const z=s=>s.replace(/\s/g,'').replace(/[‘'`´′‛]/g,'’');if(z(was.t)!==z(T))return null;return was.at.map(a=>{let n=z(was.t.slice(0,a)).length,i=0;while(n&&i<T.length)if(T[i++].trim())n--;while(T[i]===' ')i++;return a?i:0})};
/* 표 칸: 원본과 같은 자리에서 줄이 나뉘게 줄마다 자간을 맞춘다. 원본이 단어 중간에서 끊겼으면 가까운 단어 경계로 옮긴다.
   되면 {r:[[시작,끝,자간]…], at:줄 시작 자리}, 안 되면 null */
const softAt=(T,q)=>/[·,/)」』~]/.test(T[q-1]||'')&&!/[·,/)」』~]/.test(T[q]||' ')||/[(「『]/.test(T[q]||'')&&!/[(「『]/.test(T[q-1]||'');
function sameLines(T,w,fs,A0,A1,at,lim,just,chr){ // chr: 글자 단위로 줄을 나누는 문단. 한 줄보다 긴 낱말이 있을 때 쓴다
  const n=T.length,sum=(a,b,x)=>{let s=0;for(let i=a;i<b;i++)s+=x[i];return s},sp=c=>c===' '||c==='\n',end=(a,b)=>a+T.slice(a,b).trimEnd().length;let best=null,steps=0;
  const go=(i,ls,r,cost,S)=>{
    if(best&&cost>=best.cost||++steps>4000)return;const A=i?A1:A0,last=i===at.length-1,C=[];
    if(last)C.push(n);else{const b=at[i+1];if(b<=ls)return;if(sp(T[b])||sp(T[b-1]))C.push(b);else{let a=b;while(a>ls&&!sp(T[a-1]))a--;let e=b;while(e<n&&!sp(T[e]))e++;const e0=e;while(e<n&&T[e]===' ')e++;if(a>ls&&T.slice(ls,a).trim())C.push(a);if(e<n)C.push(e);
      if(chr||a<=ls)for(let q=Math.max(ls,a)+1;q<e0;q++)if(softAt(T,q))C.push(q);if(chr&&!C.includes(b))C.push(b)}}
    for(const b of C){const e=end(ls,b),W=sum(ls,e,w),F=Math.max(1,sum(ls,e,fs)),mid=!sp(T[b-1])&&!sp(T[b]);let s=W>A*ROOM?Math.ceil(100*(W-A*ROOM)/F):0,z=0;if(s>lim)continue;
      if(!last&&!s&&T[b-1]!=='\n'){let q=b;if(chr||mid)q=b+1;else while(q<n&&!sp(T[q]))q++;const X=sum(ls,q,w); // 다음 글이 딸려 올라오지 않게
        if(X<=A+.5){const nx=mid?.45*w[b]:2;z=Math.ceil(100*((mid?A-W-nx:A-X+nx))/Math.max(1,sum(ls,b,fs)));if(z>0&&z<=(chr||mid?14:8)&&W+F*z/100<=A*(mid?1:ROOM))s=-z;else if(chr||mid)continue}
        if(just&&!s&&!mid&&b!==at[i+1]&&W<A*.97)s=-Math.min(10,Math.floor(100*(A*ROOM-W)/F))} // 나눔 자리를 옮겨 헐거워진 줄은 자간을 조금 넓혀 빈칸만 벌어지지 않게 한다
      const q=s?[...r,[ls,e,s]]:r;if(last){best={cost:cost+Math.abs(s),r:q,at:S}}else go(i+1,b,q,cost+Math.abs(s)+Math.max(0,A-W)/A*40+(just&&W<A*.7?50:0)+(!mid?0:softAt(T,b)?3:60),[...S,b])}
  };
  go(0,0,[],0,[0]);return best;
}
function origLines(){ // 원본의 문단별 줄 수와 좁힌 자간
  const m=new Map();for(const [k,v] of linesOf(doc,doc.lay))m.set(k,{n:v.lines.length,sp:Math.max(0,...fontRuns(doc,v.p).map(x=>-x.sp)),ra:Math.min(100,...fontRuns(doc,v.p).map(x=>x.ra)),t:flat(ptext(v.p)),at:lineStarts(flat(ptext(v.p)),v.lines)});return m;
}
const bodyW=p=>{const s=p.ownerDocument,g=all(s,'pagePr')[0],m=g&&c1(g,'margin');return g?((g.getAttribute('landscape')==='NARROWLY'?num(g,'height'):num(g,'width'))-num(m,'left')-num(m,'right')-num(m,'gutter'))/75:640};
/* 글이 들어갈 수 있는 폭: 칸이나 쪽의 폭에서 여백과 들여쓰기를 뺀다 */
function availW(set,p){
  const tc=up(p,'tc'),pr=headInfo(set.head).paras.get(p.getAttribute('paraPrIDRef')),mg=pr&&all(pr,'margin')[0],mv=n=>{const e=mg&&c1(mg,n);return e?+e.getAttribute('value')||0:0},half=mg&&up(mg,'case')?1:.5;let W;
  if(tc){const m=tc.getAttribute('hasMargin')==='1'?c1(tc,'cellMargin'):c1(up(tc,'tbl'),'inMargin')||c1(tc,'cellMargin');W=(num(c1(tc,'cellSz'),'width')-(m?num(m,'left')+num(m,'right'):0))/75}
  else if(up(p,'drawText'))return 0;else W=bodyW(p);
  return W-(mv('left')+mv('right')+Math.max(0,mv('intent')))*half/75;
}
const hangW=(set,p)=>{const pr=headInfo(set.head).paras.get(p.getAttribute('paraPrIDRef')),mg=pr&&all(pr,'margin')[0],e=mg&&c1(mg,'intent');return e?Math.max(0,-(+e.getAttribute('value')||0))*(up(mg,'case')?1:.5)/75:0}; // 둘째 줄부터 들어간 폭
/* 위첨자·아래첨자: 한글은 줄어든 글자 크기에 맞춰 자간을 줄이는데 엔진은 본래 크기로 줄여, 좁힌 자간에서는 한글보다 좁게 잰다.
   글자마다 더해야 할 폭과 자간이 듣는 비율을 돌려준다 */
const SUP=.64;
function supFix(set,p){
  const o=[];let any=false;for(const r of ch(p,'run')){const n=segs({children:[r],__proto__:null}).reduce((x,y)=>x+y.v.length,0),c=headInfo(set.head).chars.get(r.getAttribute('charPrIDRef')),s=c&&(c1(c,'supscript')||c1(c,'subscript')),e=s&&c1(c,'spacing'),d=e?-(+e.getAttribute('hangul')||0)/100*(+c.getAttribute('height')/75)*(1-SUP):0;any=any||!!s;for(let i=0;i<n;i++)o.push(s?[d,SUP]:[0,1])}
  return any?o:null;
}
/* 어절 단위로 줄을 나눌 때의 줄들. room을 줄이면 한글에서 조금 넓게 그려질 때를 흉내 낸다 */
function wrapSim(T,w,fs,A0,A1,r,room){
  const x=w.slice();for(const [a,b,s] of r)for(let i=a;i<b;i++)x[i]-=fs[i]*s/100;const L=[];let ls=0,i=0,W=0,first=true;
  while(i<T.length){if(T[i]==='\n'){L.push([ls,i,W]);i++;ls=i;W=0;first=false;continue}
    let e=i;while(e<T.length&&T[e]===' ')e++;while(e<T.length&&!/\s/.test(T[e]))e++;let q=0;for(let j=i;j<e;j++)q+=x[j];
    if(W&&W+q>(first?A0:A1)*room+.3&&T.slice(i,e).trim()){L.push([ls,i,W]);first=false;while(T[i]===' ')i++;ls=i;W=0;continue}W+=q;i=e}
  L.push([ls,T.length,W]);return L;
}
const isJust=(set,p)=>{const e=headInfo(set.head).paras.get(p.getAttribute('paraPrIDRef')),a=e&&c1(e,'align');return !!a&&a.getAttribute('horizontal')==='JUSTIFY'};
const isLeft=(set,p)=>{const e=headInfo(set.head).paras.get(p.getAttribute('paraPrIDRef')),a=e&&c1(e,'align');return !a||a.getAttribute('horizontal')==='LEFT'};
const keepChr=(set,k)=>{const p=byKey(set,k),e=p&&headInfo(set.head).paras.get(p.getAttribute('paraPrIDRef')),b=e&&c1(e,'breakSetting');return b&&b.getAttribute('breakNonLatinWord')==='KEEP_WORD'}; // 원본이 글자 단위로 줄을 나누던 문단
async function planWrap(set){
  const mode=al=>e=>{const b=c1(e,'breakSetting'),a=c1(e,'align');if(b)b.setAttribute('breakNonLatinWord','KEEP_WORD');if(a)a.setAttribute('horizontal',al)};
  const J=linesOf(set,await layoutOf(withPara(set,mode('JUSTIFY')))),multi=[...J].filter(([,v])=>v.lines.length>1),out=new Map();
  // 한 줄이지만 칸이나 줄을 거의 채운 제목·표 안 글자: 한글에서 글자 폭이 조금 달라도 한 줄을 지키게 표시해 둔다
  for(const [k,v] of J)if(v.lines.length===1){const w=wasLines(v.p),T=ptext(v.p),W=availW(set,v.p);if(w&&w.n!==1||!T.trim()||T.includes('\n')||!W)continue;
    const q=v.lines[0].runs,z=q[q.length-1],n=z.text.trimEnd().length,x=(z.charX&&z.charX[n]!=null?z.x+z.charX[n]:v.lines[0].r)-q[0].x+(supFix(set,v.p)||[]).slice(0,T.trimEnd().length).reduce((a,b)=>a+b[0],0);if(x<W*.93)continue;
    const E=T.trimEnd().length,F=x/(nowSp(set,v.p)[0]||1),s=Math.ceil(100*(x-W*ROOM)/Math.max(1,F));out.set(k,{r:s>0&&s<=ONE.body?[[0,E,s]]:[],push:[],orph:null,sq:true,slack:true,one:s>0,single:false,lim:ONE.body})}
  if(!multi.length)return out;
  const L=linesOf(set,await layoutOf(withPara(set,mode('LEFT'))));
  for(const [k,v] of multi){
    const T=flat(ptext(v.p)),l=L.get(k);if(!l||l.lines.length<2)continue;
    if(ch(v.p,'run').some(r=>[...r.children].some(c=>!['t','ctrl','secPr'].includes(c.localName))))continue;
    const right=x=>{const q=x.runs[x.runs.length-1],t=q.text.trimEnd().length;return q.x+(q.charX&&q.charX[t]!=null?q.charX[t]:q.w)};
    // 글이 들어갈 폭. 줄이 모두 짧으면 줄 끝만 보고는 알 수 없어 칸 너비에서 구한다. 가운데·오른쪽 정렬은 줄 시작 자리가 여백이 아니므로 늘 너비로 구한다
    const AW=availW(set,v.p),inCell=!!up(v.p,'tc'),cen=AW>0&&!isJust(set,v.p)&&!isLeft(set,v.p),X0=v.lines[0].runs[0].x,X1=Math.min(...v.lines.slice(1).map(q=>q.runs[0].x)),e0=Math.max(...v.lines.map(right)),eA=inCell&&AW>0?X0+AW:0;
    const edge=cen?e0:eA&&(e0<eA||e0-eA<v.lines[0].runs[0].fontSize)?eA:e0,x0=cen?edge-AW:X0,x1=cen?x0+hangW(set,v.p):X1;
    const w=Array(T.length).fill(null),fs=Array(T.length).fill(0);let pos=0,bad=false;
    for(const ln of l.lines){let pr=null;for(const q of ln.runs){const i=T.indexOf(flat(q.text),pos);if(i<0||i-pos>12){bad=true;break}
      if(pr!=null&&i>pos)for(let j=pos;j<i;j++)w[j]=Math.max(0,q.x-pr)/(i-pos);
      for(let j=0;j<q.text.length;j++){w[i+j]=(q.charX[j+1]??q.w)-(q.charX[j]??0);fs[i+j]=q.fontSize*(q.ratio||1)}pos=i+q.text.length;pr=q.x+q.w}if(bad)break}
    if(bad)continue;const sw=w.find((x,i)=>x!=null&&T[i]===' ')||l.lines[0].runs[0].fontSize*.3,mf=Math.max(...fs);for(let i=0;i<w.length;i++){if(w[i]==null)w[i]=T[i]==='\n'?0:sw;if(!fs[i])fs[i]=mf}
    const ns=nowSp(set,v.p),sf=supFix(set,v.p);for(let i=0;i<w.length;i++){const full=fs[i];fs[i]=Math.max(.5,w[i]/(ns[i]||1));if(sf&&sf[i]&&sf[i][1]<1){w[i]+=sf[i][0];fs[i]=Math.min(fs[i],full*SUP)}}
    const real=Math.max(l.lines.length,wrapSim(T,w,fs,edge-x0,edge-x1,[],1).length);
    const was=wasLines(v.p),cell=!!up(v.p,'tc'),title=was&&was.title||titleLike(v.p,T),segN=T.split('\n').length,lim=Math.max(20,was?was.sp:0),tight=cell&&was&&was.n>1?Math.max(TIGHT,Math.min(25,was.sp+10)):TIGHT,just=isJust(set,v.p),p=planLines(T,w,fs,edge-x0,edge-x1,lim,tight,just);p.lim=p.tight=tight;
    // 원본보다 한 줄 늘었고 마지막 줄을 붙일 수 있으면, 원본 줄 수를 지킨다
    // 원본에서 한 줄이던 글은 한 줄로 지킨다. 표 칸과 제목은 원본이 두 줄이어도 조금만 줄여 한 줄이 되면 맞춘다
    let one=oneLine(T,w,fs,edge-x0,edge-x1);const single=was&&was.n<=segN&&real>segN,max=single?Math.max(cell||title?ONE.title:ONE.body,Math.min(40,was.sp+12)):real===segN+1?(T.trim().length>30?(cell||title?8:0):cell&&T.trim().length<=14?15:title?ONE.title2:cell?ONE.cell2:0):0;
    // 원본이 장평을 좁혀 한 줄에 넣은 글은 자간만으로 모자라거나 지나치게 좁아지면 원본 장평을 쓴다
    if(single&&was.ra<100&&one.worst>Math.max(12,was.sp+4)){const z=was.ra/100,o=oneLine(T,w.map(x=>x*z),fs.map(x=>x*z),edge-x0,edge-x1);if(o.worst<=max){one=o;p.ra=was.ra}}
    // 표 칸은 언제나, 본문은 원본보다 줄이 늘 때만 원본의 줄 나눔을 따른다
    const at=was&&!single&&was.n>1&&was.at&&(cell||!title&&real>was.n)&&moveAt(was,T);let sl=at&&(cell?Math.min(35,Math.max(15,was.sp+10)):Math.min(25,was.sp+10)),same=at?sameLines(T,w,fs,edge-x0,edge-x1,at,sl,just):null,chr=false;
    const tryLim=l=>{if(at&&cell&&!same&&sl<l){same=sameLines(T,w,fs,edge-x0,edge-x1,at,l,just);if(same)sl=l}};tryLim(22);
    // 칸보다 긴 낱말은 어차피 나뉘므로 원본이 나눈 자리를 따른다. 그런 낱말이 없으면 조금 더 좁혀서라도 낱말을 지킨다
    let far=false;if(cell||at)for(let i=0,W=0;i<T.length;i++){W=/\s/.test(T[i])?0:W+w[i]-fs[i]*.2;if(W>edge-x1)far=true}
    const tryChr=()=>{if(at&&(!same||far)&&keepChr(doc,k)){const c=sameLines(T,w,fs,edge-x0,edge-x1,at,sl,just,true);if(c&&(!same||c.cost<same.cost)){same=c;chr=true}}};if(far)tryChr();tryLim(30);if(!same)tryChr();
    // 원본이 장평을 좁혀 줄을 맞춘 글은, 장평 100%로는 많이 좁혀야 하면 원본 장평으로 맞춘다
    if(at&&was.ra<100&&(!same||Math.max(0,...same.r.map(q=>q[2]))>10)){const z=was.ra/100,c=sameLines(T,w.map(x=>x*z),fs.map(x=>x*z),edge-x0,edge-x1,at,sl,just);if(c){same=c;chr=false;p.ra=was.ra}}p.far=far||chr;
    if(same){p.base=p.r;p.r=same.r;p.at=same.at;p.push=[];p.orph=null;p.lim=sl+6;p.same=true;p.chr=chr}
    else if((one.r.length||p.ra)&&one.worst<=max){p.base=p.r;p.r=one.r;p.orph=null;p.lim=max;p.one=true;p.single=single}
    else if(single){p.fail=true;p.single=true}
    if(!p.one&&!p.same&&was&&p.orph&&was.n<real){p.base=p.r;p.r=p.orph;p.lim=lim;p.keep=true}
    // 한글에서 조금만 넓게 그려져도 줄이 하나 늘 문단은, 꽉 찬 줄만 조금 더 좁힌다
    if(!p.fail&&!p.one&&!p.same)for(const key of ['r','orph']){let q=p[key];if(!q)continue;const A0=edge-x0,A1=edge-x1,n=wrapSim(T,w,fs,A0,A1,q,1).length;
      for(let t=0;t<4&&wrapSim(T,w,fs,A0,A1,q,ROOM+.005).length>n;t++){let hit=false;q=q.map(x=>[...x]);wrapSim(T,w,fs,A0,A1,q,1).forEach(([a,b,W],i)=>{const A=i?A1:A0,e=a+T.slice(a,b).trimEnd().length;if(hit||e<=a)return;let y=0,F=0;for(let j=a;j<e;j++){y+=w[j];F+=fs[j]}for(const [c,d,s] of q)for(let j=Math.max(a,c);j<Math.min(e,d);j++)y-=fs[j]*s/100;if(y<=A*(ROOM+.004))return;
          const s=Math.max(1,Math.ceil(100*(y-A*ROOM)/Math.max(1,F))),o=q.find(x=>x[0]===a&&x[1]===e);if(o)o[2]+=s;else if(q.some(x=>x[0]<e&&x[1]>a))return;else q.push([a,e,s]);hit=true});if(!hit)break}
      p[key]=q.sort((a,b)=>a[0]-b[0]);p.slack=p.slack||q.length>0&&!p.r.length}
    if(p.r.length||p.push.length||p.orph||p.fail||p.ra)out.set(k,p);
  }
  return out;
}
/* 글자 범위의 자간만 바꾼다. 필요하면 글자 묶음(run)을 나눈다 */
function splitRun(p,at){
  const S=segs(p),s=S.find(x=>at<x.s+x.v.length);if(!s||at<=0)return;let n=s.n;
  if(at>s.s){if(s.t!=='x')return;n=s.n.splitText(at-s.s)}
  while(n.parentNode!==p){const u=n.parentNode;if(!n.previousSibling){n=u;continue}const c=u.cloneNode(false);for(let q=n;q;){const z=q.nextSibling;c.append(q);q=z}u.after(c);n=c}
}
function spaceRange(set,p,a,b,s){
  splitRun(p,a);splitRun(p,b);let i=0;
  for(const r of ch(p,'run')){const len=segs({children:[r],__proto__:null}).reduce((x,y)=>x+y.v.length,0);
    if(len&&i>=a&&i+len<=b)r.setAttribute('charPrIDRef',derive(set,'c',r.getAttribute('charPrIDRef'),'tight'+s,n=>{const e=c1(n,'spacing');for(const l of LANGS)if(e.hasAttribute(l))e.setAttribute(l,Math.max(-50,+e.getAttribute(l)-s))}));i+=len}
}
const wordBreak=(set,p)=>{const id=p.getAttribute('paraPrIDRef'),e=headInfo(set.head).paras.get(id),b=e&&c1(e,'breakSetting');
  // 한글이 저장한 문서로 확인: BREAK_WORD가 "어절" 단위, KEEP_WORD가 "글자" 단위 줄 나눔이다
  if(b&&b.getAttribute('breakNonLatinWord')!=='BREAK_WORD')p.setAttribute('paraPrIDRef',derive(set,'p',id,'wordbreak',n=>c1(n,'breakSetting').setAttribute('breakNonLatinWord','BREAK_WORD')))};

// 한글의 문단 설정 "한 줄로 입력"(lineWrap=SQUEEZE): 글자 폭이 조금 넘치면 한글이 스스로 자간을 줄여 한 줄을 지킨다
const oneLineSet=(set,p)=>{const id=p.getAttribute('paraPrIDRef'),e=headInfo(set.head).paras.get(id),b=e&&c1(e,'breakSetting');if(b&&b.getAttribute('lineWrap')!=='SQUEEZE')p.setAttribute('paraPrIDRef',derive(set,'p',id,'oneline',n=>c1(n,'breakSetting').setAttribute('lineWrap','SQUEEZE')))};

/* 쪽 맞추기: 원본에서 새 쪽이 시작하는 문단을 찾아 변환본에서도 새 쪽으로 시작하게 한다 */
const hostIdx=(set)=>{const at=[0];for(const s of set.secs)at.push(at[at.length-1]+ch(s.documentElement,'p').length);return r=>at[r.secIdx]+(r.cellPath&&r.cellPath.length?r.parentParaIdx:r.paraIdx)};
function hostPages(set,L){ // 본문 문단 순번 → [처음 쪽, 마지막 쪽]. 쪽마다 되풀이되는 머리말은 뺀다
  const f=hostIdx(set),T=topPs(set),m=new Map();for(const r of L.runs){if(r.secIdx==null)continue;const i=f(r),v=m.get(i);if(v){v[0]=Math.min(v[0],r.pg);v[1]=Math.max(v[1],r.pg)}else m.set(i,[r.pg,r.pg])}
  let nx=L.n-1;for(const i of [...m.keys()].sort((a,b)=>b-a)){const v=m.get(i),p=T[i];if(p&&(all(p,'header').length||all(p,'footer').length)&&!all(p,'tbl').some(t=>!inHeader(t)))v[1]=v[0];v[1]=Math.max(v[0],Math.min(v[1],nx));nx=Math.min(nx,v[0])}
  return m;
}
function pageGroups(L){ // 원본 배치 → [{s:시작 문단 순번, n:쪽 수, pg}]
  const m=hostPages(doc,L),g=[];let top=-1;for(const i of [...m.keys()].sort((a,b)=>a-b)){const [a,b]=m.get(i);if(a>top)g.push({s:i,pg:a});top=Math.max(top,b)}
  g.forEach((x,i)=>x.n=(i+1<g.length?g[i+1].pg:L.n)-x.pg);if(g.length)g[0].s=0;
  // 바로 앞의 빈 문단이 쪽 나누기를 갖고 있으면 거기서 시작한다
  const T=topPs(doc);for(const x of g)for(let i=x.s;i>=0&&i>x.s-3;i--)if(T[i].getAttribute('pageBreak')==='1'){x.s=i;break}
  return g;
}
function originOf(){ // 변환본의 문단이 원본 몇 번째 문단에서 왔는지
  const m=new Map();topPs(doc).forEach((p,i)=>{m.set(p.getAttribute(K),i);for(const e of p.querySelectorAll(`[${K}]`))m.set(e.getAttribute(K),i)});
  const f=k=>{if(m.has(k))return m.get(k);const j=k.indexOf('_');if(!/^n\d+_/.test(k))return -1;const c=list.find(x=>x.id===k.slice(j+1));return c&&c.k?f(c.k):-1};return f;
}
function groupPs(set,groups){const of=originOf(),out=groups.map(()=>[]);let g=0;for(const p of topPs(set)){const o=of(p.getAttribute(K));while(g+1<groups.length&&o>=groups[g+1].s)g++;out[g].push(p)}return out}
const LV=['','줄간격을 절반만 넓힘','줄간격을 원본대로 둠','짧은 마지막 줄을 앞줄에 붙임','줄간격을 원본보다 10%p 좁힘','줄간격을 원본보다 20%p 좁힘'];
function applyFit(set,on,plan){
  const w=on.find(c=>c.id==='wrap'),g=on.find(c=>c.id==='pages'),orph=new Set();
  if(g&&plan.page){
    const G=plan.page,ps=groupPs(set,G.groups);
    ps.forEach((L,i)=>{if(!L.length||G.off.has(G.groups[i].s))return;
      if(i&&L[0].previousElementSibling&&L[0].getAttribute('pageBreak')!=='1')L[0].setAttribute('pageBreak','1');
      const lv=G.lv[i];if(!lv)return;
      for(const p of L.flatMap(p=>[p,...all(p,'p')])){const k=p.getAttribute(K),id=p.getAttribute('paraPrIDRef'),v=lineSp(set.head,id),op=G.ls.get(k),o=Math.min(v,op||v);if(lv>=3)orph.add(k);if(!v)continue;
        const t=lv===1?Math.round((v+o)/2):lv<4?o:Math.min(o,Math.max(120,o-(lv-3)*10));
        if(t!==v)p.setAttribute('paraPrIDRef',derive(set,'p',id,'ls'+t,n=>all(n,'lineSpacing').forEach(l=>l.getAttribute('type')==='PERCENT'&&l.setAttribute('value',t))))}});
  }
  const ind=on.find(c=>c.id==='indent');if(ind&&plan.indent){const off=new Set(ind.items.filter(x=>x.off).map(x=>x.k));for(const [k,d] of plan.indent)if(!off.has(k)){const p=byKey(set,k);if(p)moveIndent(set,p,d)}
    // 글꼴이 바뀌며 탭이 다음 자리로 멀리 건너뛰면 빈칸 하나로 바꾼다
    for(const k of plan.indent.tabs)if(!off.has(k)){const p=byKey(set,k),i=p?ptext(p).indexOf('\t'):-1;if(i>=0)editText(p,[{a:i,b:i+1,ins:' '}])}}
  if(w&&plan.wrap){const off=new Set(w.items.filter(x=>x.off).map(x=>x.k));
    for(const s of set.secs)for(const p of all(s,'p')){const k=p.getAttribute(K);if(off.has(k))continue;const x=plan.wrap.get(k);
      if(x&&x.ra&&x.t===ptext(p))for(const r of ch(p,'run'))r.setAttribute('charPrIDRef',derive(set,'c',r.getAttribute('charPrIDRef'),'ra'+x.ra,n=>setAll(c1(n,'ratio'),String(x.ra))));if(x&&x.t===ptext(p))for(const [a,b,n] of orph.has(k)&&x.orph||x.r)spaceRange(set,p,a,b,n);if(!(x&&x.chr&&x.t===ptext(p)))wordBreak(set,p);if(x&&x.t===ptext(p)&&(x.one||x.sq)&&!x.t.includes('\n'))oneLineSet(set,p)}}
}
/* 지금 결정에 맞는 조정값을 새로 계산한다 */
let fitGen=0;
/* 원본을 rhwp가 스스로 놓은 배치와 한글이 저장한 배치를 견주어, 가장 가까운 보정 방법을 고른다 */
async function calib(){
  const f=hostIdx(doc),top=L=>{const m=new Map();for(const r of L.runs){if(r.secIdx==null)continue;const i=f(r);if(!m.has(i))m.set(i,[r.pg,r.y])}return m},A=top(doc.lay);let best=null;
  for(const g of ['host','empty','']){doc.seg=g;const L=await layoutOf(doc),m=top(L);let c=Math.abs(L.n-doc.lay.n)*1000;for(const [i,[pg,y]] of A){const q=m.get(i);if(q&&(q[0]!==pg||Math.abs(q[1]-y)>4))c++}if(!best||c<best.c)best={g,c};if(!c)break}
  doc.seg=best.g;doc.segOff=best.c;
}
async function computeFit(use){
  const me=++fitGen,W=list.find(c=>c.id==='wrap'),P=list.find(c=>c.id==='pages'),I=list.find(c=>c.id==='indent'),plan={wrap:null,page:null,indent:null},stop=()=>me!==fitGen;
  const s0=build(doc,list,use,null);
  if(!doc.lay){const t0=performance.now();doc.lay=await layoutOf(doc,doc.src);await calib();doc.slow=performance.now()-t0>5000}doc.lines0=doc.lines0||origLines();if(stop())return null;
  doc.head0=doc.head0||new Map([...linesOf(doc,doc.lay)].map(([k,v])=>[k,headOff(doc,v)]).filter(x=>x[1]));
  const ali=k=>{const o=doc.head0.get(k);return !o||Math.abs(o.d)<=o.fs*.5};
  if(use(I)){plan.indent=new Map();plan.indent.tabs=new Set();plan.indent.base=new Map();for(let t=0;t<2;t++){const s=t?build(doc,list,use,{indent:plan.indent}):s0;planIndent(s,await layoutOf(withPara(s,e=>{const a=c1(e,'align');if(a&&a.getAttribute('horizontal')==='JUSTIFY')a.setAttribute('horizontal','LEFT')})),ali,plan.indent,true);if(!plan.indent.tabs.size)break}if(stop())return null}
  const settle=async n=>{let n0=null,old=null;for(let t=0;t<=n&&use(I);t++){const s=build(doc,list,use,plan),L=await layoutOf(s);if(stop())return;const m=new Map([...linesOf(s,L)].map(([k,v])=>[k,v.lines.length]));
    if(n0)for(const [k,c] of m)if(c>n0.get(k)&&old.get(k)!==plan.indent.get(k)){if(old.has(k))plan.indent.set(k,old.get(k));else plan.indent.delete(k);plan.indent.base.set(k,null)} // 옮긴 탓에 줄이 늘면 되돌린다
    n0=m;old=new Map(plan.indent);if(t===n||!planIndent(s,L,ali,plan.indent))return}};
  if(use(W)){plan.wrap=await planWrap(build(doc,list,use,{indent:plan.indent}));if(stop())return null;const pt=new Map(build(doc,list,use,{indent:plan.indent}).secs.flatMap(s=>all(s,'p')).map(p=>[p.getAttribute(K),p]));for(const [k,x] of plan.wrap)x.t=ptext(pt.get(k));
    // 엔진이 실제로 한 줄에 넣었는지 확인하고, 모자라면 1%씩 더 줄인다. 한도를 넘으면 단어를 다음 줄로 넘긴다
    let settled=false;for(let t=doc.slow?2:0;t<8;t++){const set=build(doc,list,use,{wrap:plan.wrap,indent:plan.indent}),L=linesOf(set,await layoutOf(set));if(stop())return null;let again=false;
      for(const [k,x] of plan.wrap){const v=L.get(k);if(!v||!x.r.length&&!x.same)continue;let pos=0;const sp=[];for(const l of v.lines){let a=-1;for(const q of l.runs){const i=flat(x.t).indexOf(flat(q.text),pos);if(i<0)continue;if(a<0)a=i;pos=i+q.text.length}sp.push([a,pos])}
        const pull=x.same&&(sp.length!==x.at.length||sp.some(([a],i)=>i&&a!==x.at[i]));let j=x.r.findIndex(([a,b])=>!sp.some(([p,q])=>p<=a+x.t.slice(a).search(/\S/)&&q>=b));if(j<0&&!pull)continue;again=true;if(j<0){ // 다음 줄 글이 딸려 올라오거나 줄이 어긋남
          const i=x.at.findIndex((a,i)=>i&&(!sp[i]||sp[i][0]!==a)),up=i>0&&sp[i]&&sp[i][0]>x.at[i],a=x.at[i-1],b=x.t.slice(0,x.at[i]).trimEnd().length;let o=i>0&&x.r.find(q=>q[0]===a);if(i>0&&!o){o=[a,b,0];x.r.push(o)}
          if(o&&t<6&&(up?o[2]>-18:o[2]<x.lim)){o[2]+=up?-1-(t>2):1+t;continue}j=0;x.r=[[0,1,x.lim]]}
        
        if(x.r[j][2]<x.lim&&t<6)x.r[j][2]=Math.min(x.lim,x.r[j][2]+(x.one||x.keep||x.same?t+1:1));else if(x.base){x.r=x.base;x.base=null;const c=x.same&&x.far&&keepChr(doc,k);x.same=false;x.chr=c;if(c){x.r=[];x.push=[]}x.lim=x.tight;x.one=false;x.fail=!!x.single}else{x.push.push(x.t.slice(0,x.r[j][1]).search(/\S+$/));x.r=x.r.slice(0,j)}}
      if(!again){if(settled||!use(I))break;settled=true;await settle(2);if(stop())return null}}if(!settled&&use(I)){await settle(2);if(stop())return null}}
  else await settle(1);if(stop())return null;
  const res={n0:doc.lay.n,n1:0,miss:[]};
  const groups=doc.groups=doc.groups||pageGroups(doc.lay),ls=doc.ls=doc.ls||new Map(doc.secs.flatMap(s=>all(s,'p')).map(p=>[p.getAttribute(K),lineSp(doc.head,p.getAttribute('paraPrIDRef'))]));
  const count=async()=>{const set=build(doc,list,use,plan),L=await layoutOf(set),H=hostPages(set,L),ps=groupPs(set,groups),all0=topPs(set),ix=new Map(all0.map((p,i)=>[p,i])),own=[];ps.forEach((l,i)=>l.forEach(p=>own[ix.get(p)]=i));
    const mn=[],mx=[];for(const [i,[a,b]] of H){const q=own[i];if(q==null)continue;mn[q]=Math.min(mn[q]??1e9,a);mx[q]=Math.max(mx[q]??-1,b)}
    res.n1=L.n;return groups.map((x,i)=>mn[i]==null?{n:0,pg:-1}:{n:mx[i]-mn[i]+1,pg:mn[i]})};
  let now;
  if(use(P)){
    const off=new Set(P.items.filter(x=>x.off).map(x=>x.s)),lv=groups.map(()=>0),best=groups.map(()=>null),open=new Set(groups.map((_,i)=>i).filter(i=>!off.has(groups[i].s)));plan.page={groups,lv,off,ls};
    for(let t=0;t<LV.length;t++){now=await count();if(stop())return null;
      for(const i of [...open]){const n=now[i].n;if(!best[i]||n<best[i].n)best[i]={n,lv:lv[i]};if(n<=groups[i].n)open.delete(i)}
      if(!open.size)break;const wide=use(list.find(c=>c.id==='line')||{});if(t<LV.length-1)for(const i of open)lv[i]=Math.min(LV.length-1,lv[i]||wide?lv[i]+1:2)}
    if(open.size){for(const i of open)lv[i]=best[i].lv;now=await count();if(stop())return null}
  }else{now=await count();if(stop())return null}
  res.miss=groups.filter((g,i)=>now[i].pg!==g.pg||now[i].n!==g.n).map(g=>g.pg+1);res.over=groups.map((g,i)=>[g.pg+1,now[i].n-g.n]).filter(x=>x[1]>0);plan.res=res;
  /* 검토 목록에 보일 내용 */
  const keep=(c,k)=>c.items.some(x=>x.off&&x.k===k),tx=k=>{const p=byKey(s0,k);return p?cut(ptext(p),46):''};plan.items={wrap:[],pages:[],indent:[]};
  if(plan.indent)for(const [k,d] of plan.indent)if(Math.abs(d)>=.35)plan.items.indent.push({k,t:tx(k),d:`둘째 줄부터 ${(Math.abs(d)*25.4/96).toFixed(1)}mm ${d>0?'왼쪽':'오른쪽'}으로`,off:keep(I,k)});
  if(plan.wrap){const orph=new Set(plan.page?groupPs(s0,groups).flatMap((l,i)=>plan.page.lv[i]>=3?l.flatMap(p=>[p,...all(p,'p')]).map(p=>p.getAttribute(K)):[]):[]);
    for(const [k,x] of plan.wrap){const r=orph.has(k)&&x.orph||x.r;if(!r.length&&!x.push.length&&!x.fail&&!x.ra)continue;const w=x.fail?['한 줄에 넣지 못함: 글을 줄이거나 칸을 넓혀 주세요']:r.map(([a,b,s,f])=>f?`‘${x.t.slice(a,b).trim().split(/\s/).pop()}’까지 자간 +${-s}%`:x.slack?`한글에서 넘치지 않게 여유를 둠, 자간 -${s}%`:x.same?`원본과 같은 줄 나눔, 자간 ${s<0?'+'+-s:-s}%`:x.one?`한 줄로 맞춤, 자간 -${s}%`:s<0?`긴 낱말을 ‘${x.t.slice(a,b).trim().slice(-6)}’ 뒤에서 나눔, 자간 +${-s}%`:`‘${x.t.slice(a,b).trim().split(/\s/).pop()}’ 자간 -${s}%`),m=x.push.map(a=>`‘${x.t.slice(a).split(/\s/)[0]}’ 다음 줄로`);if(x.ra&&!x.fail)m.push(`원본 장평 ${x.ra}% 유지`);plan.items.wrap.push({k,t:tx(k),d:[...w,...m].join(', '),off:keep(W,k),fail:!!x.fail})}plan.items.wrap.sort((a,b)=>b.fail-a.fail)}
  if(plan.page){const ps=groupPs(s0,groups);groups.forEach((g,i)=>{const o=plan.page.off.has(g.s),p=ps[i][0],br=i&&p&&p.previousElementSibling&&p.getAttribute('pageBreak')!=='1',d=[br&&'여기서 새 쪽 시작',LV[plan.page.lv[i]]].filter(Boolean);if(p&&(d.length||o)){const q=ps[i].find(p=>ptext(p).trim())||p;plan.items.pages.push({k:q.getAttribute(K),s:g.s,t:`${g.pg+1}쪽: ${cut(ptext(q),36)||'(표나 그림)'}`,d:o?'맞추지 않음':d.join(', '),off:o})}})}
  return plan;
}
function useFit(plan){
  fitPlan=plan;const W=list.find(c=>c.id==='wrap'),P=list.find(c=>c.id==='pages'),r=plan.res;
  if(plan.wrap){W.items=plan.items.wrap;W.hide=!W.items.length;const n=r.fail=W.items.filter(x=>x.fail).length;W.note=n?`원본에서 한 줄이던 글 ${n}곳은 자간을 줄여도 한 줄에 들어가지 않았습니다. 목록 맨 위에서 확인해 주세요.`:''}
  const I=list.find(c=>c.id==='indent');if(plan.indent){I.items=plan.items.indent;I.hide=!I.items.length}
  if(plan.page){P.items=plan.items.pages;P.hide=!P.items.length&&!r.over.length&&r.n0===r.n1;P.b=`원본 ${r.n0}쪽`;P.a=`변환본 ${r.n1}쪽`;
    P.note=(r.over.length?`원본 ${r.over.map(x=>x[0]+'쪽').join(', ')}의 내용은 줄간격을 줄여도 한 쪽에 들어가지 않아 쪽이 늘었습니다. 제목이나 그림 설명을 줄이거나 원문 유지로 돌리면 맞출 수 있습니다. `:'')+'화면에서 잰 결과입니다. 이 PC에 없는 글꼴이 있거나 한글에서 줄이 다르게 나뉘면 쪽수가 달라질 수 있습니다.'}
}

/* ───────── 글꼴 정보 ───────── */
function fontRuns(set,p){
  const o=[];for(const r of ch(p,'run')){const n=segs({children:[r],__proto__:null}).map(s=>s.v).join('').trim().length;if(!n)continue;const id=r.getAttribute('charPrIDRef'),c=headInfo(set.head).chars.get(id);if(!c)continue;const f=faces(set.head,id),v=(e,a)=>{const x=c1(c,e);return x?+x.getAttribute(a):0};
    const x={face:f.hangul,latin:f.latin,size:+c.getAttribute('height')/100,bold:!!c1(c,'bold'),sp:v('spacing','hangul'),ra:v('ratio','hangul')||100,n},l=o.find(y=>['face','latin','size','bold','sp','ra'].every(k=>y[k]===x[k]));l?l.n+=n:o.push(x)}
  return o.sort((a,b)=>b.n-a.n);
}
const fontName=(x,full)=>`${x.face}${full&&x.latin&&x.latin!==x.face?` (영문 ${x.latin})`:''} ${x.size}pt${x.bold?' 굵게':''}${full&&x.sp?`, 자간 ${x.sp}%`:''}${full&&x.ra!==100?`, 장평 ${x.ra}%`:''}`;
const fontText=(set,p)=>{const l=p?fontRuns(set,p):[];return l.length?l.slice(0,3).map(x=>fontName(x,true)).join(' + ')+(l.length>3?` 외 ${l.length-3}가지`:''):''};
const hasFont=(()=>{const m={};let c;return f=>{if(f in m)return m[f];c=c||document.createElement('canvas').getContext('2d');const s='가나다힣한글 AaMmWi123',w=x=>{c.font=`40px ${x}`;return c.measureText(s).width};return m[f]=['monospace','serif','sans-serif'].some(b=>Math.abs(w(`"${f.replace(/"/g,'')}",${b}`)-w(b))>.5)}})();
function fontStat(set){const m=new Map();for(const s of set.secs)for(const p of all(s,'p'))for(const x of fontRuns(set,p)){const e=m.get(x.face)||m.set(x.face,{n:0,size:new Map()}).get(x.face);e.n+=x.n;e.size.set(x.size,(e.size.get(x.size)||0)+x.n)}return [...m].sort((a,b)=>b[1].n-a[1].n)}
