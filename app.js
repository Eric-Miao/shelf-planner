import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {candidateLibrary} from './candidates.js'
import {createStore} from './storage.js'
let store
const $=id=>document.getElementById(id),names=['顶层','第二层','第三层','底层'],palette=['#acbda6','#e2c49e','#e9e4d9','#90acbb','#ca927b']
let ys,customRack=false
if(!Element.prototype.replaceChildren)Element.prototype.replaceChildren=function(...children){this.textContent='';this.append(...children)}
for(let dialog of document.querySelectorAll('dialog'))if(!dialog.showModal){
 dialog.showModal=()=>{dialog.open=true;dialog.setAttribute('open','')}
 dialog.close=value=>{dialog.returnValue=value||'';dialog.open=false;dialog.removeAttribute('open');dialog.onclose?.()}
}
const models=[
 {id:'ikea',group:'IKEA',dimensions:'60 × 35 × 148 cm',title:'LERBERG 勒伯格',brand:'IKEA　/　601.685.29',key:'layerV1',sizes:[[56,13,25],[56,18,31],[56,23,31],[56,29,42]]},
 {id:'custom',group:'Customize',dimensions:'95 × 50 cm',title:'定制四层柜',brand:'CUSTOMIZE　/　01',key:'layerCustom1',sizes:[[95,50,50],[95,50,49],[95,50,49],[95,50,43]]}
]
let model,cache={},testing=false

let sizes,measured=false,sel=2,plan=0,boxes,view=0,angle=.48,tilt=.19,empty=false
function divide(i,b){
 b[7]=null
 let [W,D,H]=sizes[i],n=b[3]||1,r=b[5]
 const floor=x=>Math.max(3,Math.floor(x*10+1e-6)/10)
 b[0]=floor((W-2-(n-1))/n);b[1]=floor(D-1);b[2]=n===1&&r===1?H:floor((H-2)/r)
}
let kinds,curtain
const types=['斜口堆叠盒','抽屉盒','带盖箱']
function preset(p){
kinds=p===1?[0,1,0,1]:[2,2,2,2]
plan=p;empty=false
boxes=sizes.map(([w,d,h],i)=>{
let n=[[3,2,2,1],[3,3,3,3],[1,1,1,1],[0,0,0,0]][p][i]
if(p===2||p===0&&n===1){let b=[0,0,0,1,[1,2,0,1][i],1,true];divide(i,b);return b}
if(p===1){
 let b=[0,0,0,Math.min(customRack?[5,5,5,4][i]:4,Math.floor((w-1)/4)),[1,2,0,1][i],Math.min(customRack?[3,4,4,3][i]:[2,3,3,4][i],Math.floor((h-2)/3)),true]
 divide(i,b);return b
}
return [Math.max(3,Math.floor((w-2-Math.max(0,n-1))/(n||2))),Math.max(1,Math.floor(d-1)),Math.max(3,Math.min(Math.floor(h-2),[11,17,21,29][i])),n,[1,2,0,1][i],1,true]
})
}
function selectModel(index){
 model=models[index];customRack=model.group==='Customize'
 let saved=cache[model.key];if(testing&&saved)saved=JSON.parse(JSON.stringify(saved))
 try{saved??=JSON.parse(store.getItem(model.key))}catch{}
 sel=2;measured=false;sizes=model.sizes.map(r=>r.slice())
 preset(customRack?1:0)
 curtain={show:false,rod:customRack?101:60,drop:0,full:1.5,tone:0,opening:0}
if(saved){
 ({boxes,sizes,measured,plan,sel=2}=saved)
 kinds=saved.kinds||boxes.map(b=>b[5]>1?1:2)
 if(saved.curtain)curtain=saved.curtain
}
$('fabric').hidden=!curtain.show
 for(let b of boxes){b[5]??=1;b[6]??=true;if(plan===2&&b[6])divide(boxes.indexOf(b),b)}
 for(let item of models){
 let active=item===model
 $(item.id).classList.toggle('on',active)
 $(item.id).setAttribute('aria-pressed',active)

 }
 $('ikeaInfo').hidden=customRack;$('customInfo').hidden=!customRack
 let title=document.querySelector('article h1')
 title.textContent=model.title;title.previousElementSibling.textContent=model.brand
 title.nextElementSibling.textContent=model.dimensions+'　·　白色'
 panX=panY=view=0;angle=customRack?.36:.48;tilt=customRack?.13:.19;empty=false
 refresh()
}

