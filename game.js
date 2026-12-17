
'use strict';
const $=id=>document.getElementById(id),cv=$('world'),hud=$('hud'),ctx=hud.getContext('2d'),gl=cv.getContext('webgl2',{alpha:false,antialias:false});
if(!gl){$('desc').textContent='WebGL 2 is unavailable. Open in Chrome or Edge with graphics acceleration enabled.';$('start').disabled=true;throw Error('WebGL2 unavailable')}
const pref=k=>Prefs.get(k), label=k=>Prefs.label(k);
let W,H,S,targetYaw=0,targetPitch=0,swayX=0,swayY=0,strafe=0,forward=0,turnV=0,tiltV=0,lastStep=0;
const bodies=[],drops=[],stains=[],pieces=[];
function refreshMenu(){
 $('tips').textContent=[['KeyW','KeyA','KeyS','KeyD'].map(label).join('')+'  Move',label('ShiftLeft')+'  Sprint','LMB  Fire','RMB  Aim',label('KeyR')+'  Reload',label('KeyB')+'  Board',label('KeyE')+'  Use',label('KeyC')+'  Crouch / sprint slide','Tab  Map',label('KeyF')+'  Light',label('KeyP')+'  Pause'].join('    /    ');
}
refreshMenu();
function resize(){W=hud.width=innerWidth;H=hud.height=innerHeight;S=Math.max(.65,Math.min(W/1280,H/720));let k=Number(pref('scale'));cv.width=W*k;cv.height=H*k;gl.viewport(0,0,cv.width,cv.height)}
onresize=resize;resize();
const {sin,cos,hypot,min,max,abs,PI}=Math,clamp=(v,l,h)=>max(l,min(h,v)),mix=(a,b,t)=>a+(b-a)*t;
let seed=718;function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const prog=gl.createProgram();
function shader(type,src){let s=gl.createShader(type);gl.shaderSource(s,'#version 300 es\nprecision highp float;\n'+src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));gl.attachShader(prog,s)}
shader(gl.VERTEX_SHADER,`
layout(location=0)in vec3 vert;layout(location=1)in vec3 norm;
layout(location=2)in vec3 pos;layout(location=3)in vec3 size;layout(location=4)in vec3 tint;
layout(location=5)in vec4 rot;layout(location=6)in float mode;
uniform bool mirrorPass;uniform vec3 eye;uniform mat3 view;uniform vec2 focal;
layout(location=7)in vec4 region;
out vec2 skinUV;
out vec3 p,n,c,q;flat out float kind;
void main(){
mat3 r=mat3(rot.x,0.,-rot.y,rot.y*rot.w,rot.z,rot.x*rot.w,rot.y*rot.z,-rot.w,rot.x*rot.z);
skinUV=(region.xy+vec2(vert.x,-vert.y)*region.zw)/1254.;
if(mode>=20.)skinUV=(vec2(mod(mode-20.,4.),floor((mode-20.)/4.))+.5+vec2(norm.z>0.?-vert.x:vert.x,-vert.y)*.98)/vec2(4.,8.);
p=pos+r*(vert*size);n=r*norm;c=tint;kind=mode;
vec3 scene=p;
if(mirrorPass) scene.y=-p.y;
q=mode==5.||mode==8.||mode==13.?p:view*(scene-eye);
if(mirrorPass && (mode==1. || pos.y<.03 && mode!=4.)) {gl_Position=vec4(2.,2.,2.,1.);return;}
gl_Position=vec4(q.xy*focal,q.z*1.001-.08,q.z);
}`);
shader(gl.FRAGMENT_SHADER,`
in vec3 p,n,c,q;flat in float kind;
in vec2 skinUV;
uniform sampler2D surfaces,skins;
uniform sampler2D reflected,fascia;
vec3 material(vec2 u,vec2 cell){
 vec2 p=abs(fract(u*.5)*2.-1.);
 return textureGrad(surfaces,(cell+.012+p*.976)*.5,dFdx(u)*.488,dFdy(u)*.488).rgb;
}
uniform vec2 pixels;
uniform bool rich;
uniform sampler2D tex;uniform vec3 eye;uniform vec3 fx;
out vec4 frag;
float noise(vec2 u){return texture(tex,u).r;}
float lamp(vec3 a){vec3 d=p-a;return 1./(1.+.15*dot(d,d));}
float shadow(vec2 center,vec2 size){
 vec2 d=max(abs(p.xz-center)-size,vec2(0));
 return 1./(1.+dot(d,d)*1.8);}
float streak(vec2 a,float rough){vec2 d=a-eye.xz;vec2 v=p.xz-eye.xz;float f=dot(d,v)/max(.01,dot(d,d));float x=length(v-d*f);return smoothstep(.0,.45,f)*(1.-smoothstep(.96,1.15,f))*rough/(1.+x*x*3.);}
void main(){
float dist=length(q);vec3 dir=normalize(q);
vec2 uv=abs(n.y)>.5?p.xz:vec2(abs(n.x)>.5?p.z:p.x,p.y);
if(kind>=20.){frag=vec4(mix(texture(fascia,skinUV).rgb*1.36,vec3(.17,.27,.36),smoothstep(10.,55.,dist)),1.);return;}
vec3 mist=vec3(.195,.305,.394);vec3 amber=vec3(1.,.49,.14);
if(kind==4.){
 float h=clamp((p.y-eye.y)/dist,0.,1.);uv=(p.xz-eye.xz)/max(.12,h)*.33;
 float clouds=noise(uv*vec2(.00036,.00064))+.55*noise(uv*.0015)+.25*noise(uv*.006);
 frag=vec4(mix(mist,vec3(.04,.08,.16),smoothstep(.01,.68,h))+.182*(clouds-.87),1.);return;
}
float grain=noise(uv*.31);float mottle=noise(uv*.035);float grime=noise(uv*.005);
float wet=smoothstep(.39,.68,mottle*.36+grime*.64);
float beam=fx.x*.51*smoothstep(.89,.99,dir.z)*min(1.,9./max(dist,1.))*(.7+.3*smoothstep(.98,1.,dir.z));
float warm=lamp(vec3(0,4.8,19.2))*6.7+lamp(vec3(0,1,16))*1.35+lamp(vec3(-11,3,-6))*1.8+lamp(vec3(11,3,2))*2.;
float blue=lamp(vec3(0,4,-16))*2.+lamp(vec3(-11,4,10))+lamp(vec3(11,4,-10));
vec3 illumination=vec3(.36,.49,.63)*(.76+.28*n.y+.18*n.x)+amber*warm+blue*vec3(.36,.73,.97)+vec3(1.,.98,.81)*beam+fx.y*vec3(1.,.61,.21)*max(0.,1.-dist*.14);
if(p.x< -13.) illumination+=vec3(.97,.16,.53)*(lamp(vec3(-36,4,-3))*4.+lamp(vec3(-25,3,-8))*2.)+amber*lamp(vec3(-36,2,4))*3.;
if(p.x>13.) illumination+=vec3(.14,.71,1.)*(lamp(vec3(36,5,3))*5.+lamp(vec3(25,3,-8))*3.);
if(p.z< -9.)illumination+=amber*lamp(vec3(round(p.x/36.)*36.,3,-14))*2.7;
vec3 col=c*illumination*(.74+.13*grain+.21*grime+.15*mottle);
if(kind==0.||kind==3.){
 vec3 patina=kind==3.?material(uv*vec2(.25,-.24),vec2(1,0)):material(uv*.55,vec2(0,1));
 col*=kind==3.?patina*1.73+.12:patina*1.38+.026;
 col*=1.-.18*(1.-smoothstep(.03,.6,p.y));
}
if(kind==1.){
 vec3 tar=material(uv*.37,vec2(0));
 col*=tar*2.45+.12;
 grain=mix(grain,tar.r,.77);
 float shade=shadow(vec2(-6,-2),vec2(1.53,5.1))+shadow(vec2(7,8),vec2(1.53,5.1))
 +shadow(vec2(5.2,-5),vec2(1.8,2))+shadow(vec2(-6,10),vec2(2.3,1.6));
 col*=.88-.54*min(1.,shade);
 float crack=min(abs(fract(uv.x/4.)-.5),abs(fract(uv.y/5.)-.5));
 col*=.66+.34*smoothstep(.0,.005,crack);
 float glint=(.22+.78*wet)*(.38+grain*1.05);
 col+=glint*(amber*(streak(vec2(0,18),.83)+streak(vec2(-11,-6),.5)+streak(vec2(11,2),.58))+vec3(.2,.5,.75)*streak(vec2(0,-17),.63));
 if(rich){
  vec2 st=gl_FragCoord.xy/pixels;
  vec2 grid=p.xz*1.7;
  float hash=noise(floor(grid)*.041);
  float age=fract(hash*23.+fx.z*1.7);
  float rad=distance(fract(grid),vec2(.5));
  float ring=(1.-smoothstep(.01,.035,abs(rad-age*.47)))*(1.-age);
  float pools=smoothstep(.37,.64,.5*grime+.32*noise(uv*.012)+.18*mottle);
  float ripple=(grain-.5)*.018+(mottle-.5)*.014+.015*ring;
  vec2 coord=clamp(st+vec2(ripple*.3,ripple),vec2(.001),vec2(.999));
  vec3 reflection=texture(reflected,coord).rgb;
  float strength=(.23+.61*pools)*(.45+.55*pow(1.-abs(dir.y),2.));
  col=mix(col,reflection*1.11,strength*.9)+.095*ring*pools;
 col+=tar*max(0.,grain-.24)*.44;
  col+=amber*glint*.58*streak(vec2(0,19),1.);
 }else col+=mist*wet*pow(1.-abs(dir.y),4.)*.52;
}
if(kind==2.)col=c*1.55;
if(kind==6.){
 vec3 ray=reflect(normalize(p-eye),n);
 float slat=smoothstep(.1,.14,fract((ray.z+ray.x)*3.5));
 float glass=pow(1.-abs(dot(normalize(p-eye),n)),3.);
 col=vec3(.028,.051,.063)+(.29+glass*.67)*mix(vec3(.03,.06,.09),mist,smoothstep(-.05,.32,ray.y));
 col+=vec3(1.,.53,.22)*(.062*warm+.23*pow(max(0.,dot(ray,normalize(vec3(.35,.23,1)))),22.))*slat;
 col+=.065*noise(uv*vec2(.63,.05))*grain;
}
if(kind==3.&&p.y>8.5&&max(abs(p.x),abs(p.z))>21.){
 vec2 grid=fract(vec2(uv.x*.58,uv.y*.37));
 float block=noise(floor(uv*vec2(.58,.37))*.023);
 if(grid.x>.23&&grid.x<.8&&grid.y>.26&&grid.y<.79)col=block>.66?vec3(.63,.46,.26):vec3(.04,.06,.085);
}
if(kind==3.||kind==0.){
  col*=.66+.34*smoothstep(0.,.7,p.y);
  col*=.84+.23*noise(uv*vec2(.124,.004));
  if(abs(p.z)>19.4&&p.z<20.1)col+=amber*.8*lamp(vec3(0,5.4,19.8));
}
if(kind==3.)col*=.76+.24*smoothstep(.05,.15,fract(uv.x*4.));

if(kind==7.){
 vec3 fabric=texture(skins,skinUV).rgb;
 vec3 normal=normalize(n);
 float rim=pow(1.-clamp(dot(normal,normalize(eye-p)),0.,1.),3.);
 vec3 key=vec3(.86,1.,1.11)*(.78+.22*normal.y-.1*normal.x);
 col=fabric*(key+min(illumination,vec3(1.8))*.54)*c +rim*vec3(.12,.094,.062);
}
if(kind==5.||kind==8.){
 vec3 nn=normalize(n);
 vec3 wear=material(uv*3.2,vec2(1));
 float polish=pow(max(0.,dot(reflect(dir,nn),normalize(vec3(-.46,.85,.32)))),12.);
 col=c*(.32+.3*nn.y+1.3*wear+.18*nn.x+fx.y*amber*1.6)+vec3(.14,.17,.21)*max(0.,nn.y)*wear+.28*polish*wear;
 frag=vec4(col,1.);return;
}
if(kind==13.||kind==14.){
 float flow=sin(uv.y*61.+uv.x*48.+fx.z*5.+noise(uv*.055+fx.z*.008)*9.);
 float line=pow(.5+.5*flow,4.);
 col=mix(vec3(.19,.055,.54),vec3(.06,.93,.84),.5+.5*sin(fx.z*2.+uv.x*14.))+vec3(.75,.81,.8)*line;
 if(kind==13.){frag=vec4(col,1.);return;}
}
if(kind==9.)col=c*(.68+grain*.76+.22*warm);
if(kind==10.){
 float edge=smoothstep(.9,1.,normalize(n).y);
 if(edge<noise(p.xz*.66)*.84)discard;
 col=vec3(.063,.083,.092)+.12*col;
}
if(kind==11.)col=c*(.6+noise(vec2(uv.x*.027,uv.y*1.8))*.75)*illumination;
float fog=1.-exp(-.0005*dist*dist);if(kind==2.)fog*=.25;if(kind==3.&&p.y>8.5)fog*=.86;
frag=vec4(mix(col,mist,fog),1.);
}`);
gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));gl.useProgram(prog);gl.enable(gl.DEPTH_TEST);
const loc=s=>gl.getUniformLocation(prog,s),U=['eye','view','focal','fx'].map(loc);
const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,256,256,0,gl.RED,gl.UNSIGNED_BYTE,Uint8Array.from({length:65536},()=>rand()*256));gl.generateMipmap(gl.TEXTURE_2D);
// Half-resolution planar reflections. Never sample the active render target.
const water=gl.createTexture(),depth=gl.createRenderbuffer(),fb=gl.createFramebuffer();
const mirror=loc('mirrorPass'),richLoc=loc('rich'),pixels=loc('pixels');
gl.uniform1i(loc('reflected'),1);
let fw=0,fh=0,mirrorFailed=false;
function reflectScene(dynamic){
 let rich=!mirrorFailed&&String(pref('detail'))==='1';
 gl.uniform1i(richLoc,rich);gl.uniform2f(pixels,cv.width,cv.height);
 gl.activeTexture(gl.TEXTURE1);
 if(!rich){gl.bindTexture(gl.TEXTURE_2D,t);return}
 gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
 if(fw!==cv.width>>1||fh!==cv.height>>1){
 fw=max(1,cv.width>>1);fh=max(1,cv.height>>1);
 gl.bindTexture(gl.TEXTURE_2D,water);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,fw,fh,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
 for(let edge of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,edge,gl.CLAMP_TO_EDGE);
 gl.bindRenderbuffer(gl.RENDERBUFFER,depth);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,fw,fh);
 gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,water,0);
 gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth);
 if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE){mirrorFailed=true;gl.bindFramebuffer(gl.FRAMEBUFFER,null);return reflectScene(dynamic)}
 }
 gl.bindTexture(gl.TEXTURE_2D,t);gl.viewport(0,0,fw,fh);gl.uniform1i(mirror,1);
 gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);draw(fixed,staticCount);draw(mobile,dynamic);drawRound(actors);
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.uniform1i(mirror,0);
 gl.viewport(0,0,cv.width,cv.height);gl.bindTexture(gl.TEXTURE_2D,water)
}
function textureFrom(id,unit){
 const tex=gl.createTexture(),img=$(id);
 gl.uniform1i(loc(id),unit);
 function initialize(){
 gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,tex);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
 gl.generateMipmap(gl.TEXTURE_2D);gl.activeTexture(gl.TEXTURE0);
 }
 if(img.complete&&img.naturalWidth)initialize();else img.addEventListener('load',initialize,{once:true})
}
textureFrom('surfaces',2);textureFrom('skins',3);
const cube=[];for(let i=0;i<3;i++)for(let s of [-1,1])for(let j of [0,1,2,2,1,3]){let v=[0,0,0],n=[0,0,0];n[i]=s;v[i]=s*.5;v[(i+1)%3]=(j&1)-.5;v[(i+2)%3]=(j>>1)-.5;cube.push(...v,...n)}
function bind(buf){gl.bindBuffer(gl.ARRAY_BUFFER,buf)}
function attr(i,k,stride,off,div=0){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,k,gl.FLOAT,false,stride*4,off*4);gl.vertexAttribDivisor(i,div)}
const cubeBuf=gl.createBuffer();bind(cubeBuf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(cube),gl.STATIC_DRAW);attr(0,3,6,0);attr(1,3,6,3);
function draw(buf,num){bind(cubeBuf);attr(0,3,6,0);attr(1,3,6,3);gl.disableVertexAttribArray(7);bind(buf);attr(2,3,14,0,1);attr(3,3,14,3,1);attr(4,3,14,6,1);attr(5,4,14,9,1);attr(6,1,14,13,1);gl.drawArraysInstanced(gl.TRIANGLES,0,36,num)}
let data=new Float32Array(14*9300),count=0;
function box(x,y,z,w,h,d,color,m=0,yaw=0,pitch=0){let i=count++*14;data[i++]=x;data[i++]=y;data[i++]=z;data[i++]=w;data[i++]=h;data[i++]=d;data[i++]=(color>>16)/255;data[i++]=(color>>8&255)/255;data[i++]=(color&255)/255;data[i++]=cos(yaw);data[i++]=sin(yaw);data[i++]=cos(pitch);data[i++]=sin(pitch);data[i]=m}
// A rounded, tapered surface of revolution, instanced per bone.
const roundBuf=gl.createBuffer(),roundInstances=gl.createBuffer(),rounded=new Float32Array(18*3000);
let rn=0;
const rings=[[0,-.5,-1],[.65,-.46,-.72],[.9,-.36,-.34],[1,-.1,-.05],[.99,.22,.1],[.91,.39,.36],[.71,.46,.71],[0,.5,1]];
const shell=[];
for(let i=0;i<14;i++)for(let k=0;k<rings.length-1;k++)for(let j of [0,2,1,1,2,3]){
 let a=(i+(j&1))*PI/7,[r,y,b]=rings[k+(j>>1)],l=Math.sqrt(1-b*b);
 shell.push(sin(a)*r*.5,y,cos(a)*r*.5,sin(a)*l,b,cos(a)*l)
}
bind(roundBuf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(shell),gl.STATIC_DRAW);
function oval(x,y,z,w,h,d,col,mode,a=0,b=0,u=0,v=0,sw=0,sh=0){
 let i=rn++*18;
 rounded[i++]=x;rounded[i++]=y;rounded[i++]=z;rounded[i++]=w;rounded[i++]=h;rounded[i++]=d;
 rounded[i++]=(col>>16)/255;rounded[i++]=(col>>8&255)/255;rounded[i++]=(col&255)/255;
 rounded[i++]=cos(a);rounded[i++]=sin(a);rounded[i++]=cos(b);rounded[i++]=sin(b);rounded[i++]=mode;
 rounded[i++]=u;rounded[i++]=v;rounded[i++]=sw;rounded[i++]=sh;
}
function uploadRound(){
 bind(roundInstances);gl.bufferData(gl.ARRAY_BUFFER,rounded.subarray(0,rn*18),gl.STREAM_DRAW);
 const n=rn;rn=0;return n
}
function drawRound(num){
 bind(roundBuf);attr(0,3,6,0);attr(1,3,6,3);
 bind(roundInstances);attr(2,3,18,0,1);attr(3,3,18,3,1);attr(4,3,18,6,1);attr(5,4,18,9,1);attr(6,1,18,13,1);attr(7,4,18,14,1);
 gl.drawArraysInstanced(gl.TRIANGLES,0,shell.length/6,num)
}
let actors=0;
const fixed=gl.createBuffer(),mobile=gl.createBuffer();
function upload(buf,usage){bind(buf);gl.bufferData(gl.ARRAY_BUFFER,data.subarray(0,count*14),usage);let total=count;count=0;return total}

