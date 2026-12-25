"""Gera um HTML local sem dependências de rede. Requer apenas Python 3.9+."""
from pathlib import Path
import json, gzip, base64, re, sys

root=Path(__file__).resolve().parent
app=root/'app'
def js(value):
    return json.dumps(value,ensure_ascii=False).replace('</','<\\/')
def inline(name,kind):
    return 'data:'+kind+';base64,'+base64.b64encode((app/name).read_bytes()).decode()
css=re.sub(r'url\((vendor/[^)]*woff2)\)',lambda match:'url('+inline(match[1],'font/woff2')+')',(app/'style.css').read_text())
html=(app/'index.html').read_text().replace('logo.svg',inline('logo.svg','image/svg+xml')).replace('<link rel="stylesheet" href="style.css" />','<style>'+css+'</style>')
src={p.name:p.read_text() for p in app.glob('*.js')}
files=['vision_bundle.mjs','hand.task']+['wasm/vision_wasm'+version+'.'+ext for version in ['_internal','_nosimd_internal'] for ext in ['js','wasm']]
pack={n:base64.b64encode(gzip.compress((app/'vendor'/n).read_bytes(),compresslevel=6,mtime=0)).decode() for n in files}
licenses={p.name:p.read_text() for p in (app/'vendor').glob('*.txt')}
code='''<script type="module">
const source=SOURCE, files=PACK, licenses=LICENCES
const urls={}
function mod(name) {
 if(!urls[name]){
  const code=source[name].replace(/from ['"]\\.\\/([\\w-]+\\.js)['"]/g,(_,dep)=>'from "'+mod(dep)+'"')
  urls[name]=URL.createObjectURL(new Blob([code],{type:'text/javascript'}))
 }
 return urls[name]
}
async function unpack(key,type){
 const raw=atob(files[key]), arr=new Uint8Array(raw.length)
 for(let j=0;j<raw.length;j++)arr[j]=raw.charCodeAt(j)
 const stream=new Blob([arr]).stream().pipeThrough(new DecompressionStream('gzip'))
 const bytes=await new Response(stream).arrayBuffer()
 return URL.createObjectURL(new Blob([bytes],{type}))
}
async function assets(){
 const bundle=await unpack('vision_bundle.mjs','text/javascript')
 const {FilesetResolver}=await import(bundle)
 const path='wasm/vision_wasm'+(await FilesetResolver.isSimdSupported()?'':'_nosimd')+'_internal'
 const [loader,binary,model]=await Promise.all([unpack(path+'.js','text/javascript'),unpack(path+'.wasm','application/wasm'),unpack('hand.task','application/octet-stream')])
 return {bundle,loader,binary,model}
}
let vision
window.spectrumFiles={vision:()=>vision??=assets(),example:EXAMPLE,drawWorker:mod('draw-worker.js'),cameraWorker:mod('vision-worker.js'),visionModule:mod('vision.js')}
await import(mod('main.js'))
</script>'''.replace('SOURCE',js(src)).replace('PACK',js(pack)).replace('LICENCES',js(licenses)).replace('EXAMPLE',js(json.loads((app/'Horizonte.json').read_text())))
target=Path(sys.argv[1]) if len(sys.argv)>1 else root/'SPECTRUM.html'
target.write_text(html.replace('<script type="module" src="main.js"></script>',code))
print(target,target.stat().st_size)
