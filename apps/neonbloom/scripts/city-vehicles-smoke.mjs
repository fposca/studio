import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl']});
const page=await browser.newPage({viewport:{width:1100,height:700}});
const errors=[];page.on('pageerror',error=>errors.push(error.message));
try{
  await page.goto('http://127.0.0.1:5178/',{waitUntil:'domcontentloaded'});
  const names={original:'NEONKART NEGRO',fast:'DEPORTIVO AMARILLO',zombie:'CAMIONETA MORGUE',icecream:'CAMIONETA HELADERA'};
  for(const [id,name] of Object.entries(names)){
    const result=await page.evaluate(async id=>{
      const g=window.__neonBloomGame;await g.loadGame(id,3);
      if(g.state.phase!=='playing')return {phase:g.state.phase,notice:g.state.notice};
      cancelAnimationFrame(g.frameId);
      const parked={emptyVisible:g.parkedVehicle?.root.visible,driverHidden:!g.vehicle?.root.visible,
        samePosition:g.parkedVehicle?.root.position.distanceTo({x:20,y:0,z:-25})<.001};
      const occupied=g.vehicle.visualSize,empty=g.parkedVehicle.visualSize;
      const sizes={hero:g.hero.visualHeight,enemy:g.enemies[0].visualHeight,occupiedHeight:g.vehicle.visualHeight,
        occupiedWidth:id==='original'?occupied.x:occupied.z,occupiedLength:id==='original'?occupied.z:occupied.x,
        parkedWidth:empty.z,parkedLength:empty.x};
      g.state.wave=1;g.step='city-vehicle';g.hero.root.position.set(20,0,-25);if(id==='original')g.setView('first');g.interact();
      const result={hero:g.state.hero,vehicle:g.vehicle?.root.name,driving:g.driving,wave:g.state.wave,rootVisible:g.vehicle?.root.visible,
        parked,sizes,emptyHidden:!g.parkedVehicle?.root.visible,cabin:g.cockpit?.constructor?.name};
      g.toggleView();g.updateCamera(0,0);g.renderer.render(g.scene,g.camera);
      const seat=g.cockpit.seat||{x:0,y:1.5,z:.3},p=g.hero.root.position,h=g.hero.heading;
      const eye=[p.x+Math.cos(h)*seat.x+Math.sin(h)*seat.z,p.y+seat.y,p.z-Math.sin(h)*seat.x+Math.cos(h)*seat.z];
      result.interior={view:g.state.view,cabinVisible:g.cockpit.root.visible,vehicleHidden:!g.vehicle.root.visible,
        eyeError:g.camera.position.distanceTo({x:eye[0],y:eye[1],z:eye[2]})};
      return result;
    },id);
    assert.equal(result.hero,id,JSON.stringify(result));assert.equal(result.vehicle,name);assert.equal(result.driving,true);assert.equal(result.rootVisible,true);
    assert.equal(result.parked.emptyVisible,true);assert.equal(result.parked.driverHidden,true);
    assert.equal(result.parked.samePosition,true);assert.equal(result.emptyHidden,true);
    assert.ok(result.sizes.occupiedHeight<=result.sizes.enemy*1.13,JSON.stringify(result.sizes));
    assert.ok(result.sizes.occupiedHeight>=result.sizes.hero,JSON.stringify(result.sizes));
    assert.ok(Math.abs(result.sizes.occupiedWidth-result.sizes.parkedWidth)<.05,JSON.stringify(result.sizes));
    assert.ok(Math.abs(result.sizes.occupiedLength-result.sizes.parkedLength)<.05,JSON.stringify(result.sizes));
    assert.equal(result.interior.view,'first');assert.equal(result.interior.cabinVisible,true);
    assert.equal(result.interior.vehicleHidden,true);assert.ok(result.interior.eyeError<.001,JSON.stringify(result));
    assert.equal(result.cabin,id==='zombie'?'ZombieCockpit':id==='icecream'?'IceCreamCockpit':'KartCockpit');
    if(id==='original'||id==='icecream')await page.screenshot({path:`test-results/neonbloom-city/interior-${id}.jpg`,quality:76,type:'jpeg'});
    const exterior=await page.evaluate(()=>{const g=window.__neonBloomGame;g.toggleView();g.updateCamera(0,0);
      const state={view:g.state.view,cabinHidden:!g.cockpit.root.visible,vehicleVisible:g.vehicle.root.visible};
      const wave=g.state.wave,score=g.state.score;
      g.interact();
      state.afterExit={driving:g.driving,emptyVisible:g.parkedVehicle.root.visible,driverHidden:!g.vehicle.root.visible,
        heroVisible:g.hero.root.visible,footView:g.state.view,canReboard:g.interaction()?.id==='city-vehicle',wave:g.state.wave};
      g.interact();
      state.afterReboard={driving:g.driving,emptyHidden:!g.parkedVehicle.root.visible,driverVisible:g.vehicle.root.visible,
        heroHidden:!g.hero.root.visible,wave:g.state.wave,scoreUnchanged:g.state.score===score};
      state.waveBefore=wave;g.returnToMenu();return state;});
    assert.equal(exterior.view,'third');assert.equal(exterior.cabinHidden,true);assert.equal(exterior.vehicleVisible,true);
    assert.equal(exterior.afterExit.driving,false);assert.equal(exterior.afterExit.emptyVisible,true);
    assert.equal(exterior.afterExit.driverHidden,true);assert.equal(exterior.afterExit.heroVisible,true);
    assert.equal(exterior.afterExit.footView,id==='original'?'first':'third');
    assert.equal(exterior.afterExit.canReboard,true);assert.equal(exterior.afterExit.wave,exterior.waveBefore);
    assert.equal(exterior.afterReboard.driving,true);assert.equal(exterior.afterReboard.emptyHidden,true);
    assert.equal(exterior.afterReboard.driverVisible,true);assert.equal(exterior.afterReboard.heroHidden,true);
    assert.equal(exterior.afterReboard.wave,exterior.waveBefore);assert.equal(exterior.afterReboard.scoreUnchanged,true);
    console.log(JSON.stringify({...result,exterior}));
  }
  assert.equal(errors.length,0,errors.join('\n'));
}finally{await browser.close();}