// Depot blockout. Units are metres, with +Z toward the amber door.
const solids=[],iron=0x414952,steel=0x78858a,dark=0x1c252b,gold=0xe9a334;
function wall(x,z,w,d,h,color){solids.push({x,z,w:w/2,d:d/2,h});box(x,h*.5,z,w,h,d,color,3)}
box(0,0,0,158,94,110,0,4);box(0,-.1,0,134,.2,82,0x51575b,1);
for(let i=0;i<46;i++){let a=i*PI/23,h=6+rand()*15;box(sin(a)*64,h/2,cos(a)*43,5,h,6,0x333f48,3,a)}
for(let s of [-1,1]){
 box(0,4,s*20.5,33,8,1,0x626e78,3);
 box(0,8,s*20,34,.32,1.2,dark);
 for(let z=-18;z<=18;z+=4){
 if(abs(z+8)>2.5&&z>-16)box(s*15.94,2.1,z,.24,4.2,.25,steel);box(s*2.5,.005,z,.12,.01,2.6,gold);
 box(s*9,.005,z,6,.01,.09,0x96907d)}
 for(let x=-15;x<16;x+=3){box(x,6.65,s*19.94,2.78,.95,.14,0x233035);box(x,6.6,s*19.82,.09,1,.12,iron)}
 for(let x of [-11,0,11]){let z=s*19.86;box(x,2.6,z,7,5.2,.3,dark);for(let y=.25;y<5;y+=.38)box(x,y,z-s*.16,6.8,.34,.1,x?iron:0x35322f);
 box(x,5.38,z-s*.22,2,.14,.25,s===1?0xffab52:0xa0d8ff,2);
 for(let i of [-1,1]){box(x+i*3.56,2.6,z-s*.28,.22,5.2,.6,steel);box(x+i*3.56,.72,z-s*.45,.27,1.44,.35,gold)}
 }
 for(let x of [-13,12]){box(x,6,s*23,.15,12,.15,dark);for(let y of [11,10])box(x,y,s*23,3,.15,.2,dark)}
}
for(let i=0;i<2;i++)for(let [x,y,w,h] of [[0,1,.88,.15],[0,-1,.88,.15],[.44,0,.16,2],...(i?[[0,0,.88,.15]]:[[-.44,0,.16,2]])])box(4.72+i*1.38+x,3.5+y,19.85,w,h,.1,0xe7dbc0)
function bus(x,z){
 wall(x,z,3,10,2.9,0x1f626a);
 box(x,1.96,z,3.04,1.9,10.04,0xcac6ad);box(x,2.09,z,3.06,1.19,10.07,dark);
 box(x,3,z,3.08,.21,10.1,0x9faab1);box(x,3.22,z,1.9,.32,5.4,steel);
 for(let s of [-1,1]){
 for(let k=-4.2;k<5;k+=1.4){box(x+s*1.54,2.12,z+k,.035,.98,1.27,0x304450,6);box(x+s*1.56,2.4,z+k,.04,.045,1.3,dark)}
 for(let k=-4.6;k<4.8;k+=1.4){
 box(x+s*1.562,2.08,z+k,.025,1.17,.048,0x111719);
 box(x+s*1.552,1.518,z+k,.027,.042,1.3,0x151a1e)}
 for(let i=-4;i<=4;i++)box(x+s*1.55,.62,z+i,.04,.04,.04,steel);
 box(x,1.92,z+5.048,.11,1.05,.045,iron);
 box(x,.42,z+s*5,3.08,.29,.24,dark);box(x,2.58,z+s*5.06,1.35,.17,.05,0x965323,2);
 for(let k of [-1,1])box(x+k*1.18,.88,z+s*5.05,.38,.17,.06,s>0?0xff3322:0x9b967f,2)
 }}
