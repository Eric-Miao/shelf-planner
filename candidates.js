export function candidateLibrary({store,models,types,current,space,preview,apply}){
 const $=id=>document.getElementById(id)
 const dialog=$('catalog'),form=$('newBin'),fields=[...form.querySelectorAll('input[type=number]')]
 let items=[],index=-1,editing=-1,target,layer,turned=false
 try{items=JSON.parse(store.getItem('binLibrary')||'[]')}catch{}
 const save=()=>{store.setItem('binLibrary',JSON.stringify(items));badge()}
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
  turned=false
  render()
 }
 function dimensions(){
  let [w,d,h]=items[index].size
  return turned?[d,w,h]:[w,d,h]
 }
 function render(){
  const [w,d,h]=dimensions(),sizes=space(target)
  $('targetRack').selectedIndex=target
  $('orient').textContent=w+' × '+d+' × '+h+' cm · '+types[items[index].kind]
  $('turnBin').textContent=turned?'恢复方向':'宽深互换'
  let allowed=false
  $('layerFits').replaceChildren(...sizes.map(([W,D,H],i)=>{
   const count=Math.min(12,Math.floor((W+1)/(w+1)+1e-8)),rows=Math.min(12,Math.floor(H/h+1e-8))
   const excess=[w-W,d-D,h-H].map((v,j)=>v>0?'宽深高'[j]+'超 '+ +v.toFixed(1):'').filter(Boolean)
   let b=document.createElement('button')
   b.disabled=!!excess.length
   b.innerHTML='<span>'+['顶层','第二层','第三层','底层'][i]+'<small>'+[W,D,H].join(' × ')+'</small></span><b>'+(b.disabled?excess.join('、')+' cm':count+' 列 × '+rows+' 层')+'</b>'
   if(i===layer&&!b.disabled){
    allowed=true;b.className='on'
    for(let [id,max] of [['binCols',count],['binRows',rows]]){
     let el=$(id),prev=Number(el.value)||1
     el.replaceChildren(...Array.from({length:max},(_,j)=>new Option(j+1,j+1)))
     el.value=Math.min(prev,max)
    }
   }
   b.onclick=()=>{layer=i;render()}
   return b
  }))
  $('trialAction').hidden=!allowed
  $('fitHelp').textContent=allowed?'按外尺寸试放，列间留 1 cm。请确认能否堆叠。':'请选择可放入的层板，也可以尝试宽深互换。'
 }
 types.forEach((t,i)=>$('binKind').add(new Option(t,i)))
 models.forEach((m,i)=>$('targetRack').add(new Option(m.title,i)))
 $('openBins').onclick=()=>{
  const state=current();target=state.target;layer=state.layer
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
  items[index]={name:$('binName').value.trim()||'备选箱 '+(index+1),size,kind:+$('binKind').value}
  save();pick()
 }
 $('turnBin').onclick=()=>{turned=!turned;render()}
 $('targetRack').onchange=e=>{target=e.target.selectedIndex;render()}
 $('binSelect').onchange=e=>{index=e.target.selectedIndex;pick()}
 $('tryBin').onclick=()=>{
  const option={...items[index],size:dimensions(),cols:+$('binCols').value,rows:+$('binRows').value,target,layer}
  dialog.close()
  preview(option,confirmed=>{
   if(confirmed)apply(option)
   else dialog.showModal()
  })
 }
}
