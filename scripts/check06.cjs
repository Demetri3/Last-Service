// Optional integration test. Run with Playwright installed and Chrome available.
const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const assert = require('node:assert/strict');

(async () => {
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try {
  const p=await browser.newPage({viewport:{width:1280,height:720}}), errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.goto(pathToFileURL(path.resolve(__dirname,'../build/Last-Service-06.html')).href);
  await p.getByRole('button',{name:/settings/i}).first().click({timeout:3500});
  await p.getByRole('tab',{name:/controls/i}).click();
  await p.locator('[data-bind="KeyF"]').click();await p.keyboard.press('g');
  await p.keyboard.press('Escape');await p.reload();
  await p.click('#start',{timeout:4000});await p.waitForTimeout(260);
  await p.keyboard.press('g');await p.keyboard.press('c');
  assert(await p.evaluate(()=>lit&&crouched));
  await p.keyboard.press('c');await p.keyboard.down('w');await p.keyboard.down('Shift');await p.keyboard.press('c');
  assert(await p.evaluate(()=>slideTime>0));
  await p.keyboard.up('Shift');await p.keyboard.up('w');
  await p.evaluate(()=>reset());await p.keyboard.press('e');
  await p.waitForFunction(()=>spin===0&&gun!==0,null,{timeout:5000});
  console.log(await p.evaluate(()=>{
   const check=(v,msg)=>{if(!v)throw Error(msg)},tick=n=>{for(let i=0;i<n;i++)update(1/60)};
   reset();points=20000;field();
   check(!free(-16,-8)&&grid[cell(-36,-8)]<0,'locked');
   for(let o of gatesN03){
    Object.assign(player,{x:o.x*.9,z:-8});use();field();
    check(o.open&&free(o.x,-8),'door '+o.name)
   }
   const visited=[];
   for(let o of stations){
    Object.assign(player,{x:o.x,z:o.z-1.4});
    check(free(player.x,player.z)&&grid[cell(player.x,player.z)]>=0,'blocked '+o.name);
    check(closest()===o,'cannot use '+o.name);
    lineTick(.02);check(o.seen,'undiscovered '+o.name);
    if(o.type==='rack'){
     use();check(gun===o.id,'wrong weapon');reserve=0;use();check(reserve===maxAmmo(),'failed refill')
    }else if(o.type==='bench'){
     use();check(bench,'bench');for(let i=0;i<6;i++){tune(i);tune(i)}use();
     check(tiers.every(t=>t===2)&&!bench,'tier')
    }else use();
    visited.push(o.name);
   }
   check(forges.size===1&&powered&&perks.size===2&&maxHP()===200,'power and perks');
   reset();check(!forged&&!powered&&maxHP()===100&&!free(16,-8),'reset');
   player.z=-13.5;use();check(riding&&points===250,'depart');
   tick(285);check(!riding&&player.x===-36&&free(player.x,player.z),'arrival');
   use();tick(285);check(!riding&&player.x===0&&points===250,'return');
   use();check(!riding&&!gatesN03[1].open,'insufficient funds');
   points=750;use();tick(285);check(player.x===36&&points===0,'east');
   reset();freeDraws=10;const dealt=new Set();
   for(let i=0;i<10;i++){drawLocker();ticker(1.4);dealt.add(gun)}
   check(dealt.size===10,'locker');
   for(let i=0;i<10;i++){
    reset();equip(i);let z=zombie(0,-3);shoot();
    check(kills===1&&ammo<capacity()&&points===880,'weapon '+i);
    tick(35);loadShell();tick(235);check(ammo===capacity(),'reload '+i)
   }
   reset();prep=0;points=1800;openGate(gatesN03[0]);openGate(gatesN03[1]);equip(9);
   let rounds=[];
   for(let i=0;i<36000&&state==='play';i++){
    if(rest>0){rounds.push(wave);if(wave<=2){buy(1);buy(3)}nextWave();continue}
    let e=enemies.filter(q=>obstruction(player.x,player.z,q.x-player.x,q.z-player.z,0,1.6)>1).sort((a,b)=>distTo(a)-distTo(b))[0];
    if(e&&delay<=0&&ammo){targetYaw=player.yaw=Math.atan2(e.x-player.x,e.z-player.z);shoot()}
    update(1/60)
   }
   check(state==='win','wave '+wave+' / '+state+' '+JSON.stringify(enemies.map(e=>[e.x,e.z,grid[cell(e.x,e.z)]])));
   return {visited,deck:dealt.size,rounds:rounds.length+1,kills,gl:gl.getError(),points}
  }));
  assert.deepEqual(errors,[]);
 } finally {await browser.close()}
})().catch(e=>{console.error(e.message.slice(0,800));process.exitCode=1});