bus(-6,-2);bus(7,8);
function bins(x,z,w,d,h){wall(x,z,w,d,h,0x524f48);
 for(let j=.1;j<h;j+=.63)box(x,j,z,w+.08,.11,d+.08,steel);
 for(let s of [-1,1])for(let t of [-1,1])box(x+w*s*.48,h/2,z+d*t*.48,.16,h+.08,.16,steel);
 box(x,h-.22,z,w+.09,.11,d+.09,gold)}
bins(5.2,-5,3.5,4,2.1);bins(-6,10,4.5,3,1.2);bins(-11,-11,3,2,2.4);bins(11,-11,3,2,1.2);
for(let [x,z] of [[-11,-6],[11,2],[-11,10],[11,-10]]){let s=Math.sign(x);box(15.7*s,3,z,.24,6,.24,dark);box(13.3*s,6,z,5,.12,.17,iron);box(x,5.85,z,1.1,.25,.5,iron);box(x,5.67,z,.95,.12,.44,abs(z)==10?0x9cdcff:0xff9a36,2)}
const locker={x:1.92,z:-9.8};
wall(locker.x,locker.z,1.47,.84,.91,0x213e45);
for(let j of [-1,1]){
 box(locker.x+j*.63,.5,locker.z,.09,.97,.92,0x627583);
 box(locker.x,.41,locker.z+j*.43,1.42,.09,.043,gold)
}
const supply={x:-5,z:-13.8};
wall(-5,-13.8,2.1,1,1,0x235453);box(-5,.96,-13.8,2.2,.1,1.05,0x67ffcb,2);
for(let i of [-1,1])box(-5,.51,-13.28,i==1?.45:.13,i==1?.13:.45,.055,0x72ffcf,2)
// Bay door frames, warm maintenance lights, roof vents, window mullions and bus livery.
for(let s of [-1,1]){
 for(let x of [-11,0,11]){
 for(let j of [-1,1]){
 box(x+3.74*j,3.8,s*19.62,.14,7.6,.18,iron);
 box(x+3.34*j,1.12,s*19.36,.11,2.24,.09,gold);
 for(let y of [.44,.93,1.42,1.91])box(x+3.34*j,y,s*19.35,.125,.14,.13,dark);
 }
 for(let i=-2;i<3;i++)box(x+1.23*i,3.75,s*19.62,1.07,.42,.08,s>0&&x===0?0xff8b22:0x254f61,s>0&&x===0?2:6);
 box(x,5.12,s*19.5,6.85,.14,.41,iron);
 box(x,5.39,s*19.67,2.55,.36,.15,dark);
 box(x,5.38,s*19.48,1.67,.16,.16,s===1?0xffac4b:0xaadfff,2);
 }
 for(let x=-15;x<16;x+=1.5)box(x,6.65,s*19.76,.07,1,.14,dark);
 for(let i=0;i<9;i++)box(9*s,8.5+i*.12,s*21,3.5,.07,1.6,iron);
 for(let x of [-6,7]){
 let z=x<0?-2:8;
 box(x+s*1.535,1.28,z,.055,.08,9.96,0x1f5964);
 box(x+s*1.537,1.15,z,.055,.04,9.96,0xf9b448);
 for(let i=-4;i<5;i++)box(x+s*1.535,.68,z+i,.02,.64,.012,iron);
 for(let k of [-4.7,4.7])box(x+s*1.555,2.81,z+k,.044,.065,.21,0xff8917,2)
 }}
for(let sign of [-1,1]){
 for(let y of [8.55,9.05,9.55])box(0,y,sign*23,50,.028,.03,dark);
 for(let x=-13;x<14;x+=2.5){
  box(x,8.45,sign*19.97,.065,1.04,.065,iron);
  box(x,8.94,sign*19.97,2.58,.045,.054,iron)}
 for(let x of [-11,0,11]){
  box(x,5.88,sign*19.4,7.9,.11,1.6,iron);
  for(let i=-3;i<=3;i++)box(x+i,5.79,sign*19.35,.088,.12,1.4,dark)
 }
 for(let z=-18;z<19;z+=3.5){
 box(sign*15.79,4.55,z,.065,1.29,.055,iron);
 for(let i of [4.4,5.07])box(sign*15.79,i,z,.05,.044,3.55,iron);
 }
 for(let k=-3;k<=3;k++)box(k*.47,.008,sign*14,.32,.01,.96,0x8c8980);
 for(let i=0;i<16;i++){
 let x=sign*(4.5+rand()*10),z=rand()*34-17;
 box(x,.015,z,.09+rand()*.18,.009,.13+rand()*.23,i%3?0x504030:0x958573,0,rand()*6)}
}
createLine();
const staticCount=upload(fixed,gl.STATIC_DRAW);
// Walkable grid and one shared distance field for the entire crowd.
const stride=208,grid=new Int16Array(stride*80),queue=new Int16Array(grid.length);
function free(x,z,r=.35){return abs(x)<52-r&&z<20-r&&z>-15.45+r&&!solids.some(o=>!o.open&&abs(x-o.x)<o.w+r&&abs(z-o.z)<o.d+r)}
const cell=(x,z)=>Math.floor(z*2+40)*stride+Math.floor(x*2+104),gx=i=>(i%stride-103.5)/2,gz=i=>(Math.floor(i/stride)-39.5)/2;
let floor=new Int16Array(grid.length),lastCell=-1;
function rebuildGrid(){for(let i=0;i<floor.length;i++)floor[i]=free(gx(i),gz(i),.39)?-1:-2;lastCell=-1}
function field(){
 let k=cell(player.x,max(-14.7,player.z));if(k===lastCell)return;lastCell=k;grid.set(floor);
 if(grid[k]===-2){let best=100;for(let j=k-stride*3;j<=k+stride*3;j++)if(grid[j]===-1){let d=hypot(gx(j)-player.x,gz(j)-max(-14.7,player.z));if(d<best){best=d;k=j}}}
 let end=1;queue[0]=k;grid[k]=0;
 for(let i=0;i<end;i++){
  const j=queue[i],d=grid[j]+1;
  if(grid[j-1]===-1){grid[j-1]=d;queue[end++]=j-1}
  if(grid[j+1]===-1){grid[j+1]=d;queue[end++]=j+1}
  if(grid[j-stride]===-1){grid[j-stride]=d;queue[end++]=j-stride}
  if(grid[j+stride]===-1){grid[j+stride]=d;queue[end++]=j+stride}
 }
}
function move(a,x,z,r){if(free(a.x+x,a.z,r))a.x+=x;if(free(a.x,a.z+z,r))a.z+=z}
function obstruction(x,z,dx,dz,dy,y,r=0){
 let near=1e5;dx=dx||.000001;dz=dz||.000001;
 for(let o of solids){if(o.open)continue;let a=(o.x-x)/dx,b=(o.z-z)/dz,u=(o.w+r)/abs(dx),v=(o.d+r)/abs(dz);
 let lo=max(a-u,b-v,0),hi=min(a+u,b+v);
 if(hi>=lo&&min(y+lo*dy,y+hi*dy)<=o.h)near=min(near,lo)}
 return near
}
const tone=(...args)=>DepotAudio.tone(...args);
function audio(){DepotAudio.set(pref('master'),pref('music'),pref('effects'));DepotAudio.start()}
window.onSettingsChange=()=>{
 if(cv.width!==Math.floor(innerWidth*pref('scale'))||cv.height!==Math.floor(innerHeight*pref('scale')))resize();
 refreshMenu();audio();
 if(pref('gore')==='off'){drops.length=stains.length=pieces.length=0;for(const e of enemies.concat(bodies))e.wounds=[]}
 if(pref('gore')!=='full'){pieces.length=0;for(const e of enemies.concat(bodies))e.lost=null}
};

