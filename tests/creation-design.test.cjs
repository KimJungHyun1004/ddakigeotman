'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const e=require('../assets/js/prompt-engine.js');

test('format and mood catalogs share stable unique IDs with the UI',()=>{
 for(const catalog of [e.createFormats,e.designMoods]){
  assert.equal(new Set(catalog.map(x=>x.id)).size,catalog.length);
  assert.ok(catalog.some(x=>x.id==='auto'));
  for(const item of catalog){assert.ok(item.label);assert.ok(item.hint);}
 }
 assert.equal(e.createFormats.length,12);
 for(const id of ['poster','flyer','pop','vmd','text-card','card-news','sns-feed','story','thumbnail','banner','product'])assert.ok(e.createFormats.some(x=>x.id===id),id);
 for(const id of ['clean','premium','bright','photo','cute','bold'])assert.ok(e.designMoods.some(x=>x.id===id),id);
 assert.doesNotMatch(e.designMoods.map(x=>x.label).join(' '),/수채화|웹툰|클레이/);
});

test('format selection changes layout without becoming printed copy',()=>{
 const input={core:'행사 홍보를 만들어줘',visibleText:'이번 주말 20% 할인'};
 const poster=e.buildCreate({...input,use:'poster'}),flyer=e.buildCreate({...input,use:'flyer'}),pop=e.buildCreate({...input,use:'POP'}),vmd=e.buildCreate({...input,use:'VMD'});
 assert.match(poster.prompt,/멀리서도 핵심 메시지/);assert.match(flyer.prompt,/단면 전단지 한 장/);
 assert.match(pop.prompt,/상품 가까이에서/);assert.match(vmd.prompt,/매장 시각 홍보/);
 for(const r of [poster,flyer,pop,vmd]){
  assert.deepEqual(r.summary.visibleText,['이번 주말 20% 할인']);
  assert.match(r.prompt,/형식·분위기 이름과 지시 문장은 이미지에 인쇄하지/);
 }
 assert.equal(e.buildCreate({...input,use:''}).summary.format,'auto');
 assert.equal(e.buildCreate({...input,use:'유튜브 썸네일'}).summary.format,'thumbnail');
});

test('card-news remains one card and blank text cards do not invent slogans',()=>{
 const cards=e.buildCreate({core:'소식 카드뉴스 만들어줘',use:'card-news',visibleText:'토요일 오픈'});
 assert.match(cards.prompt,/단일 카드 한 장만/);
 assert.match(cards.prompt,/여러 페이지·연속 시리즈·페이지 번호·다음 장 안내를 임의로 생성하지/);
 assert.match(cards.prompt,/하나의 완성 이미지 1장만/);
 const text=e.buildCreate({core:'응원하는 글자카드',use:'text-card',visibleText:''});
 assert.deepEqual(text.summary.visibleText,[]);assert.match(text.prompt,/허용 문구가 없으면 문구를 만들지/);
});

test('explicit dimensions win over format defaults and free-form mood is preserved',()=>{
 assert.match(e.buildCreate({use:'story',ratio:'자동'}).prompt,/세로 9:16/);
 assert.match(e.buildCreate({use:'thumbnail',ratio:'자동'}).prompt,/가로 16:9/);
 const r=e.buildCreate({core:'새 소식',use:'story',ratio:'1:1',designMood:'bright',mood:'남색 배경에 주황색 강조',visibleText:'새 소식'});
 assert.match(r.prompt,/비율·규격: 1:1/);assert.doesNotMatch(r.prompt,/9:16/);
 assert.match(r.prompt,/밝은 SNS 홍보/);assert.match(r.prompt,/남색 배경에 주황색 강조/);
 assert.deepEqual(r.summary.visibleText,['새 소식']);
 assert.doesNotMatch(e.buildCreate({designMood:''}).prompt,/선택한 디자인 분위기:/);
});

test('layout references guide hierarchy without importing source content',()=>{
 const r=e.buildCreate({core:'새 메뉴 포스터',use:'poster',hasDesignReference:true,designReferenceMode:'layout',visibleText:'망고라테'});
 for(const pattern of [/DESIGN REFERENCE/,/제목·보조문구 영역과 제품 영역의 위치/,/상대적인 크기/,/색감과 디자인 구조/,/글자·숫자·가격·조건·브랜드·로고·QR·인물·제품을 새 내용으로 가져오지/,/허용 문구·제작 형식·비율·선택한 분위기가 참고 이미지보다 우선/])assert.match(r.prompt,pattern);
 assert.deepEqual(r.summary.visibleText,['망고라테']);assert.equal(r.summary.designReferenceMode,'layout');
});

test('mood references use type feel, spacing and light while creating a new layout',()=>{
 const r=e.buildCreate({core:'새 메뉴 홍보',hasDesignReference:true,designReferenceMode:'mood',visibleText:''});
 for(const pattern of [/색감·조명·명암·질감/,/타이포그래피의 분위기/,/여백이 주는 밀도감/,/위치, 구도·정보 영역 순서·크기 관계는 복제하지/])assert.match(r.prompt,pattern);
 assert.equal(r.summary.designReferenceMode,'mood');
 assert.equal(e.buildCreate({hasDesignReference:true}).summary.designReferenceMode,'mood');
 const none=e.buildCreate({core:'새 메뉴',hasDesignReference:false,designReferenceMode:'layout'});
 assert.doesNotMatch(none.prompt,/DESIGN REFERENCE/);assert.equal(none.summary.designReferenceMode,null);
});

test('design references cannot replace an exact product reference',()=>{
 const input={core:'갤럭시 S26 홍보',hasDesignReference:true,designReferenceMode:'layout',accuracy:'auto',visibleText:'갤럭시 S26'};
 const designOnly=e.buildCreate({...input,hasReference:false}),both=e.buildCreate({...input,hasReference:true});
 assert.ok(designOnly.warnings.some(w=>/제품 모양이 중요하면/.test(w)));
 assert.match(designOnly.prompt,/제품 모델의 정확성을 확인한 자료가 아닙니다/);
 assert.doesNotMatch(designOnly.prompt,/PRODUCT REFERENCE:/);
 assert.match(both.prompt,/PRODUCT REFERENCE:/);assert.match(both.prompt,/DESIGN REFERENCE/);
 assert.match(both.prompt,/검색 기능이 실제로 사용 가능할 때만/);
});

test('new creation controls preserve account safety and other tool prompts',()=>{
 const extras={designMood:'bold',hasDesignReference:true,designReferenceMode:'layout'};
 for(const ai of ['GPT','Gemini','Google Flow','other'])for(const tier of ['free','paid','unknown']){
  const r=e.buildCreate({...extras,use:'card-news',core:'행사 소식',ai,tier});
  assert.equal(r.environment.search,'not-assumed');assert.match(r.prompt,/이미지 입력을 지원하지 않으면/);
  assert.ok(r.fallback.includes(r.prompt));
 }
 const edit={core:'안경만 추가',hasGuide:true,regions:[{number:1,request:'안경만 추가'}]},style={core:'차분하게',style:'수채화',hasOriginal:true};
 assert.equal(e.buildEdit(edit).prompt,e.buildEdit({...edit,...extras}).prompt);
 assert.equal(e.buildStyle(style).prompt,e.buildStyle({...style,...extras}).prompt);
});
