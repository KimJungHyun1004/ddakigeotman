'use strict';
// Shared UI primitives and a single URL-based router. No runtime script loading.
const AI_URLS = {GPT:'https://chatgpt.com/', Gemini:'https://gemini.google.com/', 'Google Flow':'https://labs.google/fx/tools/flow/', 'Claude Code':'https://claude.ai/code'};
function val(id){return document.querySelector('#'+id+' button.active')?.dataset.v||'';}
function vals(id){return Array.from(document.querySelectorAll('#'+id+' button.active'), el=>el.dataset.v);}
function setupSingleChoice(id,change){
 const wrap=document.getElementById(id);if(!wrap)return;
 const sync=()=>wrap.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.classList.contains('active'))));
 sync();wrap.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||!wrap.contains(b))return;
 wrap.querySelectorAll('button').forEach(x=>x.classList.toggle('active',x===b));sync();change?.(b.dataset.v,b);});
}
function setupMulti(id){const wrap=document.getElementById(id);if(!wrap)return;
 wrap.querySelectorAll('button').forEach(b=>{b.setAttribute('aria-pressed',String(b.classList.contains('active')));b.type='button';});
 wrap.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;b.classList.toggle('active');b.setAttribute('aria-pressed',String(b.classList.contains('active')));window.NMDPhotoChanged?.();});
}
function normalizeSize(raw){raw=(raw||'').trim();const m=raw.toUpperCase().match(/\b(A[1-6])\b/);const sizes={A1:[594,841],A2:[420,594],A3:[297,420],A4:[210,297],A5:[148,210],A6:[105,148]};if(!m)return raw;
 let [w,h]=sizes[m[1]];const landscape=/가로|landscape/i.test(raw);if(landscape)[w,h]=[h,w];return m[1]+' '+(landscape?'가로':'세로')+' ('+w+'×'+h+'mm)';}
let toastTimer;
function showPresetToast(message){const el=document.getElementById('toast');if(!el)return;el.textContent=message;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),3600);}
async function copyValue(text,source){
 if(!text?.trim()){showPresetToast('먼저 요청문을 만들어주세요.');return false;}
 try{await navigator.clipboard.writeText(text);showPresetToast('복사했어요. AI에 붙여넣으세요.');return true;}
 catch(e){if(source){source.focus();source.select();showPresetToast('자동 복사가 막혀 있어요. 선택된 요청문을 직접 복사해주세요.');}
 else {const box=document.createElement('textarea');box.className='manual-copy';box.value=text;box.setAttribute('aria-label','직접 복사할 요청문');document.querySelector('.module.active .result.show, .page-screen.active')?.append(box);box.focus();box.select();showPresetToast('선택된 요청문을 직접 복사해주세요.');}return false;}
}
function copyText(id){const el=document.getElementById(id);return copyValue(el?.value,el);}
const NMD_ROUTES={home:'home',create:'module-create',photo:'module-photo',style:'module-style',saved:'page-saved',help:'page-help'};
let currentScreen='home';
function routeName(){const name=location.hash.replace(/^#\/?/,'');return Object.hasOwn(NMD_ROUTES,name)?name:'home';}
function renderRoute(focus=true){
 const route=routeName(),id=NMD_ROUTES[route];
 if(document.getElementById('photoFullEditor')?.classList.contains('show')&&currentScreen!==id)cancelPhotoEditor();
 document.querySelectorAll('.page-screen,.module').forEach(el=>{const active=el.id===id;el.classList.toggle('active',active);el.hidden=!active;});
 currentScreen=id;
 document.querySelectorAll('[data-route]').forEach(el=>{const active=el.dataset.route===route;el.classList.toggle('active',active);if(active)el.setAttribute('aria-current','page');else el.removeAttribute('aria-current');});
 const title=document.querySelector('#'+id+' h1');document.title=(route==='home'?'AI가 멋대로 말고, 내말대로.':title?.textContent||'이미지 작업')+' | 내말대로';
 if(focus){window.scrollTo({top:0,behavior:'instant'});title?.focus({preventScroll:true});}
 window.NMDRouteChanged?.(route);
}
function navigate(name){const target=Object.hasOwn(NMD_ROUTES,name)?name:'home';if(routeName()===target){renderRoute();return;}location.hash='/'+target;}
function openModule(name){navigate(({protect:'photo',recover:'photo',similar:'style',video:'help'})[name]||name);}
function switchFreeTool(name){openModule(name);}
function goHome(){navigate('home');}
function goBack(){navigate('home');}
function openPage(name){navigate(name==='saved'?'saved':'help');}
document.querySelector('.skip-link')?.addEventListener('click',e=>{e.preventDefault();const main=document.getElementById('mainContent');main.tabIndex=-1;main.focus();});
window.addEventListener('hashchange',()=>renderRoute());
renderRoute(false);
