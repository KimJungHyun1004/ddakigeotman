const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.join(__dirname,'..'),html=fs.readFileSync(path.join(root,'index.html'),'utf8');
function router(hash=''){
 const nodes=Object.fromEntries(['home','module-create','module-photo','module-style','page-saved','page-help'].map(id=>[id,{id,hidden:false,classList:{toggle(name,on){this[name]=on;}},focus(){}}]));
 const links=['create','photo','style'].map(route=>({dataset:{route},attrs:{},classList:{toggle(){}},setAttribute(k,v){this.attrs[k]=v;},removeAttribute(k){delete this.attrs[k];}}));
 let editorOpen=false,cancelled=0;
 const document={title:'',querySelectorAll(s){return s==='[data-route]'?links:Object.values(nodes);},querySelector(s){return s==='.skip-link'?null:{textContent:'title',focus(){}};},getElementById(id){return id==='photoFullEditor'?{classList:{contains(){return editorOpen;}}}:nodes[id];}};
 const context={document,location:{hash},window:{addEventListener(){},scrollTo(){}},setTimeout,clearTimeout,Object,cancelPhotoEditor(){editorOpen=false;cancelled++;}};
 vm.createContext(context);vm.runInContext(fs.readFileSync(path.join(root,'assets/js/app-core.js'),'utf8'),context);
 return {context,nodes,links,setEditorOpen(){editorOpen=true;},cancelled:()=>cancelled};
}
test('all three deep links restore exactly one screen on initial load',()=>{
 for(const route of ['create','photo','style']){
  const {nodes,links}=router('#/'+route);
  assert.deepEqual(Object.values(nodes).filter(n=>!n.hidden).map(n=>n.id),['module-'+route]);
  assert.equal(links.find(l=>l.dataset.route===route).attrs['aria-current'],'page');
 }
});
test('URL restoration preserves drafts instead of recreating screens',()=>{
 const {context,nodes}=router('#/create');nodes['module-create'].draft='망고빙수 8,900원';
 for(const route of ['style','photo','style','create']){
  context.location.hash='#/'+route;context.renderRoute();
  assert.equal(Object.values(nodes).filter(n=>!n.hidden).length,1);
  assert.equal(nodes['module-'+route].hidden,false);
 }
 assert.equal(nodes['module-create'].draft,'망고빙수 8,900원');
});
test('leaving the photo route cancels the editor and releases scroll lock',()=>{
 const r=router('#/photo');r.setEditorOpen();r.context.location.hash='#/style';r.context.renderRoute();
 assert.equal(r.cancelled(),1);assert.equal(r.nodes['module-style'].hidden,false);
});
test('unknown and inherited-property URLs fall back safely',()=>{
 for(const hash of ['#/missing','#/__proto__','#/constructor'])assert.equal(router(hash).nodes.home.hidden,false);
});
test('custom A-series dimensions preserve requested orientation',()=>{
 const {context}=router();
 assert.equal(context.normalizeSize('A1 가로'),'A1 가로 (841×594mm)');
 assert.equal(context.normalizeSize('A4'),'A4 세로 (210×297mm)');
 assert.equal(context.normalizeSize('1080×1920px'),'1080×1920px');
});
test('static app IDs and scripts have no collisions or execution-order race',()=>{
 const ids=Array.from(html.matchAll(/\bid="([^"]+)"/g),m=>m[1]);
 assert.equal(ids.length,new Set(ids).size);
 const scripts=Array.from(html.matchAll(/<script defer src="([^"]+)"/g),m=>m[1].split('?')[0]);
 assert.deepEqual(scripts.map(s=>path.basename(s)),['prompt-engine.js','style-catalog.js','app-core.js','photo-editor.js','app.js']);
 for(const file of scripts)assert.ok(fs.existsSync(path.join(root,file)),file);
 for(const file of ['app-core.js','app.js'])assert.doesNotMatch(fs.readFileSync(path.join(root,'assets/js',file),'utf8'),/document\.write/);
});
test('all local assets referenced by HTML exist',()=>{
 for(const match of html.matchAll(/(?:src|href)="(\.\/[^"]+)"/g))assert.ok(fs.existsSync(path.join(root,match[1].split('?')[0])),match[1]);
});
test('the full-screen editor markup is present with every canvas control',()=>{
 for(const id of ['photoFullEditor','photoEditorCanvas','photoEditorStage','photoEditorConfirm','photoBrushTools','photoEditorTip'])assert.ok(html.includes('id="'+id+'"'),id);
});
