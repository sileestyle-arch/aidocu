'use strict';
/* ───────── 1. hwpx(zip) 읽고 쓰기 ───────── */
const CRC=(()=>{const t=new Uint32Array(256);for(let i=0;i<256;i++){let c=i;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[i]=c>>>0}return t})();
const crc32=b=>{let c=~0;for(let i=0;i<b.length;i++)c=CRC[(c^b[i])&255]^(c>>>8);return ~c>>>0};
const pipe=async(b,s)=>new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(s)).arrayBuffer());
async function readZip(buf){
  const u=new Uint8Array(buf),v=new DataView(buf);
  if(u[0]===0xD0&&u[1]===0xCF)throw Error('hwp 파일입니다. 한글에서 열어 [다른 이름으로 저장 → hwpx]로 저장한 뒤 넣어 주세요.');
  let e=u.length-22;while(e>=0&&v.getUint32(e,true)!==0x06054b50)e--;
  if(e<0)throw Error('hwpx 형식이 아니거나 손상된 파일입니다.');
  const n=v.getUint16(e+10,true);let p=v.getUint32(e+16,true);const out=[];
  for(let i=0;i<n;i++){
    const flag=v.getUint16(p+8,true),m=v.getUint16(p+10,true),crc=v.getUint32(p+16,true),cs=v.getUint32(p+20,true),us=v.getUint32(p+24,true),nl=v.getUint16(p+28,true),xl=v.getUint16(p+30,true),cl=v.getUint16(p+32,true),lo=v.getUint32(p+42,true);
    const name=new TextDecoder().decode(u.subarray(p+46,p+46+nl));
    if(flag&1)throw Error('암호가 걸린 파일입니다. 암호를 푼 뒤 넣어 주세요.');
    const ds=lo+30+v.getUint16(lo+26,true)+v.getUint16(lo+28,true);
    out.push({name,m,crc,cs,us,raw:u.slice(ds,ds+cs)});p+=46+nl+xl+cl;
  }
  return out;
}
const unpack=async e=>e.m===0?e.raw:pipe(e.raw,new DecompressionStream('deflate-raw'));
async function writeZip(entries){ // entries: {name,m,crc,cs,us,raw} 또는 {name,data}
  const parts=[],cd=[];let off=0,te=new TextEncoder();
  for(let e of entries){
    if(e.data){const raw=e.name==='mimetype'?e.data:await pipe(e.data,new CompressionStream('deflate-raw'));e={name:e.name,m:e.name==='mimetype'?0:8,crc:crc32(e.data),cs:raw.length,us:e.data.length,raw}}
    const nm=te.encode(e.name),h=new DataView(new ArrayBuffer(30));
    h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(6,0x800,true);h.setUint16(8,e.m,true);h.setUint16(12,0x21,true);h.setUint32(14,e.crc,true);h.setUint32(18,e.cs,true);h.setUint32(22,e.us,true);h.setUint16(26,nm.length,true);
    const c=new DataView(new ArrayBuffer(46));
    c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);c.setUint16(6,20,true);c.setUint16(8,0x800,true);c.setUint16(10,e.m,true);c.setUint16(14,0x21,true);c.setUint32(16,e.crc,true);c.setUint32(20,e.cs,true);c.setUint32(24,e.us,true);c.setUint16(28,nm.length,true);c.setUint32(42,off,true);
    parts.push(h.buffer,nm,e.raw);cd.push(c.buffer,nm);off+=30+nm.length+e.raw.length;
  }
  const cl=cd.reduce((a,x)=>a+x.byteLength,0),z=new DataView(new ArrayBuffer(22));
  z.setUint32(0,0x06054b50,true);z.setUint16(8,entries.length,true);z.setUint16(10,entries.length,true);z.setUint32(12,cl,true);z.setUint32(16,off,true);
  return new Blob([...parts,...cd,z.buffer],{type:'application/hwp+zip'});
}

/* ───────── 2. XML 도우미 ───────── */
const HP='http://www.hancom.co.kr/hwpml/2011/paragraph';
const ch=(n,name)=>[...n.children].filter(c=>c.localName===name);
const c1=(n,name)=>{for(const c of n.children)if(c.localName===name)return c;return null};
const all=(n,name)=>[...n.getElementsByTagNameNS('*',name)];
const K='data-k';
const up=(n,name)=>{n=n.parentElement;while(n&&n.localName!==name)n=n.parentElement;return n};
const byKey=(set,k)=>{for(const s of set.secs){const e=s.querySelector(`[${K}="${k}"]`);if(e)return e}return null};
function parseXml(b){const d=new DOMParser().parseFromString(new TextDecoder().decode(b),'text/xml');if(d.getElementsByTagName('parsererror').length)throw Error('문서 내용(XML)을 읽을 수 없습니다.');return d}
const serXml=d=>'<?xml version="1.0" encoding="UTF-8" standalone="yes" ?>'+new XMLSerializer().serializeToString(d.documentElement);

