export function candidateLibrary({store,types,current,apply}){
 const $=id=>document.getElementById(id)
 const dialog=$('catalog'),form=$('newBin'),fields=[...form.querySelectorAll('input[type=number]')]
 let items=[],index=-1,editing=-1
 const defaults=[
  ['1号 · 扁款中号',25,18,8.3],
  ['2号 · 高款中号',25,18,15.6],
  ['3号 · 扁款大号',36.3,25.6,8.3],
  ['4号 · 高款大号',36.3,25.6,15.6],
  ['5号 · 米白带盖箱',36.3,25.6,24],
  ['6号 · 米白带盖箱',41,30.5,24.5]
 ].map(([name,...size])=>({name,size,kind:2,color:2}))
 let saved=[]
 try{saved=JSON.parse(store.getItem('binLibrary')||'[]')}catch{}
 if(Array.isArray(saved)){
  items=saved.concat(defaults.filter(d=>!saved.some(b=>b.name===d.name&&b.size.join()===d.size.join())))
 }else items=saved?.items||defaults
 const save=()=>{store.setItem('binLibrary',JSON.stringify({version:2,items}));badge();sync()}
 function badge(){$('binCount').textContent=items.length?' · '+items.length:''}
 badge()
 function edit(i){
  editing=i
  const b=items[i]||current().bin
  $('binName').value=i<0?'':b.name
  fields.forEach((el,j)=>el.value=b.size[j])
  $('binKind').value=b.kind
  form.hidden=false
  $('pickBin').hidden=true
 }
 function pick(){
  form.hidden=true
  $('pickBin').hidden=false
  const list=$('binSelect')
  list.replaceChildren(...items.map(b=>new Option(b.name+' · '+b.size.join(' × '),b.name)))
  list.selectedIndex=index
  const b=items[index]
  $('orient').textContent=b.size.join(' × ')+' cm · '+types[b.kind]
 }
 function sync(){
  const {bin,space}=current(),list=$('layerBox')
  let active=-1
  const options=items.map((b,i)=>{
   const [W,D,H]=space
   const fits=([w,d,h])=>w<=W&&d<=D&&h<=H
   const [w,d,h]=b.size
   const rotated=[d,w,h]
   const turn=!fits(b.size)&&fits(rotated)
   const label=turn?' · 横转可放':fits(b.size)?'':' · 放不下'
   const o=new Option(b.name+' · '+b.size.join(' × ')+label,i)
   o.disabled=!fits(b.size)&&!turn
   if(bin.name===b.name&&bin.kind===b.kind&&[b.size,rotated].some(s=>s.join()===bin.size.join()))active=i
   return o
  })
  list.replaceChildren(new Option(bin.name&&active<0?bin.name+' · 已应用':'自定义尺寸',-1),...options)
  list.value=String(active)
  const [w,d,h]=bin.size
  const rotated=active>=0&&items[active].size[0]!==w
  const cols=Math.min(12,Math.floor((space[0]+1)/(w+1)+1e-8)),rows=Math.min(12,Math.floor(space[2]/h+1e-8))
  $('fitBin').textContent=!items.length?'请先在上方备选箱库录入尺寸。':active<0?'从备选箱库选择，直接应用到当前层。':(rotated?'已宽深互换 · ':'')+(!cols||!rows||d>space[1]?'当前层空间不足':'最多 '+cols+' 列 × '+rows+' 层 · 按外尺寸估算')
 }
 $('layerBox').onchange=e=>{
  const b=items[+e.target.value]
  if(!b){apply(null);return}
  const [w,d,h]=b.size,[W,D]=current().space
  apply({...b,size:w>W||d>D?[d,w,h]:b.size})
 }
 types.forEach((t,i)=>$('binKind').add(new Option(t,i)))
 $('openBins').onclick=()=>{

  if(!items.length)edit(-1)
  else{index=Math.max(0,index);pick()}
  dialog.showModal()
 }
 $('closeBins').onclick=()=>dialog.close()
 $('addBin').onclick=()=>edit(-1)
 $('editBin').onclick=()=>edit(index)
 $('backBin').onclick=()=>items.length?pick():dialog.close()
 $('removeBin').onclick=()=>{
  items.splice(index,1);save();index=items.length-1
  if(index<0)edit(-1);else pick()
 }
 form.onsubmit=e=>{
  e.preventDefault()
  let size=fields.map(el=>+el.value)
  index=editing<0?items.length:editing
  items[index]={color:items[index]?.color,name:$('binName').value.trim()||'备选箱 '+(index+1),size,kind:+$('binKind').value}
  save();pick()
 }
 $('binSelect').onchange=e=>{index=e.target.selectedIndex;pick()}
 sync()
 return sync
}
