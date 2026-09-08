const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const source=fs.readFileSync(path.join(__dirname,'../assets/js/photo-editor.js'),'utf8').replace(/\nensurePhotoRegionUI\(\);[^\n]*(?:\r?\n)?$/,'\n');
function harness(){
 const nodes=new Map(),readers=[],images=[],alerts=[];
 class Element{
  constructor(tag='div'){this.tagName=tag;this.children=[];this.dataset={};this.style={};this.value='';this.listeners={};this.attrs={};this.calls=[];this.classes=new Set();this.classList={add:n=>this.classes.add(n),remove:n=>this.classes.delete(n),contains:n=>this.classes.has(n),toggle:(n,on)=>on?this.classes.add(n):this.classes.delete(n)};}
  set innerHTML(v){this.children=[];this._html=v}get innerHTML(){return this._html||''}
  append(...n){this.children.push(...n)}appendChild(n){this.append(n)}
  setAttribute(n,v){this.attrs[n]=v}addEventListener(n,fn){this.listeners[n]=fn}
  focus(){}setPointerCapture(){}getBoundingClientRect(){return {left:0,top:0,width:1000,height:500}}
  getContext(){return new Proxy({}, {get:(_,n)=>(...args)=>this.calls.push([n,...args])})}
  querySelector(){return null}querySelectorAll(){return []}
 }
 const descendants=()=>{const out=[];const walk=n=>{out.push(n);n.children.forEach(walk)};nodes.forEach(walk);return out};
 const document={getElementById:id=>nodes.get(id)||null,createElement:t=>new Element(t),querySelectorAll:q=>q==='[data-photo-region-input]'?descendants().filter(n=>n.dataset.photoRegionInput):[],querySelector:()=>null,body:new Element(),head:new Element(),activeElement:null};
 const window={devicePixelRatio:1,addEventListener(){}};
 const context=vm.createContext({document,window,console,setTimeout,clearTimeout,requestAnimationFrame:()=>{},alert:t=>alerts.push(t),FileReader:class{constructor(){readers.push(this)}readAsDataURL(f){this.result=f.name}},Image:class{constructor(){this.naturalWidth=4000;this.naturalHeight=3000;images.push(this)}},URL:{},vals:()=>[],val:()=>''});
 vm.runInContext(source,context);
 const run=code=>vm.runInContext(code,context),json=code=>JSON.parse(JSON.stringify(run(code)));
 const add=(id,tag)=>{const n=new Element(tag);nodes.set(id,n);return n};
 return {run,json,add,nodes,readers,images,alerts,document,window};
}
function gestureHarness(){
 const h=harness(),canvas=h.add('photoEditorCanvas','canvas');
 h.run('photoSourceImage={naturalWidth:2000,naturalHeight:1000};photoView={scale:.5,minScale:.5,offsetX:0,offsetY:0,stageW:1000,stageH:500,dpr:1};renderPhotoEditor=function(){};bindPhotoEditor();');
 h.fire=(type,id,x,y)=>canvas.listeners[type]({pointerId:id,clientX:x,clientY:y,pointerType:'touch',button:0,preventDefault(){}});
 return h;
}
test('deleting a region keeps the surviving request with its renumbered marks',()=>{
 const h=harness();h.add('photoRegionInputs');h.run("photoRegionCount=2;photoRegionTexts={1:'안경만 추가',2:'딸기만 교체'};photoMarks=[{type:'brush',region:1,width:10,points:[{x:1,y:2}]},{type:'brush',region:2,width:10,points:[{x:30,y:40}]}];renderPhotoRegionInputs();photoActiveRegion=1;deletePhotoRegion();");
 assert.deepEqual(h.json('photoRegionTexts'),{1:'딸기만 교체'});assert.equal(h.run('photoMarks[0].region'),1);assert.equal(h.document.querySelectorAll('[data-photo-region-input]')[0].value,'딸기만 교체');
});
test('clear and cancel never resurrect stale textarea values',()=>{
 const h=harness();h.add('photoRegionInputs');h.add('photoFullEditor');h.run("photoRegionTexts={1:'새 요청'};renderPhotoRegionInputs();clearPhotoMarks();");assert.equal(h.run('photoRegionTexts[1]'),'');
 h.run("photoEditorSnapshot={marks:[],regionCount:1,activeRegion:1,texts:{1:'원래 요청'},confirmed:false};photoRegionTexts={1:'수정 중 요청'};renderPhotoRegionInputs();cancelPhotoEditor();");assert.equal(h.run('photoRegionTexts[1]'),'원래 요청');assert.equal(h.document.querySelectorAll('[data-photo-region-input]')[0].value,'원래 요청');
});
test('snapshot cloning never aliases brush points or rectangle geometry',()=>{
 const h=harness();h.run("photoMarks=[{type:'brush',region:2,width:9,points:[{x:100,y:200}]},{type:'rect',region:3,width:8,x1:4,y1:5,x2:60,y2:70}];const saved=clonePhotoMarks(photoMarks);photoMarks[0].points[0].x=999;photoMarks[1].x2=900;");assert.equal(h.run('saved[0].points[0].x'),100);assert.equal(h.run('saved[1].x2'),60);
});
test('one finger stores original coordinates and CSS brush width',()=>{
 const h=gestureHarness();h.fire('pointerdown',1,100,80);h.fire('pointermove',1,110,90);h.fire('pointerup',1,110,90);
 assert.deepEqual(h.json('photoMarks[0]'),{type:'brush',region:1,width:28,points:[{x:200,y:160},{x:220,y:180}]});
});
test('two fingers zoom without accidental strokes after lifting one finger',()=>{
 const h=gestureHarness();h.fire('pointerdown',1,100,100);h.fire('pointerdown',2,200,100);h.fire('pointermove',2,300,100);assert.equal(h.run('photoView.scale'),1);h.fire('pointerup',1,100,100);h.fire('pointermove',2,320,100);h.fire('pointerup',2,320,100);assert.equal(h.run('photoMarks.length'),0);assert.equal(h.run('photoCurrentStroke'),null);
});
test('cancelled pointers and tapped rectangles never create valid regions',()=>{
 const h=gestureHarness();h.fire('pointerdown',1,100,100);h.fire('pointermove',1,140,120);h.fire('pointercancel',1,140,120);assert.equal(h.run('photoMarks.length'),0);
 h.run("photoMode='rect'");h.fire('pointerdown',2,100,100);h.fire('pointerup',2,100,100);assert.equal(h.run('photoMarks.length'),0);assert.equal(h.run('photoRegionCount'),1);
});
test('rectangles number automatically and cancelled extra regions roll back',()=>{
 const h=gestureHarness();h.run("photoMode='rect'");h.fire('pointerdown',1,100,100);h.fire('pointermove',1,150,150);h.fire('pointerup',1,150,150);
 h.fire('pointerdown',2,200,100);h.fire('pointermove',2,250,150);h.fire('pointerup',2,250,150);assert.deepEqual(h.json('photoMarks.map(m=>m.region)'),[1,2]);
 h.fire('pointerdown',3,300,100);h.fire('pointercancel',3,300,100);assert.equal(h.run('photoRegionCount'),2);
});
test('undo affects the selected region and preserves other regions',()=>{
 const h=harness();h.run("photoRegionCount=2;photoActiveRegion=1;photoMarks=[{type:'brush',region:1,width:2,points:[{x:1,y:1}]},{type:'brush',region:2,width:2,points:[{x:5,y:5}]},{type:'brush',region:1,width:2,points:[{x:9,y:9}]}];undoPhotoMark();");assert.deepEqual(h.json('photoMarks.map(m=>[m.region,m.points[0].x])'),[[1,1],[2,5]]);
});
test('guide keeps original dimensions and labels each group once',()=>{
 const h=harness();h.run("photoSourceImage={naturalWidth:6000,naturalHeight:4000};photoView.minScale=.1;photoMarks=[{type:'rect',region:1,x1:100,y1:200,x2:400,y2:500,width:30},{type:'brush',region:1,width:140,points:[{x:120,y:230}]}];");
 const guide=h.run('createOriginalGuideCanvas()');assert.equal(guide.width,6000);assert.equal(guide.height,4000);assert.deepEqual(guide.calls.find(c=>c[0]==='drawImage').slice(2),[0,0,6000,4000]);assert.equal(guide.calls.filter(c=>c[0]==='fillText').length,1);assert.deepEqual(guide.calls.find(c=>c[0]==='fillRect').slice(1),[100,200,300,300]);
});
test('newest successful upload wins and failures preserve the previous source',()=>{
 const h=harness();['photoFileName','photoEmpty','photoSummary','photoResolutionText','photoGuideBadge','photoEditGuideBtn','photoDownloadGuideBtn'].forEach(id=>h.add(id));
 h.run("loadPhotoFile({target:{files:[{name:'old.png',type:'image/png'}]}})");h.readers[0].onload();h.run("loadPhotoFile({target:{files:[{name:'latest.png',type:'image/png'}]}})");h.readers[1].onload();h.images[1].onload();h.images[0].onload();assert.equal(h.run('photoSourceName'),'latest.png');assert.equal(h.run('photoOriginalFile.name'),'latest.png');
 h.run("loadPhotoFile({target:{files:[{name:'broken.png',type:'image/png'}]}})");h.readers[2].onload();h.images[2].onerror();assert.equal(h.run('photoSourceName'),'latest.png');assert.equal(h.run('photoOriginalFile.name'),'latest.png');assert.equal(h.alerts.length,1);
});
test('toolbar size changes rescale the backing canvas while keeping marks in original coordinates',()=>{
 const h=gestureHarness(),stage=h.add('photoEditorStage'),editor=h.add('photoFullEditor');editor.classList.add('show');
 stage.getBoundingClientRect=()=>({width:1000,height:400});
 h.run("photoMarks=[{type:'rect',region:1,x1:100,y1:200,x2:400,y2:500,width:30}];syncPhotoViewport()");
 assert.equal(h.nodes.get('photoEditorCanvas').width,1000);assert.equal(h.nodes.get('photoEditorCanvas').height,400);
 assert.equal(h.run('photoView.minScale'),.4);assert.equal(h.run('photoView.scale'),.4);
 assert.deepEqual(h.json('photoMarks[0]'),{type:'rect',region:1,x1:100,y1:200,x2:400,y2:500,width:30});
});