async function openDoc(buf){
  const entries=await readZip(buf),get=n=>entries.find(e=>e.name===n);
  if(!get('Contents/header.xml'))throw Error('hwpx 문서가 아닙니다. (본문 구성 파일이 없습니다)');
  const man=get('META-INF/manifest.xml');
  if(man&&/encryption-data/.test(new TextDecoder().decode(await unpack(man))))throw Error('암호가 걸리거나 배포용으로 저장된 문서입니다. 한글에서 암호를 푼 뒤 다시 저장해 주세요.');
  const head=parseXml(await unpack(get('Contents/header.xml')));
  const names=entries.map(e=>e.name).filter(n=>/^Contents\/section\d+\.xml$/.test(n)).sort((a,b)=>parseInt(a.match(/\d+/))-parseInt(b.match(/\d+/)));
  const secs=[];for(const n of names)secs.push(parseXml(await unpack(get(n))));
  let i=0;for(const s of secs)for(const e of s.getElementsByTagNameNS('*','*'))if(['p','tbl','pic','rect'].includes(e.localName))e.setAttribute(K,e.localName[0]+(++i));
  const imgs={},hpf=get('Contents/content.hpf');
  if(hpf)for(const it of all(parseXml(await unpack(hpf)),'item')){
    const e=get(it.getAttribute('href'));
    if(e&&/^BinData\//.test(e.name)){const x=e.name.split('.').pop().toLowerCase();imgs[it.getAttribute('id')]=URL.createObjectURL(new Blob([await unpack(e)],{type:{jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',bmp:'image/bmp',gif:'image/gif'}[x]||'application/octet-stream'}))}
  }
  return {entries,names,head,secs,imgs};
}
const cloneSet=d=>({head:d.head.cloneNode(true),secs:d.secs.map(s=>s.cloneNode(true)),nk:{},cache:{}});

/* 문단 글자: 자기 문단에 직접 든 글자만 (안에 든 표의 글자는 제외) */
function segs(p){
  const o=[];let s=0;const add=(n,t,v)=>{o.push({n,t,s,v});s+=v.length};
  for(const r of ch(p,'run'))for(const c of r.children){
    if(c.localName==='t'){for(const x of c.childNodes){
      if(x.nodeType===3||x.nodeType===4)add(x,'x',x.data);
      else if(x.nodeType===1){const v={fwSpace:' ',nbSpace:' ',tab:'\t',lineBreak:'\n',hyphen:'-'}[x.localName];if(v)add(x,'e',v)}
    }}else if(c.localName==='compose')add(c,'c',c.getAttribute('composeText')||'');
  }
  return o;
}
const ptext=p=>segs(p).map(s=>s.v).join('');
const mk=(d,name)=>d.createElementNS(HP,'hp:'+name);
function editText(p,ops){ // ops:[{a,b,ins}] 뒤에서부터 적용, 글자 모양은 그대로 유지
  const d=p.ownerDocument;
  for(const {a,b,ins} of [...ops].sort((x,y)=>y.a-x.a)){
    let done=!ins;
    for(const s of segs(p)){
      const e=s.s+s.v.length;if(e<=a||s.s>=b)continue;
      if(s.t==='x'){const i=Math.max(0,a-s.s),j=Math.min(s.v.length,b-s.s);s.n.data=s.v.slice(0,i)+(done?'':ins)+s.v.slice(j)}
      else if(s.t==='e'){if(done)s.n.remove();else s.n.replaceWith(d.createTextNode(ins))}
      else{if(done)s.n.remove();else{const t=mk(d,'t');t.textContent=ins;s.n.replaceWith(t)}}
      done=true;
    }
  }
}
/* 표 */
const cells=t=>ch(t,'tr').flatMap(r=>ch(r,'tc'));
const num=(e,a)=>+(e&&e.getAttribute(a))||0;
const cinfo=tc=>{const a=c1(tc,'cellAddr'),s=c1(tc,'cellSpan'),z=c1(tc,'cellSz');return{tc,r:num(a,'rowAddr'),c:num(a,'colAddr'),rs:num(s,'rowSpan')||1,cs:num(s,'colSpan')||1,w:num(z,'width'),h:num(z,'height')}};
const cps=tc=>{const s=c1(tc,'subList');return s?ch(s,'p'):[]};
const ctext=tc=>cps(tc).map(ptext).map(s=>s.trim()).filter(Boolean).join(' ');
function grid(t){const g=[],cs=cells(t).map(cinfo);for(const x of cs)for(let r=x.r;r<x.r+x.rs;r++)for(let c=x.c;c<x.c+x.cs;c++)(g[r]=g[r]||[])[c]=x;return{g,cs,R:num(t,'rowCnt')||g.length,C:num(t,'colCnt')||Math.max(0,...g.map(r=>r?r.length:0))}}
const inHeader=n=>!!(up(n,'header')||up(n,'footer'));
const boxPs=o=>o.localName==='tbl'?cells(o).flatMap(cps):(d=>d&&c1(d,'subList')?ch(c1(d,'subList'),'p'):[])(c1(o,'drawText'));

/* ───────── 3. 글자·문단 모양 ───────── */
const LANGS=['hangul','latin','hanja','japanese','other','symbol','user'],LU=l=>l.toUpperCase();
const OKF=['함초롬바탕','함초롬돋움','맑은 고딕','맑은고딕'];
function mapFont(f){
  if(OKF.includes(f))return f;
  if(/헤드라인|견고딕|견명조|태고딕|엑스포|제목|튼튼|둥근|Black|Heavy|Bold/i.test(f))return '함초롬돋움';
  if(/고딕|돋움|굴림|gothic|sans|산세리프|arial|calibri|carlito|tahoma|dotum|gulim/i.test(f))return '맑은 고딕';
  return '함초롬바탕';
}
function headInfo(h){
  if(h._i)return h._i;
  const fonts={},ids={};for(const f of all(h,'fontface')){const l=f.getAttribute('lang');fonts[l]={};ids[l]={};for(const x of ch(f,'font')){fonts[l][x.getAttribute('id')]=x.getAttribute('face');ids[l][x.getAttribute('face')]=x.getAttribute('id')}}
  const m=n=>new Map(all(h,n).filter(e=>e.hasAttribute('id')).map(e=>[e.getAttribute('id'),e]));
  return h._i={fonts,ids,chars:m('charPr'),paras:m('paraPr'),fills:m('borderFill')};
}
const faces=(h,id)=>{const I=headInfo(h),c=I.chars.get(id);if(!c)return{};const r=c1(c,'fontRef'),o={};for(const l of LANGS)o[l]=(I.fonts[LU(l)]||{})[r.getAttribute(l)]||'';return o};
function fontId(h,lang,face){
  const I=headInfo(h);if(face==='맑은고딕')face='맑은 고딕';if(I.ids[lang][face]!=null)return I.ids[lang][face];
  const ff=all(h,'fontface').find(f=>f.getAttribute('lang')===lang),l=ch(ff,'font'),id=String(Math.max(-1,...l.map(x=>+x.getAttribute('id')))+1);
  const n=h.createElementNS(ff.namespaceURI,'hh:font');for(const [k,v] of Object.entries({id,face,type:'TTF',isEmbedded:'0'}))n.setAttribute(k,v);
  ff.append(n);ff.setAttribute('fontCnt',l.length+1);I.fonts[lang][id]=face;I.ids[lang][face]=id;return id;
}
function derive(set,kind,id,key,fn){ // 원래 모양을 복제해 필요한 속성만 바꾼 새 모양을 만든다
  const ck=kind+id+'|'+key;if(set.cache[ck])return set.cache[ck];
  const I=headInfo(set.head),M=kind==='c'?I.chars:kind==='b'?I.fills:I.paras,b=M.get(id);if(!b)return id;
  const n=b.cloneNode(true);fn(n);
  const nid=String(Math.max(...[...M.keys()].map(Number))+1);n.setAttribute('id',nid);
  b.parentElement.append(n);b.parentElement.setAttribute('itemCnt',b.parentElement.children.length);M.set(nid,n);
  return set.cache[ck]=nid;
}
const setAll=(e,v)=>{for(const l of LANGS)if(e.hasAttribute(l))e.setAttribute(l,v)};
function eachChar(p,fn){for(const r of ch(p,'run')){r.setAttribute('charPrIDRef',fn(r.getAttribute('charPrIDRef')));for(const c of ch(r,'compose'))for(const q of ch(c,'charPr'))if(q.getAttribute('prIDRef')!=='4294967295')q.setAttribute('prIDRef',fn(q.getAttribute('prIDRef')))}}
const HEAVY=/헤드라인|견고딕|견명조|태고딕|엑스포|제목|튼튼|Black|Heavy|Bold|(?:[가-힣]|\s)(?:EB|B|H)$/i; // 원래 굵은 글꼴은 바꾼 뒤에도 굵게 보이도록 한다
// 밑줄 정보가 없는 글자 서식도 있다(한글이 아닌 프로그램이 만든 문서). 없으면 정해진 자리에 만든다
const ulOf=n=>{let u=c1(n,'underline');if(!u){u=n.ownerDocument.createElementNS(n.namespaceURI,'hh:underline');u.setAttribute('type','NONE');u.setAttribute('shape','SOLID');u.setAttribute('color','#000000');(c1(n,'bold')||c1(n,'italic')||c1(n,'offset')||c1(n,'fontRef')).after(u)}return u};
const setBold=n=>{if(!c1(n,'bold'))(c1(n,'italic')||c1(n,'offset')).after(n.ownerDocument.createElementNS(n.namespaceURI,'hh:bold'))};
const fixFont=(set,id,face)=>{const f=faces(set.head,id);if(!Object.values(f).includes(face))return id;
  return derive(set,'c',id,'font:'+face,n=>{if(f.hangul===face&&HEAVY.test(face))setBold(n);const r=c1(n,'fontRef');for(const l of LANGS)if(f[l]===face)r.setAttribute(l,fontId(set.head,LU(l),mapFont(OKF.includes(f.hangul)?f.hangul:l==='hangul'?face:f.hangul)))})};
const lineSp=(h,id)=>{const e=headInfo(h).paras.get(id),l=e&&all(e,'lineSpacing')[0];return l&&l.getAttribute('type')==='PERCENT'?+l.getAttribute('value'):null};
const fillOf=(h,id)=>{const f=headInfo(h).fills.get(id),w=f&&all(f,'winBrush')[0],c=w&&w.getAttribute('faceColor');if(f&&!c&&all(f,'gradation').length)return '#dddddd';return c&&c!=='none'&&!/^#(FF)?FFFFFF$/i.test(c)?'#'+c.slice(-6):null};
const isLight=c=>{const m=/^#([0-9a-f]{6})$/i.exec(c||'');if(!m)return false;const v=parseInt(m[1],16);return .3*(v>>16)+.59*(v>>8&255)+.11*(v&255)>170};

/* ───────── 4. 규칙별 판단 ───────── */
const circ=s=>{if(/^\d+$/.test(s)){const n=+s;if(n===0)return'⓪';if(n<=20)return String.fromCodePoint(0x245F+n);if(n<=35)return String.fromCodePoint(0x3250+n-20);if(n<=50)return String.fromCodePoint(0x32B0+n-35)}return `(${s})`};
const RX_PUA=/[\u{E000}-\u{F8FF}\u{F0000}-\u{10FFFD}]/u,PUA={'\u{F02FB}':'·'};
const HG='가-힣';
/* 두 자리 연도 앞의 따옴표는 모두 닫는 따옴표 ’(U+2019)로 적는다. 연도가 분명할 때만 고르고, ‘27년 업무계획’처럼 말을 묶은 따옴표는 두지 않고 넘어간다 */
const RX_YQ=/(?<![\dA-Za-z])[‘'`´′‛](?=\s?\d{2}(?:\s?\.(?!\d{3})|\s?년(?!간|차|생|[가-힣]?\s*이상)|\s*[상하]반기|\s*[1-4]\s*(?:\/\s*4|분기)|\s*[~∼～\-–]\s*[‘’'`]?\d{2}(?!\d)|\s*\/\s*\d{1,2}(?!\d)|\s*\)))/g;
function yearQuote(t){
  const o=[];for(const m of t.matchAll(RX_YQ)){const rest=t.slice(m.index+1);let q=null;for(const x of rest.matchAll(/[‘’']/g))if(!/^\s?\d{2}(?!\d)/.test(rest.slice(x.index+1))){q=x;break}
    if(q&&q[0]!=='‘'&&/\S/.test(rest[q.index-1]||' '))continue;if(/^\s?\d{2}\s*\)/.test(rest)&&!/[(~∼～\-–]\s*$/.test(t.slice(0,m.index)))continue;o.push({a:m.index,b:m.index+1,ins:'’'})}
  return o;
}
const TEXTRULE={
  quote(p){return yearQuote(ptext(p))},
  space(p){
    const t=ptext(p),ops=[],put=(m,i)=>{for(const s of m.matchAll(/[ \u3000]+/g))if(!ops.some(o=>o.a===i+s.index))ops.push({a:i+s.index,b:i+s.index+s[0].length,ins:''})};
    const w=t.trim();if(new RegExp(`^[${HG}](?:[ \u3000]+[${HG}]){1,5}$`).test(w)){put(w,t.indexOf(w));return ops}
    for(const m of t.matchAll(new RegExp(`(?<![${HG}])[${HG}](?:[ \u3000]{2,}[${HG}])+(?![${HG}])`,'g')))put(m[0],m.index);
    for(const m of t.matchAll(new RegExp(`(?<![${HG}] ?)[${HG}](?:[ \u3000]+[${HG}]){1,4}(?=[ \u3000]*[:：)])`,'g')))if(!t.slice(0,m.index).match(new RegExp(`[${HG}0-9]`)))put(m[0],m.index);
    return ops;
  },
  compose:p=>segs(p).filter(s=>s.t==='c').map(s=>({a:s.s,b:s.s+s.v.length,ins:circ(s.v)})),
  pua(p){const t=ptext(p),o=[];for(const m of t.matchAll(new RegExp(RX_PUA.source,'gu')))if(PUA[m[0]])o.push({a:m.index,b:m.index+m[0].length,ins:PUA[m[0]]});return o},
};
const applyOps=(t,ops)=>[...ops].sort((a,b)=>b.a-a.a).reduce((s,o)=>s.slice(0,o.a)+o.ins+s.slice(o.b),t);
// 표 제목 줄: < 제목 >. 뒤에 범례(■ 시행중 등)가 이어져도 제목으로 본다
const RX_CAPL=/^\s*[<＜〈《]\s*[^<>＜＞]{2,60}[>＞〉》]/,RX_LEG=/^\s*[(（※*]?\s*단위|^\s*[■●▲◆★□○]\s*\S+(\s+\S+)?\s+[■●▲◆★□○]/;
const RX_CAP=/^\s*[<＜〈《［\[【].*[>＞〉》］\]】]\s*$/,RX_BUL=/^\s*[□■○◯ㅇ◇◆▷▶▸※*\-–·•▪☐⇨→]/,RX_NO=/^(?:(?:참고|붙임|별첨|별지)\s*\d{0,2}|\d{1,2}|[ⅠⅡⅢⅣⅤⅥⅦⅧⅨⅩ]|[IVX]{1,4}|[가-하])\s*[.\-]?$/;
const RX_CAT=/의사결정.*상황.*정보.*회의.*행사/,RX_PER=/^['’‘]?\d{0,4}\.?\s*(\d{1,2}\s*월|[1-4]\s*분기|[상하]반기|\d{1,2}\s*주차?|[1-4]\/4)$/;
function boxKind(o){
  const T=o.localName==='tbl';if(all(o,'pic').length||all(o,'tbl').length||all(o,'rect').length||all(o,'compose').length)return null;
  const g=T?grid(o):null,ps=boxPs(o).filter(p=>ptext(p).trim()),txt=ps.map(p=>ptext(p).trim());
  if(!ps.length||T&&(g.R>3||g.cs.length>12))return null;
  const cl=T?g.cs.map(x=>ctext(x.tc)).filter(Boolean):[txt.join(' ')],L=txt.join('').length;
  if(cl.length===1){
    if(/^\(?요\s*약\)?/.test(txt[0])||(ps.length<=6&&/^[◆◈❖]/.test(txt[0])))return !T||g.cs.length===1?'summary':null;
    if(ps.length<=2&&L<=45&&!RX_BUL.test(txt[0])&&!RX_CAP.test(txt[0]))return 'title';
    return null;
  }
  if(cl.length===2&&RX_NO.test(cl[0])&&cl[1].length<=45&&ps.length===2)return 'numtitle';
  if(T&&g.R===1&&!/보도\s*(시점|일시)|배포/.test(cl.join(' '))&&cl.length<=4&&cl.length>=3&&L<=80&&/\d{2,4}\s*\.\s*[\d0○◯]+\s*\./.test(cl.join(' '))&&ps.length===cl.length)return 'meta';
  return null;
}
function capRow(t){ // 표 안 첫 줄에 표 제목이 든 경우 → 지울 행 수
  const {g,cs,R}=grid(t);if(R<2||!g[0])return null;
  const top=cs.filter(x=>x.r===0),hit=top.filter(x=>ctext(x.tc));
  if(hit.length!==1||!RX_CAP.test(ctext(hit[0].tc))||all(hit[0].tc,'tbl').length)return null;
  const n=hit[0].rs;if(n>=R)return null;
  for(const x of cs)if(x.r<n&&(x.r+x.rs>n||(x!==hit[0]&&(ctext(x.tc)||all(x.tc,'pic').length))))return null;
  return {n,tc:hit[0].tc};
}
function gantt(h,t){ // 색칠한 칸으로 기간을 나타낸 일정표
  const {g,cs,R,C}=grid(t);if(R<3||C<4)return null;let H=-1,cols=[];
  for(let r=0;r<Math.min(R-1,4);r++){const s=[...new Set(g[r]||[])].filter(x=>x&&RX_PER.test(ctext(x.tc)));if(s.length>=3){H=r;cols=s}}
  if(H<0)return null;
  const c0=Math.min(...cols.map(x=>x.c)),c9=Math.max(...cols.map(x=>x.c+x.cs))-1;if(c0<1)return null;
  for(let c=c0;c<=c9;c++)if(!cols.some(x=>c>=x.c&&c<x.c+x.cs))return null; // 기간 칸 사이에 다른 칸이 끼어 있으면 일정표로 보지 않는다
  const unit=c=>{c=Math.max(c0,Math.min(c9,c));return cols.find(x=>c>=x.c&&c<x.c+x.cs)},fc=x=>fillOf(h,x.tc.getAttribute('borderFillIDRef'));
  const year=c=>{for(let r=H-1;r>=0;r--){const m=g[r]&&g[r][c]&&ctext(g[r][c].tc).match(/(?:20)?(\d{2})\s*년|['’‘](\d{2})/);if(m)return m[1]||m[2]}return ''};
  const rows=[];let any=0;
  for(let r=H+1;r<R;r++){
    const lab=[...new Set((g[r]||[]).slice(0,c0))].filter(x=>x&&x.r===r).map(x=>ctext(x.tc)).filter(Boolean).join(' ');
    const on=[],notes=[],fill=[];
    for(const x of new Set((g[r]||[]).slice(c0,c9+1))){if(!x||x.r!==r)continue;const s=ctext(x.tc);if(fc(x)&&!s&&!all(x.tc,'pic').length)fill.push(x);if(fc(x)||/^[■●▶→⇒━─\-~◆★☆○]+$/.test(s))for(let c=x.c;c<x.c+x.cs;c++)on.push(c);if(s&&!/^[■●▶→⇒━─\-~◆★☆○]+$/.test(s)){notes.push(s);if(!on.includes(x.c))for(let c=x.c;c<x.c+x.cs;c++)on.push(c)}}
    if(on.length)any++;
    const rest=[...new Set((g[r]||[]).slice(c9+1))].filter(x=>x&&x.r===r).map(x=>ctext(x.tc)).join(' ').trim();
    if(lab||on.length)rows.push({r,lab,on,notes,rest,fill,x:(g[r]||[]).find(x=>x&&x.r===r)});
  }
  if(any<2)return null;
  rows.forEach((w,i)=>{if(w.on.length||/^\s*[-–·]/.test(w.lab))return;const s=[];for(let j=i+1;j<rows.length&&/^\s*[-–·]/.test(rows[j].lab);j++)s.push(...rows[j].on);if(s.length){w.on=s;w.sum=true}});
  const name=(c,prev)=>{const y=year(c),n=ctext(unit(c).tc);return (y&&y!==prev?`’${y}.${/^\d/.test(n)?'':' '}`:'')+n};
  for(const w of rows){
    const u=[...new Set(w.on)].sort((a,b)=>a-b),rg=[];for(const c of u){const l=rg[rg.length-1];l&&c===l[1]+1?l[1]=c:rg.push([c,c])}
    w.per=rg.map(([a,b])=>unit(a)===unit(b)?name(a):`${name(a)} ~ ${name(b,year(a))}`).join(', ')+(w.notes.length?` (${w.notes.join(', ')})`:'');
    if(!w.per)w.per='-';
  }
  const marks=rows.flatMap(w=>w.fill.map(x=>[x,unit(x.c)===unit(x.c+x.cs-1)?'●':`${ctext(unit(x.c).tc)}~${ctext(unit(x.c+x.cs-1).tc)}`]));
  return {H,rows,marks,head:cols[0],rest:rows.some(w=>w.rest)?(g[0][c9+1]&&ctext(g[0][c9+1].tc))||'비고':null};
}
function hier(t){ // 여러 단계로 병합한 분류 열
  const {g,cs,R,C}=grid(t);if(R<4||C<4||cs.some(x=>x.r===0&&(x.rs>1||x.cs>1))||all(t,'tbl').length>0)return null;
  let k=0;while(k<C-1&&cs.some(x=>x.c===k&&x.rs>1))k++;
  const base=c=>ctext(g[0][c].tc).replace(/\d+/g,'');
  if(k>=2&&k<C-1&&(base(k)===base(k-1)||cs.some(x=>x.r>0&&x.c<k&&x.c>0&&x.c+x.cs>k)))k++;
  if(k<3)return null;
  for(let r=0;r<R;r++)for(let c=0;c<C;c++)if(!g[r]||!g[r][c])return null;
  if(cs.some(x=>x.c<k&&x.c+x.cs>k||x.c===0&&x.cs>1&&x.r>0&&x.cs>k))return null;
  return {k,path:r=>[...new Set(g[r].slice(1,k))].filter(x=>x.c>0||x.cs>1).map(x=>ctext(x.tc)).filter(Boolean).join(' → ')};
}
const hostP=o=>up(o,'p');
// 표 바로 위의 글. 단위나 범례만 적은 줄은 건너뛰고, 배치용 표 안에 제목이 있으면 그 글을 본다
function prevText(p){let n=p.previousElementSibling,leg='';while(n&&n.localName==='p'){const s=ptext(n).trim(),t=all(n,'tbl')[0];if(s&&RX_LEG.test(s)&&!leg){leg=s;n=n.previousElementSibling;continue}if(s)return isHeadish(s)||!leg?s:leg;if(t){const x=grid(t).R===1&&cells(t).map(ctext).find(x=>RX_CAPL.test(x));return x||leg}n=n.previousElementSibling}return leg}
const isHeadish=s=>RX_CAP.test(s)||RX_CAPL.test(s)||/^\s*(표|그림)\s*\d/.test(s)||(s.length<=30&&/^\s*(□|■|\d+\.|[ⅠⅡⅢⅣⅤ]|[가-하]\.|\d+\))/.test(s));
function guessCap(p){
  let n=p.previousElementSibling,first='';while(n){if(n.localName==='p'){const s=ptext(n).trim();if(s){const m=s.match(/^\W{0,3}\s*[ㅇ○◯\-·•□■]?\s*\(([^)]{2,20})\)/);if(m)return m[1];if(/^[□■]|^\d+\./.test(s))return s.replace(/^[□■]\s*|^\d+\.\s*/,'').slice(0,25);first=first||s}}n=n.previousElementSibling}
  return '';
}
const RULES={
  font:{n:'원칙 3',t:'범용 글꼴 사용',q:'휴먼명조·중고딕 등 한글 전용 글꼴 대신 함초롬바탕·함초롬돋움·맑은 고딕 등 호환되는 글꼴을 사용합니다.'},
  sp:{n:'원칙 1',t:'자간·장평·줄간격',q:'분량을 맞추기 위해 자간·장평·줄간격을 조정하지 않습니다.'},
  wrap:{n:'작성 관행',t:'줄 끝 단어',q:'한 단어가 두 줄로 나뉘지 않게, 그 줄의 자간만 조금 줄여 단어를 한 줄에 넣습니다. 원본에서 한 줄이던 제목과 표 안 글자도 한 줄로 맞춥니다. 행안부 원칙 1(자간 조정 안 함)과는 다른 기준이라 끌 수 있게 했습니다.'},
  page:{n:'작성 관행',t:'쪽 맞추기',q:'원본의 1쪽은 1쪽, 2쪽은 2쪽에서 시작하게 합니다. 넘치는 쪽만 줄간격을 줄입니다.'},
  space:{n:'원칙 3',t:'단어 중간 빈칸',q:'글자 간격을 맞추기 위해 단어 중간에 빈칸을 넣지 않습니다. (일  정 → 일정)'},
  quote:{n:'작성 관행',t:'연도 따옴표',q:'연도를 두 자리로 줄여 적을 때는 닫는 따옴표를 씁니다. (‘27. 1. 7. → ’27. 1. 7.)'},
  compose:{n:'원칙 3',t:'글자 겹치기',q:'글자 겹치기를 활용한 번호·기호는 ⑪, (1안)처럼 입력합니다.'},
  pua:{n:'원칙 3',t:'한글 전용 기호',q:'한글 프로그램에서만 보이는 기호는 다른 프로그램과 AI에서 깨집니다. 어디서나 읽히는 기호로 바꿉니다.'},
  box:{n:'원칙 2',t:'제목 상자 풀기',q:'제목·요약·중간제목을 표(상자)로 꾸미지 않고, 제목 아래에 밑줄 등을 표시합니다.'},
  cap:{n:'원칙 2',t:'표·그림 제목',q:'표 제목을 위한 표를 만들지 않고, 표·그림 위에는 제목을 표기합니다.'},
  table:{n:'원칙 2',t:'표 단순화',q:'일정·분류를 색칠이나 여러 단계 병합으로 나타내지 않고, 단순한 구조와 글자로 표기합니다.'},
  pic:{n:'원칙 2',t:'그림 설명',q:'그림에는 무엇을 나타내는지 설명을 붙입니다.'},
};
const cut=(s,n=60)=>{s=s.replace(/\s+/g,' ').trim();return s.length>n?s.slice(0,n)+'…':s};

/* 문서를 훑어 고칠 곳 목록을 만든다. kind: auto(서식) check(확인) input(입력) see(직접 확인) */
function analyze(set){
  const out=[],h=set.head,groups=new Map();
  const grp=(key,o,p,item)=>{let g=groups.get(key);if(!g){g={id:key,items:[],blank:[],...o};groups.set(key,g)}const t=ptext(p);(t.trim()?g.items:g.blank).push({k:p.getAttribute(K),t:cut(t),off:false,...item})};
  const seen=new Set();
  set.secs.forEach((sec,si)=>{
    const ps=all(sec,'p');
    for(const p of ps){
      const cs=new Set(ch(p,'run').map(r=>r.getAttribute('charPrIDRef')));let ls=0;const vals=new Set(),rv=new Set(),bad=new Map();
      for(const id of cs){
        const f=faces(h,id),c=headInfo(h).chars.get(id);if(!c)continue;
        for(const l of LANGS)if(f[l]&&!OKF.includes(f[l]))if(l==='hangul'||!bad.has(f[l]))bad.set(f[l],l==='hangul');
        const s=+c1(c,'spacing').getAttribute('hangul'),r=+c1(c,'ratio').getAttribute('hangul');if(s)vals.add(s);if(r!==100)rv.add(r);
      }
      for(const [f,main] of bad)grp(main?'font:'+f:'fontx',main?{rule:'font',kind:'auto',face:f,title:`${f} → ${mapFont(f)}`,...(HEAVY.test(f)?{note:'원래 굵은 글꼴이라 바꾼 뒤에도 굵게 했습니다.'}:{})}:{rule:'font',kind:'auto',title:'영문·기호 글꼴을 한글 글꼴에 맞춤'},p,{});
      if(vals.size)grp('sp',{rule:'sp',kind:'auto',title:'자간을 0으로 되돌림'},p,{d:`자간 ${[...vals].join(', ')}`});
      if(rv.size)grp('ratio',{rule:'sp',kind:'auto',title:'장평을 100%로 되돌림'},p,{d:`장평 ${[...rv].join(', ')}%`});
      const l=lineSp(h,p.getAttribute('paraPrIDRef'));
      if(l&&l!==160&&ptext(p).trim()&&!up(p,'tc')&&!inHeader(p)&&!up(p,'drawText'))grp('line',{rule:'sp',kind:'check',keep:true,title:'본문 줄간격을 160%로 맞춤',note:'우본 양식은 160%를 기준으로 하되 조정을 허용합니다. 원문 모양과 쪽수를 지키려고 원문대로 두는 것을 기본으로 했습니다.'},p,{d:`줄간격 ${l}%`});
      for(const [rk,fn] of Object.entries(TEXTRULE)){const o=fn(p);if(o.length){const t=ptext(p);grp('t:'+rk,{rule:rk,kind:'check',text:rk,title:{space:'단어 중간 빈칸 없애기',quote:'연도 앞 따옴표를 ’로 통일',compose:'겹친 글자를 일반 글자로',pua:'한글 전용 기호를 일반 기호로'}[rk]},p,{b:cut(rk==='compose'?applyOps(t,o.map(x=>({...x,ins:`[${t.slice(x.a,x.b)}]`}))):t,46),a:cut(applyOps(t,o),46)})}}
      const un=[...ptext(p)].filter(c=>RX_PUA.test(c)&&!PUA[c]);if(un.length)grp('puax',{rule:'pua',kind:'see',title:'뜻을 알 수 없는 전용 기호가 있음',note:'어떤 기호인지 자동으로 알 수 없어 바꾸지 않았습니다. 한글에서 직접 확인해 주세요.'},p,{d:un.map(c=>'U+'+c.codePointAt(0).toString(16).toUpperCase()).join(' ')});
    }
    let titled=false;
    const infoP=()=>ch(sec.documentElement,'p').slice(0,14).find(p=>/(事|主|담당관|과장|\(\d{4}\))/.test(ptext(p))&&/\d\s*\./.test(ptext(p))&&!RX_CAT.test(ptext(p)));
    for(const o of [...all(sec,'tbl'),...all(sec,'rect')]){
      const key=o.getAttribute(K),add=c=>{out.push({id:c.op+':'+key,k:key,...c});seen.add(key)};
      if(up(o,'container'))continue;
      const src=boxPs(o).map(ptext).join(' ');
      if(RX_CAT.test(src)&&!RX_CAT.test(ptext(hostP(o)||o))){const ip=infoP();if(ip&&src.length<60){add({op:'cat',rule:'box',kind:'check',title:'보고 구분 상자를 보고 정보 줄로 옮김',b:cut(src),a:`(${cut(src.replace(/\s*\/\s*/g,'/'))}) ${cut(ptext(ip).replace(/^\s*[-–]\s*|\s*[-–]\s*$/g,''),40)}`,to:ip.getAttribute(K),note:'우본 새 표준양식의 위치입니다.'});continue}}
      if(inHeader(o))continue;
      const bk=boxKind(o);
      if(bk){
        const cl=o.localName==='tbl'?cells(o).map(ctext).filter(Boolean):[src.trim()];
        if(bk==='summary')add({op:'unbox',bk,rule:'box',kind:'check',keep:true,title:'요약 상자 풀기',b:cut(src),a:'상자를 없애고 글만 남김',note:'행안부 원칙은 요약도 상자로 꾸미지 말라고 하지만, 우본 새 양식은 요약 상자를 그대로 씁니다. 그래서 유지를 기본으로 두었습니다.'});
        else{const doc=bk==='title'&&!titled&&!ps.some(p=>/^\s*[□■]/.test(ptext(p))&&(p.compareDocumentPosition(o)&4));if(bk!=='meta')titled=true;
          add({op:'unbox',bk,doc,rule:'box',kind:'check',title:bk==='meta'?'글자 배치용 표를 한 줄 글로':doc?'문서 제목 상자 풀기':'중간제목 상자 풀기',b:cl.map(s=>`[${s}]`).join(' '),a:bk==='numtitle'?`${cl[0].replace(/\s*[.\-]$/,'')}. ${cl[1]}`:cl.join(bk==='meta'?' / ':' ')})}
        continue;
      }
      if(o.localName!=='tbl')continue;
      const cr=capRow(o);if(cr)add({op:'caprow',rule:'cap',kind:'check',title:'표 안의 제목을 표 위로 꺼냄',b:`표 첫 줄: ${ctext(cr.tc)}`,a:`표 위: ${ctext(cr.tc)}`});
      const ga0=gantt(h,o),ga=ga0&&ga0.marks.length?ga0:null,hi=!ga0&&hier(o),G=grid(o);
      if(ga)add({op:'gantt',rule:'table',kind:'check',ways:{mark:'원문 표 모양 그대로, 칠한 칸에 기간이나 ● 표시 넣기',text:'기간을 글로 적은 단순한 표로 바꾸기'},way:'mark',title:'색칠한 일정표에 글자 표시 넣기',b:`색으로 기간을 표시한 ${G.R}행 ${G.C}열 표`,rows:ga.rows.map(w=>[w.lab,w.per+(w.sum?' ★':'')]),note:'색칠된 칸을 읽어 기간으로 옮겼습니다. 한 칸을 절반만 칠한 경우 등은 구분하지 못하니 기간을 꼭 대조해 주세요.'+(ga.rows.some(w=>w.sum)?' ★는 원문에 색이 없어 하위 항목의 기간을 합친 값입니다.':'')});
      else if(hi)add({op:'hier',rule:'table',kind:'check',keep:true,title:'여러 단계로 병합한 분류를 한 칸으로',b:`분류 열 ${hi.k}개, 세로 병합`,rows:Array.from({length:Math.min(G.R,40)-1},(_,i)=>[ctext(G.g[i+1][0].tc),hi.path(i+1)]),note:'바꾸면 상위 → 하위 순서로 이어 적습니다. 업무상 필요한 병합은 허용되므로 원문 표 모양을 지키는 것을 기본으로 했습니다.'});
      else{const mg=G.cs.filter(x=>x.rs>1||x.cs>1).length;if(mg>=5&&!cr)add({op:'see',rule:'table',kind:'see',title:'병합이 많은 표',b:`${G.R}행 ${G.C}열, 병합된 칸 ${mg}개: ${cut(G.cs.map(x=>ctext(x.tc)).filter(Boolean).join(', '),70)}`,note:'업무상 필요한 병합은 허용됩니다. 조직도나 배치용 표라면 한글에서 단순한 표로 바꾸는 것을 검토해 주세요.'})}
      const hp=hostP(o),ne=G.cs.filter(x=>ctext(x.tc)).length;
      if(!cr&&!G.cs.some(x=>x.r===0&&RX_CAPL.test(ctext(x.tc)))&&G.R>=2&&G.C>=2&&ne>=4&&!c1(o,'caption')&&!isHeadish(prevText(hp))&&!G.cs.some(x=>/^[➡→⇨▶⬇]$/.test(ctext(x.tc)))&&!ptext(hp).trim()){const g=guessCap(hp);add({op:'addcap',rule:'cap',kind:'input',title:'표 위에 제목 넣기',b:`제목 없는 표: ${cut(G.cs.slice(0,G.C).map(x=>ctext(x.tc)).join(' | '),50)}`,ph:'표 제목',val:g?`< ${g} >`:'',note:g?'가까운 제목에서 가져온 제안입니다. 표 내용에 맞는지 확인하고 고쳐 주세요.':'원문에 없는 글이라 직접 입력해야 들어갑니다. 이 문서의 다른 표 제목과 같은 글꼴·크기로 넣습니다.'})}
    }
    for(const o of all(sec,'pic')){
      if(inHeader(o))continue;const z=c1(o,'sz'),cm=c1(o,'shapeComment'),ct=cm?cm.textContent:'';
      if(num(z,'height')<3600||num(z,'width')<5000||/logo|로고/i.test(ct)||(ct&&!/^\s*그림입니다/.test(ct)))continue;
      const k=o.getAttribute(K);out.push({id:'pic:'+k,k,op:'pic',rule:'pic',kind:'input',img:c1(o,'img')&&c1(o,'img').getAttribute('binaryItemIDRef'),title:'그림 설명 넣기',ph:'예: 가입자 수가 23.1월 6,985만 명에서 26.7월 18,999만 명으로 증가한 막대그래프',val:'',note:'그림 아래에 “(그림 설명) …”으로 들어가고, 그림의 설명 속성에도 저장됩니다.'});
    }
  });
  const fmt=[...groups.values()].filter(g=>g.items.length||g.kind==='auto'&&g.blank.length);
  const ord=['auto','check','input','see'],L=[...fmt,{id:'wrap',rule:'wrap',kind:'auto',title:'자간을 줄여 한 줄로, 단어가 잘리지 않게 맞춤',items:[],blank:[]},{id:'indent',rule:'wrap',kind:'auto',title:'둘째 줄 앞머리를 첫 줄 글자에 맞춤',note:'기호 뒤 글이 시작하는 자리에 다음 줄도 맞췄습니다. 원본에서 일부러 다르게 둔 들여쓰기는 그대로 둡니다.',items:[],blank:[]},{id:'pages',rule:'page',kind:'auto',title:'쪽 나눔을 원본과 맞춤',items:[],blank:[]},...out];
  L.forEach((c,i)=>{c.i=i;c.hide=!!c.items&&!c.items.length;c.st=c.keep?'no':c.kind==='auto'||c.kind==='check'&&c.op!=='gantt'||c.op==='see'?'ok':'wait';c.memo=''});
  return L.sort((a,b)=>ord.indexOf(a.kind)-ord.indexOf(b.kind)||a.i-b.i);
}

/* ───────── 5. 바꾸기 ───────── */
const nk=(set,cid)=>'n'+(set.nk[cid]=(set.nk[cid]||0)+1)+'_'+cid;
function newP(set,like,text,cid,charId,paraId){
  const d=like.ownerDocument,p=mk(d,'p');for(const [k,v] of Object.entries({id:'2147483648',paraPrIDRef:paraId||like.getAttribute('paraPrIDRef'),styleIDRef:'0',pageBreak:'0',columnBreak:'0',merged:'0'}))p.setAttribute(k,v);
  p.setAttribute(K,nk(set,cid));const r=mk(d,'run'),t=mk(d,'t');r.setAttribute('charPrIDRef',charId);t.textContent=text;r.append(t);p.append(r);return p;
}
const lastChar=p=>{const r=ch(p,'run');return (r.find(x=>all(x,'t').some(t=>t.textContent.trim()))||r[0]).getAttribute('charPrIDRef')};
const paraAlign=(set,id,al,flat)=>derive(set,'p',id,'al:'+al+(flat||''),n=>{c1(n,'align').setAttribute('horizontal',al);if(flat){all(n,'lineSpacing').forEach(l=>{if(l.getAttribute('type')==='PERCENT')l.setAttribute('value','160')});for(const m of all(n,'margin'))for(const x of m.children)if(['left','right','intent'].includes(x.localName))x.setAttribute('value','0')}});
const under=(set,id,shape)=>derive(set,'c',id,'ul:'+shape,n=>{const u=ulOf(n);u.setAttribute('type','BOTTOM');u.setAttribute('shape',shape);u.setAttribute('color','#000000');if(isLight(n.getAttribute('textColor')))n.setAttribute('textColor','#000000')});
const capChar=(set,id)=>derive(set,'c',id,'cap',n=>{n.setAttribute('height','1300');for(const x of ['italic','supscript','subscript']){const e=c1(n,x);if(e)e.remove()}setBold(n);n.setAttribute('textColor','#000000');n.setAttribute('shadeColor','none');ulOf(n).setAttribute('type','NONE');const r=c1(n,'fontRef');for(const l of LANGS)r.setAttribute(l,fontId(set.head,LU(l),'맑은 고딕'));setAll(c1(n,'spacing'),'0');setAll(c1(n,'ratio'),'100')});
/* 새로 넣는 표 제목은 이 문서에 이미 있는 표 제목(가장 가까운 것)의 글자 모양을 따른다. 없으면 우본 표준양식(맑은 고딕 13pt 굵게) */
function capLike(set,h){
  const L=set.secs.flatMap(s=>all(s,'p')).filter(p=>!inHeader(p)),at=L.indexOf(h);let best=null;
  L.forEach((p,i)=>{if(p===h||up(p,'tc')||!RX_CAPL.test(ptext(p))||/^n\d+_addcap/.test(p.getAttribute(K)||''))return;let n=p.nextElementSibling;for(let j=0;j<2&&n&&!all(n,'tbl').length&&(!ptext(n).trim()||RX_LEG.test(ptext(n)));j++)n=n.nextElementSibling;if(!n||!all(n,'tbl').length)return;
    const d=Math.abs(i-at);if(!best||d<best.d){const ids=charIds(p),t=ptext(p);best={d,p,id:ids[t.search(/[<＜〈《]\s*/)+t.match(/[<＜〈《]\s*/)[0].length]}}});
  return best;
}
const capText=v=>{v=v.trim();return RX_CAP.test(v)||RX_CAPL.test(v)||/^(표|그림)\s*\d/.test(v)?v:`< ${v} >`};
/* 글자마다 어떤 글자 모양인지 */
const RX_SYM=/[■□●○▲△▼◆◇★☆▶▷]/;
const charIds=p=>ch(p,'run').flatMap(r=>Array(segs({children:[r],__proto__:null}).reduce((a,s)=>a+s.v.length,0)).fill(r.getAttribute('charPrIDRef')));
function putChar(p,a,b,id){splitRun(p,a);splitRun(p,b);let at=0;for(const r of ch(p,'run')){const len=segs({children:[r],__proto__:null}).reduce((s,z)=>s+z.v.length,0);if(len&&at>=a&&at+len<=b)r.setAttribute('charPrIDRef',id);at+=len}}
/* 옮기거나 다시 적은 글이 원래 갖고 있던 색·크기·굵기를 되찾게 한다. pool: 고치기 전 문단들 [{t,ids}], own: 바로 그 문단 */
function recall(p,ranges,pool,own){
  const t=ptext(p),W=/\s/,hit=[];
  for(let [a,b] of ranges){const a0=a,m=/[■□●○▲△▼◆◇★☆▶▷]\s*$/.exec(t.slice(0,a));if(m)a=m.index; // 앞의 색 기호는 뒤따르는 말과 함께 본다
    for(let i=a;i<b;){
    if(W.test(t[i])||i&&!W.test(t[i-1])&&i!==a){i++;continue}let best=null;
    for(const q of pool)for(let j=q.t.indexOf(t[i]);j>=0;j=q.t.indexOf(t[i],j+1)){let n=0;while(i+n<b&&j+n<q.t.length&&t[i+n]===q.t[j+n])n++;while(n&&W.test(t[i+n-1]))n--;const z=t.slice(i,i+n).replace(/\s/g,'').length;
      if(z<(q===own?2:4)&&!(q===own&&i>=a0&&!/[가-힣\w]/.test(t[i])))continue;if(!best||n>best.n||n===best.n&&q===own&&best.q!==own)best={n,j,q}}
    if(best){hit.push([i,best]);i+=best.n}else i++}}
  for(const [i,{n,j,q}] of hit)for(let x=0;x<n;){let y=x+1;while(y<n&&q.ids[j+y]===q.ids[j+x])y++;
    putChar(p,i+x,i+y,q.ids[j+x]);x=y}
}
const mark=(p,cid)=>p.setAttribute('data-c',((p.getAttribute('data-c')||'')+' '+cid).trim());
const plainP=p=>!ptext(p).trim()&&!all(p,'secPr').length&&!all(p,'ctrl').length&&!['tbl','pic','rect','container','equation','ole'].some(n=>all(p,n).length);
const oneCell=(tc,text)=>{const ps=cps(tc);ps.slice(1).forEach(p=>p.remove());const p=ps[0],rs=ch(p,'run');const keep=rs.find(r=>all(r,'t').length)||rs[0];rs.forEach(r=>r!==keep&&r.remove());[...keep.children].forEach(c=>c.remove());const t=mk(tc.ownerDocument,'t');t.textContent=text;keep.append(t);return p};
const setCell=(tc,r,c,w,rs=1)=>{const a=c1(tc,'cellAddr'),s=c1(tc,'cellSpan');a.setAttribute('rowAddr',r);a.setAttribute('colAddr',c);s.setAttribute('rowSpan',rs);s.setAttribute('colSpan',1);if(w)c1(tc,'cellSz').setAttribute('width',Math.round(w))};
const OPS={
  unbox(set,o,c){
    const host=hostP(o),src=boxPs(o).filter(p=>ptext(p).trim());
    if(c.bk==='summary'){let at=host;for(const p of src){at.after(p);mark(p,c.id);at=p}o.remove();if(plainP(host))host.remove();return}
    if(c.bk==='numtitle'){const q=src[src.length-1],n=ptext(q).search(/\S/);if(n>0)editText(q,[{a:0,b:n,ins:''}])}
    const runs=[],d=o.ownerDocument;const main=src[src.length-1],mine=new Set(ch(main,'run'));
    src.forEach((p,i)=>{
      for(const r of ch(p,'run'))if(!all(r,'ctrl').length)runs.push(r);
      if(i<src.length-1){const s=mk(d,'run'),t=mk(d,'t');s.setAttribute('charPrIDRef',lastChar(main));if(c.bk==='numtitle')editText(p,[{a:ptext(p).trimEnd().length,b:ptext(p).length,ins:''}]);t.textContent=c.bk==='meta'?' / ':c.bk==='numtitle'?(/[.]$/.test(ptext(p).trim())?' ':'. '):' ';s.append(t);runs.push(s)}
    });
    if(c.bk!=='meta')for(const r of runs)r.setAttribute('charPrIDRef',under(set,c.bk==='numtitle'&&!mine.has(r)?lastChar(main):r.getAttribute('charPrIDRef'),c.doc?'THICK_SLIM':'SOLID'));
    const own=ptext(host).trim(),pp=c.bk==='meta'?paraAlign(set,main.getAttribute('paraPrIDRef'),'RIGHT',1):c.bk==='numtitle'?paraAlign(set,main.getAttribute('paraPrIDRef'),'LEFT',1):derive(set,'p',main.getAttribute('paraPrIDRef'),'l160',n=>all(n,'lineSpacing').forEach(l=>l.getAttribute('type')==='PERCENT'&&l.setAttribute('value','160')));
    let to=host;if(own){to=newP(set,host,'',c.id,lastChar(main));[...to.children].forEach(x=>x.remove());host.before(to)}
    o.remove();for(const r of runs)to.append(r);to.setAttribute('paraPrIDRef',pp);mark(to,c.id);
  },
  cat(set,o,c){
    const ip=byKey(set,c.to);if(!ip)return;const src=boxPs(o).filter(p=>ptext(p).trim());
    const t0=ptext(ip),a=t0.match(/^\s*[-–]\s*/),b=t0.match(/\s*[-–]\s*$/);editText(ip,[a&&{a:0,b:a[0].length,ins:''},b&&{a:b.index,b:t0.length,ins:''}].filter(Boolean));
    const first=ch(ip,'run').find(r=>all(r,'t').length)||ch(ip,'run')[0],base=lastChar(ip),d=ip.ownerDocument;
    const size=headInfo(set.head).chars.get(base).getAttribute('height');
    const put=(txt,id)=>{const r=mk(d,'run'),t=mk(d,'t');r.setAttribute('charPrIDRef',id);t.textContent=txt;r.append(t);first.before(r)};
    put('(',base);for(const p of src)for(const r of ch(p,'run')){const s=all(r,'t').map(t=>t.textContent).join('');if(s)put(s.replace(/\s*\/\s*/g,'/'),derive(set,'c',r.getAttribute('charPrIDRef'),'h'+size,n=>n.setAttribute('height',size)))}put(') ',base);
    if(all(o,'pic').length){for(const p of src)for(const r of ch(p,'run'))ch(r,'t').forEach(t=>t.remove());const l=cells(o).find(t=>all(t,'pic').length);for(const p of src){const tc=up(p,'tc');if(tc&&l)tc.setAttribute('borderFillIDRef',l.getAttribute('borderFillIDRef'))}}else o.remove();
    mark(ip,c.id);
  },
  caprow(set,t,c){
    const cr=capRow(t);if(!cr)return;const host=hostP(t),p=cps(cr.tc).find(x=>ptext(x).trim());
    const dh=cells(t).map(cinfo).filter(x=>x.c===0&&x.r<cr.n).reduce((a,x)=>a+x.h,0);
    ch(t,'tr').slice(0,cr.n).forEach(r=>r.remove());for(const x of cells(t).map(cinfo))c1(x.tc,'cellAddr').setAttribute('rowAddr',x.r-cr.n);
    for(let i=cr.n-1;i>=0;i--)zDel(t,'Row',i);t.setAttribute('rowCnt',num(t,'rowCnt')-cr.n);const z=c1(t,'sz');z.setAttribute('height',Math.max(500,num(z,'height')-dh));
    placeBefore(set,host,p,c.id);p.setAttribute('paraPrIDRef',paraAlign(set,p.getAttribute('paraPrIDRef'),'CENTER',1));
  },
  gantt(set,t,c){
    const g=gantt(set.head,t);if(!g)return;
    if(c.way!=='text'){ // 표는 그대로 두고 색칠한 빈칸에만 글자를 넣는다
      for(const [x,s] of g.marks){const p=cps(x.tc)[0];if(!p)continue;setText(p,s);p.setAttribute('paraPrIDRef',paraAlign(set,p.getAttribute('paraPrIDRef'),'CENTER'));mark(p,c.id)}return}
    const W=num(c1(t,'sz'),'width')||cells(t).map(cinfo).filter(x=>x.r===0).reduce((a,x)=>a+x.w,0);
    const w=g.rest!=null?[.42,.36,.22]:[.5,.5],hc=g.head.tc.cloneNode(true),body=g.rows.map(r=>r.x.tc.cloneNode(true));
    ch(t,'tr').forEach(r=>r.remove());const rows=[['주요일정','추진 시기',g.rest],...g.rows.map(r=>[r.lab,r.per,r.rest])];
    rows.forEach((v,i)=>{const tr=mk(t.ownerDocument,'tr');w.forEach((f,j)=>{const tc=(i?body[i-1]:hc).cloneNode(true),p=oneCell(tc,v[j]||'');setCell(tc,i,j,W*f);p.setAttribute(K,nk(set,c.id));mark(p,c.id);if(i&&j===1)p.setAttribute('paraPrIDRef',paraAlign(set,p.getAttribute('paraPrIDRef'),'CENTER'));tr.append(tc)});t.append(tr)});
    const zl=c1(t,'cellzoneList');if(zl)zl.remove();t.setAttribute('rowCnt',rows.length);t.setAttribute('colCnt',w.length);mark(t,c.id);
  },
  hier(set,t,c){
    const h=hier(t);if(!h)return;const {g,R,C}=grid(t),k=h.k,trs=ch(t,'tr'),W=c0=>g[0][c0].w;
    const pw=Array.from({length:k-1},(_,i)=>W(i+1)).reduce((a,b)=>a+b,0),plan=[];
    for(let r=0;r<R;r++){const l=[];
      if(g[r][0].r===r)l.push([g[r][0],0]);
      const s=g[r][k-1].tc.cloneNode(true),p=oneCell(s,h.path(r)||ctext(g[r][0].tc));setCell(s,r,1,pw);p.setAttribute(K,nk(set,c.id));mark(p,c.id);if(r)p.setAttribute('paraPrIDRef',paraAlign(set,p.getAttribute('paraPrIDRef'),'LEFT'));l.push([s,1]);
      for(const x of new Set(g[r].slice(k)))if(x.r===r)l.push([x,x.c-k+2]);plan.push(l)}
    trs.forEach((tr,r)=>{[...tr.children].forEach(x=>x.remove());for(const [x,cc] of plan[r]){const tc=x.tc||x;if(x.tc){c1(tc,'cellAddr').setAttribute('colAddr',cc);if(cc===0){c1(tc,'cellSpan').setAttribute('colSpan',1);c1(tc,'cellSz').setAttribute('width',W(0))}}tr.append(tc)}});
    const zl=c1(t,'cellzoneList');if(zl)zl.remove();t.setAttribute('colCnt',C-k+2);mark(t,c.id);
  },
  addcap(set,t,c){if(!c.val.trim())return;const h=hostP(t),q=capLike(set,h),v=capText(c.val);
    const p=q?newP(set,h,v,c.id,q.id,paraAlign(set,q.p.getAttribute('paraPrIDRef'),'CENTER')):newP(set,h,v,c.id,capChar(set,lastChar(h)),paraAlign(set,h.getAttribute('paraPrIDRef'),'CENTER',1));placeBefore(set,h,p,c.id)},
  pic(set,o,c){if(!c.val.trim())return;const h=hostP(o);let cm=c1(o,'shapeComment');if(!cm){cm=mk(o.ownerDocument,'shapeComment');const a=c1(o,'outMargin')||o.lastElementChild;a.after(cm)}cm.textContent=c.val.trim();const p=newP(set,h,'(그림 설명) '+c.val.trim(),c.id,capChar(set,lastChar(h)));h.after(p);mark(p,c.id)},
};
// 사용자가 직접 고친 내용
function diffOps(a,b){let i=0;while(i<a.length&&i<b.length&&a[i]===b[i])i++;let j=0;while(j<a.length-i&&j<b.length-i&&a[a.length-1-j]===b[b.length-1-j])j++;return i===a.length&&i===b.length?[]:[{a:i,b:a.length-j,ins:b.slice(i,b.length-j)}]}
// 여러 군데를 고쳐도 사이에 있는 글의 굵기나 색이 남도록, 낱말 단위로 견줘 달라진 곳만 바꾼다
function wordOps(a,b){const A=a.match(/\s+|[^\s]+/g)||[],B=b.match(/\s+|[^\s]+/g)||[],n=A.length,m=B.length;if(!n||!m||n*m>4e6)return diffOps(a,b);
  const D=Array.from({length:n+1},()=>new Uint16Array(m+1));for(let i=n-1;i>=0;i--)for(let j=m-1;j>=0;j--)D[i][j]=A[i]===B[j]?D[i+1][j+1]+1:Math.max(D[i+1][j],D[i][j+1]);
  const o=[];let i=0,j=0,p=0,c=null;const end=()=>{if(c){for(const x of diffOps(c.x,c.y))o.push({a:c.p+x.a,b:c.p+x.b,ins:x.ins});c=null}};
  while(i<n||j<m){if(i<n&&j<m&&A[i]===B[j]&&(A[i].trim()||!c||D[i+1][j+1]>1)){end();p+=A[i].length;i++;j++;continue}c=c||{p,x:'',y:''};if(j>=m||i<n&&D[i+1][j]>=D[i][j+1]){c.x+=A[i];p+=A[i].length;i++}else c.y+=B[j++]}
  end();return o}
// 새로 들어간 글의 자리 [시작, 끝]들을 돌려준다
function setText(p,v){const t=ptext(p);if(t===v)return [];let O=wordOps(t,v);if(applyOps(t,O)!==v)O=diffOps(t,v);let d=0;const ids=charIds(p);
  // 새 글의 모양: 지운 글에서 가장 많이 쓴 모양. 색 기호 바로 뒤에 끼운 글은 기호 색을 따라가지 않는다
  const pick=o=>{if(o.a<o.b){const m=new Map();for(let i=o.a;i<o.b;i++)if(t[i].trim())m.set(ids[i],(m.get(ids[i])||0)+(RX_SYM.test(t[i])?.1:1));return [...m].sort((x,y)=>y[1]-x[1]).map(x=>x[0])[0]}return RX_SYM.test(t[o.a-1]||'')?ids[o.a]:null};
  const R=[...O].sort((x,y)=>x.a-y.a).map(o=>{const a=o.a+d;d+=o.ins.length-(o.b-o.a);return [a,a+o.ins.length,pick(o)]}).filter(x=>x[1]>x[0]);for(const o of O.reverse())setOp(p,o);for(const [a,b,id] of R)if(id)putChar(p,a,b,id);return R}
function setOp(p,o){
  if(o.a<o.b)return editText(p,[o]);
  const d=p.ownerDocument,S=segs(p),s=S.find(s=>s.t==='x'&&o.a>s.s&&o.a<=s.s+s.v.length)||S.find(s=>s.t==='x'&&o.a>=s.s&&o.a<=s.s+s.v.length); // 끼워 넣기
  if(s){s.n.data=s.v.slice(0,o.a-s.s)+o.ins+s.v.slice(o.a-s.s);return}
  const el=mk(d,'t');el.textContent=o.ins;const q=S.find(s=>s.s>=o.a);if(q&&q.t==='c'){q.n.before(el);return}
  if(q&&q.t==='e'){q.n.before(d.createTextNode(o.ins));return}
  const rs=ch(p,'run');rs[rs.length-1].append(el);
}
function styleP(set,p,f){
  if(f.align)p.setAttribute('paraPrIDRef',derive(set,'p',p.getAttribute('paraPrIDRef'),'al:'+f.align,n=>c1(n,'align').setAttribute('horizontal',f.align)));
  if(f.bold||f.ul||f.size)eachChar(p,id=>derive(set,'c',id,`ed:${f.bold}|${f.ul}|${f.size}`,n=>{
    if(f.size)n.setAttribute('height',Math.round(f.size*100));
    if(f.ul){const u=ulOf(n);u.setAttribute('type',f.ul==='on'?'BOTTOM':'NONE');if(f.ul==='on')u.setAttribute('shape','SOLID')}
    if(f.bold){const b=c1(n,'bold');if(f.bold==='off')b&&b.remove();else setBold(n)}}));
}
OPS.edit=(set,p,c)=>{
  if(c.del){const own=[...all(p,'tbl'),...all(p,'pic'),...all(p,'rect'),...all(p,'secPr'),...all(p,'ctrl')].length,sib=p.parentElement;if(own||ch(sib,'p').length<2){setText(p,'')}else p.remove();return}
  const R=setText(p,c.val);if(set.pool)recall(p,R,set.pool,set.pool.find(q=>q.k===c.k));styleP(set,p,c.f||{});mark(p,c.id)};
OPS.insp=(set,p,c)=>{const n=newP(set,p,c.val,c.id,lastChar(p));let r=c,k=c.k;for(let m;(m=/^n1_(insp\d+)$/.exec(k))&&(r=list.find(x=>x.id===m[1]));)k=r.k;if(set.pool)recall(n,[[0,c.val.length]],set.pool,set.pool.find(q=>q.k===k));styleP(set,n,c.f||{});p.after(n);mark(n,c.id)};
function placeBefore(set,host,p,cid){ // 구역 설정이 든 첫 문단 앞에는 넣을 수 없어 글자를 그 문단으로 옮긴다
  mark(p,cid);if(!all(host,'secPr').length){host.before(p);return}
  const q=newP(set,host,'',cid,lastChar(host));[...q.children].forEach(x=>x.remove());
  for(const r of ch(host,'run'))if(all(r,'tbl').length||all(r,'pic').length)q.append(r);
  host.after(q);for(const r of ch(p,'run'))host.append(r);host.setAttribute('paraPrIDRef',p.getAttribute('paraPrIDRef'));p.remove();mark(host,cid);
}
function build(doc,list,use,plan){
  const set=cloneSet(doc),on=list.filter(use);const idx=new Map();for(const s of set.secs)for(const p of all(s,'p'))idx.set(p.getAttribute(K),p);
  const it=c=>[...c.items.filter(x=>!x.off),...c.blank].map(x=>idx.get(x.k)).filter(Boolean);
  for(const c of on){ // 서식
    if(c.face){for(const p of it(c))eachChar(p,id=>fixFont(set,id,c.face));if(!c.items.some(x=>x.off))for(const s of all(set.head,'style'))s.setAttribute('charPrIDRef',fixFont(set,s.getAttribute('charPrIDRef'),c.face))}
    else if(c.id==='sp')for(const p of it(c))eachChar(p,id=>c1(headInfo(set.head).chars.get(id)||p,'spacing')&&LANGS.some(l=>+c1(headInfo(set.head).chars.get(id),'spacing').getAttribute(l))?derive(set,'c',id,'sp0',n=>setAll(c1(n,'spacing'),'0')):id);
    else if(c.id==='ratio')for(const p of it(c))eachChar(p,id=>{const e=headInfo(set.head).chars.get(id);return e&&LANGS.some(l=>+c1(e,'ratio').getAttribute(l)!==100)?derive(set,'c',id,'ra100',n=>setAll(c1(n,'ratio'),'100')):id});
    else if(c.id==='line')for(const p of it(c))p.setAttribute('paraPrIDRef',derive(set,'p',p.getAttribute('paraPrIDRef'),'l160',n=>all(n,'lineSpacing').forEach(l=>l.setAttribute('value','160'))));
  }
  const fx=on.find(c=>c.id==='fontx');if(fx)for(const p of it(fx))eachChar(p,id=>{for(const f of new Set(Object.values(faces(set.head,id))))if(f&&!OKF.includes(f)&&faces(set.head,id).hangul!==f)id=fixFont(set,id,f);return id});
  for(const c of on)if(c.text)for(const p of it(c)){const o=TEXTRULE[c.text](p);if(o.length){editText(p,o);mark(p,c.id)}}
  for(const op of ['cat','unbox','gantt','hier','caprow','addcap','pic'])for(const c of on)if(c.op===op){const o=byKey(set,c.k);if(o)OPS[op](set,o,c)}
  set.pool=[...new Set(on.filter(c=>c.op==='edit'||c.op==='insp').map(c=>c.k))].map(k=>{const p=byKey(set,k);return p&&{k,t:ptext(p),ids:charIds(p)}}).filter(Boolean);
  for(const c of on)if(['edit','insp','tblop'].includes(c.op)){const p=byKey(set,c.k);c.lost=!p;if(p)OPS[c.op](set,p,c)}
  if(plan===undefined)plan=typeof fitPlan==='undefined'?null:fitPlan;if(plan)applyFit(set,on,plan);
  return set;
}

/* ───────── 6. 검증 ───────── */
const norm=s=>s.replace(/^\s*[-–]\s*|\s*[-–]\s*$/g,'').replace(RX_PUA,'').replace(/[‘'`´′‛]/g,'’').normalize('NFKC').replace(/[\s·•()]/g,'');
const secText=set=>set.secs.flatMap(s=>all(s,'p')).map(p=>({k:p.getAttribute(K),t:ptext(p),p}));
const facts=s=>(s.normalize('NFKC').match(/\d[\d,.:/~]*\d\s*[%억조만천원명건개년월일점배]*|\d\s*[%억조만천원명건개년월일점배]*|[A-Za-z]{2,}|[\u4e00-\u9fff]+/g)||[]).map(x=>x.replace(/\s/g,''));
function verify(doc,set,list,use){
  const A=secText(doc).filter(x=>x.t.trim()),B=secText(set).filter(x=>x.t.trim()),bk=new Map(B.map(x=>[x.k,x.t])),bs=new Set(B.map(x=>norm(x.t))),joined=B.map(x=>norm(x.t)).join('\n');
  const r={total:A.length,same:0,moved:0,gone:[],added:[]};
  for(const a of A){const n=norm(a.t);if(bk.has(a.k)&&norm(bk.get(a.k))===n||!n)r.same++;else if(bs.has(n)||joined.includes(n))r.moved++;
    else{const o=[];for(let q=a.p;q;q=q.parentElement)if(q.getAttribute(K))o.push(q.getAttribute(K));r.gone.push({t:a.t,c:list.find(c=>use(c)&&o.includes(c.k))})}}
  const src=A.map(x=>norm(x.t)).join('\n');
  for(const b of B)if(!src.includes(norm(b.t))&&/^n/.test(b.k)){const id=b.k.slice(b.k.indexOf('_')+1);r.added.push({t:b.t,c:list.find(c=>c.id===id)})}
  else if(!src.includes(norm(b.t))&&!/^n/.test(b.k)){const id=(b.p.getAttribute('data-c')||'').split(' ').pop();const c=list.find(x=>x.id===id);if(!(c&&(c.op==='cat'||c.op==='unbox')))r.added.push({t:b.t,c})}
  const cnt=l=>l.flatMap(x=>facts(x.t)).reduce((m,x)=>m.set(x,(m.get(x)||0)+1),new Map()),fa=cnt(A),fb=cnt(B);r.facts=[...fa.values()].reduce((a,b)=>a+b,0);
  r.fdiff=[...new Set([...fa.keys(),...fb.keys()])].filter(k=>(fa.get(k)||0)!==(fb.get(k)||0)).map(k=>[k,fa.get(k)||0,fb.get(k)||0]);
  return r;
}
/* 화면에서만 쓰는 보정. rhwp는 줄 배치 기록이 없으면 표·그림이 든 줄과 빈 줄의 세로 위치를 한글과 조금 다르게 놓는다.
   손대지 않은 그런 줄은 한글이 저장해 둔 기록을 남겨 화면과 쪽 계산이 한글에 가깝게 한다. 저장하는 파일에는 남기지 않는다 */
function keepSegs(doc,s,seg){
  if(!doc.byK){doc.byK=new Map();for(const x of doc.secs)for(const e of all(x,'p'))doc.byK.set(e.getAttribute(K),e)}
  const L=new Set();for(const e of all(s,'linesegarray')){const p=e.parentNode,o=doc.byK.get(p.getAttribute(K));if(!o||p.getAttribute('data-c')||ptext(p).trim()||ptext(o).trim()||o.getAttribute('paraPrIDRef')!==p.getAttribute('paraPrIDRef')||p.getAttribute('pageBreak')!==o.getAttribute('pageBreak'))continue;
    const T=x=>all(x,'tbl').filter(t=>hostP(t)===x),t=T(p),u=T(o),host=t.length||all(p,'pic').length;if(t.length!==u.length||t.some((x,i)=>num(x,'rowCnt')!==num(u[i],'rowCnt')))continue;if(host||seg==='empty')L.add(e)}
  return L;
}
async function pack(doc,set0,seg){ // 바뀐 XML만 다시 쓰고 나머지 파일은 원본 바이트 그대로 둔다
  const te=new TextEncoder(),rep={},secs=set0.secs.map(s=>s.cloneNode(true));
  for(const s of secs){const kp=seg?keepSegs(doc,s,seg):null;for(const e of all(s,'linesegarray'))if(!kp||!kp.has(e))e.remove();for(const e of s.querySelectorAll(`[${K}],[data-c]`)){e.removeAttribute(K);e.removeAttribute('data-c')}}
  rep['Contents/header.xml']=te.encode(serXml(set0.head));doc.names.forEach((n,i)=>rep[n]=te.encode(serXml(secs[i])));
  const plain=secs.flatMap(s=>all(s,'p')).map(ptext).filter(s=>s.trim()).join('\r\n');rep['Preview/PrvText.txt']=te.encode(plain.slice(0,1000));
  return {blob:await writeZip(doc.entries.map(e=>rep[e.name]?{name:e.name,data:rep[e.name]}:e)),plain};
}
async function recheck(p){const b=await openDoc(await p.blob.arrayBuffer());Object.values(b.imgs).forEach(u=>URL.revokeObjectURL(u));return b.secs.flatMap(s=>all(s,'p')).map(ptext).filter(s=>s.trim()).join('\r\n')===p.plain}
