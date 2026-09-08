'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const e=require('../assets/js/prompt-engine.js');
const example='SKT외부용 VMD 제작하고싶고 단골 1400명 돌파 기념 이벤트로 갤럭시 S26 공시지원금, 제휴카드 사용조건 기계가격 1,000원';
test('reported VMD request separates production context from printable facts',()=>{
const a=e.analyzeRequest(example),s=a.suggestedText.join('\n');assert.ok(a.context.length);assert.ok(a.needsTextReview);
for(const value of ['1400명','갤럭시 S26','공시지원금','제휴카드 사용조건','1,000원'])assert.ok(s.includes(value),value);
assert.doesNotMatch(s,/SKT외부용|VMD|제작하고싶고/);
});
test('ordinary and quoted production context does not become printable copy',()=>{
for(const core of ['인스타 광고 만들고 싶어','매장 앞에 붙일 포스터야','유튜브 썸네일 만들고 싶은데','전단지 하나 만들려고','“인스타 광고 만들고 싶어”'])assert.deepEqual(e.analyzeRequest(core).suggestedText,[]);
});
test('facts before creation verbs, decimals and Korean currency survive',()=>{
assert.match(e.analyzeRequest('망고빙수 8,900원 포스터 만들어줘').suggestedText.join('\n'),/8,900원/);
assert.match(e.analyzeRequest('배너야. 적립 1.5%').suggestedText.join('\n'),/1\.5%/);
assert.match(e.analyzeRequest('갤럭시 S26 행사 포스터. 천 원 강조해줘').suggestedText.join('\n'),/천 원/);
});
test('explicit display text overrides inference without changing conditions',()=>{
const r=e.buildCreate({core:example,visibleText:'기계가격 1,000원\n공시지원금 · 제휴카드 사용조건',textMode:'specified'});
assert.deepEqual(r.summary.visibleText,['기계가격 1,000원','공시지원금 · 제휴카드 사용조건']);assert.match(r.prompt,/작업 목적·사용처·제작 설명은 인쇄 문구가 아닙니다/);
});
test('explicit blank or no-text choice never restores guessed copy',()=>{
assert.deepEqual(e.buildCreate({core:example,visibleText:''}).summary.visibleText,[]);
assert.deepEqual(e.buildCreate({core:example,visibleText:'천 원',textMode:'none'}).summary.visibleText,[]);
assert.match(e.buildCreate({core:example,visibleText:''}).prompt,/새 글자·숫자·로고를 넣지/);
});
test('quoted and labelled copy respects exclusions independently',()=>{
assert.ok(e.analyzeRequest('포스터에 “여름의 시작”을 넣어줘').suggestedText.includes('여름의 시작'));
assert.ok(e.analyzeRequest('제목: 토요일의 커피').suggestedText.includes('토요일의 커피'));
assert.deepEqual(e.analyzeRequest('포스터에 “여름”을 넣고 “광고”는 넣지 마').suggestedText,['여름']);
});
test('excluded prices are omitted and card conditions retain their amounts',()=>{
assert.deepEqual(e.analyzeRequest('10,000원은 넣지 말고 1,000원만 보여줘').suggestedText,['1,000원']);
assert.deepEqual(e.analyzeRequest('공시지원금, 제휴카드 월 30만원 사용조건').suggestedText,['공시지원금','제휴카드 월 30만원 사용조건']);
});
test('product families and explicit uncommon models get reference rules',()=>{
for(const core of ['아이폰 17 Pro 사진','갤럭시 Z 폴드 7','테슬라 모델 Y','LG OLED C5','모델명: ACME-X7']){
const r=e.buildCreate({core,accuracy:'auto'});assert.ok(r.analysis.products.length,core);assert.match(r.prompt,/검색 기능이 실제로 사용 가능할 때만/);assert.match(r.prompt,/참조 사진을 요청/);}
assert.doesNotMatch(e.buildCreate({core:'고양이',accuracy:'auto'}).prompt,/【실존 제품 정확성】/);
assert.match(e.buildCreate({core:'낯선 청소기',accuracy:'exact'}).prompt,/【실존 제품 정확성】/);
assert.match(e.buildEdit({regions:[{number:1,request:'갤럭시 S26으로 변경'}],accuracy:'auto'}).prompt,/【실존 제품 정확성】/);
});
test('AI profiles change instruction order and workflow beyond names',()=>{
const c=e.buildCreate({core:'행사 포스터',ai:'GPT'}).prompt,g=e.buildCreate({core:'행사 포스터',ai:'Gemini'}).prompt,f=e.buildCreate({core:'행사 포스터',ai:'Google Flow'}).prompt;
assert.match(c,/핵심 요청을 우선/);assert.match(g,/1\. 첨부 자료/);assert.match(g,/여백은 깨끗하게/);assert.match(f,/정지 이미지 자산/);assert.match(f,/시간 변화·카메라 이동/);assert.notEqual(c,g);assert.notEqual(g,f);
assert.match(e.buildCreate({ai:'Claude Code'}).prompt,/도구가 없다면 텍스트 지시서/);
});
test('free paid and unknown never assert account permissions or required search',()=>{
for(const ai of ['GPT','Gemini','Google Flow','Claude Code','other'])for(const tier of ['free','paid','unknown']){
const r=e.buildCreate({core:'아이폰 17',ai,tier});assert.equal(r.environment.search,'not-assumed');assert.equal(r.environment.supportsImageEditing,'account-dependent');assert.match(r.prompt,/검색 기능·유료 모델·추가 결제는 전제하지/);assert.match(r.prompt,/기능이 없거나 한도/);assert.ok(r.environment.message);}
assert.equal(e.getEnvironment('GPT','unexpected').tier,'unknown');assert.equal(e.getProfile('unknown-service').id,'other');
});
test('edit roles, numbered requests, source dimensions and restart remain explicit',()=>{
const r=e.buildEdit({ai:'Gemini',hasOriginal:true,hasGuide:true,width:4032,height:3024,regions:[{region:1,text:'안경만 추가'},{number:2,request:'가격을 2,000원으로 변경'}],keep:['배경 그대로']});
for(const pattern of [/1번 영역: 안경만 추가/,/2번 영역: 가격을 2,000원으로 변경/,/ORIGINAL/,/GUIDE/,/정밀 편집 마스크가 아니며/,/4032 × 3024px/,/최초 원본 ORIGINAL에서 다시/,/로고·QR/,/직접 지정된 대상에만 유지 조건의 예외/])assert.match(r.prompt,pattern);
assert.equal(r.summary.regionCount,2);
});
test('missing guide or original asks for input rather than inventing it',()=>{
const r=e.buildEdit({core:'안경만',hasOriginal:false,hasGuide:false});assert.doesNotMatch(r.prompt,/빨간 표시·번호가 있는 이미지/);assert.match(r.prompt,/먼저 원본 첨부/);assert.ok(r.warnings.some(w=>/원본 사진/.test(w)));
});
test('style presets permit intentional panels only within one final sheet',()=>{
const styles=require('../assets/js/style-catalog.js');assert.equal(styles.length,9);
for(const style of styles){const r=e.buildStyle({style:style.prompt,core:'파스텔 느낌',hasOriginal:true,ai:'Gemini'});assert.ok(r.prompt.includes(style.prompt));assert.match(r.prompt,/하나의 완성 시트/);assert.doesNotMatch(r.prompt,/분할 디자인 보드는 추가하지/);assert.match(r.prompt,/식별 특징/);assert.deepEqual(r.summary.visibleText,[]);}
});
test('fallback is self-contained and explicitly text-only',()=>{
for(const r of [e.buildCreate({core:example}),e.buildEdit({regions:[{number:1,request:'안경만 추가'}],hasGuide:true}),e.buildStyle({style:'수채화'})]){assert.match(r.fallback,/지금은 이미지를 생성·편집하지 말고 텍스트/);assert.match(r.fallback,/실행하지 말고 정리할 자료/);assert.match(r.fallback,/이미지가 완성됐다고 말하지/);assert.ok(r.fallback.includes(r.prompt));}
});
test('inputs are not mutated and empty builder calls are safe',()=>{
const input={core:example,keep:['로고'],regions:[{number:1,request:'안경만'}]},copy=JSON.stringify(input);e.buildCreate(input);e.buildEdit(input);e.buildStyle(input);assert.equal(JSON.stringify(input),copy);
for(const method of ['buildCreate','buildEdit','buildStyle'])assert.equal(typeof e[method]().prompt,'string');
});
