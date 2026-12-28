"""Auditoria funcional. Requer versão modular e Chromium. Não usa hardware MIDI."""
import os
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get("CHROME", "/usr/bin/chromium"),
                                 args=["--no-sandbox"])
    pg = browser.new_page(viewport={"width": 1360, "height": 850})
    pg.set_default_timeout(6000)
    errors = []
    pg.on("pageerror", lambda ex: errors.append(str(ex)))
    pg.add_init_script("""window.messages=[]
        const input={id:'in',state:'connected',name:'Teclas'}
        const output={id:'out',state:'connected',name:'Monitor',clear(){},
          send(message){if(this.state==='disconnected')throw Error('Porta desligada')
            messages.push(message)}}
        window.ports={inputs:new Map([['in',input]]),outputs:new Map([['out',output]])}
        navigator.requestMIDIAccess=async()=>ports
        window.incomingTest=(...data)=>input.onmidimessage({data})""")
    pg.goto(os.environ.get("URL", "http://127.0.0.1:3000/"))
    pg.wait_for_selector("#camera")
    data = pg.evaluate("""async()=>{
      const {Rack}=await import('./audio.js')
      const {initial,presets}=await import('./music.js')
      async function render(patch,vol=1,master=1){
        const ctx=new OfflineAudioContext(2,48000,32000),rack=new Rack(ctx,master)
        rack.tempo({...initial(),patch})
        rack.bus(0,vol)
        rack.event({patch,track:0,notes:[patch.engine==='Bateria'?36:60],
          from:53,x:.82,m:patch.morph,b:0,filter:0,dur:1.3,auto:[]},.03,.5)
        const out=await ctx.startRendering()
        return out.getChannelData(0)
      }
      const rms=a=>Math.sqrt(a.reduce((s,v)=>s+v*v,0)/a.length)
      const levels={},changes={}
      for(const patch of presets)levels[patch.name]=rms(await render(patch))
      const base={...presets[0],depth:.26,cut:1350,delay:.35,verb:.36}
      const original=await render(base)
      const values={a:.3,d:.12,s:.9,r:.1,verb:0,delay:0,depth:0,rate:8,
        target:'Altura',motion:'Volume',morph:.92,sync:.25,res:6,cut:450,
        unison:1,detune:24,glide:.24,blend:2}
      for(const [k,v] of Object.entries(values)){
        const alt=await render({...base,[k]:v})
        changes[k]=rms(alt.map((x,i)=>x-original[i]))
      }
      return {levels,changes,mute:rms(await render(base,0)),master:rms(await render(base,1,0))}
    }""")
    levels, changes = data["levels"], data["changes"]
    assert len(levels) == 12 and all(v and 1e-5 < v < 1 for v in levels.values()), data
    assert len(changes) == 18 and all(v and v > 1e-6 for v in changes.values()), data
    assert data["mute"] == data["master"] == 0, data
    print("OK · 12 timbres, RMS mínimo %.6f · 18 controles, menor diferença RMS %.6f · saídas em zero" %
          (min(levels.values()), min(changes.values())))

    def click(name):
        pg.locator('[data-a="' + name + '"]:visible').last.click()

    def state():
        pg.wait_for_timeout(460)
        return pg.evaluate("JSON.parse(localStorage.getItem('spectrum.v1'))")

    def value(selector, v):
        pg.locator(selector).evaluate("""(el,v)=>{
          el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}))
        }""", str(v))

    def choose(key, option):
        pg.select_option('[data-k="' + key + '"]', str(option))

    for key, total in [('mode', 5), ('scale', 9), ('root', 12), ('space', 7)]:
        options = pg.locator('[data-k="'+key+'"] option').evaluate_all("els=>els.map(e=>e.value)")
        assert len(options) == total
        for option in options:
            choose(key, option)
            assert pg.locator('[data-k="'+key+'"]').input_value() == option
            if key == 'space':
                pg.mouse.click(495, 357)
        choose(key, options[0])
    assert not errors, errors
    print("OK · 5 modos, 9 escalas, 12 tônicas e 7 superfícies")
    click('synth')
    value('#v-glide', .26)
    click('tab-1')
    value('#v-res', 4.5)
    click('tab-2')
    choose('target', 'Altura')
    choose('blend', 5)
    click('tab-3')
    choose('sync', .5)
    click('close')
    pg.reload()
    pg.wait_for_selector('#camera')
    patch = state()['project']['patch']
    assert [patch[k] for k in ['glide','res','target','blend','sync']] == [.26,4.5,'Altura',5,.5], patch
    click('synth')
    click('resetpatch')
    click('close')
    assert state()['project']['patch']['blend'] == -1
    print('OK · parâmetros das quatro abas após recarga, restauração do timbre')
    click('loops')
    click('tab-1')
    click('kit-0-0')
    click('tab-0')
    click('edit-0-0')
    click('transposeUp')
    for k, v in [('start', .5), ('dur', .25), ('x', .68), ('m', .33)]:
        value('#v-'+k, v)
    click('loops')
    value('#mix0', .43)
    click('muteT-0')
    click('solo-1')
    click('tab-2')
    click('store-1')
    before = state()
    t = before['project']['tracks'][0]
    assert t['mute'] and t['vol'] == .43 and before['project']['tracks'][1]['solo']
    assert [t['events'][0][k] for k in ['notes','start','dur','x','m']] == [[37],.5,.25,.68,.33], t
    assert before['scenes'][1] == before['project']
    click('tab-0')
    click('clear-0')
    assert not state()['project']['tracks'][0]['events']
    click('tab-2')
    click('recall-1')
    assert state()['project'] == before['project']
    click('tab-0')
    click('edit-0-0')
    click('delete')
    assert len(state()['project']['tracks'][0]['events']) == len(t['events']) - 1
    click('undo')
    assert state()['project'] == before['project']
    click('redo')
    assert len(state()['project']['tracks'][0]['events']) == len(t['events']) - 1
    click('close')
    print('OK · bateria, edição, volume, M/S, cenas, excluir, desfazer e refazer')
    click('settings')
    click('tab-1')
    click('midiConnect')
    pg.select_option('#mIn','in')
    pg.select_option('#mOut','out')
    click('learn')
    pg.evaluate("incomingTest(176,22,80)")
    click('mpe')
    click('close')
    pg.evaluate("messages.length=0;incomingTest(144,64,94);incomingTest(176,22,98);incomingTest(128,64,0)")
    pg.keyboard.press('Escape')
    saved = state()
    assert saved['mapping']==22 and abs(saved['project']['patch']['morph']-98/127)<1e-6
    msgs=pg.evaluate("messages")
    for kind,key in [(144,64),(128,64),(176,74),(176,123),(224,0)]:
        assert any((m[0] & 240)==kind and m[1]==key for m in msgs),msgs
    assert all(0 <= byte < 128 for m in msgs for byte in m[1:])
    pg.evaluate("""()=>{incomingTest(144,60,108)
      ports.outputs.get('out').state='disconnected'
      ports.inputs.get('in').state='disconnected'
      ports.onstatechange()}""")
    pg.keyboard.press('Escape')
    assert not errors, errors
    print('OK · portas MIDI simuladas, CC, expressão, parada e desconexão')
    browser.close()
