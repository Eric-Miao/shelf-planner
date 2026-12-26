import {build} from 'esbuild'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
const template=readFileSync('template.html','utf8')
 .replace('<main>', '<small hidden id="storageStatus">当前仅在本次打开期间保留方案</small><main>')
 .replace('<canvas id=c>', '<p hidden id=noGL>当前设备无法显示 3D，仍可调整尺寸和查看清单。</p><canvas id=c>')
 .replace('</style>',`body{padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom)}
#noGL{position:absolute;top:38%;width:100%;text-align:center}dialog:not([open]){display:none}dialog[open]{position:fixed;z-index:9;max-height:95vh;overflow:auto}
@media(max-width:600px){.tag{font-size:11px;padding:4px}.tag>span span{display:block}.tag>span{display:block}article{top:10px;left:10px}h1{font-size:16px}}
</style>`)
mkdirSync('mini',{recursive:true})
for(const mini of [true,false]){
 const result=await build({entryPoints:['app.js'],define:{MINITOOL:String(mini)},format:'iife',target:'es2017',bundle:true,minify:true,write:false,charset:'utf8'})
 const js='/*! '+readFileSync('THREE-LICENSE.txt','utf8')+' */\n'+result.outputFiles[0].text
 if(mini){
  writeFileSync('mini/app.js',js)
  writeFileSync('mini/index.html',template.replace('</style>',()=>readFileSync('mini.css','utf8')+'</style>').replace(/<a href="https:.*?<\/a>/,'').replace('<script>/*APP*/</script>','<script src="./app.js"></script>'))
 }else writeFileSync('index.html',template.replace('/*APP*/',()=>js))
}
execFileSync('zip',['-Xq','../shelf-planner.zip','index.html','app.js'],{cwd:'mini'})
