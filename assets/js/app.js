'use strict';
const $=id=>document.getElementById(id);
const NMD_RESULTS={};
const STORE_KEY='naemaldaero.requests.v1';
const EXAMPLE_INPUTS={
 poster:'카페 여름 신메뉴 포스터 만들고 싶어. 망고빙수 8,900원 강조하고 시원하고 깔끔한 느낌. 매장 유리창에 붙일 거야.',
 product:'SKT외부용 VMD 제작하고싶고 단골 1400명 돌파 기념 이벤트로 갤럭시 S26 공시지원금, 제휴카드 사용조건 기계가격 1,000원',
 sns:'인스타 광고 만들고 싶어. 이번 주말만 20% 할인이라는 글자를 넣고 밝고 깔끔한 이미지로 만들어줘.'
};
let copyManuallyEdited=false,analyzedCore='',selectedStyleId='',styleObjectURL='',styleFile=null,styleUploadSequence=0;
const aiChoiceIds={create:'aiChoices',photo:'photoAiChoices',style:'styleAiChoices'};
function aiName(id){return ({GPT:'ChatGPT',other:'기타 AI'})[val(aiChoiceIds[id])]||val(aiChoiceIds[id])||'ChatGPT';}
function aiInput(id){return {ai:val(aiChoiceIds[id])||'GPT',tier:$(id+'Tier').value};}
function clearError(id){const el=$(id+'Error');if(el)el.textContent='';}
function setError(id,text,field){$(id+'Error').textContent=text;field?.focus();return false;}
function invalidateResult(id){delete NMD_RESULTS[id];const el=$(id+'Result');if(el){el.hidden=true;el.classList.remove('show');}if($(id+'Empty'))$(id+'Empty').hidden=false;clearError(id);}
window.NMDPhotoChanged=()=>invalidateResult('photo');
function updateEnvironment(id){
 const {ai,tier}=aiInput(id),name=aiName(id);
 const base=tier==='paid'?'유료 계정도 현재 제공되는 기능과 한도 안에서 사용해요.':'무료·모르는 환경에서도 특정 유료 모델이나 검색 기능을 가정하지 않아요.';
 const provider=ai==='Google Flow'?' Flow에서 이미지 모드와 출력 개수 1을 확인하세요. 모델·계정에 따라 크레딧이 필요할 수 있어요.':ai==='other'?' 이미지 입력·생성·편집이 가능한 AI에서 사용하세요.':' 이미지 업로드·생성·편집 가능 여부와 남은 한도는 '+name+' 화면에서 확인하세요.';
 $(id+'Environment').textContent=base+provider;
 const button=$(id+'OpenAiBtn');if(button){button.textContent=name+' 열기 ↗';button.href=AI_URLS[ai]||'#';button.hidden=ai==='other';}
}
function suggestText(force=false){
 const core=$('createCore').value.trim();if(!core)return;
 const analysis=NMDPromptEngine.analyzeRequest(core);
 if(force||(!copyManuallyEdited&&analyzedCore!==core)){
  $('createVisibleText').value=(analysis.suggestedText||[]).join('\n');analyzedCore=core;copyManuallyEdited=false;
 }
 $('contextSummary').textContent='제작 설명과 이미지 문구를 나눠서 전달해요. 위 목록의 글자만 이미지에 넣도록 요청합니다.';
 $('copyReviewHint').textContent='자동으로 찾은 문구는 초안이에요. 가격·조건과 표현을 확인하세요. 비워두면 글자 없이 만들어요.';
}
function fillExample(key,home=false){
 const text=EXAMPLE_INPUTS[key];if(!text)return;
 if(home){$('homeInput').value=text;$('homeInput').focus();return;}
 $('createCore').value=text;copyManuallyEdited=false;suggestText(true);invalidateResult('create');$('createCore').focus();
}
document.querySelectorAll('[data-example]').forEach(btn=>btn.addEventListener('click',()=>fillExample(btn.dataset.example,!!btn.closest('#home'))));
$('homeForm').addEventListener('submit',e=>{e.preventDefault();const core=$('homeInput').value.trim();if(!core){$('homeInput').focus();return;}$('createCore').value=core;copyManuallyEdited=false;suggestText(true);invalidateResult('create');navigate('create');});
$('createCore').addEventListener('blur',()=>suggestText());
$('createVisibleText').addEventListener('input',()=>copyManuallyEdited=true);
$('suggestCopy').addEventListener('click',()=>{suggestText(true);invalidateResult('create');showPresetToast('찾은 문구를 확인하고 자유롭게 고쳐주세요.');});
$('createRatio').addEventListener('change',()=>{$('customRatio').hidden=$('createRatio').value!=='custom';if(!$('customRatio').hidden)$('customRatio').focus();});
// Design references are local previews, separate from product accuracy references.
let designReferenceFile=null,designReferenceURL='',designReferenceSequence=0,designReferenceLoading=false;
function populateCreationChoices(){
 const pairs=[['createUse',NMDPromptEngine.createFormats,'createFormatHint'],['createDesignMood',NMDPromptEngine.designMoods,'createMoodHint']];
 pairs.forEach(([id,items,hintId])=>{
  const select=$(id);
  items.forEach(item=>{const option=document.createElement('option');option.value=item.id==='auto'?'':item.id;option.textContent=item.label;select.append(option);});
  const update=()=>{$(hintId).textContent=(items.find(item=>item.id===(select.value||'auto'))||items[0]).hint;};
  select.addEventListener('change',update);update();
 });
}
populateCreationChoices();
function referenceBusy(busy){
 designReferenceLoading=busy;
 $('createForm').querySelector('button[type="submit"]').disabled=busy;
 $('createReferencePreviewGroup').setAttribute('aria-busy',String(busy));
}
function clearDesignReference(){
 ++designReferenceSequence;
 if(designReferenceURL)URL.revokeObjectURL(designReferenceURL);
 designReferenceURL='';designReferenceFile=null;referenceBusy(false);
 $('createReferenceInput').value='';$('createReferencePreview').removeAttribute('src');
 $('createReferencePreviewGroup').hidden=true;$('createReferenceOptions').disabled=true;
 $('createReferenceFileName').textContent='선택한 참고 이미지 없음';$('createReferenceFileName').removeAttribute('title');
 $('createReferenceMeta').textContent='';$('createReferenceError').textContent='';
 invalidateResult('create');
}
$('removeCreateReference').addEventListener('click',()=>{clearDesignReference();$('createReferenceInput').focus();});
$('createReferenceInput').addEventListener('change',event=>{
 const file=event.target.files?.[0];if(!file)return;
 event.target.value='';const sequence=++designReferenceSequence;
 invalidateResult('create');referenceBusy(false);$('createReferenceError').textContent='';
 const fail=message=>{$('createReferenceError').textContent=message+(designReferenceFile?' 기존 참고 이미지는 유지했어요.':'');};
 if(!/^image\/(png|jpeg|webp|gif)$/.test(file.type)){fail('JPG, PNG, WebP, GIF 사진을 선택해주세요.');return;}
 if(file.size>30*1024*1024){fail('30MB 이하 사진을 선택해주세요.');return;}
 referenceBusy(true);$('createReferenceError').textContent='참고 이미지를 확인하고 있어요.';
 const url=URL.createObjectURL(file),probe=new Image();
 probe.onload=()=>{
  if(sequence!==designReferenceSequence){URL.revokeObjectURL(url);return;}
  if(designReferenceURL)URL.revokeObjectURL(designReferenceURL);
  designReferenceURL=url;designReferenceFile=file;referenceBusy(false);
  $('createReferencePreview').src=url;$('createReferencePreviewGroup').hidden=false;
  $('createReferenceFileName').textContent=file.name;$('createReferenceFileName').title=file.name;
  $('createReferenceMeta').textContent=probe.naturalWidth+' × '+probe.naturalHeight+'px · 이 기기에서만 미리보기';
  $('createReferenceOptions').disabled=false;$('createReferenceError').textContent='';
 };
 probe.onerror=()=>{URL.revokeObjectURL(url);if(sequence!==designReferenceSequence)return;referenceBusy(false);fail('사진을 읽지 못했어요. JPG 또는 PNG로 다시 선택해주세요.');};
 probe.src=url;
});
function createInput(){
 return {core:$('createCore').value.trim(),...aiInput('create'),use:$('createUse').value,designMood:$('createDesignMood').value,hasDesignReference:!!designReferenceFile,designReferenceMode:document.querySelector('input[name="createReferenceMode"]:checked')?.value||'mood',ratio:$('createRatio').value==='custom'?normalizeSize($('customRatio').value):$('createRatio').value,mood:$('createMood').value.trim(),output:$('createOutputType').value,accuracy:$('createAccuracy').value,textMode:$('createVisibleText').value.trim()?'specified':'none',visibleText:$('createVisibleText').value.trim(),hasReference:$('createReference').checked};
}
$('createForm').addEventListener('submit',e=>{
 e.preventDefault();if(designReferenceLoading)return;const input=createInput();if(!input.core)return setError('create','만들고 싶은 이미지를 한 줄로 적어주세요.',$('createCore'));
 if($('createRatio').value==='custom'&&!input.ratio)return setError('create','원하는 크기를 적어주세요. 예: A1 가로',$('customRatio'));
 clearError('create');const result=NMDPromptEngine.buildCreate(input);result.input=input;presentResult('create',result);
});
function selectedStyle(){return NMDStyles.find(x=>x.id===selectedStyleId)||NMDStyles[0];}
function chooseStyle(id,scroll=false){
 const style=NMDStyles.find(x=>x.id===id);if(!style)return;selectedStyleId=id;
 document.querySelectorAll('[data-style-id]').forEach(btn=>{const active=btn.dataset.styleId===id;btn.classList.toggle('active',active);btn.setAttribute('aria-pressed',String(active));});
 $('styleTitle').textContent=style.title;$('styleDescription').textContent=style.description;
 $('styleChanges').textContent=style.changes.join(' · ');$('styleKeeps').textContent=style.keeps.join(' · ');
 invalidateResult('style');if(scroll)document.querySelector('.style-work').scrollIntoView({behavior:'smooth',block:'start'});
}
NMDStyles.forEach(style=>{const button=document.createElement('button');button.type='button';button.className='style-card';button.dataset.styleId=style.id;
 const tag=document.createElement('span');tag.className='style-tag';tag.textContent=style.tag;
 const title=document.createElement('strong');title.textContent=style.title;
 const description=document.createElement('small');description.textContent=style.description;button.append(tag,title,description);button.addEventListener('click',()=>chooseStyle(style.id,true));$('styleCatalog').append(button);
});
chooseStyle(NMDStyles[0].id);
$('styleInput').addEventListener('change',e=>{
 const file=e.target.files?.[0];if(!file)return;const seq=++styleUploadSequence;
 invalidateResult('style');clearError('style');styleFile=null;$('stylePreview').hidden=true;$('styleFileName').textContent='';$('styleFileName').removeAttribute('title');$('styleFileMeta').textContent='';
 if(!/^image\/(png|jpeg|webp|gif)$/.test(file.type))return setError('style','JPG, PNG, WebP, GIF 사진을 선택해주세요.',$('styleInput'));
 if(file.size>30*1024*1024)return setError('style','30MB 이하 사진으로 다시 선택해주세요.',$('styleInput'));
 const url=URL.createObjectURL(file),probe=new Image();
 probe.onload=()=>{if(seq!==styleUploadSequence){URL.revokeObjectURL(url);return;}if(styleObjectURL)URL.revokeObjectURL(styleObjectURL);styleObjectURL=url;styleFile=file;$('stylePreview').src=url;$('stylePreview').hidden=false;$('styleFileName').textContent=file.name;$('styleFileName').title=file.name;$('styleFileMeta').textContent=probe.naturalWidth+' × '+probe.naturalHeight+'px · 이 기기에서만 미리보기';};
 probe.onerror=()=>{URL.revokeObjectURL(url);if(seq===styleUploadSequence)setError('style','사진을 읽지 못했어요. JPG 또는 PNG로 다시 선택해주세요.',$('styleInput'));};probe.src=url;
});
$('styleForm').addEventListener('submit',e=>{e.preventDefault();if(!styleFile)return setError('style','먼저 바꾸고 싶은 사진을 선택해주세요.',$('styleInput'));
 const style=selectedStyle(),input={core:$('styleCore').value.trim(),...aiInput('style'),style:style.prompt,visibleText:$('styleVisibleText').value.trim(),hasOriginal:true};
 const result=NMDPromptEngine.buildStyle(input);result.input={...input,styleId:style.id};presentResult('style',result);
});
['create','style'].forEach(id=>{const form=$(id+'Form');form.addEventListener('input',()=>invalidateResult(id));form.addEventListener('change',()=>invalidateResult(id));});
['create','photo','style'].forEach(id=>{
 setupSingleChoice(aiChoiceIds[id],()=>{invalidateResult(id);updateEnvironment(id);});
 $(id+'Tier').addEventListener('change',()=>{invalidateResult(id);updateEnvironment(id);});updateEnvironment(id);
});
setupMulti('photoKeep');
function summaryText(id,result){
 const analysis=result.analysis||{};
 if(id==='photo')return '번호별로 요청한 대상만 수정하고, 요청하지 않은 얼굴·글자·배경·구도는 유지하도록 정리했어요.';
 if(id==='style')return selectedStyle().title+' · 인물 특징은 알아볼 수 있게, 선택한 변환을 한 장에 담아요.';
 const format=NMDPromptEngine.createFormats.find(f=>f.id===result.summary.format);
 const reference=result.input?.hasDesignReference?(result.input.designReferenceMode==='layout'?'참고 이미지의 구성까지 반영하고 내용은 새로 바꿔요. ':'참고 이미지의 느낌만 담고 배치는 새로 만들어요. '):'';
 return (format&&format.id!=='auto'?format.label+' 형식으로 정리했어요. ':'')+reference+'제작 설명과 표시할 글자를 나눴어요. '+(analysis.products?.length?'제품 외형과 정확한 모델을 보호하는 지시를 포함했어요.':'요청하지 않은 글자나 정보를 임의로 넣지 않도록 했어요.');
}
function presentResult(id,result){
 NMD_RESULTS[id]=result;clearError(id);$(id+'Output').value=result.prompt;
 $(id+'ResultSummary').textContent=summaryText(id,result);
 const list=$(id+'Warnings');list.replaceChildren();(result.warnings||[]).forEach(w=>{const li=document.createElement('li');li.textContent=typeof w==='string'?w:w.message||String(w);list.append(li);});
 $(id+'Handoff').textContent=id==='photo'?'① 표시 없는 원본 ② 저장한 위치 가이드 ③ 복사한 요청문을 AI에 함께 넣으세요.':id==='style'?'선택한 원본 사진과 복사한 요청문을 AI에 함께 넣으세요.':'요청문을 복사해 AI에 붙여넣으세요.'+(result.input?.hasDesignReference?' 여기서 선택한 이미지를 디자인 참고 이미지로 함께 첨부하세요.':'')+(result.input?.hasReference?' 정확한 제품 사진은 제품 참조 이미지로 구분해 함께 첨부하세요.':'');
 const el=$(id+'Result');el.hidden=false;el.classList.add('show');if($(id+'Empty'))$(id+'Empty').hidden=true;
 updateEnvironment(id);
 el.scrollIntoView({behavior:'smooth',block:'start'});el.querySelector('h2')?.focus({preventScroll:true});
}
function copyFallback(id){const r=NMD_RESULTS[id];if(r)copyValue(r.fallback);}
function retryText(id){const r=NMD_RESULTS[id];if(!r)return '';
 return (id==='create'?'이전 결과를 시안으로 추가하지 말고 아래 최초 요청 기준으로 다시 만들어주세요.':'이전 AI 수정 결과를 기준으로 이어서 고치지 말고, 지금 다시 첨부한 표시 없는 최초 원본에서 시작해주세요. 원본과 비교해 요청하지 않은 부분이 바뀌었는지 확인해주세요.')+'\n\n'+r.prompt;
}
function copyRetry(id){copyValue(retryText(id));}
function readSaved(){try{const data=JSON.parse(localStorage.getItem(STORE_KEY)||'[]');return Array.isArray(data)?data.filter(x=>x&&typeof x.prompt==='string'&&typeof x.id==='string').slice(0,24):[];}catch{return [];}}
function writeSaved(items){try{localStorage.setItem(STORE_KEY,JSON.stringify(items));return true;}catch{showPresetToast('이 브라우저에서는 저장할 수 없어요. 요청문을 복사해 보관해주세요.');return false;}}
function saveResult(id){
 const result=NMD_RESULTS[id];if(!result)return;const items=readSaved();
 if(items.some(x=>x.prompt===result.prompt)){showPresetToast('이미 저장한 요청이에요.');return;}
 if(items.length>=24){showPresetToast('최대 24개까지 저장할 수 있어요. 저장한 요청에서 필요한 항목을 정리해주세요.');return;}
 const input=result.input||{},title=id==='create'?input.core:id==='style'?selectedStyle().title:'부분수정 요청';
 const entry={id:Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,7),kind:id,title:(title||'이미지 요청').slice(0,100),ai:aiName(id),date:new Date().toISOString(),prompt:result.prompt};
 if(writeSaved([entry,...items])){showPresetToast('이 브라우저에 저장했어요. 사진은 저장하지 않아요.');renderSaved();}
}
function renderSaved(){
 const items=readSaved(),list=$('savedList');list.replaceChildren();
 if(!items.length){const empty=document.createElement('div');empty.className='saved-empty';const h=document.createElement('h2');h.textContent='다시 쓰고 싶은 요청을 모아두세요.';const p=document.createElement('p');p.textContent='완성한 요청문에서 저장하기를 누르면 여기에 보여요.';const a=document.createElement('a');a.href='#/create';a.className='primary';a.textContent='이미지 제작 시작하기';empty.append(h,p,a);list.append(empty);}
 items.forEach(item=>{
 const card=document.createElement('article');card.className='saved-card';const h=document.createElement('h2');h.textContent=item.title;const meta=document.createElement('p');meta.textContent=({create:'이미지 제작',photo:'부분수정',style:'화풍 만들기'})[item.kind]+' · '+item.ai+' · '+new Date(item.date).toLocaleDateString('ko-KR');
 const actions=document.createElement('div');actions.className='saved-actions';const copy=document.createElement('button');copy.textContent='요청문 복사';copy.className='primary';copy.onclick=()=>copyValue(item.prompt);
 const download=document.createElement('button');download.textContent='텍스트로 보관';download.onclick=()=>{const url=URL.createObjectURL(new Blob([item.prompt],{type:'text/plain;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='내말대로-요청문.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
 const remove=document.createElement('button');remove.textContent='삭제';remove.onclick=()=>{const before=readSaved();if(writeSaved(before.filter(x=>x.id!==item.id))){renderSaved();showPresetToast('요청을 삭제했어요.');const undo=document.createElement('button');undo.textContent='되돌리기';undo.onclick=()=>{const now=readSaved();if(!now.some(x=>x.id===item.id)&&now.length<24&&writeSaved([item,...now])){renderSaved();showPresetToast('요청을 복원했어요.');}};$('toast').append(undo);$('toast').style.pointerEvents='auto';}};
 const details=document.createElement('details');const summary=document.createElement('summary');summary.textContent='요청문 보기';const pre=document.createElement('pre');pre.textContent=item.prompt;details.append(summary,pre);actions.append(copy,download,remove);card.append(h,meta,actions,details);list.append(card);
 });
 $('recentHome').hidden=!items.length;$('recentHome').replaceChildren();if(items.length){const a=document.createElement('a');a.href='#/saved';a.textContent='저장한 요청 '+items.length+'개 · 다시 사용하기 →';$('recentHome').append(a);}
}
window.NMDRouteChanged=route=>{if(route==='saved'||route==='home')renderSaved();};
window.addEventListener('storage',e=>{if(e.key===STORE_KEY)renderSaved();});
renderSaved();
