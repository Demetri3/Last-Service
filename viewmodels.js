// Camera-space dimensions in millimetres. Local +Z runs down the bore.
window.drawGun = (function () {
  'use strict';
  const {sin, cos, PI, min, max, hypot, atan2} = Math;
  const half = PI / 2, sides = [-1, 1];
  const black=0x191e23, blue=0x343f49, iron=0x505961, edge=0x899297,
    walnut=0x80492b, grain=0x502e20, brass=0xc4954f, leather=0x302e2b,
    rubber=0x202426, canvas=0x414946, ivory=0xd6d8bd, hot=0xff7131, cyan=0x54ffe7;
  // Muzzle, sight line, forehand, recoil, reload yaw, reload elevation
  const specs = [
    [1020,66,660,1,-.40,.12], [585,57,335,.61,-.32,.28],
    [673,67,330,.94,-.49,.21], [685,79,535,.39,-.39,.19],
    [875,83,622,.53,-.38,.15], [1025,62,643,.87,-.44,.11],
    [982,93,685,.66,-.35,-.065], [1090,111,655,1,-.39,.105],
    [970,56,609,1,-.28,.10], [902,91,610,.48,-.37,.10]
  ];
  const mix = (a,b,t) => a+(b-a)*t;
  function ease(t,a,b) {
    t=max(0,min(1,(t-a)/(b-a)));
    return t*t*(3-2*t);
  }
  function arc(t,a,b,c,d) { return ease(t,a,b)*(1-ease(t,c,d)); }
  // Damped response, zero displacement at both ends. All cues run on the
  // game's normalized reload clock, so speed perks also retime the hands.
  function impact(t,start,duration) {
    const u=(t-start)/duration;
    return u>0&&u<1 ? sin(2*PI*u)*(1-u)**2 : 0;
  }
  const release=.22, seat=.62, slap=.76, grip=.9;

  return function drawGun(id,progress,firePhase) {
    const [muzzle,sight,hold,power,turn,lift]=specs[id];
    const p=max(0,progress), f=firePhase, hip=1-ads;
    const short=id===1||id===2, tube=id===0||id===5;
    const detachable=id===1||id===3||id===4||id===7;
    const sliding=typeof slideTime==='number'?arc(.72-slideTime,0,.10,.49,.72):0;
    const low=typeof stance==='number'?stance:0;
    const pulse=typeof upgradePulse==='number'?1-upgradePulse:1;
    const plated=typeof forged!=='undefined'&&forged;
    const inspect=arc(pulse,0,.19,.57,1)*hip*(1-ease(p,0,.1));
    const load=arc(p,0,tube?.28:.205,.81,1);
    const reach=arc(p,.015,.20,.78,.96);
    const open=arc(p,.055,.205,.73,.89);
    const liftOff=arc(p,.105,.207,.265,.41), checking=arc(p,.59,.66,.68,.765);
    const click=detachable?impact(p,release,.107)+.52*impact(p,.258,.082):0;
    const tap=detachable?impact(p,seat,.105)+1.3*impact(p,slap,.119):
      impact(p,tube?.59:id===6?.55:.63,.12)+impact(p,.845,.109);
    const settle=impact(p,.897,.103);
    const snap=arc(f,0,.105,.12,.39), cycle=arc(f,.12,.39,.47,.8);
    const recoil=power*(min(1,kick*11)*.62+.38*(1-ease(f,0,.33)));
    const bob=2*min(speed,6)*Number(pref('bob'))*(1-.75*sliding)*(1-.5*low)*(1-.7*load);
    const skid=sliding*hip*(1-load), busy=ease(speed,4,6)*hip*(1-sliding)*(1-load);
    const yaw=turn*load*(tube?.77:1.28)-.11*busy-.31*skid-.39*inspect
      -.058*liftOff+.049*checking+.042*click+.027*settle;
    const pitch=-lift*load*(tube?.85:1.03)+.12*busy-.084*recoil+.04*skid
      -.061*liftOff+.07*checking-.054*tap+.032*settle-.12*inspect;
    const cy=cos(yaw),sy=sin(yaw),cp=cos(pitch),sp=sin(pitch);
    const x0=hip*((short?136:171)+bob*sin(steps)+1000*swayX-3*strafe-16*low)
      +load*(94*ads+(short?12:-9))+18*liftOff-18*checking+16*click-15*skid;
    const y0=mix(-143,-sight,ads)+hip*(bob*.61*cos(steps*2)+1000*swayY+1.8*sin(clock*1.65))
      +18*recoil-36*busy+load*((id===6?48:id===9?18:detachable?115:tube?71:61)-ads*(143-sight))
      +11*liftOff-12*checking+21*tap-9*click-7*settle-24*skid+9*low*hip+54*inspect;
    // The scoped weapons use a tighter projection at full aim. Let the
    // arms extend as they leave the shoulder to keep the breech in frame.
    const backOff=ads*load*(id===7||id===9?534:143);
    const z0=330-58*recoil+(detachable?125:88)*load-22*liftOff+17*checking+backOff
      +16*tap-19*settle+52*inspect+34*skid;

    // Use the same yaw-after-pitch transform as the vertex shader.
    function part(fn,x,y,z,w,h,d,c,mode,a=0,b=0) {
      const along=(z-330)*cp+y*sp;
      fn((x0+x*cy+along*sy)*.001,(y0+y*cp-(z-330)*sp)*.001,
        (z0+along*cy-x*sy)*.001,w*.001,h*.001,d*.001,c,mode,yaw+a,pitch+b);
    }
    function B(x,y,z,w,h,d,c,b=0,a=0) { part(box,x,y,z,w,h,d,c,5,a,b); }
    function O(x,y,z,w,h,d,c,b=0,a=0) { part(oval,x,y,z,w,h,d,c,8,a,b); }
    function T(x,y,z,r,len,c,b=0) { O(x,y,z,r,len,r,c,half+b); }
    function glow(x,y,z,w,h,d,c=cyan) { part(box,x,y,z,w,h,d,c,13); }
    // Axial primitives can point in any direction using the renderer's
    // two angles. Transform endpoints first, including combined yaw/pitch.
    function link(x,y,z,u,v,l,width,c,depth=width,overlap=0) {
      const dx=u-x,dy=v-y,dz=l-z,along=dz*cp+dy*sp;
      const ax=dx*cy+along*sy,ay=dy*cp-dz*sp,az=along*cy-dx*sy;
      const base=(z-330)*cp+y*sp;
      oval((x0+x*cy+base*sy+ax*.5)*.001,(y0+y*cp-(z-330)*sp+ay*.5)*.001,
        (z0+base*cy-x*sy+az*.5)*.001,width*.001,(hypot(dx,dy,dz)+overlap)*.001,
        depth*.001,c,8,atan2(ax,az),atan2(hypot(ax,az),ay));
    }
    function rail(z,n,y) {
      B(0,y,z,38,8,n*17,black);
      for(let i=0;i<n;i++) B(0,y+6,z+(i-(n-1)/2)*17,45,6,11,iron);
    }
    function barrel(from,r,y=12) {
      T(0,y,(from+muzzle)/2,r,muzzle-from,blue);
      T(0,y,muzzle-37,r+9,74,black);
      for(let i=0;i<3;i++) T(0,y,muzzle-66+i*21,r+11,6,iron);
    }
    function stock(c) {
      const timber=c===walnut||c===grain;
      O(0,-29,211,92,259,108,c,half-.13);
      O(0,-4,209,76,221,52,timber?grain:rubber,half-.12);
      B(0,-18,299,86,69,51,c);
      O(0,-43,96,89,29,103,rubber,half-.13);
      B(-43,-30,213,6,43,127,timber?grain:black,-.12);
      for(let i=0;i<5;i++) B(-47,-35+i*2,170+19*i,4,31,6,timber?walnut:blue,.27);
      for(const z of [277,307]) {
        O(-43,-13,z,10,14,14,iron);
        B(-48,-13,z,2,3,9,black);
      }
      B(0,11,282,78,8,14,timber?brass:iron);
    }
    function sights(rear,front,base,tip=hot) {
      B(0,sight-20,rear,55,12,39,black);
      for(const s of sides) {
        B(s*17,sight-8,rear,15,22,31,blue);
        B(s*16,sight-3,rear-16,5,5,2,ivory);
        for(let i=0;i<3;i++) B(s*17,sight-10-i*4,rear-16,13,1.6,2,black);
      }
      B(0,sight-22,rear-20,28,5,4,iron);
      B(0,sight-22,rear-22,11,1.7,2,black);
      B(0,(sight+base-7)/2,front,9,sight-base-7,14,black);
      B(0,sight-4,front,7,8,10,tip);
      if(id===3||id===4||id===6) for(const s of sides)
        B(19*s,(base+sight)/2,front,6,sight-base+8,15,blue);
    }
    // Hinged assemblies pivot about their actual pin, including the front bead.
    function hinge(y,z,a) {
      return (x,v,l,w,h,d,c,round=false)=>{
        const yy=y+v*cos(a)-l*sin(a), zz=z+l*cos(a)+v*sin(a);
        if(round) O(x,yy,zz,w,d,h,c,half+a);
        else B(x,yy,zz,w,h,d,c,a);
      };
    }
    function round(x,y,z,r,len,c) {
      T(x,y,z,r,len,c); T(x,y,z-len*.43,r+2,10,brass);
      T(x,y,z-len*.51,r*.48,3,edge);
    }

    let hx=-43,hy=-79,hz=hold, tx=-58,ty=-60,tz=375;
    let rightX=42,rightY=-84,rightZ=304;
    const pump=cycle*106;
    const breech=arc(p,.35,.617,.682,.91);
    const rack=arc(p,.735,.794,.801,.855);
    const locked=typeof ammo==='number'&&ammo===0?ease(f,0,.105)*(1-ease(p,.772,.816)):0;
    const slide=48*max(snap,locked);
    // Four differently sized detachable magazines, with a visible heel and ribs.
    function magazine(z,len,w,d,c,rake) {
      const home=-32-len*.40;
      function clip(x,y,l,a,fresh) {
        const ca=cos(a),sa=sin(a);
        B(x,y,l,w,len,d,c,a);
        for(let i=-1;i<=1;i++)
          B(x-w/2,y-i*18*sa,l+i*18*ca,4,len*.78,7,black,a);
        B(x,y-len*.47*ca,l-len*.47*sa,w+8,15,d+9,rubber,a);
        B(x,y-len*.38*ca,l-len*.38*sa,w+3,6,d+4,iron,a);
        B(x,y+len*.45*ca,l+len*.45*sa,w+1,11,d-5,black,a);
        if(fresh) {
          T(x,y+len*.5*ca,l+len*.5*sa,15,d-10,brass,a);
          T(x,y+len*.5*ca-d*.36*sa,l+len*.5*sa+d*.36*ca,13,16,0xbc7140,a);
        }
      }
      // Spent magazine separates, then tumbles independently. Nothing
      // travels backwards along its drop path to become the fresh one.
      if(p<.424) {
        const t=max(0,(p-release)/.20),fall=t*(.36+.64*t);
        clip(-155*t*t,home-fall*530,z-75*t-75*t*t,rake-1.65*t*t,false);
      }
      const fetch=1-ease(p,.365,.54),insert=1-ease(p,.526,seat);
      const a=rake-.51*fetch, x=-177*fetch-13*insert;
      const y=home-319*fetch-92*insert, l=z-105*fetch-92*insert*sin(rake);
      if(p>.365) clip(x,y,l,a,p<seat);
      const pull=ease(p,.165,.335);
      tx=x-41;ty=y-len*.225;tz=l-15;
      if(p<.365) {
        tx=-47-160*pull;ty=home-len*.22-388*pull;tz=z-17-101*pull;
      }
      // Palm releases, coils underneath, then strikes the heel.
      const press=arc(p,.625,.703,.77,.854);
      tx+=24*press; ty-=press*(len*.26+78-43*ease(p,.705,slap));tz-=15*press;
    }

    // Bring a real shell up beside the loading port, then feed it across
    // the thumb. A single reload pass corresponds to one round here.
    function feed(side) {
      const fetch=1-ease(p,.115,.435);
      const x=(side?-66:-44)-108*fetch+35*breech;
      const y=(side?-22:-89)-310*fetch+26*breech;
      const z=362-58*fetch+94*breech;
      tx=x-25-15*breech;ty=y-46;tz=z-17-25*breech;
      if(p>.115&&p<.632) round(x,y,z,side?17:25,72,side?brass:0xc23c24);
    }

    switch(id) {
      case 0: { // Yardmaster: twin tubes and sliding walnut cob.
        barrel(352,41,17); T(0,-28,680,38,551,black); T(0,-28,938,44,44,iron);
        B(0,39,689,12,7,580,iron);
        for(let i=0;i<12;i++) B(0,36,442+i*45,14,10,14,black);
        // The receiver's long axis is Z, never vertical.
        O(0,-8,336,91,339,104,blue,half);
        B(0,-7,374,83,84,238,blue);
        B(-43,5,420,5,32,109,black); B(-46,6,420-pump*.76,4,25,89,edge);
        stock(grain);
        hz-=pump;
        T(0,-32,hz,81,244,walnut);
        for(let i=-5;i<=5;i++) T(0,-32,hz+i*18,84,9,grain);
        B(0,-51,410,42,9,104,black);
        feed(false);
        sights(343,970,40);
        break;
      }
      case 1: { // Switchback: blued slide over a sand-coloured polymer frame.
        B(0,-23,419,62,46,249,0x937855);
        B(0,9,429-slide,66,51,272,blue);
        B(0,34,427-slide,49,6,259,iron);
        T(0,10,521,29,128,black);
        B(0,37,448-slide,40,8,78,black); B(0,38,448,34,7,67,edge);
        for(let i=0;i<8;i++) B(-33,11,312+i*9-slide,4,37,4,black,.26);
        for(let i=0;i<5;i++) B(-33,9,505+i*9-slide,4,31,4,black,.26);
        B(0,8,292-slide,48,34,8,black); T(0,8,287-slide,15,9,iron);
        B(-32,-23,433,4,14,99,0x645038);
        for(let i=0;i<4;i++) B(-33,-38,467+17*i,4,14,9,black);
        B(-34,-19,347,8,12,40,iron);
        magazine(315,148,40,62,blue,.18);
        hx=-42; hy=-91;
        sights(312-slide,539-slide,35,0x89eda9);
        break;
      }
      case 2: { // Crown: swing-out cylinder, flutes, extractor and speedloader.
        const x=-106*open, z=425-24*open;
        B(0,36,412,41,16,204,edge);
        B(0,-39,409,43,18,197,iron); B(0,0,342,52,81,40,iron);
        T(0,15,573,47,200,iron); B(0,-13,577,34,39,165,blue);
        B(0,40,582,21,10,174,edge);
        B(x/2,-37,469,48-x,14,28,iron);
        T(x,0,z,95,117,iron); T(x,0,z-56,88,13,blue);
        const eject=arc(p,.185,.25,.274,.35);
        const fetch=1-ease(p,.355,.54), seatIn=ease(p,.51,seat);
        const loaderX=x-93*fetch,loaderY=-342*fetch;
        const loaderZ=z-148+89*seatIn-108*ease(p,.642,.72);
        for(let i=0;i<6;i++) {
          const a=(i+cycle)*PI/3, u=sin(a),v=cos(a);
          T(x+43*u,43*v,z,12,72,blue);
          T(x+28*u,28*v,z-62,19,6,black);
          if(p<.42) {
            const fall=max(0,(p-.245)*6);
            round(x+28*u-fall*(80+i*13),28*v-390*fall*fall,z-47-30*eject-161*fall,15,40,brass);
          } else round(loaderX+28*u,loaderY+28*v,z-47-89*(1-seatIn),15,40,brass);
        }
        T(x,0,z-62-38*eject,14,24,edge);
        B(0,36,314,22,34,16,blue,-.48-cycle*.69);
        const away=arc(p,.23,.355,.355,.54);
        tx=x-55-93*away; ty=-42-342*away; tz=loaderZ+53*(1-ease(p,.23,.36));
        if(p>.39&&p<.746) {
          T(loaderX,loaderY,loaderZ,78,29,black);
          T(loaderX,loaderY,loaderZ-17,43,24,iron);
        }
        sights(348,641,45); break;
      }
      case 3: case 4: { // Relay's recessed bolt vs Signal's exposed gas system.
        const smg=id===3, end=smg?588:737, c=smg?blue:0x736c51;
        stock(black); barrel(end-63,smg?38:29);
        B(0,-4,396,83,94,245,c);
        O(0,29,419,79,272,40,blue,half);
        B(0,0,(485+end)/2,77,77,end-485,c);
        rail(426,smg?11:14,49);
        for(let i=0;i<(smg?4:9);i++){
          B(-39,16,514+i*24,5,16,15,black);
          B(0,39,514+i*24,59,5,9,black);
        }
        B(-43,17,410,6,21,146,black);
        B(-43,-9,411,7,14,51,iron);
        B(-47,-9,404,5,9,22,black);
        for(let i=0;i<4;i++) B(-43,33,357+i*23,4,5,15,smg?iron:brass);
        B(0,-46,smg?427:443,smg?60:70,19,smg?79:115,black);
        B(0,15,272,65,49,16,blue);
        B(0,26,261,42,13,10,iron);
        const bolt=max(snap,rack);
        B(-56,16,465-104*bolt,37,13,20,edge);
        if(smg) {
          magazine(427,196,44,61,black,-.095);
          B(0,-69,544,48,106,55,rubber);
          B(0,42,565,47,16,26,iron);
        } else {
          T(0,36,755,14,150,iron);
          magazine(443,163,54,101,blue,-.22);
          B(0,19,782,45,72,32,black);
        }
        sights(329,smg?565:782,36,0xb9f196); break;
      }
      case 5: { // Northstar: brass saddle, loading gate and swinging finger loop.
        stock(walnut); barrel(436,32,15); T(0,-19,736,27,542,blue);
        O(0,-18,657,67,339,65,walnut,half);
        for(const z of [531,787]) T(0,-6,z,75,21,black);
        B(0,-4,393,73,85,216,brass);
        B(0,33,397,62,16,218,blue);
        B(-38,-9,424,6,26,100,grain); B(-42,-9,425,5,17,83,iron);
        B(0,28,302-cycle*73,41,31,111,iron);
        const lever=hinge(-44,402,-cycle*.81);
        lever(0,-59,-80,18,12,167,brass);
        for(const z of [-157,0]) lever(0,-29,z,17,65,13,brass);
        rightY-=cycle*66; rightZ+=cycle*53;
        feed(true);
        sights(425,988,30); break;
      }
      case 6: { // Freight: forward-pinned feed cover and linked belt.
        stock(blue); barrel(531,43);
        B(0,-9,437,119,107,334,0x505746);
        B(0,-14,698,96,89,192,blue);
        for(let i=0;i<8;i++) T(0,12,799+17*i,60,9,black);
        const lidAngle=open*1.04,lid=hinge(43,576,lidAngle);
        lid(0,9,-133,113,22,267,blue);
        for(let i=0;i<10;i++) lid(0,24,-19-i*24,74,9,13,iron);
        B(-63,3,414,8,24,208,black); B(-79,3,478-snap*132,44,16,25,iron);
        lid(0,-3,-115,92,6,168,black);
        for(const s of sides) lid(s*38,-7,-106,7,6,137,iron);
        const drop=p<.38?ease(p,.235,.382):1-ease(p,.402,.56);
        const x=-69-119*drop,y=-121-347*drop;
        B(x,y,482,169,145,143,0x626844);
        for(const s of sides) B(x,y+66*s,482,177,14,150,blue);
        for(let i=-2;i<=2;i++) B(x+i*29,y,409,8,106,5,0x414c34);
        for(let i=0;i<9;i++){
          const u=i+snap;
          const sag=44*arc(p,.24,.35,.56,.684);
          const lx=-15-u*16-119*drop-sag*(1-u/9);
          const ly=42-max(0,u-5)**2*5-347*drop-sag*(1-u/9);
          round(lx,ly,466,15,94,brass);
          B(lx,ly+1,481,17,17,13,blue);
        }
        tx=x-55; ty=y+31; tz=416;
        const guide=arc(p,.54,.62,.676,.728);
        tx=mix(tx,-98,guide); ty=mix(ty,24,guide);
        const touch=max(arc(p,0,.079,.173,.252),arc(p,.675,.735,.882,.951));
        tx=mix(tx,-81,touch); ty=mix(ty,43+203*sin(lidAngle),touch);
        tz=mix(tz,576-203*cos(lidAngle),touch);
        B(0,56,282,51,30,36,blue);
        sights(282,820,37); B(0,53,820,34,58,32,black); break;
      }
      case 7: { // Overland: open optical path, saddle rings and lift/throw bolt.
        stock(walnut); barrel(438,38,4);
        O(0,-26,581,93,493,96,walnut,half);
        T(0,9,422,69,290,blue);
        magazine(439,116,58,104,iron,.04);
        const pull=max(cycle,arc(p,.126,.222,.762,.841));
        const up=max(arc(f,.07,.22,.76,.93),arc(p,.063,.132,.84,.895));
        const bx=76-up*17, by=-20+58*up, bz=401-pull*103;
        B(bx/2,by/2,bz,bx,19,16,edge); T(bx,by,bz,32,44,black);
        T(0,13,bz-38,45,183,iron);
        const operate=max(arc(f,.01,.128,.81,.98),arc(p,.003,.095,.866,.968));
        rightX=mix(rightX,bx+39,operate);rightY=mix(rightY,by-19,operate);
        rightZ=mix(rightZ,bz-17,operate);
        for(const z of [345,527]) B(0,50,z,47,47,38,black);
        // Nested rings leave the centre clear even at full zoom.
        for(let i=0;i<32;i++){
          const a=i*PI/16,u=cos(a),v=sin(a);
          T(44*u,sight+44*v,420,17,313,black);
          T(46*u,sight+46*v,291,20,49,blue);
          B(46*u,sight+46*v,311,14,14,5,brass);
          if(i%2===0) B(55*u,sight+55*v,289,5,5,25,rubber);
        }
        O(0,170,424,54,39,54,black); O(0,182,424,57,8,57,iron);
        B(54,111,424,32,45,43,iron);
        for(let i=-2;i<=2;i++) B(i*8,172,400,3,11,4,i===0?brass:edge);
        for(const s of sides) {
          B(24*s,sight,370,29,1.6,2,black); B(0,sight+24*s,370,1.6,29,2,black);
        }
        B(0,sight,370,2,2,2,hot); break;
      }
      case 8: { // Twin Pines: break at the hinge, expose both chambers.
        stock(walnut);
        B(0,-16,346,107,79,139,iron);
        B(0,25,367,76,15,88,blue);
        B(-14*open,36,353,18,15,77,brass,0,.49*open);
        const angle=.72*open, pair=hinge(-38,493,angle);
        const lift=1-ease(p,.334,.532),eject=max(0,(p-.199)*4.66);
        for(const s of sides) {
          pair(24*s,49,210,45,45,534,blue,true);
          pair(24*s,49,15,49,49,146,iron,true);
          pair(24*s,49,-58,33,33,10,black,true);
          if(p<.412&&eject>0) {
            // Spent shells clear the barrels on separate tumbling arcs.
            const v=49-360*eject*eject,l=-30-(215+s*22)*eject;
            const y=-38+v*cos(angle)-l*sin(angle),z=493+l*cos(angle)+v*sin(angle);
            const x=s*24+eject*(s*77-132),rot=angle+eject*(s*3.5);
            T(x,y,z,24,73,0x983724,rot);
            T(x,y+34*sin(rot),z-34*cos(rot),26,12,brass,rot);
          } else {
            const loading=p>=.412;
            const l=loading?-30-112*(1-ease(p,s===1?.482:.549,s===1?.592:.658)):-30;
            const x=s*24-(loading?180*lift:0),v=49-(loading?305*lift:0);
            pair(x,v,l,25,25,73,0xc44728,true);
            pair(x,v,l-36,27,27,11,brass,true);
            pair(x,v,l-42,11,11,2,edge,true);
          }
        }
        pair(0,72,209,12,9,532,black);
        pair(0,89,448,8,10,10,brass);
        pair(0,12,138,94,58,263,walnut,true);
        for(const s of sides) B(s*19,44,365,14,21,19,black);
        const fetch=arc(p,.133,.334,.334,.532);
        const push=ease(p,.52,.663);
        tx=-88-178*fetch; ty=13-337*fetch-46*push; tz=325-45*fetch+78*push;
        break;
      }
      case 9: { // Aurora: split conducting rails, retracting cage and removable flux cell.
        stock(0x313447);
        O(0,-15,446,125,411,113,0x414759,half);
        const gap=23*open+11*snap;
        for(const s of sides) {
          const x=s*(54+gap);
          O(x,15,633,43,526,83,0x798b9c,half);
          B(x,51,637,26,15,376,0x292741);
          glow(x,60,639,9,5,371);
          for(let i=0;i<7;i++) {
            const z=518+44*i;
            B(x,9,z,52,86,12,blue);
            glow(x+s*27,12,z,4,46,9,0x9383ff);
          }
          T(x,21,842,49,113,black);
          glow(x,49,841,15,9,94);
        }
        // Magnetic release: the exhausted cell vents upward, a different
        // cell sweeps in laterally and locks before the rails close.
        const out=p<.404, t=out?ease(p,.163,.404):1-ease(p,.404,.651);
        const x=out?-202*t:-356*t,y=32+(out?358:-225)*t;
        const cellZ=440-67*t;
        T(x,y,cellZ,68,203,0x252840);
        for(let i=0;i<9;i++){
          const a=clock*1.6+i*2*PI/9;
          glow(x+33*cos(a),y+33*sin(a),cellZ+4,10,10,139,i%3?cyan:0xa578ff);
        }
        for(const z of [-85,84]) T(x,y,cellZ+z,78,27,iron);
        glow(x,y,cellZ-100,28,28,6);
        const path=out?ease(p,.183,.404):t;
        tx=-65-340*path; ty=-15-225*path; tz=404-67*path;
        sights(313,810,52,cyan);
        B(0,45,810,107,17,18,blue); glow(0,87,804,6,7,4);
        break;
      }
    }

    // Grip, guard, pins, and inspector's mark on the visible left cheek.
    B(0,-81,313,short?54:57,132,77,id===2?walnut:rubber,.22);
    if(id!==5) {
      B(0,-86,380,16,9,78,blue); B(0,-62,411,16,54,10,blue);
      B(0,-61,370-8*snap,10,32,10,iron,-.22);
    }
    for(let i=0;i<5;i++) B(-28,-48-i*16,315-i*3,5,6,55,black,.22);
    const cheek=short?33:id===6?60:43;
    for(const z of [329,359]) O(-cheek,-21,z,7,9,9,edge);
    B(-cheek,-34,346,3,5,31,brass);

    // Heat-treated bands on forged receivers and a travelling inspection light.
    if(plated||inspect>0) {
      const z=short?358:id===6?376:394;
      const w=id===9?61:cheek;
      for(const s of sides){
        B(s*(w+2),-10,z,6,44,49,brass);
        B(s*(w+5),-10,z,3,37,44,grain);
        for(let i=0;i<3;i++) glow(s*(w+7),-9,z+12*i-12,3,23-i*5,6);
      }
      if(inspect>0) glow(-w-9,-5,320+181*pulse,5,53*inspect,7);
    }
    // Elbows stay below the camera when the gun moves. Sleeve folds, wrist
    // band and piping share one axis, so the cuff can't leave the wrist.
    function hand(s,x,y,z,vertical,spread) {
      const along=(z-330)*cp+y*sp;
      const wx=x0+x*cy+along*sy+s*15,wy=y0+y*cp-(z-330)*sp-20,wz=z0+along*cy-x*sy-39;
      const dx=wx-s*237,dy=wy+345,dz=wz-46;
      const a=atan2(dx,dz),b=atan2(hypot(dx,dz),dy),len=max(1,hypot(dx,dy,dz));
      function cuff(offset,height,width,c) {
        const k=offset/len;
        oval((wx-dx*k)*.001,(wy-dy*k)*.001,(wz-dz*k)*.001,width*.001,height*.001,width*.00091,c,8,a,b);
      }
      cuff(len*.54,len,118,canvas);
      cuff(len*.54,54,122,0x393f3c);
      cuff(len*.54+19,16,124,0x494e48);
      cuff(125,76,127,0x373c39); cuff(100,25,121,canvas);
      cuff(80,43,117,0x55554b); cuff(52,62,110,black);
      cuff(65,9,114,0x75664e); cuff(42,12,112,0x4e4940);
      cuff(11,72,92,leather);
      if(s<0) {
        // Raised buckle and brass keeper on the outside of the wrist.
        const k=57/len,xx=(wx-dx*k-24)*.001,yy=(wy-dy*k+31)*.001,zz=(wz-dz*k-29)*.001;
        box(xx,yy,zz,.046,.033,.018,iron,5,a,b);
        box(xx,yy+.002,zz-.006,.038,.023,.016,black,5,a,b);
        box(xx,yy+.003,zz-.013,.018,.007,.012,brass,5,a,b);
      }
      // Blend a support grip (fingers across the bore) into a vertical
      // magazine grip. Keep the knuckle pads attached as the fingers extend.
      const pad=0x5c5444, seam=0x78684c;
      O(x,y,z,72,109,91,leather,half-.25);
      O(x+s*24,y+1,z-8,35,88,73,0x423e35,half);
      O(x+s*39,y,z-14,10,40,52,rubber,.21);
      for(let i=-1;i<=1;i++) B(x+s*44,y+9*i,z-14,3,3,32,seam,.14);
      for(let i=0;i<4;i++){
        const q=34-i*22,tip=i===3?8:0;
        const v=y+mix(-15,q,vertical),l=z+mix(q,32-tip,vertical);
        const u=x+s*22, index=s===1&&i===0;
        const bend=spread*(1-i*.12);
        const j=x-s*(13+7*bend), k=v-16*(1-vertical)+bend*q*.22;
        const h=l+vertical*(index?29:13)+bend*21;
        const endX=x-s*(index?43:58-tip),endY=k+(1-vertical)*(22-30*bend);
        const endZ=h+vertical*(index?5-snap*7:-10+23*bend);
        link(u,v,l,j,k,h,23,leather,21,13);
        link(j,k,h,endX,endY,endZ,21,rubber,20,14);
        O(u+s*6,v,l,24,20,21,pad);
        O(j,k,h,23,21,21,0x4a453c);
      }
      const top=y+45+12*vertical+spread*13;
      link(x+s*15,y+9,z-34,x+s*5,top,z-10,33,pad,31,15);
      link(x+s*5,top,z-10,x-s*(10+vertical*17),top+7,z+40,26,leather,27,15);
      O(x-s*(10+vertical*17),top+7,z+39,27,25,24,rubber);
    }
    hand(1,rightX,rightY,rightZ,1,0);
    const returning=detachable?arc(p,.018,.19,.772,grip):id===6?arc(p,0,.095,.89,.998):reach;
    const clear=sin(PI*returning);
    const palmX=mix(hx,tx,returning)-64*clear;
    const palmY=mix(hy,ty,returning)-40*clear;
    const palmZ=mix(hz,tz,returning)+11*settle;
    const pinch=detachable?arc(p,.022,.164,.627,.714):0;
    const curl=short||id===3?1:pinch;
    hand(-1,palmX,palmY,palmZ,curl,clear+arc(p,.64,.707,.754,.8));
    if(flash>0) {
      if(id===9) {
        for(const s of sides) glow(54*s,21,muzzle+54,19,21,116);
        glow(0,21,muzzle+125,128,14,19,0xbbacff);
      } else {
        const x=id===8?24:0;
        T(x,14,muzzle+56,81*power,159,0xffab46);
        T(x,14,muzzle+73,43,224,0xffedb4);
        for(const s of sides) O(x+38*s,19,muzzle+48,24,110,25,0xffbc54,half,s*.89);
      }
    }
  };
})();
