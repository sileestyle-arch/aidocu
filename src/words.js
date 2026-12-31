'use strict';
/* 문구 점검: 고치지 않고 의심되는 곳만 표시한다.
   표기 규칙과 외래어·쉬운 말·틀리기 쉬운 말 목록은 kordoc 4.26.34(MIT, Copyright (c) 2026 chrisryugj)의
   공문서 표기 점검에서 보고서에 맞는 것을 골라 옮겼다. 단어 점검은 hunspell(MPL 1.1)과 별도 사전 파일을 쓴다. */
const pairs=s=>s.trim().split(/\s*,\s*/).map(x=>x.split('>'));
const W_LOAN=pairs('컨텐츠>콘텐츠,어플리케이션>애플리케이션,메세지>메시지,리더쉽>리더십,워크샵>워크숍,스케쥴>스케줄,악세사리>액세서리,네비게이션>내비게이션,타겟>타깃,비지니스>비즈니스,프리젠테이션>프레젠테이션,라이센스>라이선스,캐비넷>캐비닛,렌트카>렌터카,플랭카드>플래카드,플랜카드>플래카드,컨셉>콘셉트,심볼>심벌,카달로그>카탈로그,팜플렛>팸플릿,팜플릿>팸플릿,리모콘>리모컨,에어콘>에어컨,알콜>알코올,발란스>밸런스,매니아>마니아,판넬>패널,로보트>로봇,케잌>케이크,써비스>서비스,센타>센터,데이타>데이터,비젼>비전,디지탈>디지털,심포지움>심포지엄,페스티발>페스티벌,레크레이션>레크리에이션,메카니즘>메커니즘,매커니즘>메커니즘,엘레베이터>엘리베이터,블럭>블록,멤버쉽>멤버십,마켓팅>마케팅,레포트>리포트,스티로폴>스티로폼,악세서리>액세서리,디렉토리>디렉터리,로얄티>로열티');
const W_PLAIN=pairs('금번>이번,금일>오늘,명일>내일,작일>어제,익일>다음 날,금년>올해,명년>내년,익월>다음 달,익년>다음 해,하절기>여름철,동절기>겨울철,내방>방문,송부>보냄,제반>여러,금회>이번,금월>이달,금명간>오늘내일 사이,금후>앞으로,차후>앞으로,차년도>다음 연도,작금>요즈음,징구>거두기,상신>올림,요망>바람,회람>돌려 보기,시말서>경위서,연인원>총인원,수범>모범,시건>잠금,소정의>정해진,차제에>이번 기회에,여타>그 밖의');
const W_FAIR=pairs('장애자>장애인,장애우>장애인,정신박약>지적장애,정상인>비장애인,편부모>한부모,결손가정>한부모가정,미망인>고인의 배우자,학부형>학부모,불우이웃>어려운 이웃,잡상인>이동상인,파출부>가사도우미,청소부>환경미화원,간호원>간호사,운전수>운전기사');
const W_SPELL=pairs('몇일>며칠,몇일간>며칠간,갯수>개수,역활>역할,오랫만에>오랜만에,웬지>왠지,일일히>일일이,깨끗히>깨끗이,틈틈히>틈틈이,곰곰히>곰곰이,됬습니다>됐습니다,됬다>됐다,됬음>됐음,되요>돼요,할께요>할게요,인삿말>인사말,짜집기>짜깁기,비로서>비로소,일찌기>일찍이,더우기>더욱이,안성마춤>안성맞춤,통채>통째,휴계실>휴게실,뇌졸증>뇌졸중,절대절명>절체절명,익숙치>익숙지,넉넉치>넉넉지,생각컨대>생각건대,윗층>위층,윗쪽>위쪽,있읍니다>있습니다,없읍니다>없습니다');
const JOSA='으로의|으로|에서는|에서|에게|까지|부터|이나|과의|와의|이라는|라는|이라고|보다|처럼|만의|에는|에도|의|은|는|이|가|을|를|에|로|과|와|도|만';
const whole2=l=>new RegExp(`(?<![가-힣A-Za-z0-9])(?:${l.map(x=>x[0]).sort((a,b)=>b.length-a.length).join('|')})(?=(?:${JOSA})?(?![가-힣A-Za-z0-9]))`,'g');
const anyOf=l=>new RegExp(l.map(x=>x[0]).sort((a,b)=>b.length-a.length).join('|'),'g'),rep=l=>m=>(l.find(x=>x[0]===m[0])||[])[1];
const WD='일월화수목금토';
const dayFix=(y,mo,d,w)=>{y=+y;if(!+mo||!+d)return null;if(y<100)y+=2000;const t=new Date(y,mo-1,d);if(t.getMonth()!==mo-1||t.getDate()!==+d)return {msg:`${y}년에는 ${+mo}월 ${+d}일이 없습니다`};const r=WD[t.getDay()];return r===w?null:{fix:r,msg:`${y}. ${+mo}. ${+d}.은 ${r}요일입니다`}};
const WRULES=[ // t: 갈래, m: 설명, re, fix: 바꿀 말(없으면 표시만), chk: null이면 넘어감
  {t:'맞춤법',m:'틀리기 쉬운 말',re:whole2(W_SPELL),fix:rep(W_SPELL)},
  {t:'외래어',m:'외래어 표기법과 다름',re:anyOf(W_LOAN),fix:rep(W_LOAN)},
  {t:'날짜',m:'날짜와 요일이 맞지 않음',re:/(?:(?<!\d)(\d{4})|['’‘](\d{2}))\s*[.년]\s*(\d{1,2})\s*[.월]\s*(\d{1,2})\s*[.일]?\s*\(([월화수목금토일])\)/g,chk:m=>dayFix(m[1]||m[2],m[3],m[4],m[5])&&{msg:dayFix(m[1]||m[2],m[3],m[4],m[5]).msg,...(dayFix(m[1]||m[2],m[3],m[4],m[5]).fix?{fix:m[0].slice(0,-2)+dayFix(m[1]||m[2],m[3],m[4],m[5]).fix+')'}:{})}},
  {t:'날짜',m:'날짜는 하이픈(-) 대신 온점으로 적음',re:/(?<![\/=&?#%.\w-])((?:19|20)\d{2})-(\d{1,2})-(\d{1,2})(?![\/\w-])/g,fix:m=>`${m[1]}. ${+m[2]}. ${+m[3]}.`},
  {t:'시간',m:'시간은 24시각제로 적음',re:/(오전|오후)\s*(\d{1,2})\s*(?:시(?!간)\s*(?:(\d{1,2})\s*분)?|:(\d{2}))/g,fix:m=>`${String(+m[2]%12+(m[1]==='오후'?12:0)).padStart(2,'0')}:${String(m[3]||m[4]||0).padStart(2,'0')}`},
  {t:'시간',m:'시와 분 사이의 쌍점은 붙여 씀',re:/(?<!\d)(\d{1,2})(?:\s+:\s*|:\s+)(\d{2})(?!\d)/g,fix:m=>`${m[1]}:${m[2]}`},
  {t:'금액',m:'‘천원’으로 줄이지 않고 숫자로 적음',re:/(?<![\d,])(\d+)\s*천\s*원/g,fix:m=>`${(+m[1]*1000).toLocaleString('en-US')}원`,line:s=>!/[×✕]|\s=\s/.test(s)},
  {t:'표기',m:'물결표(~)와 ‘까지’를 함께 쓰지 않음',re:/[∼~～][^\n~∼～]{0,20}?까지/g},
  {t:'표기',m:'‘붙임’ 뒤에는 쌍점을 쓰지 않음',re:/붙\s*임\s*:/g,fix:()=>'붙임 '},
  {t:'표기',m:'한글을 먼저 쓰고 괄호 안에 외국어를 적음',re:/(?<![A-Za-z(])([A-Z]{2,6})\s*\(([가-힣][가-힣\s·]{1,20})\)/g,fix:m=>`${m[2]}(${m[1]})`},
  {t:'표기',m:'낱말 첫머리의 ‘년’은 ‘연’으로 적음',re:/(?<![가-힣A-Za-z\d)])(?<!\d[ \t]{1,3})(?<!(?:몇|여|수)[ \t]{1,3})년(도별|도|간|말|초|차|내)(?![가-힣]{2})/g,chk:(m,t)=>t.trim()===m[0]||/(?:^|\s{2})$/.test(t.slice(0,m.index))&&m.index?null:{fix:'연'+m[1]}},
  {t:'쉬운 말',m:'쉬운 말로 바꿔 쓰기 권장(틀린 말은 아님)',re:whole2(W_PLAIN),fix:rep(W_PLAIN)},
  {t:'쉬운 말',m:'차별로 읽힐 수 있는 말',re:whole2(W_FAIR),fix:rep(W_FAIR)},
];
/* 사전에 없지만 보고서에서 흔한 말 */
const W_KNOWN=new Set('함초롬바탕 함초롬돋움 휴먼명조 중고딕 한양중고딕 아래아한글 과기정통부 행안부 재경부 기재부 국조실 우본 우리부 경총 온나라 줄간격 장평 개조식 생성형 온편집 부처간 전부처 주무관 사무관 서기관 담당관 과장 국장 본부장 당연직 소요예산 붙임 별첨 챗봇 클라우드 빅데이터 플랫폼 키오스크 업무망 표준안 요구안 자문단 추진단 전담반 협의체 우체국 집배원 취합 불명확성 우편물 우체국예금 우체국보험 일별 월별 연별 주별 건별 언더라이팅 스마트워크 킥오프 벤치마킹 로드맵 엑셀 일마감 월마감 기준가 듀레이션 익스포저 리스크 컴플라이언스 대시보드 거버넌스 인프라 솔루션 컨설팅 포털 웹사이트 홈페이지 메타데이터 오픈소스 파일럿 태스크포스 워킹그룹 핀테크 인슈어테크 리밸런싱 포트폴리오 벤치마크'.split(' '));
const W_PRE='재전각신구총본타부비준미초저고',W_SUF=/(성|화|적|부|형|직|안|위|단|률|율|별|용|간|식|권|장|관|청|처|국|과|팀|실|원|법|령|제|비|료|금|액|건|수|량|점|표|망|권역|셀|측|님|들|시|상|하|내|외|당|급|차|분|기|력|자|인|사|소|업|품|물|지|록|서|문)$/;

/* hunspell */
const speller={state:'none',cache:new Map(),ver:''};
async function loadSpeller(dict){
  if(speller.state==='ok'||speller.state==='load')return;speller.state='load';
  try{
    const un=async s=>new Uint8Array(await pipe(Uint8Array.from(atob(s),c=>c.charCodeAt(0)),new DecompressionStream('gzip')));
    const M=await HUNSPELL({wasmBinary:await un($('#hwasm').textContent.trim())});M.FS.writeFile('ko.aff',await un(dict.aff));M.FS.writeFile('ko.dic',await un(dict.dic));
    const str=s=>{const b=new TextEncoder().encode(s+'\0'),p=M._malloc(b.length);M.HEAPU8.set(b,p);return p},a=str('ko.aff'),d=str('ko.dic'),h=M._Hunspell_create(a,d);M._free(a);M._free(d);M.FS.unlink('ko.aff');M.FS.unlink('ko.dic');if(!h)throw Error('사전을 열지 못했습니다.');
    speller.test=w=>{if(!speller.cache.has(w)){const p=str(w);speller.cache.set(w,!!M._Hunspell_spell(h,p));M._free(p)}return speller.cache.get(w)};
    speller.suggest=w=>{const p=str(w),q=M._malloc(4),n=M._Hunspell_suggest(h,q,p),o=[];const u32=i=>new DataView(M.HEAPU8.buffer).getUint32(i,true),l=u32(q);for(let i=0;i<n;i++){let e=u32(l+i*4),z=e;while(M.HEAPU8[z])z++;o.push(new TextDecoder().decode(M.HEAPU8.slice(e,z)))}if(n)M._Hunspell_free_list(h,q,n);M._free(q);M._free(p);return o};
    speller.ver=dict.ver;speller.state='ok';
  }catch(e){console.error(e);speller.state='bad'}
}
/* 바꿀 말 후보: 붙여 쓴 말은 틀린 부분만 찾아 바꾸고, 모양이 많이 다른 후보는 버린다 */
function suggestFor(w){
  const near=(a,b)=>{if(Math.abs(a.length-b.length)>1)return false;const x=a.normalize('NFD'),y=b.normalize('NFD');let p=0,q=0;while(p<x.length&&p<y.length&&x[p]===y[p])p++;while(q<x.length-p&&q<y.length-p&&x[x.length-1-q]===y[y.length-1-q])q++;return Math.max(x.length,y.length)-p-q<=3};
  const o=[];for(let i=w.length-2;i>=2;i--)if(speller.test(w.slice(0,i))){for(const s of speller.suggest(w.slice(i)))if(near(w.slice(i),s))o.push(w.slice(0,i)+s);if(o.length)break}
  for(const s of speller.suggest(w))if(near(w,s))o.push(s);return [...new Set(o)].slice(0,3);
}
function wordOk(w,user){ // 사전에 있거나, 아는 말을 붙여 쓴 것이면 넘어간다
  const T=speller.test,base=w.replace(new RegExp(`(?:${JOSA})$`),''),known=x=>W_KNOWN.has(x)||user.has(x);
  if(known(w)||known(base)||T(w))return true;
  const DEPT=/(과|단|반|부|팀|실|국|처|청|관|별)$/,split=(x,n)=>{if(T(x)||known(x)||x.length>2&&known(x.replace(new RegExp(`(?:${JOSA})$`),''))||x.length>=3&&DEPT.test(x)&&T(x.slice(0,-1)))return true;if(n<1)return false;for(let i=x.length-2;i>=2;i--)if((T(x.slice(0,i))||known(x.slice(0,i)))&&split(x.slice(i),n-1))return true;return false};
  if(split(w,3))return true;
  const s=W_SUF.exec(base);if(base.length>=3&&s&&split(base.slice(0,-s[0].length),2))return true;
  return base.length>=3&&W_PRE.includes(base[0])&&split(base.slice(1),1);
}
/* 확실한 오류와 단순 의심을 나눈다. 거의 안 쓰는 글자가 있거나, 모양이 비슷한 바른 말이 사전에 있으면 오타로 본다 */
const COMMON=(()=>{const s=new Set(),d=new TextDecoder('euc-kr');for(let a=0xB0;a<=0xC8;a++)for(let b=0xA1;b<=0xFE;b++)s.add(d.decode(new Uint8Array([a,b])));return s})(),sugOf=new Map();
const sug=w=>{if(!sugOf.has(w))sugOf.set(w,suggestFor(w));return sugOf.get(w)};
const isSure=x=>x.sure??(x.sure=x.t==='맞춤법'||x.t==='날짜'&&/요일|없습니다/.test(x.m)||!!x.look&&([...x.w].some(c=>!COMMON.has(c))||sug(x.w).some(s=>!s.includes(' '))));
/* 바뀐 문서의 모든 문단을 점검한다 → [{k,a,b,w,t,m,fix}] */
function checkWords(set,user,skip){
  const out=[];
  for(const s of set.secs)for(const p of all(s,'p')){const t=ptext(p);if(t.trim().length<2)continue;const k=p.getAttribute(K),mine=[];
    const add=(a,b,x)=>{const w=t.slice(a,b);if(user.has(w)||skip.has(k+'|'+w)||mine.some(y=>a<y.b&&b>y.a))return;mine.push({k,a,b,w,...x})};
    for(const r of WRULES){if(r.line&&!r.line(t))continue;for(const m of t.matchAll(r.re)){let x={t:r.t,m:r.m,fix:r.fix&&r.fix(m)};if(r.chk){const c=r.chk(m,t);if(!c)continue;x={t:r.t,m:c.msg||r.m,fix:c.fix}}add(m.index,m.index+m[0].length,x)}}
    if(speller.state==='ok')for(const m of t.matchAll(/(?<![0-9A-Za-z가-힣○◯])[가-힣]{2,}(?![○◯])/g)){const a=m.index,b=a+m[0].length;if(/^\s*\(\d{3,4}\)/.test(t.slice(b))||wordOk(m[0],user))continue;add(a,b,{t:'사전에 없는 말',m:'오타이거나, 이름·전문 용어·줄임말일 수 있음',look:true})}
    out.push(...mine.sort((x,y)=>x.a-y.a));
  }
  return out;
}