let renderer
try{renderer=new T.WebGLRenderer({canvas:$('c'),antialias:true,alpha:true})
renderer.setPixelRatio(Math.min(MINITOOL?1.5:2,devicePixelRatio))
}catch{ $('noGL').hidden=false }
$('c').addEventListener('webglcontextlost',e=>{e.preventDefault();$('noGL').hidden=false})
$('c').addEventListener('webglcontextrestored',()=>{$('noGL').hidden=false;if(renderer){$('noGL').hidden=true;refresh()}})
const scene=new T.Scene(),cam=new T.OrthographicCamera(-100,100,100,-100,1,900),group=new T.Group()
scene.add(group,new T.HemisphereLight(0xfffaf2,0xe1dfda,1.65))
let light=new T.DirectionalLight(0xfff9ef,2.05);light.position.set(-80,150,80);scene.add(light)
let tex=document.createElement('canvas');tex.width=tex.height=128
let ctx=tex.getContext('2d'),grad=ctx.createRadialGradient(64,64,0,64,64,64)
grad.addColorStop(0,'#30281988');grad.addColorStop(1,'#30281900');ctx.fillStyle=grad;ctx.fillRect(0,0,128,128)
let shadow=new T.CanvasTexture(tex)
function shade(x,y,z,w,d){
let o=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:shadow,transparent:true,depthWrite:false}))
o.rotation.x=-Math.PI/2;o.position.set(x,y,z);group.add(o)
}
function block(x,y,z,w,h,d,color='#fafafa',r=.22){
let o=new T.Mesh(new RoundedBoxGeometry(w,h,d,2,r),new T.MeshStandardMaterial({color,roughness:.85}));o.position.set(x,y,z);group.add(o);return o
}
function fit(i){
let [w,d,h,n]=boxes[i],[W,D,H]=sizes[i]
return [+(W-w*n-Math.max(0,n-1)).toFixed(2),+(D-d).toFixed(2),+(H-h*boxes[i][5]).toFixed(2)]
}
function valid(i){return fit(i).every(x=>x>=0)}
function openBin(x,y,z,w,d,h,col){
 let t=Math.min(.38,w*.065,d*.07,h*.07),front=z+d/2,back=z-d/2
 block(x,y+t/2,z,w,t,d,col,.12)
 block(x,y+h/2,back+t/2,w,h,t,col,.12)
 let lip=h*.38,shift=Math.min(d*.13,h*.17)
 let face=block(x,y+lip/2,front-t/2-shift/2,w,Math.hypot(lip,shift),t,col,.1)
 face.rotation.x=Math.atan2(shift,lip)
 block(x,y+lip,front-t/2,w,t,t*1.35,col,.14)
 let shape=new T.Shape()
 shape.moveTo(0,0);shape.lineTo(d-shift,0);shape.lineTo(d,lip);shape.lineTo(d*.68,lip)
 shape.quadraticCurveTo(d*.6,lip,d*.56,h*.55);shape.lineTo(d*.39,h-t);shape.lineTo(0,h-t);shape.closePath()
 for(let side of [-1,1]){
 let geo=new T.ExtrudeGeometry(shape,{depth:t,bevelEnabled:false,curveSegments:5})
 let wall=new T.Mesh(geo,new T.MeshStandardMaterial({color:col}))
 wall.rotation.y=-Math.PI/2;wall.position.set(x+(side===1?w/2:-w/2+t),y,back);group.add(wall)
 block(x+side*(w/2-t),y+h-t/2,back+.195*d,2*t,t,d*.39,col,.1)
 }
 block(x,y+t+.02,z,w-2*t,.035,d-2*t-shift,new T.Color(col).multiplyScalar(.61),0)
}
function railHeight(){return customRack?14+sizes.slice(1).reduce((n,b)=>n+b[2],0)+2:148}
const rake=20/148
function frontAt(y){return customRack?25:17.5-y*rake}
function slopeFactor(){return customRack?1:Math.hypot(1,rake)}
function lengthCm(){return curtain.drop||+((railHeight()-2)*slopeFactor()).toFixed(1)}
function hemGap(){return +(railHeight()-lengthCm()/slopeFactor()).toFixed(1)}
function boxFront(i,d,y){
 if(customRack)return 25
 let front=frontAt(y)-1.35
 return curtain.show?Math.min(front,-16.75+d+.15):front
}
function orderText(){return '对开两片 · 每片平铺宽 '+Math.ceil(curtain.rod*curtain.full/2)+' × 长 '+lengthCm()+' cm'}
let fabricMeshes=[]
function hang(){
 const first=group.children.length
 const {rod,opening,tone,full}=curtain,top=railHeight(),height=lengthCm()
 const halfFrame=customRack?49:29.25,track=frontAt(top)+.42
 // A fixed support spans both posts even when the moving track is shorter.
 block(0,top-.48,track,Math.max(halfFrame*2+1,rod),.96,.9,'#d9d5ca',.13)
 for(let side of [-1,1]){
  block(side*halfFrame,top-.65,track-.54,1.38,1.45,1.85,'#afa999',.18)
  let width=rod/2*(1-.86*opening/100),cx=side*(rod-width)/2
  let geo=new T.PlaneGeometry(width,height,144,128),v=geo.attributes.position
  for(let j=0;j<v.count;j++){
   const u=v.getX(j)/width+.5,t=Math.max(0,Math.min(1,.5-v.getY(j)/height))
   const x=v.getX(j)+cx,run=t*height,down=Math.min(top,run/slopeFactor()),y=top-down
   let phase=u*Math.PI*2*Math.round(rod/12)+.23*Math.sin(t*4+u*8)
   const gather=1-Math.exp(-run/3)
   let z=frontAt(y)+.42
   if(!customRack&&!empty){
    // Keep the sides on the guides and ease the cloth over projecting box rims.
    boxes.forEach(([w,d,h,n,k,r],i)=>{
     if(!n||!valid(i))return
     let margin=Math.abs(x)-(n*w+n-1)/2
     if(margin>=1.2)return
     let above=Math.max(0,y-ys[i]-h*r)
     let contact=boxFront(i,d,ys[i])+.31-above*.66
     z+=Math.max(0,contact-z)*(1-Math.max(0,margin)/1.2)
    })
   }
   const edge=Math.min(1,Math.abs(Math.abs(x)-halfFrame)/2.5)
   const fold=(1+Math.sin(phase))*(.33+full*.36)*gather*edge
   z+=fold+Math.max(0,run-top*slopeFactor())
   v.setXYZ(j,x,y,z)
  }
  geo.computeVertexNormals()
  let cloth=new T.Mesh(geo,new T.MeshStandardMaterial({color:['#e7d9bf','#9cae98','#96acbd'][tone],side:T.DoubleSide,roughness:1}))
  group.add(cloth)
 }
 fabricMeshes=group.children.slice(first)
}
function build(){
if(!renderer)return
 fabricMeshes=[]
for(let o of group.children){o.geometry.dispose();o.material.dispose()}group.clear()
ys=[135,101,67,22]
if(customRack){
 ys[3]=5
 for(let i=2;i>=0;i--)ys[i]=ys[i+1]+sizes[i+1][2]+3
 const height=ys[0]+2
 shade(4,0,0,162,99)
 for(let x of [-49,49])for(let z of [-23.5,23.5]){
 block(x,height/2,z,3,height,3,'#f9f9f6',.22)
 block(x,height,z,3.05,.32,3.05,'#67645b')
 block(x,.32,z,3.1,.64,3.1,'#544f44')
 shade(x,.05,z,17,12)
 }
}else{
shade(4,0,0,110,65)
for(let x of [-29.25,29.25]){
block(x,74,-16.75,1.5,148,1.5)
block(x,74,6.75,1.5,Math.hypot(148,20),1.5).rotation.x=-Math.atan(rake)
block(x,147.25,-10,1.5,1.5,13.5)
for(let z of [-16.75,16.75])shade(x,.05,z,12,10)
}
}
ys.forEach((y,i)=>{
let d=33.5-y*20/148,z=-16.75+d/2
if(customRack){
 d=50;z=0
 block(0,y-1.5,0,95,3,50,'#f7f7f3')
 for(let x of [-49,49])block(x,y-1.5,0,3,3,44)
 block(0,y-1.8,25.05,94,.4,.14,i===sel?'#30866a':'#d5d4ce')
}else{
block(0,y-.96,z,57.2,1.88,d)
block(0,y,z,55.8,.12,d-1,'#d5d6d1')
for(let x of [-29.25,29.25])block(x,y-1,z,1.7,2,d+1)
if(i===sel)block(0,y-.9,z+d/2+.1,57,.48,.2,'#30866a')
}
let [w,b,h,n,k,r]=boxes[i]
if(empty||!valid(i))return
let base=y
for(let t=0;t<r;t++)for(let j=0;j<n;j++){
y=base+t*h
let x=(j-(n-1)/2)*(w+1),Z=boxFront(i,b,base)-b/2,col=palette[k]
if(!t)shade(x,y+.12,Z,w*1.5,b*1.45)
if(kinds[i]===0){openBin(x,y,Z,w,b,h,col);continue}
block(x,y+h/2,Z,w-.5,h-.3,b-.5,col,1)
block(x,y+h-1.35,Z,w-.32,.35,b-.32,new T.Color(col).multiplyScalar(.69))
block(x,y+h-.6,Z,w,1.2,b,col,.45)
if(kinds[i]===1){
block(x,y+h*.49,Z+b/2-.16,w-.86,h-.8,.32,col,.28)
block(x,y+h*.56,Z+b/2+.04,Math.min(w*.48,6),Math.min(.85,h*.17),.18,'#615b50',.2)
continue
}
let a=Math.min(8,w*.45),Y=y+h*.65
block(x,Y,Z+b/2-.22,a,1.85,.24,new T.Color(col).multiplyScalar(.55),.6)
block(x,Y,Z+b/2-.07,a-.5,1.36,.15,'#544f44',.6)
}
})
if(curtain.show)hang()
draw()
}
let panX=0,panY=0,mode='pan'
function draw(){
if(!renderer)return
let W=$('stage').clientWidth,H=$('stage').clientHeight,narrow=W<560,s=Math.min((H-(narrow?142:115))/173,W/114),offset=narrow?4:-8
if(renderer.domElement.width!==Math.floor(W*renderer.getPixelRatio())||renderer.domElement.height!==Math.floor(H*renderer.getPixelRatio()))renderer.setSize(W,H,false)
let mid=74
cam.left=-W/2/s;cam.right=-cam.left;cam.top=H/2/s;cam.bottom=-cam.top
cam.position.set(380*Math.sin(angle)*Math.cos(tilt),mid+380*Math.sin(tilt),380*Math.cos(angle)*Math.cos(tilt));cam.lookAt(0,mid,0);cam.updateProjectionMatrix()
cam.updateMatrixWorld()
let bounds=new T.Box3()
for(let obj of group.children){
 if(obj.material.map===shadow)continue
 obj.updateMatrixWorld()
 obj.geometry.computeBoundingBox()
 let box=obj.geometry.boundingBox
 for(let x of [box.min.x,box.max.x])for(let y of [box.min.y,box.max.y])for(let z of [box.min.z,box.max.z]){
 bounds.expandByPoint(new T.Vector3(x,y,z).applyMatrix4(obj.matrixWorld).applyMatrix4(cam.matrixWorldInverse))
 }
}
let center=bounds.getCenter(new T.Vector3()),size=bounds.getSize(new T.Vector3())
if(customRack||curtain.show){
 const labelW=Math.max(...[...$('tags').children].map(el=>el.offsetWidth))
 s=Math.min((H-(W<950?166:119))/size.y,(W-2*(labelW+W*.032+6))/size.x,(H-120)/190,W/152)
 offset=W<950?15:-5
 cam.left=-W/2/s;cam.right=-cam.left;cam.top=H/2/s;cam.bottom=-cam.top
}
let limitX=Math.max(0,(W-size.x*s)/2-10),limitY=Math.max(0,(H-size.y*s)/2-5)
panX=T.MathUtils.clamp(panX,-limitX,limitX)
panY=T.MathUtils.clamp(panY,-limitY-offset,limitY-offset)
let dx=center.x-panX/s,dy=center.y+(offset+panY)/s
cam.left+=dx;cam.right+=dx;cam.top+=dy;cam.bottom+=dy;cam.updateProjectionMatrix()
renderer.render(scene,cam)
let tags=[...$('tags').children],gap=Math.min(36,W*.032),half=size.x*s/2,cx=W/2+panX
let width=Math.max(...tags.map(el=>el.offsetWidth))
let left=cx+half+gap+width>W-5&&cx>W/2+2
let last=0
tags.forEach((el,i)=>{
 el.classList.toggle('left',left)
 let x=left?cx-half-gap-el.offsetWidth:cx+half+gap
 el.style.left=T.MathUtils.clamp(x,4,W-el.offsetWidth-4)+'px'
 let y=H/2+dy*s+(mid-ys[i]-(customRack?Math.min(21,sizes[i][2]*.42):4))*s*Math.cos(tilt)
 y=Math.max(last+el.offsetHeight/2+3,y)
 el.style.top=y+'px'
 last=y+el.offsetHeight/2
})
}
function buttons(id,labels,active,fn){
$(id).replaceChildren(...labels.map((label,i)=>{let b=document.createElement('button');b.innerHTML=label;b.className=(active===i?'on ':'')+(id==='tags'?'tag':'');b.onclick=()=>{fn(i);refresh()};return b}))
}
function custom(){plan=-1;empty=false}
function changeGrid(n,r){
 let b=boxes[sel]
 b[3]=Math.min(12,Math.max(1,Math.round(n)))
 b[5]=Math.min(12,Math.max(1,Math.round(r)))
 if(b[6])divide(sel,b)
 custom();refresh()
}
for(let [id,label,key] of [['cols','横向列数',3],['rows','纵向层数',5]]){
 let el=$(id)
 el.innerHTML='<span>'+label+'</span><button>−</button><input type=number min=1 max=12 aria-label="'+label+'"><button>+</button>'
 function set(v){let b=boxes[sel];changeGrid(key===3?v:b[3]||1,key===5?v:b[5])}
 el.children[1].onclick=()=>set(boxes[sel][key]-1)
 el.children[3].onclick=()=>set(boxes[sel][key]+1)
 el.children[2].onchange=e=>set(+e.target.value||1)
 el.children[2].onkeydown=e=>{if(e.key==='Enter')e.target.blur()}
}
$('auto').onchange=e=>{
 let b=boxes[sel];b[6]=e.target.checked
 if(b[6])divide(sel,b)
 custom();refresh()
}
function fabricUI(){
 $('show').checked=curtain.show
 $('config').textContent='尺寸与开合 '+($('fabric').hidden?'▾':'▴')
 for(let id of ['rod','full','opening'])$(id).value=curtain[id]
 $('resetDrop').hidden=!curtain.drop; $('drop').value=lengthCm();$('tone').selectedIndex=curtain.tone
 $('order').textContent=orderText()
 let gap=hemGap()
 $('hint').textContent=(customRack?'架顶固定，沿正面垂直下落':'架顶固定，沿前柱斜挂，帘长按斜面估算')+'，'+(gap<0?'拖地 '+(-gap):'离地 '+gap)+' cm。'+(curtain.rod<(customRack?101:60)?'挂杆可能偏窄。':'')+'架顶以上不遮挡。下单前沿帘面实测挂点至下摆，成品尺寸不含缝份。'
}
$('resetDrop').onclick=()=>{curtain.drop=0;refresh()}
$('config').onclick=()=>{$('fabric').hidden=!$('fabric').hidden;fabricUI()}
$('show').onchange=e=>{curtain.show=e.target.checked;$('fabric').hidden=!curtain.show;refresh()}
for(let id of ['rod','drop','full','tone','opening']){
 $(id)[id==='opening'?'oninput':'onchange']=e=>{
 let el=e.target
 if(!el.value||!el.validity.valid){fabricUI();return}
 curtain[id]=id==="tone"?el.selectedIndex:+el.value
 if(id==='opening'){
  if(renderer&&curtain.show){
   for(let mesh of fabricMeshes){group.remove(mesh);mesh.geometry.dispose();mesh.material.dispose()}
   hang();draw()
  }
  try{store.setItem(model.key,JSON.stringify(cache[model.key]))}catch{}
  return
 }
 refresh()
 }}
