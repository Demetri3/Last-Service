'use strict';

// Static scenery only. The depot owns the roads, boundaries, signs and usable machines.
// Machine centres (metres, front = -Z), with a 1.4 m approach from the south:
// Café   [-48.5,-2] [-21,-2] [-39,14] [-30,14]
// Hydro  [21.5,-2] [47.5,-2] [34.5,14.5] [43.5,14.5]
function buildDistricts() {
  const {sin, cos, PI, hypot, atan2} = Math;
  const sides = [-1, 1], tau = 2 * PI;
  const black = 0x151d23, zinc = 0xaebec1, iron = 0x45535a, white = 0xf5e7ca;
  const amber = 0xff9832, paint = 0xeab457, aqua = 0x4bdcca, brick = 0x8a4b39;
  const berry = 0xad2854, cherry = 0xbc4143, pink = 0xfa338c, violet = 0x9846ee;
  const teal = 0x327677, rubber = 0x10171b, copper = 0xde6831;

  // Use an independent stream so changing foliage never alters the run's RNG.
  let seed = 247;
  function rand() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  function beam(x,y,z, X,Y,Z, size,col,mode=0) {
    const dx=X-x, dy=Y-y, dz=Z-z;
    box((x+X)/2,(y+Y)/2,(z+Z)/2,size,size,hypot(dx,dy,dz),
        col,mode,atan2(dx,dz),-atan2(dy,hypot(dx,dz)));
  }
  function spruce(x,z,h) {
    wall(x,z,.44,.44,h*.85,0x624734);
    box(x,.24,z,.5,.48,.5,0x49392e,11,.3);
    // Tiers of drooping boughs with a broken silhouette against the sky.
    for (let k=0;k<5;k++) {
      const y=Math.max(h*.38,3.18)+h*.131*k, r=h*(.19-.033*k);
      for (let j=0;j<4;j++) {
        const a=j*PI/2+k*2.16+rand()*.4, l=r*(.66+.46*rand());
        box(x+sin(a)*l*.48,y,z+cos(a)*l*.48,r*.75,h*.124,l*1.28,
            [0x193432,0x245047,0x264038,0x385448][j],0,a,.29+rand()*.35);
      }
    }
    for(let i=0;i<5;i++){
      const a=i*2.4;
      box(x+sin(a)*.29,.18,z+cos(a)*.29,.14,.07,.69,0x706441,0,a,-.97);
    }
  }

  // Four full-height entrances per hall, with lintels above the playable volume.
  function shell(x,z,w,d,h,col,trim) {
    for(const s of sides){
      const X=x+s*w/2, Z=z+s*d/2;
      for(const t of sides){
        wall(x+t*(w+4)/4,Z,(w-4)/2,.32,h,col);
        wall(X,z+t*(d+3.2)/4,.32,(d-3.2)/2,h,col);
        box(x+t*2,1.44,Z,.12,2.88,.42,trim);
        box(X,1.44,z+t*1.6,.42,2.88,.12,trim);
      }
      box(x,(h+2.8)/2,Z,4,h-2.8,.32,col,3);
      box(X,(h+2.8)/2,z,.32,h-2.8,3.2,col,3);
      box(x,2.8,Z,4.18,.14,.48,trim);
      box(X,2.8,z,.48,.14,3.4,trim);
      box(X,2.65,z,.43,.065,.8,aqua,2);
      box(x,2.65,Z,1.2,.065,.45,aqua,2);
    }
  }
  // A single deep inset spans both faces of the solid wall.
  function windows(x,y,z,n,w,h,side=false) {
    const frame=(u,v,l,b,d,col,m=0) => {
      if(side) box(x,y+v,z+u,d,b,l,col,m);
      else box(x+u,y+v,z,l,b,d,col,m);
    };
    frame(0,0,w+.12,h+.12,.36,black);
    frame(0,0,w,h,.38,black,6);
    for(let j=1;j<n;j++) frame(w*(j/n-.5),0,.066,h,.415,zinc);
    frame(0,h*.24,w,.055,.416,iron);
    frame(0,-h/2,w+.23,.096,.56,zinc);
  }

  // Violet Café. Seat backs are part of the booths' single low cover volume.
  function booth(x,z) {
    wall(x,z,3.45,1.55,.47,0x522332);
    for(const s of sides) {
      box(x+s*1.24,.51,z,.91,.19,1.6,cherry,9);
      box(x+s*1.61,.89,z,.24,.76,1.59,berry,9);
      box(x+s*1.61,1.28,z,.25,.055,1.61,white);
      for(let j=-2;j<=2;j++) box(x+s*1.477,.94,z+j*.29,.046,.57,.21,cherry,9);
    }
    box(x,.64,z,.13,.42,.13,zinc);
    box(x,.84,z,1.26,.095,1.47,zinc);
    box(x,.9,z,1.23,.038,1.44,white,9);
    box(x,1.02,z-.45,.26,.21,.14,iron);
    box(x,1.12,z-.45,.22,.08,.054,white);
    for(const s of sides) {
      box(x+s*.22,1.01,z-.42,.09,.19,.09,s>0?paint:cherry,9);
      box(x+s*.22,1.14,z-.42,.032,.07,.032,white);
    }
    box(x+.32,.938,z+.18,.36,.026,.23,0x94815b,0,.2);
    box(x-.33,1,z+.26,.14,.15,.14,white);
    box(x-.33,1.076,z+.26,.11,.008,.11,0x411e16);
  }
  function pendant(x,z) {
    box(x,3.18,z,.035,1.27,.035,black);
    box(x,2.59,z,.29,.22,.29,berry);
    box(x,2.46,z,.53,.13,.53,cherry,9);
    box(x,2.37,z,.44,.056,.44,0xf9ad62,2);
  }
  function coffeeBar(x,z) {
    wall(x,z,5.4,1.14,1,teal);
    box(x,1.04,z,5.64,.1,1.38,zinc);
    box(x,1.108,z,5.6,.045,1.35,white,9);
    for(const s of sides){
      box(x,.84,z+s*.59,5.32,.058,.05,pink,2);
      box(x,.21,z+s*.59,5.32,.096,.06,zinc);
      for(let i=-7;i<=7;i++) box(x+i*.34,.55,z+s*.58,.081,.42,.04,iron);
    }
    // Espresso machine, group heads, drip tray, saucers and old till.
    box(x-1.64,1.48,z,.99,.7,.65,iron);
    box(x-1.64,1.68,z-.3,1.04,.27,.35,zinc);
    box(x-1.64,1.18,z-.38,.99,.09,.36,black);
    for(let i=0;i<3;i++){
      box(x-1.94+i*.3,1.51,z-.41,.13,.16,.12,black);
      box(x-1.94+i*.3,1.7,z-.49,.065,.06,.026,i?amber:aqua,2);
      box(x-.64,1.16+i*.055,z+.1,.31,.037,.3,white);
    }
    box(x+1.64,1.25,z,.66,.24,.62,iron);
    box(x+1.64,1.47,z+.1,.61,.3,.36,0xb6b19a);
    box(x+1.64,1.51,z-.092,.41,.103,.036,0x388b6c,2);
    box(x+1.64,1.39,z-.18,.47,.034,.17,black);
    for(const t of [-2,0,2]) pendant(x+t,z);
  }
  function coupe(x,z) {
    wall(x,z,1.86,4.36,.74,0x553533);
    box(x,.7,z,1.95,.52,4.44,0x9e4631,3);
    box(x,1.18,z+.14,1.76,.6,1.92,black,6);
    box(x,1.54,z+.14,1.86,.124,2.05,0x9d5947);
    for(const s of sides) {
      box(x,1.2,z+.14+s*1.24,1.78,.83,.1,black,6,0,.73*s);
      box(x,.44,z+s*2.24,1.98,.18,.16,zinc);
      box(x,.79,z+s*2.238,.86,.29,.069,black);
      box(x,.49,z+s*2.334,.48,.155,.02,0xd5c6a6);
      box(x+s*.89,1.2,z+.26,.08,.6,.13,0x713835);
      box(x+s*.986,.68,z,.037,.04,4.24,zinc);
      box(x+s*1.03,1.05,z-.82,.24,.14,.18,black);
      box(x+s*.965,.88,z+.48,.043,.048,.21,zinc);
      for(const t of sides) {
        box(x+s*.885,1.19,z+.14+t*1.24,.095,.89,.09,iron,0,.73*t);
        box(x+s*.71,.8,z+t*2.239,.39,.19,.059,t>0?0x8a1b18:s>0?0xaa8850:0x47433b,2);
        for(const a of [0,PI/4]) {
          box(x+s*.9,.354,z+t*1.45,.245,.661,.654,rubber,0,0,a);
          box(x+s*.912,.354,z+t*1.45,.249,.398,.392,iron,0,0,a);
        }
        box(x+s*1.05,.354,z+t*1.45,.052,.18,.18,zinc);
      }
    }
    for(let j=0;j<4;j++) box(x,.694+j*.063,z-2.28,.8,.02,.022,zinc);
    // Buckled hood and torn-off trim.
    box(x,1.025,z-1.81,1.73,.085,.92,0x913724,3,0,.18);
    box(x-.25,.048,z-2.61,1.45,.065,.09,iron,0,-.19);
  }
  function cafe() {
    shell(-35,8.5,20,13,3.76,0x9da4a1,berry);
    box(-35,.012,8.5,20,.024,13,0xa99889);
    // Black and cream mosaic around the central runner.
    for(const s of sides){
      box(-35+s*2.04,.027,8.5,.81,.008,12.92,black);
      for(let i=0;i<31;i++) box(-35+s*(i%2?1.84:2.24),.033,2.46+i*.4,.39,.006,.39,white);
      box(-35+s*2.6,.03,8.5,.086,.009,12.98,berry,9);
      for(const z of [2,15]){
        const x=-35+6*s;
        windows(x,1.91,z,5,7.31,1.79);
        for(let j=0;j<4;j++) box(x,2.72-j*.103,z,7.35,.067,.439,0xd49768,9);
        box(x,.69,z,7.96,.18,.41,teal);
        box(x,.32,z,7.96,.079,.39,zinc);
      }
      for(const z of [4.45,12.55]) windows(-35+s*10,1.92,z,3,4.14,1.78,true);
      for(const row of [3.27,5.13]) {
        booth(-35+6.42*s,row);
        pendant(-35+6.42*s,row);
      }
      // Outside drain pipes on the two rear corners.
      box(-35+s*10.18,1.9,15.14,.13,3.8,.14,zinc);
    }
    coffeeBar(-40.9,10.67);
    // Upholstered island, not against the side exit.
    booth(-28.61,10.67);
    pendant(-28.61,10.67);
    box(-35,3.88,8.5,21,.28,14,iron);
    for(const s of sides){
      box(-35,3.55,8.5+s*6.82,21,.54,.44,berry);
      box(-35+s*10.29,3.55,8.5,.44,.54,13.32,berry);
      for(const y of [3.43,3.7]){
        box(-35,y,8.5+s*7.055,21,.061,.059,y>3.5?pink:violet,2);
        box(-35+s*10.535,y,8.5,.059,.061,14.14,y>3.5?pink:violet,2);
      }
      box(-35+s*1.42,3.71,8.5,.11,.07,12.87,0xa87556,2);
      // Rooftop extraction units with louvred ends.
      box(-35+s*6,4.51,9,2.4,1.02,2.5,zinc,3);
      for(let i=0;i<6;i++) box(-35+s*6,4.17+i*.13,7.72,2.14,.083,.09,black);
    }
    // Cantilevered portico and translucent-looking luminous soffit strips.
    box(-35,3.18,-.45,8.2,.28,4.61,teal);
    box(-35,3.2,-2.79,8.25,.076,.08,aqua,2);
    for(const s of sides){
      wall(-35+s*3.67,-2.28,.22,.22,3.09,teal);
      box(-35+s*3.67,1.57,-2.415,.066,2.92,.054,aqua,2);
      box(-35+s*4.11,3.2,-.45,.07,.08,4.66,aqua,2);
      for(const z of [-2,-.5,1]) box(-35+s*1.82,3.008,z,2.31,.069,.12,0xf7ba81,2);
    }
    // Enamel coffee cup and three trails of neon steam above the entrance.
    box(-35,4.93,1.96,3.64,2.51,.24,black);
    for(const s of sides) {
      box(-35+1.76*s,4.96,1.81,.06,2.37,.06,violet,2);
      box(-35,4.96+1.16*s,1.81,3.54,.06,.06,violet,2);
      beam(-35+.83*s,5,1.79,-35+.55*s,4.33,1.79,.074,pink,2);
    }
    for(const [x,y,w,h] of [[0,5,1.68,.071],[0,4.33,1.14,.071],[0,4.16,2.18,.068],
                              [.98,4.91,.42,.064],[1.17,4.74,.064,.37],[.91,4.56,.52,.064]])
      box(-35+x,y,1.79,w,h,.058,pink,2);
    for(const x of [-35.46,-35,-34.54]) {
      beam(x,5.19,1.79,x-.14,5.49,1.79,.057,aqua,2);
      beam(x-.14,5.49,1.79,x+.03,5.83,1.79,.057,aqua,2);
    }
    // Paired roadside number faces visible travelling down the approach.
    wall(-41.6,-3.21,.29,.29,5.3,zinc);
    box(-41.6,4.6,-3.21,.41,2.26,2.98,black);
    for(const s of sides){
      const x=-41.6+s*.226;
      for(const t of sides) box(x,4.6+t*1.02,-3.21,.056,.066,2.95,pink,2);
      for(const [u,y,w,h] of [[-.55,.68,.76,.085],[-.22,.34,.1,.71],[-.55,0,.76,.084],
          [-.88,-.34,.1,.71],[-.55,-.68,.76,.085],[.24,.34,.1,.71],[.57,0,.75,.084],[.9,0,.1,1.43]])
        box(x,4.6+y,-3.21+s*u,.05,h,w,aqua,2);
    }
    for (let x of [-44.7,-41.6,-38.5,-31.5,-28.4,-25.3,-22.2])
      box(x,.009,-2.13,.098,.014,5.57,0xe5d6ae);
    coupe(-26.85,-2.14);
    // Two old drive-in call boxes by the parking stripes.
    for(const x of [-30.96,-44.38]){
      wall(x,.47,.26,.32,1.36,teal);
      box(x,1.32,.47,.52,.59,.41,berry,9);
      box(x,1.31,.249,.394,.44,.074,black);
      for(let i=0;i<5;i++) box(x,1.27+i*.047,.204,.32,.019,.027,zinc);
      box(x,1.16,.185,.078,.065,.05,pink,2);
      box(x,1.64,.385,.62,.069,.61,zinc);
    }
    // Sidewalk ice chest with a faded stripe and a split lid.
    wall(-19.99,6.51,2.26,1.08,1.26,white);
    box(-19.99,.71,6.51,2.29,.15,1.11,teal,9);
    for(const s of sides){
      box(-19.99+s*.57,1.29,6.51,1.1,.069,1.12,zinc);
      box(-19.99+s*.57,1.35,6.14,.39,.06,.08,black);
    }
    for(let i=0;i<6;i++) box(-20.67,.23+.046*i,5.955,.57,.024,.048,iron);
    // Service side: awning, fan cages and conduit at the kitchen exit.
    box(-35,3.08,15.98,5.12,.13,1.76,teal,0,0,.11);
    for(const s of sides) {
      beam(-35+2.36*s,2.45,15.19,-35+2.36*s,2.95,16.62,.072,iron);
      box(-35+s*4,3.04,15.25,3.16,.067,.068,0xf09c58,2);
      box(-35+s*8.5,3.07,15.26,1.07,.88,.22,iron);
      for(let i=-3;i<=3;i++) box(-35+s*8.5,3.07+i*.09,15.39,.92,.044,.061,black);
    }
    bins(-19.7,9.74,2.35,2.28,1.27);
    spruce(-49.28,5.33,8.42);
    spruce(-48.98,16.57,7.54);
    spruce(-20.45,15.96,9.21);
    spruce(-19.08,3.88,6.84);
  }

  // Hydro Works. The copper impeller faces the south entrance. Its squared
  // housing is solid up to eye height, leaving two aisles and a rear crossover.
  function turbine(x,z) {
    wall(x,z,4.1,4.32,2.26,iron);
    box(x,.24,z,4.3,.48,4.5,black);
    for (const s of sides) {
      box(x+s*1.84,1.63,z,.53,2.6,3.65,teal,3);
      box(x+s*1.85,3.02,z,.61,.19,3.76,zinc);
      for (let i=-3;i<=3;i++) box(x+s*2.118,1.82,z+i*.47,.084,1.76,.14,iron);
      box(x+s*2.08,.72,z,.1,.13,4.3,paint,9);
      box(x+s*1.72,3.33,z+.83,.41,.56,1.67,iron);
      box(x+s*1.72,3.6,z+.83,.44,.07,1.74,paint);
    }
    // Local radial, tangential and axial directions are box Y, Z and X.
    const y=2.42;
    for(let i=0;i<16;i++){
      const a=i*tau/16;
      const ring=(r,d,h,w,l,c,m=0,twist=0) => box(
        x+sin(a)*r,y+cos(a)*r,z+d,l,h,w,c,m,PI/2,a+twist);
      ring(1.76,0,.39,.72,4.12,teal,3);
      ring(1.82,-2.13,.27,.74,.28,zinc);
      ring(1.82,-2.31,.09,.09,.11,black);
      ring(1.51,-2.05,.23,.56,.15,i%2?0x9e411d:copper,9);
      ring(1.32,-2.07,.06,.51,.12,0x328b93,2);
      ring(.93,-2.18,.85,.245,.21,0xb76a38,9,.36);
      ring(1.66,2.1,.36,.68,.24,iron);
      ring(1.55,2.24,.1,.62,.08,paint);
    }
    for(const a of [0,PI/4]){
      box(x,y,z,4.29,2.78,2.78,black,0,PI/2,a);
      box(x,y,z,4.57,1.02,1.02,zinc,0,PI/2,a);
      box(x,y,z,4.7,.64,.64,iron,0,PI/2,a);
    }
    for(let i=-5;i<=5;i++) box(x+i*.19,y,z+2.18,.097,1.93,.11,teal);
    for(const s of sides) {
      box(x,.042,z+s*2.77,5.41,.014,.45,black);
      for(let i=-6;i<=6;i++) box(x+i*.38,.052,z+s*2.77,.17,.009,.51,paint,9,.56);
    }
  }

  function insulator(x,y,z) {
    box(x,y+.46,z,.105,.93,.105,iron);
    for(let j=0;j<5;j++) box(x,y+.12+j*.14,z,.36-j*.027,.078,.36-j*.027,0x9dc4b9,0,.785);
    box(x,y+.94,z,.15,.13,.15,copper);
  }
  function transformer(x,z) {
    wall(x,z,4.64,3.41,2.42,0x405a55);
    box(x,.26,z,4.91,.52,3.74,iron);
    box(x,2.49,z,4.82,.15,3.58,zinc);
    for(const s of sides) {
      box(x,1.51,z+s*1.72,3.95,1.48,.1,black);
      for(let i=-8;i<=8;i++) box(x+.216*i,1.51,z+s*1.79,.089,1.43,.24,0x739387);
      for(const y of [.71,2.31]) box(x,y,z+s*1.8,4.2,.13,.155,zinc);
      box(x+s*2.39,1.61,z,.18,1.28,1.44,iron);
      box(x+s*2.5,1.75,z,.07,.59,.53,paint,9);
      box(x+s*2.54,1.74,z,.022,.36,.106,black,0,0,.34);
      for(const t of sides) {
        box(x+s*2.06,1.55,z+t*1.72,.14,2.13,.16,black);
        box(x+s*1.32,2.89,z+t*.97,.13,.68,.13,iron);
      }
    }
    // Conservator tank, porcelain bushings and connection to the outdoor busbar.
    for(const a of [0,PI/4]) box(x,3.26,z+.97,3.72,.71,.71,0x7e9b96,0,0,a);
    for(let i=-1;i<=1;i++){
      const X=x+i*1.2;
      insulator(X,2.57,z-.88);
      beam(X,3.5,z-.88,X,5.91,z-1.61,.045,black);
    }
  }
  function switchyard() {
    for(const z of [4.5,12.9]) transformer(23.2,z);
    // Connected overhead lines sag between poles, entirely above the yard.
    const zs=[-2.6,2.89,11.29,17.27];
    for(const z of zs){
      wall(26.94,z,.27,.27,6.52,0x76583b);
      box(26.94,.63,z,.32,1.26,.32,iron);
      box(24.22,5.56,z,5.92,.2,.21,iron);
      beam(26.93,3.85,z,23.72,5.56,z,.12,iron);
      box(26.94,6.42,z,.33,.144,.33,0xa42114,2);
      for(let i=-1;i<=1;i++) {
        const x=23.2+i*1.2;
        box(x,5.77,z,.161,.37,.16,zinc);
        box(x,5.93,z,.26,.076,.23,teal);
      }
    }
    for(let i=-1;i<=1;i++) {
      const x=23.2+i*1.2;
      for(let j=1;j<zs.length;j++) {
        const mid=(zs[j-1]+zs[j])/2;
        beam(x,5.97,zs[j-1],x,5.37,mid,.047,black);
        beam(x,5.37,mid,x,5.97,zs[j],.047,black);
      }
      beam(x,5.97,17.27,28,5.24,17.27+i*.76,.04,black);
      beam(28,5.24,17.27+i*.76,33.64+i*.94,6.48,15.29,.04,black);
      insulator(33.64+i*.94,5.55,15.29);
    }
  }
  function switchboard(x,z) {
    wall(x,z,3.47,1.16,1.88,teal);
    box(x,1.95,z,3.67,.16,1.36,iron);
    for(let k=-1;k<=1;k++) {
      const X=x+k*1.12;
      box(X,1,z-.598,1.03,1.73,.068,0x658087,3);
      box(X,1.43,z-.645,.83,.51,.04,black);
      box(X,1.51,z-.674,.64,.19,.025,k?0x8c8059:0x2b8d73,2);
      for(let j=0;j<3;j++) {
        box(X-.26+j*.26,1.276,z-.68,.08,.064,.048,j===k?amber:teal,2);
        box(X,.31+j*.085,z-.65,.62,.041,.046,black);
      }
      box(X+.31,.9,z-.69,.07,.28,.13,zinc);
    }
  }
  function pumpHouse(x,z) {
    // Auxiliary steam plant. A sealed footprint leaves a cross street behind it.
    wall(x,z,4.98,3.22,3.4,brick);
    box(x,3.51,z,5.35,.24,3.57,iron);
    box(x,3.41,z-1.8,5.25,.08,.061,0x68d3e5,2);
    box(x,1.53,z-1.655,2.26,3.06,.13,black);
    for(let i=0;i<13;i++) box(x,.13+i*.212,z-1.74,2.12,.193,.052,0x5f716f,3);
    for(const s of sides){
      box(x+s*1.21,1.5,z-1.696,.13,3,.14,paint);
      box(x+s*2.57,1.85,z,.21,1.74,2.48,black);
      for(let j=0;j<10;j++) box(x+s*2.67,1.09+j*.165,z,.087,.091,2.37,zinc);
      box(x+s*2.05,1.75,z-1.72,.117,3.5,.11,iron);
      const X=x+s*1.45, Z=z+.5, h=s>0?5.77:4.1;
      for(const a of [0,PI/4]) box(X,3.6+h/2,Z,.87,h,.87,iron,0,a);
      for(let j=0;j<4;j++) box(X,4.06+j*(h-.71)/3,Z,1.07,.139,1.07,j<2?zinc:cherry,9);
      box(X,3.61+h,Z,1.12,.17,1.12,black);
      box(X,3.76+h,Z,.19,.16,.19,0xcd1914,2);
      beam(X,5.85,Z,X-s*1.17,3.66,Z-.97,.086,zinc);
    }
    // Blue enamel plate and a crooked amber high-voltage bolt.
    box(x,1.69,z-1.81,1.21,1.61,.062,0x12374a,9);
    beam(x+.24,2.34,z-1.86,x-.31,1.61,z-1.86,.105,amber,2);
    box(x,1.64,z-1.86,.64,.1,.103,amber,2);
    beam(x+.3,1.65,z-1.86,x-.21,1.02,z-1.86,.105,amber,2);
    for(const y of [.66,1.22,2.76]){
      box(x,y,z+1.75,4.91,.18,.18,copper);
      for(const s of sides) box(x+1.93*s,y,z+1.75,.09,.256,.27,black);
    }
  }
  function hydro() {
    shell(39,9.2,16,12.4,5.48,brick,paint);
    box(39,.012,9.2,16,.024,12.4,0x697579);
    // Three sawtooth skylights, clerestory glass and exposed steel framing.
    for(let j=0;j<3;j++) {
      const z=2.75+j*4.3;
      box(39,6.17,z+2.15,16.84,.2,4.57,iron,3,0,.316);
      box(39,6.17,z,16.46,1.39,.13,black,6);
      for(let i=-4;i<=4;i++) box(39+i*1.93,6.17,z,.082,1.45,.21,zinc);
      box(39,6.92,z,16.9,.13,.26,zinc);
      box(39,5.43,z+.25,16,.22,.27,iron);
      for(const s of sides) {
        box(39+s*8.1,6.13,z+2.09,.22,1.43,4.33,iron,3);
        box(39+s*8.23,6.16,z+2.14,.088,.18,4.55,zinc,0,0,.316);
        box(39+s*4.52,5.27,z+.35,2.29,.11,.24,0x75b7c2,2);
      }
    }
    for(const s of sides){
      const X=39+s*8, Z=9.2+s*6.2;
      for(const t of sides){
        windows(39+t*5,4.09,Z,5,5.06,1.77);
        windows(X,4.09,9.2+t*3.92,4,3.77,1.77,true);
        box(X,2.76,9.2+t*6.2,.5,5.52,.5,iron);
        box(X,2.76,9.2+t*1.77,.47,5.52,.24,iron);
        box(39+t*2.18,2.76,Z,.28,5.52,.51,iron);
        for(let j=0;j<6;j++) box(39+2.18*t,.36+j*.39,Z,.299,.18,.53,paint,9);
        box(39+t*5,1.67,Z,5.27,.08,.393,0xcea880);
        box(39+t*5,.43,Z,5.52,.86,.4,iron);
      }
      for(const y of [2.99,5.35]){
        box(39,y,Z,16.25,.16,.49,iron);
        box(X,y,9.2,.49,.16,12.43,iron);
      }
      box(39,3.02,Z+s*.66,5.72,.14,1.68,zinc);
      box(39,2.91,Z+s*.92,3.11,.091,.18,amber,2);
      box(39+s*5.78,4.83,9.2,.23,.28,12.36,paint);
      // Two pipe runs by the side windows and apron lane markings.
      for(const y of [3.24,3.56]) box(X+.44*s,y,9.2,.21,.21,12.45,0xa35336);
      for(let i=-3;i<=3;i++) box(X+.42*s,3.4,9.2+i*1.86,.29,.69,.076,iron);
      box(39+s*2.7,.031,9.2,.094,.01,12.23,paint);
      box(39+s*2.7,.01,-.85,.1,.014,7.4,white);
    }
    // Suspended crane, trolley, cables and lifting block.
    for(const z of [8.4,9.73]) {
      for(const y of [4.76,5.39]) box(39,y,z,12.18,.13,.21,paint,9);
      for(let i=-5;i<5;i++) beam(39+i*1.18,5.08+(i%2?.31:-.31),z,
        39+(i+1)*1.18,5.08+(i%2?-.31:.31),z,.096,paint,9);
    }
    box(42.43,4.74,9.07,1.91,.56,1.82,iron);
    for(const s of sides) box(42.43+s*.23,3.95,9.07,.046,1.19,.046,black);
    box(42.43,3.26,9.07,.7,.41,.34,paint,9);
    for(let i=-1;i<=1;i++) box(42.43+i*.205,3.26,9.07,.087,.4,.358,black);
    turbine(39,9.2);
    switchyard();
    switchboard(33,3.8);
    switchboard(44.12,-1.98);
    pumpHouse(32.94,-2.28);
    bins(49.46,5.31,1.9,2.71,1.41);
    spruce(49.62,14.72,7.87);
    spruce(19.01,16.63,8.51);
    spruce(19.12,1.87,7.96);
  }

  cafe();
  hydro();
  // Drains, sodden leaves and discarded receipts at the edges of the lots.
  for(const [x,z] of [[-23.72,-4.25],[-46.96,7.66],[29.14,1.67],[48.75,10.06]]) {
    box(x,.012,z,.83,.02,1.31,black);
    for(let i=-4;i<=4;i++) box(x,.026,z+i*.136,.781,.016,.055,iron);
    for(let i=0;i<14;i++) {
      const paper=i%6===0;
      box(x+rand()*2.9-1.45,.014+i*.0007,z+rand()*1.91-.95,paper?.16:.09,.007,
          paper?.22:.14,paper?0xaca28a:i%2?0x9e6330:0x926333,0,rand()*tau);
    }
  }
}