// Front face, inward normal and opening width. Enemies must finish breaking through before pathfinding.
const ports=[[-11,18.94,0,-1,5.96,'Door 1'],[0,18.94,0,-1,5.96,'Door 2'],[11,18.94,0,-1,5.96,'Door 3'],[-15.12,-4,1,0,3.48,'West window'],[15.12,-4,-1,0,3.48,'East window'],[-51.12,-8,1,0,3.6,'Café lane'],[51.12,-8,-1,0,3.6,'Hydro lane']].map(([x,z,nx,nz,w,name],id)=>({x,z,nx,nz,w,name,id,a:nx?Math.PI/2:0}));
let prep,parts,armour,tools,repair,working,reloadTier,damageTier,breaches,boardsMade;
function cap(){return 3+armour}
function nearestPort(){
 let best=null,r=2.65;
 for(let o of ports){
 if(!activePort(o))continue;let d=hypot(max(0,abs(o.nx?player.z-o.z:player.x-o.x)-o.w/2),abs(o.nx?player.x-o.x:player.z-o.z));
 if(d<r){r=d;best=o}}
 return best
}
function work(dt){
 let o=nearestPort();
 if(!o||!keys.KeyB||o.hp>=cap()||fire||reload>0){working=null;repair=0;return}
 if(working!==o){working=o;repair=0}
 repair+=dt*(1+.45*tools)/1.1;
 if(repair>=1){repair=0;o.hp=min(cap(),o.hp+1);boardsMade++;gain(15);DepotAudio.cue("board")}
}
function buy(k){
 let tier=[reloadTier,damageTier,armour,tools][k-1];
 if(tier>=2||parts<1){say(tier>=2?'Already at maximum':'No parts left',1);return}
 parts--;reward(['Rapid reload','Damage','Reinforced entries','Faster repairs'][k-1]+'  /  Level '+(tier+1));
 if(k===1){reloadTier++;rate*=.73}
 if(k===2){damageTier++;power*=1.35}
 if(k===3){armour++;for(let o of ports)o.hp=min(cap(),o.hp+1)}
 if(k===4)tools++;
}
// Name, capacity, damage, interval, reload time, recoil, carry ammo.
const arsenal=[
 ['Yardmaster',6,111,.73,.52,.072,30],
 ['Switchback',15,47,.215,1.22,.024,90],
 ['Crown',6,109,.44,1.83,.057,42],
 ['Relay',32,32,.081,1.46,.016,160],
 ['Signal',27,49,.084,1.68,.021,135],
 ['Northstar',9,116,.59,.46,.044,54],
 ['Freight',72,51,.115,3.28,.028,216],
 ['Overland',5,185,1.04,2.12,.069,35],
 ['Twin Pines',2,168,.24,1.68,.078,34],
 ['Aurora',120,310,.062,.32,0,960]
];
let gun=0,magTime=0,midLoad=false,burst=0,spin=0,freeDraws=1,deck=[],rollTime=0,oldWeapon=0,arcs=[];
function equip(id){
 gun=id;forged=forges.has(id);ammo=capacity();reserve=maxAmmo();magTime=reload=delay=burst=kick=0;fire=aim=false;
}
function drawLocker(){
 if(spin>0)return;
 if(!freeDraws&&!pay(450))return;DepotAudio.cue('locker');
 if(!deck.length)deck=arsenal.map((_,i)=>i);
 let options=deck.filter(i=>i!==gun);
 if(!options.length)options=deck.slice();
 let id=options[Math.floor(rand()*options.length)];
 deck.splice(deck.indexOf(id),1);freeDraws=max(0,freeDraws-1);spin=1.35;oldWeapon=id;
 burst=reload=0;rollTime=0
}
function ticker(dt){
 if(spin>0){spin-=dt;rollTime-=dt;
 if(rollTime<=0){tone(470+rand()*490,250,.057,.046);rollTime=.065}
 if(spin<=0){spin=0;equip(oldWeapon);tone(340,940,.48,.068);say(arsenal[gun][0].toUpperCase()+'  /  Equipped')}}
 for(let i=arcs.length-1;i>=0;i--)if((arcs[i].life-=dt)<=0)arcs.splice(i,1);
}
let state='intro',keys={},player,enemies,blocks,wave,pending,spawnTime,rest,kills,heads,shots,clock,cycle,ads,aim,fire,flash,kick,hit,hurt,lit,ammo,reserve,reload,rate,power,delay,heal,notice,noteTime,hitHead,steps,speed,barricades;
const gates=ports.map(o=>[o.x,o.z]);
const distTo=a=>hypot(a.x-player.x,a.z-player.z);
// W = walker, R = runner, B = breacher. The next entry may be paired with the previous one.
const formations=['','WWWDSWW','RDSRWWHRSRW','BRDSRWHWRDBRWSRR','SHWRRBDHSRWWBDSHRRWD','DHRBRRSWSBDRHBRDSSHBRRWD','HRBRDSRWHBRSBHDHRSRDBDRSWHBB'];
const roundLabel=['','WALKERS','RUNNERS','BREACHERS','BLACKOUT','CROSSFIRE','LAST CALL'];
let lungeLock=0,lastPort=-1,runStart=1;
function zombie(x,z,fast=false,heavy=false){
 let e={x,z,fast,heavy,phase:rand()*6,hp:100,stun:0,attack:0,wind:0,
 speed:(heavy?1.61:fast?2.62:1.1)+rand()*.26,windup:0,dash:0,recover:0,cd:0};
 enemies.push(e);return e
}
function reset(){
 targetYaw=targetPitch=turnV=tiltV=strafe=forward=swayX=swayY=lastStep=0;
 bodies.length=drops.length=stains.length=pieces.length=0;
 gun=magTime=burst=spin=0;freeDraws=1;deck=[];arcs=[];seed=(Math.random()*4294967296)>>>0;lungeLock=0;lastPort=-1;runStart=1;player={x:0,z:-11,yaw:0,pitch:0,hp:100};enemies=[];blocks=[];wave=1;
 kills=heads=shots=clock=cycle=rest=flash=kick=hit=hurt=delay=reload=noteTime=steps=speed=ads=0;
 aim=fire=false;lit=false;ammo=6;reserve=24;power=1;rate=1;heal=true;barricades=2;
 resetLine();prep=35;parts=armour=tools=repair=reloadTier=damageTier=breaches=boardsMade=0;working=null;
 for(let o of ports){o.hp=1;o.alert=0}
 pending=7;spawnTime=0;lastCell=-1;
}
reset();
function say(s,t=2){notice=s;noteTime=t}
function show(mode){
 state=mode;DepotAudio.intensity(0);turnV=tiltV=0;targetYaw=player.yaw;targetPitch=player.pitch;$('modeLabel').hidden=mode==='paused';keys={};aim=fire=false;$('menu').hidden=false;$('reset').hidden=mode!=='paused';
 if(document.pointerLockElement)document.exitPointerLock();
 $('title').innerHTML=mode==='paused'?'PAUSED':mode==='win'?'DEPOT<br>HELD':'OVERRUN';
 $('desc').textContent=mode==='paused'?'Hold Tab to check the route. Use '+label('KeyE')+' to interact. Sprint forward and tap '+label('KeyC')+' to slide.':kills+' infected down / '+heads+' headshot kills / '+shots+' shots fired in '+Math.round(clock)+' seconds. '+boardsMade+' boards fitted / '+breaches+' breaches.';
 $('start').textContent=mode==='paused'?'RESUME':'PLAY AGAIN';
}
function run(fresh){
 if(fresh){
 reset();runStart=Number($('mode').value);
 if(runStart>1){
 prep=0;wave=runStart-1;pending=0;rest=45;parts=wave*2;points+=wave*850;
 for(let o of ports)o.hp=2;
 }else say('N03 is behind you   /   Hold Tab for the route',4)
 }
 $('menu').hidden=true;state='play';audio();deadline=0;last=performance.now();samples=[];
 capture();
}
$('start').onclick=()=>run(state!=='paused');$('reset').onclick=()=>run(true);
let locking=false,dragX=null,dragY=null;
async function capture(){
 if(locking||state!=='play'||document.pointerLockElement===hud)return;
 locking=true;
 try{await hud.requestPointerLock({unadjustedMovement:true})}
 catch{try{await hud.requestPointerLock()}catch{say('Mouse free. Drag to turn or click to capture.',3)}}
 finally{locking=false}
}
document.onpointerlockchange=()=>{
 dragX=dragY=null;
 if(!document.pointerLockElement&&state==='play')show('paused');
 if(document.pointerLockElement&&state!=='play')document.exitPointerLock()
};
onblur=()=>{if(state==='play')show('paused')};
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(state==='play')show('paused');DepotAudio.suspend()}});
oncontextmenu=e=>{if(state==='play')e.preventDefault()};
function look(dx,dy){
 if(!Number.isFinite(dx+dy))return;
 let n=hypot(dx,dy);if(n>max(500,W*.46))return;
 let k=Number(pref('sens'))*.0001*mix(1,Number(pref('adsSens')),ads)*min(1,190/max(1,n));
 targetYaw+=dx*k;targetPitch=clamp(targetPitch+(pref('invert')?dy:-dy)*k,-1.553,1.553);
}
onmousemove=e=>{
 if(state!=='play')return;
 if(document.pointerLockElement===hud)look(e.movementX,e.movementY);
 else if(dragX!==null&&e.buttons){look(e.clientX-dragX,e.clientY-dragY);dragX=e.clientX;dragY=e.clientY}
};
hud.onmousedown=e=>{
 if(state!=='play')return;
 if(!document.pointerLockElement){dragX=e.clientX;dragY=e.clientY;capture();return}
 if(e.button===0){fire=true;shoot()}if(e.button===2)aim=pref('toggleAim')?!aim:true
};
onmouseup=e=>{dragX=dragY=null;if(!e.button)fire=false;if(e.button===2&&!pref('toggleAim'))aim=false};
const controls=['KeyC','KeyW','KeyA','KeyS','KeyD','KeyB','KeyR','KeyE','KeyF','KeyP','KeyV','Space','ShiftLeft'];
function action(c){return controls.find(k=>Prefs.code(k)===c)||(controls.includes(c)?'':c)}
onkeyup=e=>{let k=action(e.code);keys[k]=false;if(k==='Space')fire=false};
onkeydown=e=>{
 if(state!=='play'||Prefs.active())return;
 if(e.code==='Tab')e.preventDefault();
 if(e.repeat)return;
 let k=action(e.code);if(!k)return;
 if(controls.includes(k)||k.startsWith('Arrow')||k==='Enter'||k==='Tab')e.preventDefault();
 keys[k]=true;
 if(bench&&/^Digit[1-6]$/.test(k)){tune(+k.slice(-1)-1);return}
 if(k==='KeyC')slide();
 if(k==='KeyP'||k==='Escape')show('paused');
 if(k==='KeyF')lit=!lit;
 if(k==='KeyV'){profile=!profile;$('stats').textContent=''}
 if(k==='KeyR')loadShell();
 if(k==='Space'){fire=true;shoot()}
 if(k==='KeyE')use();
 if(k==='Enter'&&prep>0){prep=0;bench=false}
 if(rest>0){
 if(k==='Enter'){bench=false;nextWave()}
 else if(/^Digit[1-4]$/.test(k))buy(Number(k.slice(-1)))
 }
};
function nextWave(){
 wave++;rest=0;pending=formations[wave].length;spawnTime=.35;reserve=max(reserve,min(maxAmmo(),reserve+capacity()*2));heal=true;lastPort=-1;
 say(wave>3?'Stay mobile. Watch the side lanes.':wave===2?'Blue runners lock on. Sidestep the lunge.':'Red breachers break two boards. Aim high.',4);
 tone(165,85,.68,.08)
}
function singleLoad(){return gun===0||gun===5}
function loadShell(){
 if(reload>0||ammo>=capacity()||!reserve||spin>0||burst>0)return;
 magTime=reload=arsenal[gun][4]*rate*(perks.has(1)?.67:1);midLoad=false;DepotAudio.reload(gun,0)
}
function loadStep(dt){
 if(reload<=0)return;
 reload-=dt;
 if(reload<=magTime*.5&&!midLoad){midLoad=true;DepotAudio.reload(gun,1)}
 if(reload<=0){
 let n=min(reserve,singleLoad()?1:capacity()-ammo);
 reserve-=n;ammo+=n;reload=0;DepotAudio.reload(gun,2);
 if(singleLoad())loadShell()
 }}
