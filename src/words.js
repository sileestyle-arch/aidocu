'use strict';
/* 날짜·표기 점검: 규칙으로 분명히 가릴 수 있는 것만 찾아 표시한다. 저절로 고치지 않는다.
   표기 규칙과 외래어·틀리기 쉬운 말 목록은 kordoc 4.26.34(MIT, Copyright (c) 2026 chrisryugj)의
   공문서 표기 점검에서 골라 옮겼다. */
const pairs=s=>s.trim().split(/\s*,\s*/).map(x=>x.split('>'));
const W_LOAN=pairs('컨텐츠>콘텐츠,어플리케이션>애플리케이션,메세지>메시지,리더쉽>리더십,워크샵>워크숍,스케쥴>스케줄,악세사리>액세서리,네비게이션>내비게이션,타겟>타깃,비지니스>비즈니스,프리젠테이션>프레젠테이션,라이센스>라이선스,캐비넷>캐비닛,렌트카>렌터카,플랭카드>플래카드,플랜카드>플래카드,컨셉>콘셉트,심볼>심벌,카달로그>카탈로그,팜플렛>팸플릿,팜플릿>팸플릿,리모콘>리모컨,에어콘>에어컨,알콜>알코올,발란스>밸런스,매니아>마니아,판넬>패널,로보트>로봇,케잌>케이크,써비스>서비스,센타>센터,데이타>데이터,비젼>비전,디지탈>디지털,심포지움>심포지엄,페스티발>페스티벌,레크레이션>레크리에이션,메카니즘>메커니즘,매커니즘>메커니즘,엘레베이터>엘리베이터,블럭>블록,멤버쉽>멤버십,마켓팅>마케팅,레포트>리포트,스티로폴>스티로폼,악세서리>액세서리,디렉토리>디렉터리,로얄티>로열티');
const W_SPELL=pairs('몇일>며칠,몇일간>며칠간,갯수>개수,역활>역할,오랫만에>오랜만에,웬지>왠지,일일히>일일이,깨끗히>깨끗이,틈틈히>틈틈이,곰곰히>곰곰이,됬습니다>됐습니다,됬다>됐다,됬음>됐음,되요>돼요,할께요>할게요,인삿말>인사말,짜집기>짜깁기,비로서>비로소,일찌기>일찍이,더우기>더욱이,안성마춤>안성맞춤,통채>통째,휴계실>휴게실,뇌졸증>뇌졸중,절대절명>절체절명,익숙치>익숙지,넉넉치>넉넉지,생각컨대>생각건대,윗층>위층,윗쪽>위쪽,있읍니다>있습니다,없읍니다>없습니다');
const JOSA='으로의|으로|에서는|에서|에게|까지|부터|이나|과의|와의|이라는|라는|이라고|보다|처럼|만의|에는|에도|의|은|는|이|가|을|를|에|로|과|와|도|만';
const whole2=l=>new RegExp(`(?<![가-힣A-Za-z0-9])(?:${l.map(x=>x[0]).sort((a,b)=>b.length-a.length).join('|')})(?=(?:${JOSA})?(?![가-힣A-Za-z0-9]))`,'g');
const anyOf=l=>new RegExp(l.map(x=>x[0]).sort((a,b)=>b.length-a.length).join('|'),'g'),rep=l=>m=>(l.find(x=>x[0]===m[0])||[])[1];
const WD='일월화수목금토';
const dayFix=(y,mo,d,w)=>{y=+y;if(!+mo||!+d)return null;if(y<100)y+=2000;const t=new Date(y,mo-1,d);if(t.getMonth()!==mo-1||t.getDate()!==+d)return {msg:`${y}년에는 ${+mo}월 ${+d}일이 없습니다`};const r=WD[t.getDay()];return r===w?null:{fix:r,msg:`${y}. ${+mo}. ${+d}.은 ${r}요일입니다`}};
const WRULES=[ // t: 갈래, m: 설명, re, fix: 바꿀 말(없으면 표시만), chk: null이면 넘어감
  {t:'맞춤법',m:'틀리기 쉬운 말',re:whole2(W_SPELL),fix:rep(W_SPELL)},
  {t:'외래어',m:'외래어 표기법과 다름',re:anyOf(W_LOAN),fix:rep(W_LOAN)},
  {t:'날짜',m:'날짜는 하이픈(-) 대신 온점으로 적음',re:/(?<![\/=&?#%.\w-])((?:19|20)\d{2})-(\d{1,2})-(\d{1,2})(?![\/\w-])/g,fix:m=>`${m[1]}. ${+m[2]}. ${+m[3]}.`},
  {t:'시간',m:'시간은 24시각제로 적음',re:/(오전|오후)\s*(\d{1,2})\s*(?:시(?!간)\s*(?:(\d{1,2})\s*분)?|:(\d{2}))/g,fix:m=>`${String(+m[2]%12+(m[1]==='오후'?12:0)).padStart(2,'0')}:${String(m[3]||m[4]||0).padStart(2,'0')}`},
  {t:'시간',m:'시와 분 사이의 쌍점은 붙여 씀',re:/(?<!\d)(\d{1,2})(?:\s+:\s*|:\s+)(\d{2})(?!\d)/g,fix:m=>`${m[1]}:${m[2]}`},
  {t:'금액',m:'‘천원’으로 줄이지 않고 숫자로 적음',re:/(?<![\d,])(\d+)\s*천\s*원/g,fix:m=>`${(+m[1]*1000).toLocaleString('en-US')}원`,line:s=>!/[×✕]|\s=\s/.test(s)},
  {t:'표기',m:'‘붙임’ 뒤에는 쌍점을 쓰지 않음',re:/붙\s*임\s*:/g,fix:()=>'붙임 '},
  {t:'표기',m:'낱말 첫머리의 ‘년’은 ‘연’으로 적음',re:/(?<![가-힣A-Za-z\d)])(?<!\d[ \t]{1,3})(?<!(?:몇|여|수)[ \t]{1,3})년(도별|도|간|말|초|차|내)(?![가-힣]{2})/g,chk:(m,t)=>t.trim()===m[0]||/(?:^|\s{2})$/.test(t.slice(0,m.index))&&m.index?null:{fix:'연'+m[1]}},
];
/* 날짜와 요일: 연도가 적힌 날짜는 그 해로 본다. 연도 없이 적은 날짜는 문서에 나온 어느 연도와도 맞지 않을 때만 표시하고,
   문서에 연도가 없으면 올해와 앞뒤 해를 본다. 맞는 날짜를 틀렸다고 하지 않는 쪽을 택했다 */
const RX_YEAR=/((?:19|20)\d{2})\s*년|(?<![\d.])((?:19|20)\d{2})\.\s*\d|['’‘]\s?(\d{2})\s*[.년]/g,yearOf=m=>+(m[1]||m[2]||2000+ +m[3]);
const RX_DATE=/(?<![\d.])(?:(?:((?:19|20)\d{2})|['’‘`]?\s?(\d{2}))\s*[.년\/-]\s*)?(\d{1,2})\s*[.월\/-]\s*(\d{1,2})\s*[.일]?\s*\(\s*([일월화수목금토])(?:요일)?\s*\)/g;
function dateScan(t,ctx,add){
  const L=[...t.matchAll(RX_YEAR)].map(m=>[m.index,yearOf(m)]),now=new Date().getFullYear(),yearAt=i=>{let y=ctx.y||now;for(const [p,v] of L)if(p<=i)y=v;return y};
  const one=(y,mo,d,w,a,b)=>{
    const s=t.slice(a,b),at=s.lastIndexOf(w+(/요일\s*\)$/.test(s)?'요일':'')),base=y||yearAt(a),r=dayFix(base,mo,d,w);
    if(!r||!y&&(ctx.years.size?[...ctx.years]:[now-1,now,now+1]).some(v=>!dayFix(v,mo,d,w)))return;
    add(a,b,{t:'날짜',m:r.msg,fix:r.fix?s.slice(0,at)+r.fix+s.slice(at+1):undefined,day:r.fix})};
  for(const m of t.matchAll(RX_DATE)){const mo=+m[3],d=+m[4],y=m[1]?+m[1]:m[2]?2000+ +m[2]:0;if(!y&&(mo<1||mo>12||d<1||d>31))continue;const b=m.index+m[0].length;one(y,mo,d,m[5],m.index,b);
    const q=/^(\s*[~∼～–-]\s*)(\d{1,2})\s*[.일]?\s*\(\s*([일월화수목금토])(?:요일)?\s*\)/.exec(t.slice(b));if(q)one(y,mo,+q[2],q[3],b+q[1].length,b+q[0].length)}
  if(L.length)ctx.y=L.at(-1)[1];
}
/* 바뀐 문서의 모든 문단을 점검한다 → [{k,a,b,w,t,m,fix}] */
function checkWords(set,skip){
  const out=[],ctx={y:0,years:new Set(set.secs.flatMap(s=>all(s,'p').flatMap(p=>[...ptext(p).matchAll(RX_YEAR)].map(yearOf))))};
  for(const s of set.secs)for(const p of all(s,'p')){if([...p.children].every(r=>!c1(r,'t')))continue;const t=ptext(p);if(t.trim().length<2)continue;const k=p.getAttribute(K),mine=[];
    const add=(a,b,x)=>{const w=t.slice(a,b);if(skip.has(k+'|'+w)||mine.some(y=>a<y.b&&b>y.a))return;mine.push({k,a,b,w,...x})};
    dateScan(t,ctx,add);for(const o of yearQuote(t)){const z=/^.\s?\d{2}/.exec(t.slice(o.a))[0];add(o.a,o.a+z.length,{t:'표기',m:'연도 앞에는 닫는 따옴표(’)를 씀',fix:'’'+z.slice(1)})}
    for(const r of WRULES){if(r.line&&!r.line(t))continue;for(const m of t.matchAll(r.re)){let x={t:r.t,m:r.m,fix:r.fix&&r.fix(m)};if(r.chk){const c=r.chk(m,t);if(!c)continue;x={t:r.t,m:c.msg||r.m,fix:c.fix}}add(m.index,m.index+m[0].length,x)}}
    out.push(...mine.sort((x,y)=>x.a-y.a));
  }
  return out;
}
