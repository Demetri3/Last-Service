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

  return function drawGun(id,progress,firePhase) {
    const [muzzle,sight,hold,power,turn,lift]=specs[id];
    const p=max(0,progress), f=firePhase, hip=1-ads;
    const load=arc(p,0,.23,.78,1), reach=arc(p,.05,.28,.74,.97);
    const swap=arc(p,.24,.44,.52,.73), open=arc(p,.08,.28,.71,.91);
    const snap=arc(f,0,.105,.12,.39), cycle=arc(f,.12,.39,.47,.8);
    const recoil=power*(min(1,kick*11)*.62+.38*(1-ease(f,0,.33)));
    const bob=2*speed*Number(pref('bob')), busy=ease(speed,4,6)*hip;
    const yaw=turn*load-.11*busy, pitch=-lift*load+.12*busy-.084*recoil;
    const cy=cos(yaw),sy=sin(yaw),cp=cos(pitch),sp=sin(pitch);
    const x0=hip*((id===1||id===2?136:171)+bob*sin(steps)+1000*swayX-3*strafe)+load*(63*ads+16);
    const y0=mix(-143,-sight,ads)+hip*(bob*.61*cos(steps*2)+1000*swayY+1.8*sin(clock*1.65))
      +18*recoil-36*busy+load*(id===6?-20:25-50*ads);
    const z0=330-58*recoil+66*load;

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
      O(0,-29,211,92,259,108,c,half-.13);
      O(0,-4,209,76,221,52,c===walnut?grain:rubber,half-.12);
      B(0,-18,299,86,69,51,c);
    }
    function sights(rear,front,base,tip=hot) {
      B(0,sight-20,rear,55,12,39,black);
      for(const s of sides) {
        B(s*17,sight-8,rear,15,22,31,blue);
        B(s*16,sight-3,rear-16,5,5,2,ivory);
      }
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
    const short=id===1||id===2;
    const pump=cycle*106;
    const breech=arc(p,.53,.76,.78,.98);
    const rack=arc(p,.72,.81,.82,.91);
    const slide=48*max(snap,rack);
    // Four differently sized detachable magazines, with a visible heel and ribs.
    function magazine(z,len,w,d,c,rake) {
      const x=-swap*83, y=-32-len*.40-swap*(len+49);
      z-=swap*41;
      B(x,y,z,w,len,d,c,rake);
      for(let i=-1;i<=1;i++)
        B(x-w/2,y+i*18*sin(rake),z+i*18*cos(rake),4,len*.78,7,black,rake);
      B(x,y-len*.47*cos(rake),z-len*.47*sin(rake),w+8,15,d+9,rubber,rake);
      B(x,y+len*.46*cos(rake),z+len*.46*sin(rake),w-5,10,d-7,brass,rake);
      tx=x-33; ty=y-24; tz=z;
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
        tx=-65+47*breech; ty=-118+69*breech; tz=353+71*breech;
        if(p>.12&&p<.84) round(tx+24,ty+21-150*(1-ease(p,.12,.34)),tz,23,74,0xb53424);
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
        const eject=arc(p,.26,.36,.39,.48);
        for(let i=0;i<6;i++) {
          const a=(i+cycle)*PI/3, u=sin(a),v=cos(a);
          T(x+43*u,43*v,z,12,72,blue);
          if(p<.38||p>.57) round(x+28*u,28*v,z-48-71*eject-92*arc(p,.49,.55,.57,.7),15,40,brass);
        }
        T(x,0,z-62-38*eject,14,24,edge);
        B(0,36,314,22,34,16,blue,-.48-cycle*.69);
        tx=x-33; ty=-34; tz=z-80-83*swap;
        if(p>.41&&p<.74) T(x,0,tz,78,29,black);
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
        tx=-95+29*breech; ty=-52+30*breech; tz=350+75*breech;
        if(p>.14&&p<.84) round(tx+19,ty+17-177*(1-ease(p,.14,.35)),tz,17,69,brass);
        sights(425,988,30); break;
      }
      case 6: { // Freight: forward-pinned feed cover and linked belt.
        stock(blue); barrel(531,43);
        B(0,-9,437,119,107,334,0x505746);
        B(0,-14,698,96,89,192,blue);
        for(let i=0;i<8;i++) T(0,12,799+17*i,60,9,black);
        const lid=hinge(43,576,open*1.04);
        lid(0,9,-133,113,22,267,blue);
        for(let i=0;i<10;i++) lid(0,24,-19-i*24,74,9,13,iron);
        B(-63,3,414,8,24,208,black); B(-79,3,478-snap*132,44,16,25,iron);
        const x=-69-95*swap,y=-121-141*swap;
        B(x,y,482,169,145,143,0x626844);
        for(const s of sides) B(x,y+66*s,482,177,14,150,blue);
        for(let i=-2;i<=2;i++) B(x+i*29,y,409,8,106,5,0x414c34);
        for(let i=0;i<9;i++){
          const u=i+snap;
          round(-15-u*16-swap*115,42-max(0,u-5)**2*5-swap*175,466,15,94,brass);
          B(-15-u*16-swap*115,43-max(0,u-5)**2*5-swap*175,481,17,17,13,blue);
        }
        tx=x-55; ty=y+31; tz=416;
        B(0,56,282,51,30,36,blue);
        sights(282,820,37); B(0,53,820,34,58,32,black); break;
      }
      case 7: { // Overland: open optical path, saddle rings and lift/throw bolt.
        stock(walnut); barrel(438,38,4);
        O(0,-26,581,93,493,96,walnut,half);
        T(0,9,422,69,290,blue);
        magazine(439,116,58,104,iron,.04);
        const pull=max(cycle,open), up=max(arc(f,.07,.22,.76,.93),open);
        const bx=76-up*17, by=-20+58*up, bz=401-pull*103;
        B(bx/2,by/2,bz,bx,19,16,edge); T(bx,by,bz,32,44,black);
        T(0,13,bz-38,45,183,iron);
        rightX+=pull*49; rightY+=pull*105; rightZ=mix(rightZ,bz,pull);
        for(const z of [345,527]) B(0,50,z,47,47,38,black);
        // Nested rings leave the centre clear even at full zoom.
        for(let i=0;i<24;i++){
          const a=i*PI/12,u=cos(a),v=sin(a);
          T(43*u,sight+43*v,420,15,313,black);
          T(45*u,sight+45*v,291,19,52,blue);
          T(45*u,sight+45*v,311,20,6,brass);
        }
        B(0,170,424,44,29,43,black); B(54,111,424,32,45,43,iron);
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
        const angle=.62*open, pair=hinge(-38,493,angle);
        for(const s of sides) {
          pair(24*s,49,210,45,45,534,blue,true);
          pair(24*s,49,15,49,49,146,iron,true);
          pair(24*s,49,-58,33,33,10,black,true);
          const eject=arc(p,.22,.37,.42,.62);
          if(p<.38||p>.5) {
            pair(24*s,49,-30-97*eject,24,24,73,0xab3723,true);
            pair(24*s,49,-66-97*eject,27,27,11,brass,true);
          }
        }
        pair(0,72,209,12,9,532,black);
        pair(0,89,448,8,10,10,brass);
        pair(0,12,138,94,58,263,walnut,true);
        for(const s of sides) B(s*19,44,365,14,21,19,black);
        tx=-55; ty=25; tz=352-swap*84; break;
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
        const x=-125*swap,y=32+65*swap;
        T(x,y,440,68,203,0x252840);
        for(let i=0;i<9;i++){
          const a=clock*1.6+i*2*PI/9;
          glow(x+33*cos(a),y+33*sin(a),444,10,10,139,i%3?cyan:0xa578ff);
        }
        for(const z of [355,524]) T(x,y,z,78,27,iron);
        glow(x,y,340,28,28,6);
        tx=x-49; ty=y+8; tz=410;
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

    // Forearm centreline runs from a low off-screen elbow to the moving palm.
    function hand(s,x,y,z) {
      const dx=x-s*195,dy=y+313,dz=z-82;
      const a=atan2(dx,dz),b=atan2(hypot(dx,dz),dy),length=hypot(dx,dy,dz);
      O(x-dx*.55,y-dy*.55,z-dz*.55,131,length,130,canvas,b,a);
      O(x-dx*.24,y-dy*.24,z-dz*.24,128,59,125,rubber,b,a);
      O(x-dx*.22,y-dy*.22,z-dz*.22,129,9,126,0x71634d,b,a);
      O(x,y,z,92,114,143,leather,half-.22);
      O(x+s*32,y+4,z,36,90,95,rubber,half);
      for(let i=0;i<4;i++){
        const v=y+23-3*i,l=z+43-i*24;
        O(x-s*13,v,l,34,86-i*4,26,leather,-.27,s*.32);
        O(x-s*15,v+25,l-6,35,26,27,0x48453e);
      }
      O(x-s*4,y+47,z-22,34,86,33,rubber,1.03,s*.22);
    }
    hand(1,rightX,rightY,rightZ);
    const grab=(id===1||id===3||id===4)?arc(p,.68,.77,.86,.98):0;
    const palmX=mix(hx,tx,reach)-46*sin(PI*reach);
    const palmY=mix(hy,ty,reach)-70*sin(PI*reach);
    hand(-1,mix(palmX,id===1?-61:-88,grab),mix(palmY,id===1?29:5,grab),
      mix(mix(hz,tz,reach),id===1?355-slide:465-104*rack,grab));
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