function shoot(){
 if(delay>0||bench||state!=='play'||spin>0||reload>0&&!singleLoad())return;
 if(!ammo){burst=0;loadShell();if(!reserve)say('Empty  /  '+label('KeyE')+' at the green crate');return}
 let spec=arsenal[gun],scatter=gun===0||gun===8;
 reload=0;ammo--;shots++;flash=.053;kick=spec[5]*(1-.24*tiers[2])*(crouched?.74:1);delay=spec[3];
 if(gun===4){if(!burst)burst=3;if(!--burst||!ammo){delay=.34;burst=0}}
 DepotAudio.shot(gun);
 const dx=sin(player.yaw),dz=cos(player.yaw),dy=Math.tan(player.pitch),hits=[];
 const wallD=obstruction(player.x,player.z,dx,dz,dy,eyeY());
 for(let e of enemies){
 let x=e.x-player.x,z=e.z-player.z,d=x*dx+z*dz,offset=x*dz-z*dx,y=eyeY()+dy*d;
 if(e.port&&e.port.hp>0&&y<1.48)continue;
 let pad=gun===9?.44:scatter?min(.45,d*(gun===8?.052:.033)*(1-ads*.56)):.025;
 if(d<=0||d>=wallD||y<0||y>1.83||abs(offset)>(y>1.45?.145:.287)+pad)continue;
 hits.push({e,d,offset,y})}
 hits.sort((a,b)=>a.d-b.d);
 if(!hits.length)return;
 let chain=hits[0].e;
 if(gun===9){
 for(let e of enemies){
 if(e===chain||hypot(e.x-chain.x,e.z-chain.z)>7||obstruction(chain.x,chain.z,e.x-chain.x,e.z-chain.z,0,1.5)<1)continue;
 if(!hits.some(h=>h.e===e))hits.push({e,d:distTo(e),offset:0,y:1.21})
 }}
 let limit=gun===9?6:gun===8?4:gun===7?3:gun===0?2:1;
 for(let h of hits.slice(0,limit)){
 let {e,d,y,offset}=h,head=y>=1.45;
 hit=.17;hitHead=head;e.stun=.29;e.wind=0;
 if(e.windup>0||e.dash>0){e.dash=e.windup=0;e.cd=3;e.recover=.48}
 if(e.port&&e.heavy)e.bash=max(e.bash,.86);
 let falloff=scatter?clamp(1-(d-6)*.063,.31,1):1;
 e.hp-=(head?max(310,spec[2]*2):spec[2]*power*falloff)*(forged?1.9:1);gain(e.hp<=0?(head?130:90):10);
 if(gun===9)arcs.push({from:chain,to:e,life:.13});
 impact(e,clamp(offset,-.23,.23),y,head,d,dx,dz);
 if(e.hp<=0){
 kills++;if(kills%3===0){freeDraws++;say('+1  Locker ticket',1.3)}
 if(head)heads++;enemies.splice(enemies.indexOf(e),1);tone(head?940:390,180,.12,.035,.06)}
 }
}
function spawn(){
 let open=ports.filter(o=>activePort(o)&&!enemies.some(e=>e.port===o));
 if(!open.length){spawnTime=.2;return}
 let order=formations[wave],i=order.length-pending,kind=order[i];
 let other=open.filter(o=>o.id!==lastPort);if(other.length)open=other;
 if(kind==='B'){let boarded=open.filter(o=>o.hp>0);if(boarded.length)open=boarded}
 if(kind==='R'&&wave===3){let weak=min(...open.map(o=>o.hp));open=open.filter(o=>o.hp===weak)}
 let local=open.find(o=>o.id>=5&&Math.sign(o.x)===Math.sign(player.x));
 let o=abs(player.x)>16&&local&&i%3===0?local:i===0?ports[1]:open[Math.floor(rand()*open.length)];
 let e=zombie(o.x-o.nx*.35,o.z-o.nz*.35,kind==='R'||kind==='S',kind==='B'||kind==='H');
 e.variant=kind;e.hp=(kind==="B"?190:kind==="H"?135:100)+max(0,wave-3)*14;if(kind==='D')e.speed=1.85;if(kind==='S'){e.speed=3.12;e.cd=2.55}if(kind==='H')e.speed=1.22;
 e.port=o;e.bash=kind==='H'?.92:e.heavy?1.85:1.04;e.entry=kind==='S'?.22:.7;o.alert=.9;lastPort=o.id;
 if(e.heavy){tone(114,49,.45,.095);tone(127,49,.45,.085,.28)}
 pending--;
 spawnTime=wave===1?2.3+rand()*.35:wave===2?1.46+rand()*.5:e.heavy?.56:1.05+rand()*.48;
}
function breach(e,dt){
 let o=e.port;e.phase+=dt*3;o.alert=.8;
 if(o.hp>0){
 e.bash-=dt;
 if(e.bash<=0){
 o.hp=max(0,o.hp-(e.variant==='H'?1:e.heavy?2:1));e.bash=e.variant==="H"?.72:e.heavy?1.52:e.fast?.97:1.22;
 if(distTo(o)<18)tone(420,65,.19,.14,0,true);
 if(!o.hp){breaches++;say(o.name+' breached',1.15);tone(172,60,.34,.068)}
 }
 }else{
 e.entry-=dt;
 if(e.entry<=0){e.x=o.x+o.nx*.47;e.z=o.z+o.nz*.47;e.port=null}
 }
}
// A runner commits to the direction at the start of the warning.
function rush(e,dt,d,dx,dz,clear){
 e.cd-=dt;
 if(e.recover>0){e.recover-=dt;return true}
 if(e.windup>0){
 e.windup-=dt;
 if(e.windup<=0){e.dash=e.range;e.windup=0;tone(930,120,.26,.08,0,true)}
 return true
 }
 if(e.dash>0){
 let step=min(e.dash,dt*9.4),x=e.x+step*e.rx,z=e.z+step*e.rz;
 if(!free(x,z,.31))e.dash=0;
 else{e.x=x;e.z=z;e.phase+=step*5;e.dash-=step;
 if(distTo(e)<.94&&clear){
 if(hurt<.1){player.hp=max(0,player.hp-18);hurt=.55;tone(160,43,.25,.17)}
 e.dash=0
 }}
 if(e.dash<=0){e.recover=.94;e.cd=4.1;e.attack=1.14}
 return true
 }
 if(clear&&d>2.6&&d<6.25&&e.cd<=0&&lungeLock<=0&&e.wind<=0&&e.attack<=0){
 e.rx=dx/d;e.rz=dz/d;e.range=d+.46;e.windup=.85;lungeLock=1.65;
 tone(220,760,.55,.047);tone(340,890,.38,.04,.34);return true
 }
 return false
}
function chase(e,dt){
 e.attack-=dt;e.stun-=dt;if(e.stun>0)return;if(e.port){breach(e,dt);return}
 let dx=player.x-e.x,dz=player.z-e.z,d=max(.01,hypot(dx,dz)),clear=obstruction(e.x,e.z,dx,dz,0,.1,.31)>=1;
 if(e.fast&&rush(e,dt,d,dx,dz,clear))return;
 if(e.wind>0){e.wind-=dt;if(e.wind<=0){if(d<1.75&&clear&&hurt<.1){player.hp=max(0,player.hp-14);hurt=.53;tone(181,43,.2,.18)}e.attack=1.08}return}
 if(clear&&d<1.28&&e.attack<=0){e.wind=.45;tone(94,49,.32,.07);return}
 if(!clear){
 let i=cell(e.x,e.z),j=i,score=grid[i]<0?1e4:grid[i];
 for(let k of [-stride,stride,-1,1,-stride-1,1-stride,stride-1,stride+1]){
 let m=i+k;if(grid[m]<0)continue;
 if(abs(k)>1&&abs(k)!==stride&&(grid[i+Math.sign(k)*stride]<0||grid[i+k-Math.sign(k)*stride]<0))continue;
 let q=grid[m]+.06*hypot(gx(m)-e.x,gz(m)-e.z);if(q<score){score=q;j=m}}
 dx=gx(j)-e.x;dz=gz(j)-e.z}
 let l=max(.01,hypot(dx,dz)),vx=dx/l,vz=dz/l;
 for(let other of enemies)if(other!==e){let a=e.x-other.x,b=e.z-other.z,r=hypot(a,b);if(r<.85&&r>.001){vx+=a*(.85-r)*1.55/r;vz+=b*(.85-r)*1.55/r}}
 if(e.variant==='D'&&clear&&d>2.3){let side=.85*sin(e.phase*.43);let a=vx;vx+=vz*side;vz-=a*side}
 let v=e.speed*dt;
 if(d>.85||!clear){move(e,v*vx,v*vz,.31);e.phase+=v*5.5}
}
function update(dt){
 clock+=dt;lungeLock-=dt;let p=player,k=s=>keys[s]?1:0;
 let ease=t=>1-Math.exp(-dt/t),oldYaw=p.yaw,oldPitch=p.pitch;
 turnV=mix(turnV,k('ArrowRight')-k('ArrowLeft'),ease(.064));
 tiltV=mix(tiltV,k('ArrowUp')-k('ArrowDown'),ease(.064));
 targetYaw+=turnV*dt*2.22;targetPitch=clamp(targetPitch+tiltV*dt*1.72,-1.553,1.553);
 const tau=Number(pref('smoothing'))*.001, blend=tau?ease(tau):1;
 p.yaw=mix(p.yaw,targetYaw,blend);p.pitch=mix(p.pitch,targetPitch,blend);
 swayX=mix(swayX,clamp((oldYaw-p.yaw)/dt,-4,4)*.003,ease(.069));
 swayY=mix(swayY,clamp((oldPitch-p.pitch)/dt,-4,4)*.002,ease(.07));
 let a=k('KeyD')-k('KeyA'),b=k('KeyW')-k('KeyS'),len=max(1,hypot(a,b));
 lineTick(dt);
 let run=(crouched?1.94:aim?2.2:k('ShiftLeft')?6.15:4.05)*(1+.12*tiers[1])/len;
 strafe=mix(strafe,a*run,ease(a?.077:.044));forward=mix(forward,b*run,ease(b?.077:.044));
 const ox=p.x,oz=p.z;
 if(slideTime>0){
  let v=dt*(3.4+8.5*slideTime/.72)*(1+tiers[3]*.16);
  move(p,sin(slideYaw)*v,cos(slideYaw)*v,.36);
  if(hypot(p.x-ox,p.z-oz)<v*.1)slideTime=0
 }else if(!riding)move(p,(cos(p.yaw)*strafe+sin(p.yaw)*forward)*dt,(cos(p.yaw)*forward-sin(p.yaw)*strafe)*dt,.36);
 speed=mix(speed,hypot(p.x-ox,p.z-oz)/dt,ease(.09));steps+=speed*dt*2;
 if(!riding&&!slideTime&&steps-lastStep>PI){lastStep=steps;tone(140,52,.11,.036);tone(2400,230,.16,.043,0,true)}
 updateFX(dt);
 p.z=min(p.z,18.59);
 for(let o of ports)o.alert-=dt;
 field();ads=mix(ads,aim?1:0,min(1,14*dt));kick*=Math.exp(-dt*13);delay-=dt;flash-=dt;hurt-=dt;hit-=dt;noteTime-=dt;
 ticker(dt);loadStep(dt);
 if(!ammo&&delay<=0)loadShell();
 if(!riding)work(dt);
 if(fire||burst)shoot();
 if(prep>0){prep=max(0,prep-dt);return}
 if(rest>0){rest-=dt;if(rest<=0)nextWave();return}
 if(pending&&((spawnTime-=dt)<=0))spawn();
 if(riding){
  // The horde follows the moving coach along the pedestrian side of the curb.
  const z=p.z;p.z=-14.7;
  for(let e of enemies){e.wind=e.windup=e.dash=0;e.attack=e.cd=1;chase(e,dt)}
  p.z=z
 }else for(let e of enemies)chase(e,dt);
 blocks=blocks.filter(b=>b.hp>0);
 if(!p.hp)show('lost');
 else if(!pending&&!enemies.length){if(wave===formations.length-1)show('win');else{burst=0;rest=45;parts+=2;noteTime=0;tone(370,710,.35,.06);loadShell()}}
}

