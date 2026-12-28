"""Marcos sintéticos para testar o intérprete de gestos sem câmera física."""
import os
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=os.getenv('CHROME', '/usr/bin/chromium'),
                           args=['--no-sandbox'])
    pg = b.new_page()
    pg.goto(os.getenv('URL','http://127.0.0.1:3000/'))
    report = pg.evaluate("""async()=>{
      const {Camera}=await import('./camera.js'), {initial}=await import('./music.js')
      const {Moves}=await import('./vibe.js'), {Surface}=await import('./surface.js')
      const p=initial(), held=new Map(), result={}, notices=[]
      const surface=Object.assign(Object.create(Surface.prototype),{p,w:1024,h:360})
      for(let space=0;space<7;space++){
        p.space=space
        for(let i=0;i<10;i++){
          const [x,y]=surface.point(i)
          if(surface.hit(x/surface.w,y/surface.h)!==i)throw Error('Mapa '+space+' tecla '+i)
        }
      }
      const clock={p,held,beat:0,running:false,offAll(){held.clear()},
        down(id,i,x,m){held.set(id,{i,x,m})},up(id){held.delete(id)},
        mod(id,v){Object.assign(held.get(id),v)}}
      clock.moves=new Moves(clock)
      const cam=new Camera(p,clock,surface,msg=>notices.push(msg),()=>{})
      function palm(side,pos,pinch=.1){
        const pts=Array.from({length:21},()=>({x:pos,y:.6,z:0}))
        pts[9].y=.4
        pts[4].x=pos+pinch*.2
        return {side,pts}
      }
      cam.on=true
      cam.calibrate()
      for(let j=0;j<20;j++)cam.process([palm('Direita',.7)],100+j*50)
      result.calibration=[p.pinch,p.dead,cam.samples,held.size]
      cam.reset()
      p.vibe.mode='free'
      p.space=6
      const frame=(t,d)=>cam.process([palm('Direita',.72,d),palm('Esquerda',.28,d)],t)
      for(let t=1200;t<=2400;t+=60)frame(t,.1)
      result.frozen=[cam.frozen,held.size,surface.sphere.stretch]
      for(let t=2450;t<=2720;t+=50)frame(t,1)
      result.evolution=[cam.frozen,held.size,[...held.values()].every(h=>h.fade)]
      for(let t=2750;t<=3650;t+=50)frame(t,1)
      result.end=held.size
      cam.reset()
      p.vibe.mode='shared'
      const hands=[palm('Direita',.76),palm('Esquerda',.24)]
      for(const {pts} of hands){
        for(let j=0;j<5;j++){
          pts[4+j*4].x+=(j-2)*.06
          pts[4+j*4].y=.19
          pts[2+j*4].y=.34
        }
      }
      cam.process(hands,4000)
      result.fingers=clock.moves.points(0).map(a=>a[0]).sort()
      cam.calibrate()
      result.afterCalibration=clock.moves.points(0).length
      cam.stop()
      return result
    }""")
    print(report)
    pinch, dead, samples, n = report['calibration']
    assert abs(pinch-.24)<.001 and dead==.002 and samples is None and n==0
    assert report['frozen'][:2]==[True,2] and report['frozen'][2]>.5
    assert report['evolution']==[False,2,True] and report['end']==0
    assert report['fingers']==list(range(10)) and report['afterCalibration']==0
    print('OK · 70 regiões, calibração, congelamento, evolução e 10 dedos sintéticos')
    b.close()
