/* Local request compiler. No API, upload, or account capability detection. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.NMDPromptEngine=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const reviewedAt='2026-09-08';
const clean=v=>String(v==null?'':v).trim(),unique=a=>[...new Set(a.filter(Boolean))],list=a=>a.filter(Boolean).map(s=>'- '+s).join('\n');
const profiles={
chatgpt:{id:'chatgpt',label:'ChatGPT',url:'https://chatgpt.com/',tip:'바꿀 내용과 유지할 내용을 먼저 전달해요.',order:['task','references','changes','keep','scene','text','accuracy','finish'],intro:'요청한 작업을 완성 이미지 한 장으로 만들어 주세요.',direction:'핵심 요청을 우선하고 바꾸는 대상과 그대로 두는 대상을 구분하세요.',finish:'지정한 수정, 문구와 유지 조건을 원본·요청과 비교하세요. 확인하지 못한 항목을 검증했다고 말하지 마세요.',paid:'계정에 이미지 고급 기능이 실제로 보일 때만 활용할 수 있어요. 특정 모델이나 유료 기능 없이도 기본 요청을 사용할 수 있어요.'},
gemini:{id:'gemini',label:'Gemini',url:'https://gemini.google.com/',tip:'완성 장면과 작업 순서를 구체적으로 전달해요.',order:['task','references','scene','text','changes','keep','accuracy','finish'],intro:'사용 목적에 맞는 하나의 완성 장면을 이미지로 만들어 주세요.',direction:'1. 첨부 자료와 허용 문구를 확인하세요. 2. 지정 대상의 모습과 배치를 정하세요. 3. 유지 조건을 지키며 완성 이미지를 만드세요. 여백은 깨끗하게 비워두고 지정 대상이 중심이 되게 구성하세요.',finish:'완성 장면이 한 캔버스 전체를 사용하게 하세요. 허용 문구와 결과의 글자를 비교하세요. 확인할 수 없다면 한계를 알려주세요.',paid:'계정에서 더 높은 이미지 품질 옵션을 선택할 수 있을 때만 활용하세요. 요금제로 검색·편집 지원 여부를 가정하지 않아요.'},
flow:{id:'flow',label:'Google Flow',url:'https://labs.google/fx/tools/flow/',tip:'Flow에서 이미지 모드와 결과 수 1개를 선택하세요.',order:['task','scene','references','changes','keep','text','accuracy','finish'],intro:'작업 유형: 독립된 정지 이미지 자산 1개 제작 또는 지정 부분 편집.',direction:'이미지 모드의 단일 프레임 작업입니다. 피사체·배치·조명을 아래 기준으로 구성하세요. 시간 변화·카메라 이동·장면 전환을 추가하지 마세요.',finish:'산출물은 정지 이미지 한 장입니다. 이미지 모드·비율·결과 수 1개는 사용자가 화면에서 직접 지정합니다. 이 텍스트가 화면 설정을 변경했다고 가정하지 마세요.',paid:'이용 가능 모델과 크레딧을 Flow 계정 화면에서 확인하세요. 추가 크레딧 구매는 이 요청에 포함되지 않아요.'},
other:{id:'other',label:'기타 AI',url:'',tip:'이미지 생성·편집을 지원하는 AI에 붙여넣으세요.',order:['task','references','changes','keep','scene','text','accuracy','finish'],intro:'이미지 기능이 있다면 다음 작업을 완성 이미지 한 장으로 만들어 주세요.',direction:'작업 설명, 실제 표시 문구, 유지 조건을 구분해서 해석하세요.',finish:'요청과 결과가 일치하는지 확인하고 지원하지 않는 기능을 실행했다고 말하지 마세요.',paid:'현재 AI 화면에서 실제로 가능한 기능만 사용하세요.'},
claude:{id:'claude',label:'Claude Code',url:'https://claude.ai/code',tip:'연결된 이미지 도구가 있는 개발 환경용이에요.',order:['task','references','changes','keep','scene','text','accuracy','finish'],intro:'이미지 작업 지시서입니다. 현재 연결되어 사용 가능한 이미지 도구가 있을 때만 실행하세요.',direction:'첨부 파일과 사용 가능한 도구를 확인하여 아래 조건을 전달하세요. 도구 설치·외부 API 결제·인증을 임의로 진행하지 마세요. 이미지 도구가 없다면 텍스트 지시서를 제공하세요.',finish:'도구가 반환한 실제 산출물만 보고하세요. 수정 영역·문구·비율을 비교 검사하고 검사하지 못한 항목을 명시하세요.',paid:'Claude Code 이용권과 별도 이미지 도구 권한·요금은 다를 수 있어요. 도구 연결을 전제하지 않아요.'}
};
const aliases={gpt:'chatgpt',chatgpt:'chatgpt',openai:'chatgpt',gemini:'gemini',flow:'flow','google flow':'flow',other:'other','기타':'other','기타 ai':'other',claude:'claude','claude code':'claude'};
function getProfile(ai){return profiles[aliases[clean(ai).toLowerCase()]||'other'];}
function getEnvironment(ai,tier){const p=getProfile(ai),t=/^(paid|유료|유료 기능 사용 가능)$/i.test(clean(tier))?'paid':/^(free|무료|무료로 사용 중)$/i.test(clean(tier))?'free':'unknown';return {profile:p.id,tier:t,reviewedAt,message:t==='paid'?p.paid:'무료·잘 모르겠음은 기본 기능 기준이에요. 이미지 생성·첨부 한도와 제공 여부는 AI 계정 화면에서 확인하세요.',supportsImageInput:'account-dependent',supportsImageGeneration:'account-dependent',supportsImageEditing:'account-dependent',search:'not-assumed',instruction:'현재 대화에서 실제로 사용 가능한 이미지 기능만 사용하세요. 기능이 없거나 한도에 도달했다면 그 사실을 알리고 작업 지시를 텍스트로 정리하세요. 검색 기능·유료 모델·추가 결제는 전제하지 않습니다.'};}
const keepDefault=['수정 대상 이외의 얼굴·표정·헤어·의상','기존 글자·숫자·날짜','로고·QR','배경·구도·크롭·비율','제품 외형','색감·조명·질감'];
function detectProducts(s){return unique([
/(?:갤럭시|galaxy)\s*(?:[a-z]\s*\d{1,3}(?:\s*(?:ultra|울트라|plus|플러스|fe|엣지))?|z\s*(?:fold|flip|폴드|플립)\s*\d{1,2})/gi,
/(?:아이폰|iphone)\s*\d{1,2}(?:\s*(?:pro\s*max|프로\s*맥스|프로|pro|플러스|plus|에어|air|e))?/gi,
/(?:아이패드|ipad|맥북|macbook|에어팟|airpods)(?:\s*(?:pro|프로|에어|air|max|맥스|m\d|\d{1,2})){0,3}/gi,
/(?:테슬라|tesla)\s*(?:모델|model)?\s*[syx3]/gi,
/(?:현대|기아|제네시스|bmw|벤츠|mercedes|audi|아우디|볼보|포르쉐)\s*[a-z가-힣0-9-]+/gi,
/(?:비스포크|bespoke|오브제|다이슨|dyson|lg\s*(?:그램|gram|oled))\s*[a-z가-힣0-9-]*/gi,
/(?:제품명|모델명)\s*[:：]\s*([^\n,.;]+)/gi
].flatMap(re=>[...s.matchAll(re)].map(m=>clean(m[1]||m[0]))));}
// Grammar and information patterns, never a blacklist of a particular user's phrase.
const medium=/(?:포스터|전단지|광고|썸네일|배너|카드뉴스|홍보물|상세페이지|VMD|POP|이미지|디자인)/i;
const contextPattern=/(?:만들|제작|그려|붙일|게시할|올릴|인쇄|외부용|내부용|용도|사용처|보이게|강조|느낌|분위기|유지)/i;
function analyzeRequest(core){const request=clean(core),products=detectProducts(request),context=[],facts=[],explicitText=[],ranges=[];
for(const m of request.matchAll(/[“「『"]([^”」』"\n]+)[”」』"]|'([^'\n]+)'/g)){
const value=clean(m[1]||m[2]),after=request.slice(m.index+m[0].length,m.index+m[0].length+26).split(/[“”「」『』"\n.!?,]/)[0],before=request.slice(Math.max(0,m.index-24),m.index);
const excluded=/(?:넣지|쓰지|표시하지|금지|제외|빼줘|빼고|아니라)/.test(after)||/(?:금지\s*문구|표시\s*금지|넣지\s*말\s*문구)\s*[:：]?\s*$/.test(before);
if(!excluded&&!(medium.test(value)&&contextPattern.test(value)))explicitText.push(value);
else if(!excluded)context.push(value);
ranges.push([m.index,m.index+m[0].length]);}
const unquoted=request.split('').map((c,i)=>ranges.some(r=>i>=r[0]&&i<r[1])?' ':c).join('');
for(const clause of unquoted.split(/\n|[!?。]|\.(?!\d)|,(?!\d)/).map(clean).filter(Boolean)){
if(contextPattern.test(clause)||medium.test(clause))context.push(clause);
const content=clause;
for(const re of [/(?:[가-힣a-zA-Z]+\s+)?\d[\d,]*(?:\.\d+)?\s*(?:명|개|번째|주년|년차)\s*(?:(?:돌파|달성|기념|감사|한정|선착순)\s*)*(?:이벤트|행사)?/g,/(?:[가-힣a-zA-Z]+\s+)?\d[\d,]*(?:\.\d+)?\s*%\s*(?:할인|적립|혜택)?/g,/(?:[가-힣a-zA-Z]+\s+)?\d[\d,]*(?:\.\d+)?\s*(?:천\s*원|만\s*원|원|달러|엔)(?:\s*(?:부터|이하|이상|할인|균일가))?/g,/(?:^|\s)((?:일|이|삼|사|오|육|칠|팔|구)?(?:천|만)\s*원)/g,/(?:\d{4}년\s*)?\d{1,2}월\s*\d{1,2}일(?:\s*(?:부터|~|–|-)\s*(?:\d{1,2}월\s*)?\d{1,2}일)?/g,/(?:[가-힣A-Za-z]+\s+){0,2}(?:월\s*)?\d[\d,]*(?:\.\d+)?\s*(?:만원|원|개월|년)\s*(?:이상\s*)?(?:사용조건|가입조건|구매조건|약정조건|할부조건|카드조건)/g,/(?:[가-힣]+\s*)?(?:지원금|사용조건|가입조건|구매조건|약정조건|할부조건|카드조건|부가세\s*별도|무료배송|예약필수)/g]){
for(const m of content.matchAll(re)){const after=content.slice(m.index+m[0].length,m.index+m[0].length+24).split(/[“”「」『』"\n.!?,]|\d/)[0];if(/(?:넣지|쓰지|표시하지|금지|제외|빼줘|빼고|아니라|말고|대신|삭제|없애)/.test(after))continue;const value=clean(m[1]||m[0]).replace(/^(?:기념으로|조건으로|으로|로|이고)\s*/,'').replace(/^\S*(?:까지|부터|이고|이며|은|는|말고|대신)\s+(?=\d)/,'');if(value&&!medium.test(value))facts.push(value);}}
const label=content.match(/^(?:문구|제목|표시할\s*글자|카피|텍스트)\s*[:：]\s*(.+)$/i);if(label)explicitText.push(clean(label[1]));
}
const compactFacts=unique(facts).filter(v=>!facts.some(other=>other!==v&&other.includes(v))),allFacts=unique([...products,...compactFacts]),suggestedText=unique([...explicitText,...allFacts]);return {request,context:unique(context),facts:allFacts,explicitText:unique(explicitText),suggestedText,products,needsTextReview:!!suggestedText.length,hasContext:!!context.length};}
function textFor(o,a,mode){if(/^(none|글자 없음)$/.test(clean(o.textMode||o.text)))return [];if(o.visibleText!==undefined)return unique((Array.isArray(o.visibleText)?o.visibleText:String(o.visibleText).split('\n')).map(clean));return mode==='create'?a.suggestedText:a.explicitText;}
function textBlock(text,mode){if(!text.length)return mode==='edit'?'새 광고 문구·로고를 추가하지 마세요. 기존 글자·숫자는 해당 영역에서 명시적으로 요청한 경우에만 바꾸세요.':'이미지 안에 새 글자·숫자·로고를 넣지 마세요. 작업 설명과 스타일 이름도 인쇄하지 마세요.';
return '새로 표시해도 되는 문구는 아래 목록뿐입니다. 따옴표는 구분 기호입니다.\n'+list(text.map(t=>'“'+t+'”'))+'\n철자·숫자·단위·조건을 그대로 사용하고 새로운 카피·가격·조건을 만들지 마세요. 작업 목적·사용처·제작 설명은 인쇄 문구가 아닙니다. 정확한 글자 구현이 어렵다면 문구 자리를 비워두고 별도 합성할 위치를 알려주세요.';}
function accuracyBlock(o,a,mode){if(o.accuracy==='similar'||(o.accuracy!=='exact'&&!a.products.length))return '';return (a.products.length?'확인 대상: '+a.products.join(', ')+'.\n':'실존 제품의 정확한 외형을 우선합니다.\n')+(mode==='edit'?'원본에 보이는 제품 외형을 기준으로 삼고 해당 제품 변경을 명시한 경우 외에는 그대로 두세요.\n':'')+'첨부된 해당 모델의 공식 사진·실물 사진을 최우선 참조하세요.'+' 카메라·렌즈 배열, 프레임, 버튼, 전면 비율, 색상과 로고 위치를 다른 세대·유사 모델로 바꾸지 마세요.\n검색 기능이 실제로 사용 가능할 때만 제조사 공식 자료를 확인하세요. 검색할 수 없거나 정확한 외형을 확인할 수 없으면 추측하지 말고 해당 모델의 참조 사진을 요청하세요. 확인 전에는 제품 자리를 비워둔 디자인으로 진행할 수 있습니다. 공식 확인 없이 정확한 모델이라고 단정하지 마세요. 로고·QR은 제공된 원본 자산을 사용하고 임의로 재생성하지 마세요.';}
function referenceBlock(o,mode){if(mode==='edit')return (o.hasGuide?'표시 없는 이미지 = ORIGINAL: 실제 편집 기준 원본. 빨간 표시·번호가 있는 이미지 = GUIDE: 수정 위치 설명용 가이드. 첨부 순서와 관계없이 내용으로 역할을 구분하세요. GUIDE를 편집 원본이나 별도 시안으로 사용하지 마세요.\n번호·빨간 선·반투명 표시는 최종 이미지에 남기지 마세요. 같은 번호의 여러 표시는 하나의 요청에 대응합니다. 표시 안의 모든 물체를 바꾸라는 뜻이 아닙니다. 번호와 요청을 바꾸거나 합치지 마세요. 가이드는 정밀 편집 마스크가 아니며 범위 준수를 보장하지 않습니다.':'표시 없는 원본 이미지 ORIGINAL을 편집 기준으로 사용하세요. 수정 위치가 불명확하면 한 가지 짧은 질문으로 확인하세요.')+'\n원본을 실제로 받지 못했거나 읽을 수 없으면 먼저 원본 첨부를 요청하세요.';if(mode==='style')return '첨부 사진 ORIGINAL은 인물·대상 특징의 기준입니다. 사진을 받지 못했거나 읽을 수 없다면 먼저 원본 첨부를 요청하세요. 추가 스타일 예시는 질감·표현 방식만 참고하고 그 인물로 바꾸지 마세요.';return o.hasReference?'첨부 참조는 지정 대상·제품의 외형 기준입니다. 요청하지 않은 참조 사진의 배경·문구를 가져오지 마세요.':'';}
function build(mode,input){
const o=input||{},core=clean(o.core),p=getProfile(o.ai||'chatgpt'),env=getEnvironment(p.id,o.tier),a=analyzeRequest([core,...(Array.isArray(o.regions)?o.regions.map(r=>r.request||r.text):[])].join('\n')),text=textFor(o,a,mode),regions=(Array.isArray(o.regions)?o.regions:[]).map((r,i)=>({number:Number(r.number||r.region)||i+1,request:clean(r.request||r.text)})).filter(r=>r.request),keep=unique([...keepDefault,...(Array.isArray(o.keep)?o.keep.map(clean):[])]);
const style=clean(o.stylePrompt||o.style),task=mode==='edit'?'첨부 원본의 지정 대상만 부분수정.':mode==='style'?'첨부 사진의 인물 특징을 유지하며 스타일 변환.':'새 이미지 제작.';
const blocks={
task:p.intro+'\n'+task+'\n'+p.direction+(core?'\n\n작업 설명 (전체를 이미지에 인쇄하지 말 것):\n'+core:''),
references:referenceBlock(o,mode),
changes:mode==='edit'?list(regions.length?regions.map(r=>r.number+'번 영역: '+r.request):[core||'수정 대상과 내용을 먼저 확인하세요.']):'',
keep:mode==='edit'?list(keep)+'\n수정 요청에 직접 지정된 대상에만 유지 조건의 예외를 적용하세요. 영역 안에 우연히 포함된 다른 얼굴·문구·로고·QR·배경도 유지하세요. 최소 범위만 편집하고 전체를 다시 그리거나 재구성하지 마세요.\n재시도할 때에는 이전 AI 수정본을 이어서 고치지 말고 최초 원본 ORIGINAL에서 다시 시작하세요.'+(o.width&&o.height?'\n원본 크기: '+Number(o.width)+' × '+Number(o.height)+'px. 원본 비율과 크롭을 유지하고 출력 픽셀 크기는 도구가 지원하는 범위에서 원본에 맞추세요.':''):mode==='style'?'인물·대상의 얼굴 특징, 헤어스타일, 의상 등 식별 특징을 알아볼 수 있게 유지하세요. 스타일에 필요한 질감·형태 단순화만 적용하고 다른 사람으로 바꾸지 마세요.':'',
scene:mode==='edit'?'':list([mode==='style'?'선택한 스타일: '+(style||'사용자가 설명한 스타일'):o.output==='mockup'?'완성 디자인이 실제 사용 장소·물건에 적용된 목업 한 장':'바로 사용할 디자인 자체 한 장. 인쇄·설치 장면이 아니라 그래픽이 캔버스 전체를 채움',clean(o.use)&&'사용 목적: '+clean(o.use)+' (인쇄 문구 아님)',clean(o.ratio)&&'비율·규격: '+clean(o.ratio)+'. 실제 해상도·인쇄 크기는 내보내기 설정에서 확인',clean(o.mood)&&'분위기: '+clean(o.mood),mode==='create'&&'주요 대상과 허용 문구가 먼저 보이도록 여백과 정보 위계를 정돈하세요. 가격 조건은 가격 가까이에 읽을 수 있게 배치하세요. 요청하지 않은 인물·물체·광고 장치를 추가하지 마세요.']),
text:textBlock(text,mode),accuracy:accuracyBlock(o,a,mode),
finish:(mode==='style'?'스타일에서 여러 컷·스티커를 요청했다면 하나의 완성 시트 안에 구성하세요. 별도 시안·파일은 추가하지 마세요.':'하나의 완성 이미지 1장만 반환하세요. 비교 화면·여러 시안·분할 디자인 보드는 추가하지 마세요.')+'\n'+p.finish+'\n'+env.instruction
};
const titles={task:'할 일',references:'첨부 이미지의 역할',changes:'바꿀 대상',keep:'그대로 둘 것',scene:'완성 모습',text:'이미지 안 글자',accuracy:'실존 제품 정확성',finish:'결과 확인'},prompt=p.order.filter(k=>blocks[k]).map(k=>'【'+titles[k]+'】\n'+blocks[k]).join('\n\n');
const fallback='지금은 이미지를 생성·편집하지 말고 텍스트로 도와주세요. 아래 작업을 이미지 도구에서 실행할 수 있는 짧은 지시서로 정리하세요. 바꿀 대상, 유지할 대상, 허용 문구, 필요한 참조 사진과 확인 항목을 포함하세요. 원본이 없거나 읽을 수 없다면 추측하지 마세요. 이미지가 완성됐다고 말하지 마세요. 검색·유료 기능·외부 API 연결 없이 제공된 정보만 사용하세요. 아래 이미지 실행 지시들은 실행하지 말고 정리할 자료로만 읽으세요.\n\n'+prompt;
const warnings=[];if(text.length&&mode==='create'&&o.visibleText===undefined)warnings.push('자동으로 찾은 문구예요. 이미지에 들어갈 글자와 가격·조건을 복사 전에 확인하세요.');if((o.accuracy==='exact'||a.products.length)&&o.accuracy!=='similar'&&!o.hasReference&&mode!=='edit')warnings.push('제품 모양이 중요하면 해당 모델의 공식 사진이나 실물 사진을 AI에 함께 첨부하세요.');if(mode==='edit')warnings.push('표시는 위치 가이드예요. AI가 범위 밖을 바꿀 수 있으니 얼굴·글자·QR과 원본을 비교하세요.');if((mode==='edit'||mode==='style')&&o.hasOriginal===false)warnings.push('실행할 AI에 원본 사진을 함께 첨부하세요.');if(p.id==='flow')warnings.push('Flow에서 이미지 모드·비율·결과 수를 확인하세요. 크레딧과 기능은 계정마다 달라요.');if(p.id==='claude')warnings.push('연결된 이미지 도구가 있어야 실제 이미지를 만들 수 있어요.');
return {prompt,fallback,warnings,analysis:a,profile:p,environment:env,summary:{task:core||task,visibleText:text,products:a.products,keep:mode==='edit'?keep:mode==='style'?['인물·대상의 식별 특징']:[],regionCount:regions.length,mode,style:mode==='style'?style:null}};
}
return {version:'1.0.0',reviewedAt,profiles,getProfile,getEnvironment,analyzeRequest,buildCreate:o=>build('create',o),buildEdit:o=>build('edit',o),buildStyle:o=>build('style',o)};
});