// Use a texture rectangle per bone. The front of each character faces local +Z.
const atlas=[
 [191,120,91,133,207,370,187,335,140,269,436,72,225],
 [608,137,89,139,605,385,178,328,541,678,440,66,228],
 [1036,142,110,157,1035,390,225,362,956,1111,449,86,235]
];
function shape(e){return e.heavy?2:e.fast?1:0}
function facing(e){return (e.dash>0||e.windup>0)?Math.atan2(e.rx,e.rz):e.port?Math.atan2(e.port.nx,e.port.nz):Math.atan2(player.x-e.x,player.z-e.z)}
function impact(e,offset,y,head,d,dx,dz){
 const isDead=e.hp<=0,setting=pref('gore'),a=facing(e),sign=offset>0?1:-1;
 if(setting!=='off'){
  (e.wounds??=[]).push({x:clamp(offset,-.175,.175),y:clamp(y,.3,1.67),size:.058+Math.random()*.069});
  const px=e.x-offset*dz,pz=e.z+offset*dx;
  for(let i=0;i<(head?16:10);i++){
   const v=Math.random()*2;
   drops.push({x:px,y,z:pz,vx:dx*v+Math.random()*2.2-1.1,vy:Math.random()*2.4,vz:dz*v+Math.random()*2.2-1.1,r:.009+.022*Math.random()})
  }
  if(setting==='full'&&isDead&&(head||d<8)){
    e.lost=head?'head':y<.81?'leg':'arm';e.side=sign;
    pieces.push({x:e.x,y:head?1.68:y,z:e.z,vx:dx*2+sign,vy:1.65,vz:dz*2.1+Math.random(),t:0,type:e.lost,kind:shape(e),a});
    if(pieces.length>12)pieces.shift()
  }
 }
 if(isDead){
 e.age=0;e.a=a;e.wind=e.windup=e.dash=e.stun=0;
 bodies.push(e);if(bodies.length>9)bodies.shift();
 tone(270,42,.22,.1,0,true)
 }
}
function updateFX(dt){
 for(let i=drops.length-1;i>=0;i--){
 let b=drops[i];b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;b.vy-=10*dt;
 if(b.y<.026){if(stains.length>=150)stains.shift();stains.push({x:b.x,z:b.z,r:b.r*4,a:Math.random()*PI});drops.splice(i,1)}
 }
 for(let b of bodies)b.age+=dt;
 for(let b of pieces){
 b.t+=dt;
 if(b.y>.086){b.vy-=10*dt;b.y=max(.085,b.y+b.vy*dt);b.x+=b.vx*dt;b.z+=b.vz*dt;b.a+=dt*4}
 }
}
function drawFX(){
 for(let [x,z] of [[-6,-2],[7,8]])for(let j of [-1,1])for(let sign of [-1,1]){
 let y=.475,p=x+sign*1.52,k=z+3.3*j;
 oval(p,y,k,1.02,.31,1.02,0x111417,0,PI/2,PI/2);
 oval(p+sign*.135,y,k,.6,.095,.6,0x747775,0,PI/2,PI/2);
 oval(p+sign*.18,y,k,.24,.06,.24,iron,0,PI/2,PI/2);
 for(let a=0;a<6.2;a+=PI/4)oval(p+sign*.185,y+.2*cos(a),k+.2*sin(a),.046,.031,.046,dark,0,PI/2,PI/2)
 }
 for(let b of bodies)actor(b);
 for(let d of drops)oval(d.x,d.y,d.z,d.r,d.r*1.5,d.r,0x892021,9);
 for(let b of stains)oval(b.x,.022,b.z,b.r,.006,b.r*1.4,0x591011,9,b.a);
 for(let b of pieces){
 let t=atlas[b.kind];
 if(b.type==='head')oval(b.x,b.y+.035,b.z,.21,.268,.21,0xffffff,7,b.a,b.a,...t.slice(0,4));
 else oval(b.x,b.y,b.z,.133,.45,.15,0xfffafa,7,b.a,b.y<.1?PI/2:b.a,t[4],b.type==='leg'?875:448,68,210)
 }
}
function actor(e){
 const dead=e.age!==undefined,fall=dead?min(1,e.age/.63):0;
 const a=dead?e.a:facing(e),s=sin(a),c=cos(a),t=atlas[shape(e)];
 const phase=e.phase,walk=dead?0:e.port?.16:sin(phase),rush=e.dash>0||e.fast;
 const flex=e.windup>0?.16:e.recover>0?.12:0;
 const hop=dead?0:.038*abs(walk)-flex, scale=e.heavy?1.18:e.fast?.91:1;
 const pitch=-fall*PI*.5,cp=cos(pitch),sp=sin(pitch);
 const bash=e.port?max(0,1-e.bash*2):e.wind>0?1-e.wind/.45:0;
 const lean=(e.stun>0?-.125:rush?.118:.055)+.084*bash+.013*sin(phase);
 function part(x,y,z,w,h,d,b,u,v,tw,th,mode=7,color=0xffffff){
 x*=scale;w*=scale;
 let height=y+hop,z1=z*cp+height*sp;
 oval(e.x+x*c+z1*s,height*cp-z*sp+.185*fall,e.z+z1*c-x*s,w,h,d,color,mode,a,b+pitch,u,v,-tw,th)
 }
 if(!dead)oval(e.x,.021,e.z,.64,.011,.37,0x242728,10,a);
 part(0,1.151,lean*.54,.429,.648,.282,lean*1.8,...t.slice(4,8));
 part(0,.872,0,.365,.198,.255,.04,t[4],550,176,126);
 if(e.lost!=='head'){
 part(0,1.466,lean,.145,.176,.151,lean,t[0],199,58,74);
 part(.021*sin(phase*.5),1.612-flex*.17,lean*1.38,.222,.299,.231,lean*.74-.04,...t.slice(0,4));
 if(e.variant==='D')part(0,1.074,.18,.436,.078,.051,.08,0,0,0,0,2,0x7dffb2);
 if(e.variant==='S')part(0,1.74,lean,.268,.174,.279,.1,0,0,0,0,0,0xf7ecce);
 if(e.variant==='H')for(let j of [-1,1])part(j*.18,1.34,.166,.087,.285,.046,.14,0,0,0,0,2,0xead145);
 if(e.heavy)part(0,1.739,lean*1.38,.234,.122,.28,.02,1038,82,108,60);
 }else part(0,1.46,lean,.138,.058,.126,.02,0,0,0,0,9,0x630d13);
 for(let j of [-1,1]){
 let stride=j*walk*(rush?.55:.35);
 let lift=dead||e.port?0:max(0,-cos(phase)*j);
 let knee=.1+lift*.6+flex;
 let x=j*.111,fz=.402*sin(stride),fy=.915-.402*cos(stride);
 if(e.lost!=='leg'||e.side!==j){
 part(x,.915-.201*cos(stride),fz*.5,.178,.51,.202,-stride,t[j<0?9:8],696,85,255);
 let shin=stride-knee;
 let footY=.087-hop+lift*.135;
 let shinLen=hypot(fy-footY,.404*sin(shin))+.063;
 part(x,(fy+footY)*.5,fz+.202*sin(shin),.146,shinLen,.158,-Math.atan2(.404*sin(shin),fy-footY),t[j<0?9:8],944,75,260);
 part(x,.081-hop+lift*.135,fz+.404*sin(shin)+.05,.144,.165,.26,.05-lift*.15,t[j<0?9:8],1112,66,78)
 }
 if(e.lost==='arm'&&e.side===j)continue;
 let shoulder=1.337+.027*j*cos(phase),az=lean*.78;
 let arm=.23-j*walk*.56+bash*.9+flex*2.1,elbow=arm+.42+sin(phase*.67)*.17;
 let ey=shoulder-.307*cos(arm),ez=az+.307*sin(arm);
 let sx=t[4]-j*(e.heavy?134:100);
 part(j*.235,shoulder-.137*cos(arm),az+.137*sin(arm),.149,.404,.163,-arm,sx,341,e.heavy?75:55,185);
 part(j*.254,ey-.144*cos(elbow),ez+.144*sin(elbow),.126,.351,.127,-elbow,sx-j*32,491,e.heavy?72:52,124);
 part(j*.255,ey-.34*cos(elbow),ez+.34*sin(elbow),.086,.177,.09,-elbow*.8,sx-j*53,611,e.heavy?55:39,117);
 }
 if(e.wounds)for(let w of e.wounds){
 if(w.y>1.45&&e.lost==='head')continue;
 let z=w.y>1.45?lean*1.38+.103:w.y<.81?.083:lean*.53+.145;
 part(w.x,w.y,z,w.size,w.size*1.24,.049,.02,0,0,0,0,9,0x6d1511)
 }
}
function weapon(){drawGun(gun,reload>0?clamp(1-reload/magTime,0,1):-1,clamp(1-delay/arsenal[gun][3],0,1))}
let focal;
function render(){
 let a=player.yaw,b=player.pitch+kick,s=sin(a),c=cos(a),v=sin(b),u=cos(b);
 focal=.5*H/Math.tan(Number(pref("fov"))*PI/360)*(1-.045*sin(PI*slideTime/.72)+ads*(gun===7?1.85:gun===9?2.1:.52));
 gl.uniform3f(U[0],player.x,eyeY()+Number(pref("bob"))*.003*speed*sin(steps*2),player.z);
 gl.uniformMatrix3fv(U[1],false,[c,-s*v,s*u,0,u,v,-s,-c*v,c*u]);gl.uniform2f(U[2],2*focal/W,2*focal/H);
 gl.uniform3f(U[3],lit?1:0,max(0,flash*18),clock);
 drawRoute();drawFX();for(let e of enemies)actor(e);
 const lx=locker.x,lz=locker.z,open=spin>0?sin(PI*spin/1.35):0;
 box(lx,1+open*.42,lz+.34*open,1.54,.164,.925,iron,0,-open*1.22);
 box(lx,.891,lz,1.53,.075,.92,0x44ffcc,14);
 for(let i=-2;i<=2;i++)box(lx+i*.183,.613,lz-.429,.091,.198,.04,steel,14);
 for(let bolt of arcs){
 let f=bolt.from,t=bolt.to;
 for(let i=0;i<=24;i++){
 let k=i/24;
 oval(mix(f.x,t.x,k)+.036*sin(i*8),1.19+.17*sin(12*k+clock*42),mix(f.z,t.z,k),.11,.19,.094,0xffffff,14)
 }}

 for(let o of ports){
 if(!activePort(o))continue;
 function board(x,y,z,w,h,d,color,m=0){box(o.x+x*cos(o.a)+z*o.nx,y,o.z-x*sin(o.a)+z*o.nz,w,h,d,color,m,o.a)}
 let w=o.w;
 board(0,1.18,-.59,w,2.36,.07,0x0b1114);
 for(let sign of [-1,1]){
 board(sign*w*.5,1.24,0,.19,2.48,.26,0x414a50);
 board(sign*w*.5,1.23,.155,.1,2.32,.06,gold);
 for(let y=.18;y<2.4;y+=.37)board(sign*w*.5,y,.19,.11,.17,.02,0x21242a)
 }
 board(0,2.4,0,w+.23,.2,.32,dark);
 board(0,2.41,.18,1.24,.075,.05,o.alert>0?0xff3514:o.hp?0x74efbf:0xffac36,2);
 if(o.nx){board(0,.27,0,w,.54,.35,iron);board(0,.56,0,w,.1,.42,steel)}
 for(let j=0;j<o.hp;j++){
 let y=[1.32,.8,1.06,.55,.28][j];if(o.nx&&j>=3)y=j===3?.79:1.31;
 let offset=j>=3?.24:.08;
 board(0,y,offset,w+.23,.205,.14,j>=3?0x70888d:j%2?0xa17145:0x976239,j>=3?0:11);
 for(let sign of [-1,1])board(sign*(w/2-.16),y,offset+.085,.08,.082,.05,steel)
 }
 }
 let dynamic=upload(mobile,gl.STREAM_DRAW);actors=uploadRound();reflectScene(dynamic);
 gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);draw(fixed,staticCount);draw(mobile,dynamic);drawRound(actors);gl.clear(gl.DEPTH_BUFFER_BIT);
 weapon();draw(mobile,upload(mobile,gl.STREAM_DRAW));drawRound(uploadRound());
}
const rain=Array.from({length:720},()=>[rand(),rand(),rand()]),white='#fffaf1',yellow='#ffb353',mint='#85fada';