$('all').onclick=()=>{kinds.fill(kinds[sel]);empty=false;refresh()}
function refresh(){
fabricUI()
buttons('kinds',types.map((t,i)=>'<svg viewBox="0 0 48 32" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="'+['M3 16L13 15 23 4H44V24L34 30H7Z M3 16L31 17 35 30 M31 17L38 5 M13 15V6L23 4','M4 9H35V30H4Z M4 9L14 3H44V24L35 30V9L44 3 M7 12H32V27H7Z M16 16H23','M5 13V30H35L44 24V8 M3 8H35L45 3H14Z M3 8V13H35L45 8V3 M35 8V13 M15 19H24'][i]+'"/></svg>'+t),kinds[sel],i=>{kinds[sel]=i;empty=false;refresh()})
let row=boxes[sel],[w,d,h,n,k]=row,[W,D,H]=sizes[sel],f=fit(sel),m=d>D||h>H?0:Math.floor((W+1)/(w+1)+1e-9)
if(!testing)cache[model.key]={boxes,sizes,plan,measured,sel,kinds,curtain}
if(!testing)try{store.setItem(model.key,JSON.stringify(cache[model.key]));store.setItem('layerSelected',model.id)}catch{}
$('total').textContent='可放 '+boxes.reduce((s,b,i)=>s+(valid(i)?b[3]*b[5]:0),0)+' 个箱子'
buttons('plans',['均衡搭配','小物堆叠','大箱收纳','空架'].map((t,i)=>'<div class=mini>'+[2,3,1,1].map((a,j)=>j===i?Array.from({length:a},(_,l)=>'<i style="width:'+([25,16,49,52][i])+'px;height:'+([21+l*7,19,28,24][i])+'px;'+(i===3?'background:white;border:dashed 1px #999':'')+'"></i>').join(''):'').join('')+'</div>'+t),plan,preset)
buttons('levels',names,sel,i=>sel=i)
buttons('tags',names.map((name,i)=>'<b>'+name+' <em>cm</em></b><span>'+sizes[i].map((v,j)=>'<span>'+(i===0&&j===2?'限高':'宽深高'[j])+' '+v+'</span>').join('')+'</span>'),sel,i=>sel=i)
$('legend').textContent=measured?'可用净尺寸 · 已保存':customRack?'按图规划 · 请复核净尺寸':'可用净尺寸 · 估算'
buttons('views',['立体','正面','侧面',empty?'显示箱子':'隐藏箱子'],empty?3:view,i=>{if(i===3)empty=!empty;else{panX=panY=0;view=i;angle=[.48,0,Math.PI/2][i];tilt=i?0:.19}})
$('space').textContent=(measured?'已保存':customRack?'按图':'估算')+' · '+W+' × '+D+' × '+H+' cm'
$('clear').textContent=n?'清空本层':'放入箱子'
$('clear').onclick=()=>{row[3]=n?0:1;if(!n&&row[6])divide(sel,row);custom();refresh()}
$('swap').onclick=()=>{[row[0],row[1]]=[d,w];row[6]=false;custom();refresh()}
for(let j=0;j<3;j++)for(let el of $('dims').children[j].querySelectorAll('input'))if(document.activeElement!==el||el.type==='range')el.value=row[j]
buttons('colors',palette.map(()=>''),k,i=>{row[4]=i;custom()})
;[...$('colors').children].forEach((b,i)=>{b.classList.add('sw');b.style.background=palette[i];b.title=['鼠尾草绿','浅木色','米白','雾蓝','陶粉'][i]})
let r=row[5],cols=Math.max(n,8),rows=Math.max(r,6)
$('auto').checked=row[6]
for(let [id,v] of [['cols',n],['rows',r]]){
 let el=$(id).children;el[1].disabled=v<=1;el[2].value=v;el[3].disabled=v>=12
}
$('cells').style.gridTemplateColumns='repeat('+cols+',1fr)'
$('cells').replaceChildren(...Array.from({length:cols*rows},(_,j)=>{
 let x=j%cols+1,y=rows-Math.floor(j/cols),b=document.createElement('button')
 b.title=x+' 列 × '+y+' 层，共 '+x*y+' 盒'
 if(x<=n&&y<=r)b.className='filled'
 b.onclick=()=>changeGrid(x,y);return b
}))
$('heightNote').textContent=!n?'本层留空':f[2]===0?'已填满 · 高度无余量':f[2]>0?'余高 '+f[2]+' cm':'超高 '+(-f[2])+' cm'
$('fitHeight').textContent=f[2]===0?'留高 2 cm':'填满层高'
$('fitHeight').disabled=!n
$('fitHeight').onclick=()=>{row[7]=null;row[2]=Math.max(3,Math.floor((H-(f[2]===0?2:0))*10/r+1e-6)/10);row[6]=false;custom();refresh()}
$('maxn').textContent=row[6]&&n===1&&r===1?'单箱自动填满层高 · 预留宽 2、深 1 cm':row[6]?'点格子选布局 · 预留宽 2、深 1、高 2 cm，列距 1 cm':'固定单盒尺寸 · 最多 '+m+' 列 × '+(m?Math.floor(H/h+1e-8):0)+' 层（列距 1 cm）'
$('result').className='note '+(n&&!valid(sel)?'bad':'')
$('result').innerHTML=!n?'本层已留空，选择网格即可试放。':!valid(sel)?'<b>放不下 · '+f.map((v,j)=>v<0?'宽深高'[j]+'超出 '+(-v)+' cm':'').filter(Boolean).join('，')+'</b><br>本层箱子暂不显示，请调整尺寸或数量。':'<b>✓ '+(measured?'按输入尺寸可放':'预计可放')+' '+n+' 列 × '+r+' 层，共 '+n*r+' 盒 · '+(f[0]<2||f[1]<1||f[2]<2?'余量偏小':'留有取放空间')+'</b><br>余宽 '+f[0]+'　余深 '+f[1]+'　余高 '+f[2]+' cm'+(f[2]===0?'<br>高度无余量，请核对箱盖和取放间隙。':'')+(r>1?'<br>'+['斜口朝前，请确认叠放后开口仍方便伸手。','请在架前留出抽屉拉开的空间。','取下层物品需搬开上层箱子。'][kinds[sel]]:'')
build()
}
for(let j=0;j<3;j++){
let div=document.createElement('div');div.className='row dim';div.innerHTML='<label>'+['宽度','深度','高度'][j]+'</label>'+['range','number'].map(t=>'<input aria-label="箱'+ '宽深高'[j]+'" type='+t+' min=3 max=100 step=.1>').join('')
$('dims').append(div)
for(let el of div.querySelectorAll('input')){
el.oninput=()=>{if(el.value&&el.validity.valid){boxes[sel][7]=null;boxes[sel][6]=false;boxes[sel][j]=+el.value;if(!boxes[sel][3])boxes[sel][3]=1;custom();refresh()}}
el.onchange=()=>el.value=boxes[sel][j]
}}
let modal=$('modal')
$('measure').onclick=$('edit').onclick=()=>{
modal.innerHTML='<form><h2>校准可用空间 · cm</h2><p>量两侧立柱之间的最窄宽度、层板可平放的深度和板面到上方横杆的净高。顶层填写希望的限高。'+(customRack?'图中 95 × 50 cm 暂按净宽、净深使用，顶层限高暂设 50 cm。若含立柱，请改填内侧净尺寸。':'初值依据商品图估算。模型保留原架比例，校准值用于计算。')+'</p><flex>层位　<span>净宽</span><span>净深</span><span>净高　</span></flex>'+sizes.map((s,i)=>'<p class=row>'+names[i]+s.map((v,j)=>'<input required type=number step=.1 min=8 max='+(customRack?[95,50,90]:[57,35,65])[j]+' value='+v+'>').join('')+'</p>').join('')+'<p>自动均分的层会重新计算，手动输入的盒子尺寸保持不变。</p><flex><button type=button>取消</button><button class=solid>保存尺寸</button></flex></form>'
modal.querySelector('button').onclick=()=>modal.close()
modal.querySelector('form').onsubmit=e=>{e.preventDefault();let inputs=modal.querySelectorAll('input');sizes=sizes.map((s,i)=>s.map((_,j)=>+inputs[i*3+j].value));boxes.forEach((b,i)=>{if(b[6])divide(i,b)});measured=true;plan=-1;modal.close();refresh()}
modal.showModal()}
$('list').onclick=()=>{
let lines=boxes.map(([w,d,h,n,k,r],i)=>names[i]+'　'+(!n?'留空':(boxes[i][7]?boxes[i][7]+' · ':'')+types[kinds[i]]+' '+w+' × '+d+' × '+h+' cm　'+n+' 列 × '+r+' 层，共 '+n*r+' 盒 '+['鼠尾草绿','浅木色','米白','雾蓝','陶粉'][boxes[i][4]]+(valid(i)?'':'（放不下）')))
if(curtain.show)lines.push('正面帘 · '+$('tone').value+' · 挂杆 '+curtain.rod+' cm · '+curtain.full+' 倍褶量 · '+orderText()+(customRack?'。架顶垂挂':'。沿前柱斜挂，按斜长估算')+'，实测后订购，不含缝份。')
let note='宽 × 深 × 高，含盖、把手等最大外尺寸。'+(measured?'按输入净尺寸计算。':customRack?'按图规划，购买前请复核净尺寸。':'净尺寸为估算，购买前请实测。')+'列间距 1 cm，按单盒外高相加估算，请确认可堆叠层数和实际总高。'+(customRack?'定制柜承重请向厂家确认。':'每层总重不超过 10 kg，架子须固定到墙面。')
modal.innerHTML='<h2>'+model.title+' 收纳清单</h2><p>'+note+'</p><hr>'+lines.map(l=>'<p>'+l.replace(/&/g,'&amp;').replace(/</g,'&lt;')+'</p>').join('')+'<hr><flex><button>返回</button>' + (MINITOOL?'<small>可截图保存清单</small>':'<a download="'+model.title+'收纳清单.txt">下载清单 ↓</a>') + '</flex>'
if(!MINITOOL)modal.querySelector('a').href='data:text/plain;charset=utf-8,'+encodeURIComponent([model.title, note,...lines].join('\n'));modal.querySelector('button').onclick=()=>modal.close();modal.showModal()}
let start
function setMode(value){
 mode=value
 for(let id of ['pan','rotate'])$(id).classList.toggle('on',id===mode)
 $('c').style.cursor=mode==='pan'?'move':'grab'
}
$('pan').onclick=()=>setMode('pan')
$('rotate').onclick=()=>setMode('rotate')
$('center').onclick=()=>{panX=panY=0;angle=.48;tilt=.19;view=0;refresh()}
setMode('pan')
$('c').oncontextmenu=e=>e.preventDefault()
$('c').onpointerdown=e=>{
 if(start)return
 start={x:e.clientX,y:e.clientY,angle,tilt,panX,panY,id:e.pointerId,move:e.button===2||(!e.shiftKey&&mode==='pan')}
 $('c').setPointerCapture(e.pointerId)
}
$('c').onpointermove=e=>{
 if(!start||start.id!==e.pointerId)return
 let x=e.clientX-start.x,y=e.clientY-start.y
 if(start.move){panX=start.panX+x;panY=start.panY+y}
 else{angle=start.angle+x*.012;tilt=T.MathUtils.clamp(start.tilt+y*.006,0,.58);view=-1}
 draw()
}
$('c').onlostpointercapture=e=>{if(start?.id===e.pointerId){start=null;refresh()}}
const wide=matchMedia('(min-width:1140px)')
const drawer=$('drawer'),lib=$('racks')
function dock(){
 if(drawer.open)drawer.close()
 $(wide.matches?'library':'drawer').append(lib)
 $('fold').textContent=wide.matches?'收起 ‹':'关闭 ×'
}
if(wide.addEventListener)wide.addEventListener('change',dock);else wide.addListener(dock);dock()
$('fold').onclick=()=>{if(drawer.open)drawer.close();else document.body.classList.add('folded')}
$('openLib').onclick=()=>{if(wide.matches)document.body.classList.remove('folded');else drawer.showModal();$('findRack').focus()}
drawer.onclick=e=>{if(e.clientX>drawer.getBoundingClientRect().right)drawer.close()}
for(let group of new Set(models.map(m=>m.group))){
 const details=document.createElement('details')
 details.open=true
 details.innerHTML='<summary>'+group+'<small></small></summary>'
 $('groups').append(details)
 models.forEach((item,i)=>{
 if(item.group!==group)return
 let b=document.createElement('button')
 b.id=item.id;b.dataset.search=[item.group,item.brand,item.title,item.dimensions].join(' ')
 let slant=group==='IKEA'
 b.innerHTML='<svg viewBox="0 0 40 58" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M4 55V6L'+(slant?'23 6 29 55':'29 6 29 55')+' M29 55L36 51V2L11 2 4 6 M36 2L'+(slant?'23':'29')+' 6"/>'+[0,1,2,3].map(j=>'<path d="M4 '+(8+j*14)+'H'+(slant?23+j*2:29)+'L36 '+(4+j*14)+'"/>').join('')+'</svg><span><b>'+item.title+'</b><small>'+item.dimensions+'</small></span>'
 b.onclick=()=>{if(item!==model)selectModel(i);if(drawer.open)drawer.close()}
 details.append(b)
 })
}
function search(){
 const norm=t=>t.toLowerCase().replace(/[.\s×x]/g,'')
 let q=norm($('findRack').value),total=0
 for(let details of $('groups').children){
 let count=0
 for(let b of details.querySelectorAll('button')){
 b.hidden=!norm(b.dataset.search).includes(q)
 if(!b.hidden)count++
 }
 details.querySelector('small').textContent=count
 details.hidden=!count;total+=count
 if(q)details.open=true
 }
 $('noMatch').hidden=!!total
}
$('findRack').oninput=search;search()
async function boot(){
store=await createStore([...models.map(m=>m.key),'layerSelected','binLibrary'])
let initial=1
try{let idx=models.findIndex(m=>m.id===store.getItem('layerSelected'));if(idx>=0)initial=idx}catch{}
selectModel(initial)
const stage=$('stage'),trial=$('trial')
function installBin(o){
 if(model!==models[o.target])selectModel(o.target)
 sel=o.layer
 boxes[sel]=[...o.size,o.cols,boxes[sel][4],o.rows,false,o.name]
 kinds[sel]=o.kind
 custom();refresh()
}
candidateLibrary({
 store,models,types,
 current:()=>({target:models.indexOf(model),layer:sel,bin:{size:boxes[sel].slice(0,3),kind:kinds[sel]}}),
 space:index=>{
  let m=models[index]
  return cache[m.key]?.sizes||JSON.parse(store.getItem(m.key)||'null')?.sizes||m.sizes
 },
 preview(o,done){
  const original=models.indexOf(model),prev=[angle,tilt,view,empty,panX,panY]
  testing=true
  $('trialStage').append(stage)
  trial.showModal()
  selectModel(o.target)
  curtain.show=false
  installBin(o)
  $('trialTitle').textContent=o.name+' · '+names[sel]+' · '+o.cols+' 列 × '+o.rows+' 层'
  $('trialSpace').textContent='余宽 / 深 / 高　'+fit(sel).join(' / ')+' cm'
  trial.scrollTop=0
  $('cancelTrial').onclick=()=>trial.close('cancel')
  $('commitTrial').onclick=()=>trial.close('commit')
  trial.returnValue='cancel'
  trial.onclose=()=>{
   document.querySelector('main').insertBefore(stage,document.querySelector('aside'))
   testing=false
   selectModel(original)
   ;[angle,tilt,view,empty,panX,panY]=prev
   refresh()
   done(trial.returnValue==='commit')
  }
 },
 apply(o){installBin(o);stage.scrollIntoView({block:'center'})}
})
if(window.ResizeObserver)new ResizeObserver(()=>{panX=panY=0;draw()}).observe($('stage'))
else window.addEventListener('resize',draw)
}
boot()
