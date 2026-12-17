'use strict';
// Line N03. All purchases, doors and navigation share these world coordinates.
let points,earned,pointAge,crouched,stance,slideTime,slideLock,slideYaw,upgradePulse,upgradeName;
let forged,forges,perks,tiers,powered,bench,riding,district,weatherLevel;
const routeStops=[0,-36,0,36], coach={x:0,z:-17.65}, gatesN03=[], interactions=[], stations=[], signs=[];
const zoneName=x=>x<-16?'Violet Café':x>16?'Hydro Works':'Depot 03';
const activePort=o=>o.id<5||gatesN03[o.id-5].open;
const abilities=[
 ['Vitality','+25 maximum health'],['Stride','+12% move speed'],['Handling','−24% recoil'],
 ['Traction','Longer slide, faster recovery'],['Satchel','+40% reserve at refill'],['Recovery','Heal after 6s out of danger']
];
const gunNames=['Yardmaster','Switchback','Crown','Relay','Signal','Northstar','Freight','Overland','Twin Pines','Aurora'];
const stopAt=x=>({type:'stop',x,z:-15.08,name:zoneName(x),reach:2.65});
const platforms=[-36,0,36].map(stopAt);
function createLine(){
 for(let s of [-1,1]){
  let x=16*s;
  // Leave a 5m gate and an independent right of way for the shuttle.
  wall(x,-13, .55,5,4,iron);wall(x,7.25,.55,25.5,4,iron);
  box(x,3.83,-8,.72,.54,5.5,iron,3);
  for(let j of [-1,1]){box(x+.39*j,3.76,-8,.07,.09,4.76,s<0?0xfe4cad:0x32e9ff,2);
   box(x,1.8,-8+2.5*j,.85,3.6,.3,gold)}
  let gate={x,z:-8,w:.26,d:2.5,h:3.55,type:'gate',price:s<0?500:750,name:s<0?'Violet Café':'Hydro Works',reach:3.1};
  sign(x-.42*s,3.84,-8,3.45,.84,gate.name,'ACCESS    /    '+gate.price+' PT',s<0?'#ff8dbb':'#5ce2ff',false,s*Math.PI/2);
  gatesN03.push(gate);solids.push(gate);
  box(s*52.32,2,0,.67,4,41,iron,3);
  for(let j of [-1,1])box(s*34,2,j*20.4,36,4,.8,iron,3);
  for(let i=0;i<12;i++){
   let xx=s*(17+i*3);
   box(xx,4,-19.85,.12,8,.13,dark);
   box(xx,4.42,19.94,.12,1.2,.12,steel);
   box(xx,4.94,19.94,3,.06,.06,dark);
   if(i%3===0)box(xx,4.04,19.88,1.7,.13,.14,s<0?0xfa66ae:0x67cfff,2)
  }
 }
 for(let x=-50;x<=50;x+=2.5){
  box(x,.016,-15.36,2.47,.026,.24,gold);
  box(x,.079,-15.58,2.49,.15,.18,steel);
  box(x,.015,-17.5,1.55,.02,.075,0xc9c3ae);
 }
 for(let stop of platforms){
  let x=stop.x;
  for(let j of [-1,1]){
   box(x+2.1*j,1.52,-15.45,.09,3.04,.09,steel);
   box(x+2.1*j,1.04,-15.44,.12,.46,.12,gold)
  }
  box(x,3.06,-14.85,4.5,.13,1.48,dark);
  box(x,2.95,-14.28,3.7,.058,.072,0xffaf45,2);
  sign(x,2.58,-14.26,2.65,.56,stop.name,'N03    /    NIGHT LINE','#ffb943');
 }
 buildDistricts();
 placeStations();
 interactions.push(locker,supply,...gatesN03,...platforms,...stations);
 for(let o of stations)machine(o);
 sign(-35,3.04,1.71,3.28,.55,'Violet Café','OPEN   /   24 HOURS','#f968c4');
 sign(39,4.66,2.67,6.25,1.17,'Hydro Works','TURBINE HALL   /   UNIT   01','#6ae4ff');
 sign(1.92,.56,-10.265,1.19,.41,'DISPATCH','?   /   RANDOM ARMS','#bf94ff');
 sign(0,4.37,19.41,4.25,1.04,'DEPOT 03','ONTARIO   /   NIGHT SERVICE','#ffba51');
 sign(-12.25,3.21,19.32,3.8,.94,'‹  VIOLET CAFÉ','WEST    /    N03','#ff7cc9');
 sign(11.15,3.21,19.32,3.8,.94,'HYDRO  ›','EAST    /    N03','#66e7ff');
 uploadSigns()
}
// Rasterize all illuminated fascia plates once into a single WebGL atlas.
function sign(x,y,z,w,h,name,sub,tint,reverse=false,yaw=0){
 let index=signs.push({name,sub,tint,reverse})-1;
 box(x,y,z,w,h,.034,0xffffff,20+index,yaw)
}
function uploadSigns(){
 const canvas=document.createElement('canvas');canvas.width=2048;canvas.height=2048;
 const g=canvas.getContext('2d');
 signs.forEach(({name,sub,tint,reverse},i)=>{
  g.save();g.translate(i%4*512,Math.floor(i/4)*256);if(reverse){g.translate(512,0);g.scale(-1,1)}
  g.fillStyle='#071219';g.fillRect(0,0,512,256);g.fillStyle=tint;g.fillRect(8,10,496,9);
  g.fillRect(8,237,496,7);g.textAlign='center';g.shadowBlur=14;g.shadowColor=tint;
  g.font='bold 78px "Arial Narrow",Arial';g.fillText(name.toUpperCase(),256,128,459);
  g.font='bold 42px Consolas';g.fillStyle='#e1f1ed';g.fillText(sub.toUpperCase(),256,201,448);
  g.restore()
 });
 gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,canvas);
 gl.generateMipmap(gl.TEXTURE_2D);gl.uniform1i(loc('fascia'),4);gl.activeTexture(gl.TEXTURE0)
}
function machine(o){
 const {x,z,type,name,price,id}=o, rack=type==='rack', worktop=type==='bench', forge=type==='forge';
 const tint=({rack:'#ffbd60',perk:o.id===0?'#ff497b':'#57eec6',bench:'#9ed2ff',switch:'#f4ed67',forge:'#71dfff'})[type];
 const paint=parseInt(tint.slice(1),16),w=rack||worktop||forge?1.63:1.08;
 o.tint=tint;o.reach=2.38;
 wall(x,z,w,.64,2.05,0x303f49);
 for(let i of [-1,1]){
  box(x+i*(w*.5-.052),1.1,z-.35,.07,1.98,.08,paint,2);
  box(x+i*(w*.5-.14),.45,z-.37,.15,.6,.09,steel);
 }
 box(x,2.1,z,w+.1,.14,.85,iron);
 sign(x,1.77,z-.344,w-.18,.52,name,rack?'ARMORY    /    '+price+' PT':o.sub,tint);
 box(x,1.12,z-.35,w-.25,.67,.056,0x111416);
 if(rack){
  const long=id!==1&&id!==2;
  box(x-.15,1.23,z-.402,.61,.128,.09,paint,2);
  box(x-.38,1.105,z-.41,.13,.248,.1,paint,2,0,.17);
  if(long){
   box(x+.29,1.25,z-.404,.57,.066,.08,paint,2);
   box(x-.06,1.107,z-.411,.135,.24,.09,paint,2);
   box(x-.51,1.195,z-.41,.18,.162,.1,paint,2)
  }
 }else if(worktop||forge){
  box(x,.91,z-.42,w+.05,.094,.34,steel);
  for(let j=-3;j<=3;j++)box(x+j*.145,1.23,z-.39,.047,.3+.09*sin(j*5),.056,forge?paint:steel,forge?14:0)
 }else if(type==='perk'){
  for(let i=-1;i<=1;i++)for(let j=0;j<2;j++)box(x+.19*i,1+j*.285,z-.415,.106,.212,.115,j?paint:0xf3e7b4,2);
 }else box(x,1.12,z-.442,.49,.12,.16,paint,2);
 for(let j=0;j<4;j++)box(x,.17+.1*j,z-.324,w*.46,.046,.03,dark);
}
function resetLine(){
 points=750;earned=pointAge=stance=slideTime=slideLock=upgradePulse=0;
 upgradeName='';crouched=forged=powered=bench=riding=false;district='Depot 03';weatherLevel=1;
 regenDelay=regenT=0;forges=new Set();perks=new Set();tiers=abilities.map(()=>0);
 Object.assign(coach,{x:0,index:0,wait:10,travel:0});
 for(let g of gatesN03){g.open=false;g.lift=0}
 for(let o of stations)o.seen=abs(o.x)<16;
 rebuildGrid()
}
function maxHP(){return 100+25*tiers[0]+(perks.has(0)?50:0)}
function eyeY(){return riding?2.02+.026*sin(clock*12):1.6-.61*stance-.17*sin(PI*slideTime/.72)}
function maxAmmo(){return Math.round(arsenal[gun][6]*(1+.4*tiers[4]))}
function capacity(){return forged?Math.ceil(arsenal[gun][1]*1.5):arsenal[gun][1]}
function gain(n){points+=n;earned=pointAge>0?earned+n:n;pointAge=.64}
function pay(n){
 if(points<n){say('Need '+(n-points)+' more points',1.5);DepotAudio.cue('deny');return false}
 points-=n;return true
}
function reward(name,cue='upgrade'){
 upgradeName=name;upgradePulse=1;DepotAudio.cue(cue)
}
function openGate(o){
 if(!o||o.open)return true;
 if(!pay(o.price))return false;
 o.open=true;rebuildGrid();reward(o.name+' gate unlocked','door');return true
}
function slide(){
 if(riding||slideTime>0)return;
 if(keys.KeyW&&keys.ShiftLeft&&slideLock<=0&&!keys.KeyS){
  crouched=false;slideTime=.72;slideLock=1.68-.23*tiers[3];slideYaw=player.yaw;DepotAudio.cue('slide')
 }else crouched=!crouched
}
function closest(){
 if(riding)return null;
 let best=null,d=Infinity;
 for(let o of interactions){
  let r=distTo(o);
  if(o.open||r>d||r>(o.reach||2.65))continue;
  if(o.type==='rack'&&player.z>o.z+.02)continue;
  if(o.type==='stop'&&player.z>-12.55)continue;
  if(o.type!=='gate'&&obstruction(player.x,player.z,o.x-player.x,o.z-player.z,0,1.3)*r<r-.67)continue;
  best=o;d=r
 }
 return best
}
function nextStop(){return routeStops[(coach.index+1)%4]}
function transferGate(){return gatesN03.find(g=>Math.sign(g.x)===Math.sign(nextStop())&&!g.open)}
function docked(o){return coach.wait>0&&abs(o.x-coach.x)<.01}
function offer(o){
 if(o===locker)return 'NIGHT DISPATCH   /   '+(freeDraws?kills?'USE TICKET':'FREE DRAW':'450 PT');
 if(o===supply)return 'AMMO'+(heal?' + FIRST AID':'');
 switch(o.type){
 case 'gate':return 'OPEN  '+o.name+'    /    '+o.price+' PT';
 case 'rack':return (gun===o.id?'REFILL  ':'BUY  ')+o.name+'    /    '+(gun===o.id?Math.ceil(o.price/2):o.price)+' PT';
 case 'bench':return 'STAT WORKBENCH';
 case 'stop':return docked(o)?'RIDE  ›  '+zoneName(nextStop())+'   /   '+(transferGate()?transferGate().price+' PT':'FREE')+'  ·  '+Math.ceil(coach.wait)+'s':'N03    /    BUS EN ROUTE';
 case 'switch':return powered?'GRID ONLINE':'RESTORE GRID POWER';
 case 'forge':return !powered?'REQUIRES HYDRO POWER':forged?'WEAPON TEMPERED':'TEMPER '+gunNames[gun]+'    /    '+o.price+' PT';
 case 'perk':return o.name+'  /  '+(perks.has(o.id)?'ACTIVE':o.sub+'  /  '+o.price+' PT')
 }
}
function use(){
 if(riding||spin>0)return;
 if(bench){bench=false;return}
 let o=closest();
 if(!o){say('Hold TAB to find the nearest station',1.5);return}
 if(o===locker){drawLocker();return}
 if(o===supply){
  reserve=max(maxAmmo(),reserve);if(heal){player.hp=min(maxHP(),player.hp+35);heal=false;say('Restocked  /  First aid used')}else say('Ammunition restocked');
  DepotAudio.cue('points');return
 }
 if(o.type==='gate'){openGate(o);return}
 if(o.type==='stop'){
  if(!docked(o)){say('Wait at the amber platform for N03');return}
  if(!openGate(transferGate()))return;
  riding=true;coach.wait=0;coach.travel=0;crouched=false;slideTime=0;
  targetYaw=player.yaw=0;targetPitch=player.pitch=0;DepotAudio.cue('bus');return
 }
 if(o.type==='bench'){bench=true;fire=aim=false;return}
 if(o.type==='rack'){
  if(gun===o.id&&reserve>=maxAmmo()){say('Reserve full');return}
  if(!pay(gun===o.id?Math.ceil(o.price/2):o.price))return;
  if(gun!==o.id)equip(o.id);else reserve=maxAmmo();
  reward(o.name+'  /  supplied','locker');return
 }
 if(o.type==='switch'&&!powered){powered=true;reward('Hydro online  /  Arc press ready');return}
 if(o.type==='forge'&&powered&&!forged){
  if(!pay(o.price))return;
  forges.add(gun);equip(gun);reward('TEMPERED   /   '+o.name+'  +90% damage','reforge');return
 }
 if(o.type==='perk'&&!perks.has(o.id)){
  if(!pay(o.price))return;
  perks.add(o.id);if(o.id===0)player.hp+=50;
  reward(o.name+'  /  '+o.sub);return
 }
 say(offer(o))
}
function tune(i){
 if(tiers[i]>=2){say('Already at maximum');return}
 if(!pay(300+tiers[i]*300))return;
 tiers[i]++;if(i===0)player.hp+=25;if(i===4)reserve=maxAmmo();
 reward(abilities[i][0]+'  /  Level '+tiers[i])
}
function placeStations(){
 const rack=(x,z,id,price)=>stations.push({type:'rack',x,z,id,price,name:gunNames[id]});
 const unit=(x,z,type,name,sub,price=0,id=0)=>stations.push({x,z,type,name,sub,price,id});
 rack(-5.5,18.9,1,250);
 rack(11,1,3,600);
 unit(-3.45,-8.84,'bench','Workbench','MODIFY STATS');
 rack(-21,-2,8,750);rack(-48.5,-2,2,480);
 unit(-39,14,'perk','Redline','+50 MAX HP',850);
 rack(-30,14,5,850);
 rack(21.5,-2,4,780);rack(47.5,-2,7,1000);
 unit(34.5,14.5,'switch','Grid relay','RESTORE POWER');
 unit(43.5,14.5,'forge','Arc press','TEMPER WEAPON',1500);
 unit(10.8,-6.6,'perk','Quickdraw','33% QUICKER LOAD',750,1);
 rack(5.5,18.9,6,1250)
}
let regenDelay=0,regenT=0;
function sheltered(){
 const {x,z}=player;
 return (abs(x+35)<9.9&&z>2&&z<15)||(abs(x-39)<8&&z>3&&z<15.4)
}
function lineTick(dt){
 pointAge=max(0,pointAge-dt);upgradePulse=max(0,upgradePulse-dt);
 slideTime=max(0,slideTime-dt);slideLock=max(0,slideLock-dt);
 stance=mix(stance,crouched||slideTime>0?1:0,1-Math.exp(-dt*(slideTime?19:12)));
 if(hurt>0){regenDelay=6;regenT=0}
 if((regenDelay-=dt)<0&&tiers[5]&&player.hp>0&&player.hp<maxHP()){
  regenT+=dt*tiers[5]*3;
  if(regenT>=1){player.hp++;regenT--}
 }
 for(let g of gatesN03)if(g.open)g.lift=min(1,g.lift+dt*1.54);
 let was=district;
 district=zoneName(player.x);
 if(was!==district&&!riding)say(district.toUpperCase(),1.3);
 for(let o of stations)if(!o.seen&&distTo(o)<10&&obstruction(player.x,player.z,o.x-player.x,o.z-player.z,0,1.1)*distTo(o)>distTo(o)-.63){
  o.seen=true;if(o.type==='rack')say('Wall buy discovered   /   '+o.name,1.85)
 }
 if(bench&&(distTo(stations.find(o=>o.type==='bench'))>2.55||hurt>0))bench=false;
 const bus=coach;
 if(bus.wait>0)bus.wait=max(0,bus.wait-dt);
 else{
  bus.travel=min(1,bus.travel+dt/4.65);
  bus.x=mix(routeStops[bus.index],nextStop(),bus.travel*bus.travel*(3-2*bus.travel));
  if(riding){player.x=bus.x;player.z=bus.z+.26;strafe=forward=0}
  if(bus.travel===1){
   bus.index=(bus.index+1)%routeStops.length;bus.wait=7;bus.travel=0;
   if(riding){riding=false;player.z=-13.44;player.x=bus.x;say('Arrived   /   '+zoneName(bus.x))}
   if(distTo(bus)<18)DepotAudio.cue('arrive')
  }
 }
 weatherLevel=mix(weatherLevel,riding?.16:sheltered()?.08:1,1-Math.exp(-4*dt));
 DepotAudio.weather(weatherLevel*Number(pref('rain')??.72),riding)
}
function drawRoute(){
 // The locker displays an original, rotating projection during a draw.
 if(spin>0){
  const id=spin<.26?oldWeapon:Math.floor(clock*14)%10;
  const a=spin*4, y=1.21+.37*sin(PI*clamp(spin,0,1.35)/1.35);
  const part=(u,v,w,h)=>box(locker.x+cos(a)*u,y+v,locker.z-sin(a)*u,w,h,.08,0x96ffe2,14,a);
  part(-.08,0,.58,.125);part(-.23,-.117,.085,.18);
  if(id!==1&&id!==2){part(.29,.026,.41,.056);part(-.4,-.021,.17,.13)}
  if([3,4,6,9].includes(id))part(.04,-.12,.108,.17);
  if(id===7||id===4)part(-.038,.1,.27,.078);
  if(id===8||id===0)part(.18,-.042,.29,.046);
 }
 for(let gate of gatesN03){
  if(gate.lift>=1)continue;
  const x=gate.x,h=3.55*(1-gate.lift);
  box(x,3.55-h*.5,-8,.55,h,4.94,iron,3);
  for(let i=.06;i<h;i+=.32)box(x,3.55-h+i,-8,.58,.043,4.96,steel);
  box(x,3.61-h,-8,.61,.13,4.98,gold,2);
  if(h>2)for(let s of [-1,1]){
   box(x+s*.32,1.6,-8,.09,.68,.42,dark);box(x+s*.38,1.77,-8,.045,.11,.31,0xff5431,2)
  }
 }
 let {x,z}=coach;
 const cream=0xe0d4ac,teal=0x226f70,bounce=coach.wait?0:.026*sin(12*clock);
 const slab=(u,y,v,w,h,d,c,m=0)=>box(x+u,y+bounce,z+v,w,h,d,c,m);
 slab(0,.89,0,10.47,1.15,2.72,teal);slab(0,3.19,0,10.55,.2,2.85,cream);
 slab(-.6,3.4,0,4,.22,1.86,steel);slab(0,1.47,0,10.51,.13,2.77,gold);
 for(let j of [-1,1]){
  slab(j*5.16,2.31,0,.11,1.59,2.69,0x294a52,6);
  slab(j*5.26,.55,0,.25,.26,2.89,steel);
  slab(j*5.25,2.86,0,.15,.38,2.51,dark);
  for(let t of [-1,1]){
   slab(j*5.32,1,t*.98,.12,.19,.42,0xffde8b,2);
   oval(x+j*3.42,.52,z+t*1.31,1.03,.31,1.03,0x10161a,0,0,PI/2);
   oval(x+j*3.42,.52,z+t*1.465,.57,.074,.57,steel,0,0,PI/2)
  }
  slab(0,2.87,j*1.36,10.4,.51,.08,cream);
  for(let i=-4;i<=4;i++){
   if(!i&&j===1)continue;
   if(!riding)slab(i*1.13,2.09,j*1.35,1.1,1.15,.06,0x274354,6);
   slab(i*1.13+.54,2.09,j*1.395,.064,1.18,.07,dark);
   slab(i*1.13,2.5,j*1.38,1.1,.053,.07,steel);
   slab(i*1.13,2.87,j*1.418,.14,.068,.024,0xffb345,2);
   if(abs(i)>1)slab(i*1.13,1.56,j*.94,.16,.84,.64,0x383433)
  }
  slab(0,2.91,j*.66,8,.05,.12,0xffddb5,2);
  slab(j*.78,2.22,1.03,.046,1.62,.046,gold);
  if(riding)continue;
  let door=j*(.28+.51*clamp(coach.wait*3,0,1));
  slab(door,1.51,1.43,.54,2.28,.074,iron);slab(door,2.04,1.48,.46,1.06,.04,0x364a50,6);
  slab(door,1.18,1.489,.05,1.43,.033,gold)
 }
 // Keep a clear window for the seated passenger.
 if(riding){
  slab(0,1.48,1.36,1.6,.115,.15,steel);
  slab(0,2.58,1.36,1.6,.06,.12,steel);
  slab(0,.68,0,10.32,.09,2.7,dark)
 }
 if(powered)for(let i=-2;i<=2;i++)box(43.5+i*.19,1.2+.12*sin(clock*7+i),14.01,.094,.39,.094,0x6efeff,14)
}
function weatherFX(g,rich){
 const outside=clamp((weatherLevel-.08)/.92,0,1);
 if(outside>.015){
  g.save();g.globalAlpha=outside*.81;
  for(let layer=0;layer<(rich?3:2);layer++){
   g.beginPath();g.strokeStyle=['#c0e1ff38','#aecde75a','#d3ecff75'][layer];g.lineWidth=(.72+.23*layer)*S;
   for(let i=layer;i<(rich?720:280);i+=3){
    const [a,b,k]=rain[i],v=.6+k*.25+.48*layer;
    const x=((a+clock*.052*v-player.yaw*.21)%1+1)%1*W;
    const y=((b+clock*v+player.pitch*.42)%1+1)%1*H;
    const l=(4+4*layer+k*11)*S;
    g.moveTo(x,y);g.lineTo(x+l*(.12+.045*sin(clock)),y+l);
   }g.stroke()
  }
  if(rich){
   g.lineWidth=1.25*S;g.strokeStyle='#c7edff6b';
   for(let i=0;i<19;i++){
    const [a,b,k]=rain[i],t=(clock*.23+a)%1;
    g.globalAlpha=outside*Math.sin(t*PI)*.6;
    let x=W*(i%2?.85+.15*b:.15*b),y=H*((a+t*t*.3)%1);
    g.beginPath();g.ellipse(x,y,(1+3*k)*S,(2+k*3+t*7)*S,-.12,0,PI*1.17);g.stroke()
   }
  }g.restore()
 }
}
function routeUI(g,text,center){
 let o=closest();
 if(o&&!spin&&!bench){
  let msg=(o.type==='stop'&&!docked(o)?'':'[ '+label('KeyE')+' ]   ')+offer(o).toUpperCase();
  const half=(msg.length*4.75+18)*S;
  g.fillStyle='#040c12db';g.fillRect(W/2-half,H*.733-23*S,half*2,34*S);
  center(msg,H*.733,15,o.tint||mint)
 }
 if(!bench&&upgradePulse>0){
  g.save();g.globalAlpha=min(1,upgradePulse*4);let y=H*.625-12*S*(1-upgradePulse);
  center(upgradeName.toUpperCase(),y,18,mint);
  g.fillStyle=mint;let size=(110+60*(1-upgradePulse))*S;
  g.fillRect(W/2-size,y+9*S,size*2,2*S);g.restore()
 }
 if(riding)center('N03   ›   '+zoneName(nextStop()).toUpperCase()+'    /    '+Math.ceil((1-coach.travel)*4.65)+'s',H*.735,19,yellow);
 if(crouched||slideTime>0)text(slideTime?'SLIDING':'CROUCHED',39*S,H-98*S,13,mint);
 text(points+' PT',W-38*S,H-96*S,21,yellow,'right');
 if(pointAge>0)text('+'+earned,W-38*S,H-(144-36*pointAge)*S,15,mint,'right');
 let tags=[perks.has(0)?'REDLINE':'',perks.has(1)?'QUICKDRAW':'',powered?'GRID ON':''].filter(Boolean);
 text(tags.join('  ·  '),225*S,H-76*S,13,mint);
 text(district.toUpperCase()+'  /  TAB',W-36*S,154*S,13,white,'right');
 if(!powered&&!riding&&district==='Hydro Works')text('Find the grid relay inside',W-36*S,176*S,13,yellow,'right');
 if(!bench&&distTo(locker)<5&&kills===0&&!spin&&freeDraws&&o!==locker)center('Free draw at Night Dispatch',H*.84,13,'#d8bdff')
}
function benchUI(g,text,center){
 const x=W/2,y=H/2;
 g.fillStyle='#051015f5';g.fillRect(x-305*S,y-178*S,610*S,350*S);
 g.fillStyle=mint;g.fillRect(x-305*S,y-178*S,610*S,3*S);
 text('03   /   STAT WORKBENCH',x-274*S,y-135*S,20,mint);
 text(points+' PT',x+275*S,y-135*S,20,yellow,'right');
 for(let i=0;i<6;i++){
  let row=y+(i*35-95)*S,tier=tiers[i],cost=300+tier*300;
  g.fillStyle='#22313c';g.fillRect(x-278*S,row+10*S,554*S,1);
  text((i+1)+'  '+abilities[i][0],x-273*S,row,16);
  text(abilities[i][1],x-130*S,row,13,'#c2d6db');
  text(tier+'/2',x+151*S,row,14,mint);
  text(tier===2?'MAX':cost+' PT',x+273*S,row,15,tier===2?mint:points<cost?'#8b979e':yellow,'right')
 }
 center('1–6  Buy     /     '+label('KeyE')+'  Close     /     Time keeps moving',y+120*S,14);
 if(upgradePulse)center(upgradeName.toUpperCase(),y+(142+8*upgradePulse)*S,15,mint)
}
function radar(g,large){
 g.save();
 const r=large?Math.min(W/120,H/68):2.13*S;
 g.translate(large?W/2:W-151*S,large?H/2:90*S);g.scale(r,r);
 g.fillStyle='#040d14f5';g.fillRect(-55,large?-30:-22,110,large?60:44);
 function caption(s,x,y,c='#d8e4ed',sz=1.45){
  g.font='bold '+sz+'px Consolas';g.textAlign='center';g.fillStyle=c;g.fillText(s,x,y)
 }
 for(let i of [-1,0,1]){
  let a=i===0||gatesN03[i<0?0:1].open;
  g.fillStyle=a?'#193039':'#111d26';g.fillRect(i*34-(i?18:16),-20,i?36:32,35);
  if(large)caption(zoneName(i*34).toUpperCase()+(a?'':'  ·  LOCKED'),i*34,-22.7,i===-1?'#ff90c5':i===1?'#71e3fb':yellow,1.8)
 }
 g.fillStyle='#5b707b';for(let o of solids)if(!o.open)g.fillRect(o.x-o.w,-o.z-o.d,o.w*2,o.d*2);
 const dot=(o,c,r=1)=>{g.fillStyle=c;g.beginPath();g.arc(o.x,-o.z,r,0,PI*2);g.fill()};
 for(let o of ports)if(activePort(o))dot(o,o.alert>0?'#ff4638':o.hp?'#66b9aa':'#ed874d',1.24);
 for(let o of stations.concat(supply,locker)){
  let color=o===locker?'#cb8aff':o===supply?'#6eecac':o.tint;
  const found=o.seen||o.type!=='rack';
  if(!found&&!large)continue;
  dot(o,found?color:'#81909a',large?.72:1.02);
  if(large)caption(found?(o===locker?'Dispatch':o===supply?'Aid':o.name):'?',o===locker?5:o===supply?-6:clamp(o.x,-47,47),-o.z+2.22,color,1.27)
 }
 for(let o of gatesN03)if(!o.open){
  g.fillStyle='#ff7139';g.fillRect(o.x-.6,5.6,1.2,4.8);
  if(large)caption(o.price+' PT',o.x,3.1,yellow,1.35)
 }
 g.fillStyle='#b07833';g.fillRect(-36,17.34,72,.31);
 for(let o of platforms)dot(o,yellow,.87);
 g.fillStyle=yellow;g.fillRect(coach.x-2.7,16.74,5.4,1.6);
 for(let e of enemies)dot(e,e.heavy?'#fa3c19':'#ff7c64',1.05);
 if(large){
  caption('N03    /    NIGHT TRANSIT                                            '+points+' PT',0,-26.6,mint,1.84);
  caption('N03   ›   '+zoneName(nextStop()).toUpperCase()+'     /     '+(coach.wait?'DEPARTS IN '+Math.ceil(coach.wait)+'s':'IN SERVICE')+'     /     '+(powered?'GRID ONLINE':'GRID OFFLINE'),0,22.45,yellow,1.55);
  caption('?   Undiscovered wall buy     /     Red   Infected     /     Amber line   Bus platforms',0,26.45,white,1.48)
 }
 g.translate(player.x,-player.z);g.rotate(player.yaw);g.fillStyle=white;g.beginPath();
 g.moveTo(0,-2.24);g.lineTo(1.58,1.64);g.lineTo(0,.88);g.lineTo(-1.58,1.64);g.fill();g.restore()
}