function ui(){
 const g=ctx;g.clearRect(0,0,W,H);
 if(state!=='play')return;
 let rich=String(pref('detail'))==='1';
 if(rich){
 let a=player.yaw,tilt=player.pitch+kick;
 for(let [xx,yy,zz,tint] of [[0,5.38,19.46,'255,151,56'],[-11,5.38,19.46,'255,151,56'],[11,5.38,19.46,'255,151,56'],[0,5.38,-19.46,'124,211,255'],[-11,5.67,-6,'255,147,56'],[11,5.67,2,'255,147,56']]){
 let dx=xx-player.x,dz=zz-player.z,dy=yy-eyeY(),z=dx*sin(a)+dz*cos(a),d=z*cos(tilt)+dy*sin(tilt);
 if(d<.5||obstruction(player.x,player.z,dx,dz,dy,eyeY())<1)continue;
 let x=W*.5+(dx*cos(a)-dz*sin(a))*focal/d,y=H*.5-(dy*cos(tilt)-z*sin(tilt))*focal/d,r=min(H*.37,3.6*focal/d);
 let light=g.createRadialGradient(x,y,0,x,y,r);for(let [stop,alpha] of [[0,.76],[.14,.34],[.47,.1],[1,0]])light.addColorStop(stop,'rgba('+tint+','+alpha+')');
 g.globalCompositeOperation='screen';g.fillStyle=light;g.fillRect(x-r,y-r,2*r,2*r);g.globalCompositeOperation='source-over';
 }}
 weatherFX(g,rich);
 if(hurt>0){let grad=g.createRadialGradient(W/2,H/2,H*.15,W/2,H/2,W*.58);grad.addColorStop(0,'transparent');grad.addColorStop(1,'rgba(204,36,12,'+min(.92,hurt*2)+')');g.fillStyle=grad;g.fillRect(0,0,W,H)}
 let fade=g.createLinearGradient(0,H-155*S,0,H);fade.addColorStop(0,'transparent');fade.addColorStop(1,'#031019bd');g.fillStyle=fade;g.fillRect(0,H-155*S,W,155*S);
 function text(str,x,y,size=15,color=white,align='left'){g.font='bold '+size*S+'px Consolas,monospace';g.fillStyle=color;g.textAlign=align;g.shadowColor='#000';g.shadowBlur=5;g.fillText(str,x,y);g.shadowBlur=0}
 function center(str,y,size,col){text(str,W/2,y,size,col,'center')}
 let x=W/2,y=H/2;
 g.strokeStyle='#ffffffdf';g.lineWidth=1.5;g.beginPath();g.arc(x,y,(10-6*ads+kick*120)*S,0,PI*2);g.stroke();
 g.fillStyle=white;g.fillRect(x-1.4,y-1.4,2.8,2.8);
 if(hit>0){g.strokeStyle=hitHead?yellow:white;for(let i of [-1,1])for(let j of [-1,1]){g.beginPath();g.moveTo(x+6*i,y+6*j);g.lineTo(x+15*i,y+15*j);g.stroke()}}
 routeUI(g,text,center);
 if(spin>0)center('DRAWING   /   '+arsenal[spin<.26?oldWeapon:Math.floor(clock*14)%10][0].toUpperCase(),H*.44,19,mint);
 for(let e of enemies){
 let a=Math.atan2(e.x-player.x,e.z-player.z)-player.yaw,d=distTo(e);
 if(d<6&&cos(a)<.65||enemies.length===1&&!pending&&cos(a)<.65){
 let xx=sin(a)*112*S,yy=-cos(a)*112*S;g.save();g.translate(x+xx,y+yy);g.rotate(a);g.fillStyle=d<2?'#fc5942':yellow;g.beginPath();g.moveTo(0,-7);g.lineTo(6,4);g.lineTo(-6,4);g.fill();g.restore()}
 }
 text(rest?'N03   /   INTERMISSION':'ROUND 0'+wave+'   /   '+roundLabel[wave],38*S,48*S,17,yellow);
 if(!rest&&!prep){
 const r=enemies.find(e=>e.windup>0||e.dash>0);
 const heavy=enemies.find(e=>e.heavy&&e.port&&e.port.hp>0);
 if(r){
 let a=Math.atan2(r.x-player.x,r.z-player.z)-player.yaw;
 let dir=cos(a)<-.68?'BEHIND':sin(a)<-.47?'LEFT':sin(a)>.47?'RIGHT':'AHEAD';
 let cue=r.windup>0?'LUNGE '+dir+'   /   SIDESTEP':'DODGE';
 g.fillStyle='#091620ea';g.fillRect(x-132*S,H*.32-21*S,264*S,35*S);
 center(cue,H*.32+1*S,16,'#82eaff');
 g.fillStyle='#7be7ff';g.fillRect(x-132*S,H*.32+12*S,264*S*(1-r.windup/.85),3*S)
 }
 if(heavy)center((heavy.variant==='H'?'RIPPER':'BREACHER')+'   /   '+heavy.port.name.toUpperCase()+'   /   '+max(.1,heavy.bash).toFixed(1)+'s',H*.19,16,'#ff9981')
 }
 if(!rest)text((pending+enemies.length)+' LEFT     '+kills+' DOWN',38*S,73*S,14);
 text('+ '+player.hp,38*S,H-54*S,30,player.hp<30?'#ff6854':white);
 g.fillStyle='#ffffff45';g.fillRect(39*S,H-35*S,160*S,5*S);g.fillStyle=mint;g.fillRect(39*S,H-35*S,player.hp/maxHP()*160*S,5*S);
 radar(g,false);
 text('BOARDS  '+ports.filter(activePort).reduce((n,o)=>n+o.hp,0)+' / '+(cap()*ports.filter(activePort).length),225*S,H-31*S,14);
 text('PARTS   '+parts,225*S,H-54*S,14,yellow);
 let near=nearestPort();
 if(near){
 center(near.name.toUpperCase()+'    '+near.hp+'/'+cap()+'    '+(near.hp===cap()?'SECURE':reload>0?'RELOADING':'HOLD '+label('KeyB')+' TO BOARD'),H*.685,16,near.hp===cap()?mint:white);
 if(working){g.fillStyle='#081419';g.fillRect(x-90*S,H*.70,180*S,6*S);g.fillStyle=mint;g.fillRect(x-90*S,H*.70,180*S*repair,6*S)}
 }

 text((''+ammo).padStart(2,'0')+' / '+reserve,W-38*S,H-52*S,32,ammo?white:yellow,'right');
 text('TICKETS  '+freeDraws,393*S,H-31*S,14,mint);
 text(reload>0?(singleLoad()?'LOADING  /  FIRE TO CANCEL':'RELOADING  '+Math.floor(100*(1-reload/magTime))+'%'):(forged?'ARC  ':'')+arsenal[gun][0].toUpperCase()+'   ['+label('KeyR')+'] LOAD',W-38*S,H-29*S,14,yellow,'right');
 if(prep>0&&!bench){
 center('BOARD THE ENTRANCES   /   '+Math.ceil(prep)+'s',55*S,19,yellow);
 center('Hold '+label('KeyB')+' nearby    /    Enter to start now',79*S,14,white);
 }else if(rest>0&&!bench){
 let top=35*S;
 g.fillStyle='#07141af2';g.fillRect(x-290*S,top,580*S,156*S);
 center('NEXT   '+roundLabel[wave+1]+'    /    '+parts+' PARTS    /    '+Math.ceil(rest)+'s',top+29*S,19,yellow);
 center('Each upgrade costs 1 part. Unspent parts carry over.',top+52*S,14,white);
 let options=['Reload time -27%','Damage +35%','+1 board per entry','Boarding speed +45%'];
 for(let j=0;j<4;j++){
 let tier=[reloadTier,damageTier,armour,tools][j];
 text('['+(j+1)+'] '+options[j]+'  '+(tier===2?'MAX':tier+'/2'),x+((j%2)*278-266)*S,top+(81+24*Math.floor(j/2))*S,14,tier===2?'#8499a0':j<2?white:mint)
 }
 center('1-4  Upgrade    /    Hold '+label('KeyB')+' near opening    /    Enter  Ready',top+137*S,13,yellow);
 }
 else if(ammo<=Math.floor(capacity()*.29)&&!reload)center(reserve?'[ '+label('KeyR')+' ]  RELOAD':'FIND THE GREEN KIT',H*.63,15,yellow);
 if(bench)benchUI(g,text,center);
 if(noteTime>0&&!upgradePulse)center(notice,H*.806,16,white);
 if(keys.Tab)radar(g,true)
}
let deadline=0;let last=performance.now(),samples=[],profile=false,stamp=0,dirty=true;
function frame(t){
 let fps=Number(pref('limit'));if(state==='play'&&fps){
 if(t+.45<deadline){requestAnimationFrame(frame);return}
 if(deadline===0||t-deadline>18)deadline=t;
 deadline+=1000/fps;
 }
 let ms=max(0,t-last);last=t;
 if(state==='play'){
 if(ms>0){samples.push(ms);if(samples.length>360)samples.shift()}
 let dt=min(.1,ms*.001);while(dt>0&&state==='play'){let step=min(dt,1/60);update(step);dt-=step}
 if(t-stamp>400){DepotAudio.intensity((rest||prep) ? .09 :min(1,.17*wave+enemies.length*.048));if(!profile)stamp=t}
 render();ui();
 if(profile&&t-stamp>500){stamp=t;let sorted=samples.slice().sort((a,b)=>a-b);$('stats').textContent=cv.width+'x'+cv.height+'   '+Math.round(1000*samples.length/samples.reduce((a,b)=>a+b,0))+' FPS   P99 '+sorted[Math.floor(sorted.length*.99)]?.toFixed(1)+' ms   '+enemies.length+' ACTIVE'}
 }else{$('stats').textContent='';if(dirty){render();dirty=false}}
 requestAnimationFrame(frame)
}
requestAnimationFrame(frame);
