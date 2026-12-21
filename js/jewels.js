"use strict";
// A single offscreen WebGL studio serves the race and all auction tiebreaks.
// The physical face numbers are permanent. Each outcome has its own rest pose.
const jewels=(()=>{
 const add=(a,b)=>a.map((x,i)=>x+b[i]), mul=(a,k)=>a.map(x=>x*k), sub=(a,b)=>add(a,mul(b,-1));
 const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),unit=a=>mul(a,1/Math.hypot(...a));
 const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x];
 const mean=p=>mul(p.reduce(add),1/p.length);
 const blend=(a,b,t)=>add(mul(a,1-t),mul(b,t));
 const ease=t=>(t=clamp(t,0,1),t*t*(3-2*t));
 function body(n){
  let pts,faces;
  const ring=(z,sign=1)=>seq(3).map(i=>[sign*sin(i*TAU/3)*Math.sqrt(1-z*z),sign*cos(i*TAU/3)*Math.sqrt(1-z*z),z]);
  if(n===4){
   pts=[...ring(1/3),[0,0,-1]];
   faces=[[0,1,2],[0,1,3],[0,2,3],[1,2,3]]
  }else if(n===8){
   pts=[...ring(1/Math.sqrt(3)),...ring(-1/Math.sqrt(3),-1)];
   faces=[[0,1,2],[0,1,5],[1,2,3],[2,0,4]];
   // Pair opposite octahedral faces so that the sum is nine.
   for(let i=0;i<4;i++)faces[7-i]=faces[i].map(v=>(v+3)%6)
  }else{
   pts=seq(8).map(i=>[(i&1)?.62:-.62,(i&2)?.62:-.62,i<4?.62:-.62]);
   faces=[[0,1,3,2],[0,4,5,1],[1,5,7,3],[2,6,4,0],[7,6,2,3],[5,4,6,7]]
  }
  const verts=[],edges=new Map(),axes=[];
  const rad=n===4?.047:n===8?.055:.08;
  const emit=(i,N,u=-1,v=-1,id=-1)=>verts.push(...add(mul(pts[i],1-rad),mul(N,rad)),...N,u,v,id);
  faces.forEach((a,id)=>{
   const P=a.map(i=>pts[i]),C=mean(P),N=unit(C);
   const up=unit(sub(P.length===3?P[0]:mean([P[0],P[1]]),C)),right=cross(up,N);
   axes.push([right,up,N]);
   const size=Math.hypot(...sub(P[0],C))*(P.length===4?Math.SQRT1_2:1);
   const front=i=>{
    const p=sub(pts[i],C);
    emit(i,N,.5+.5*dot(p,right)/size,.5-.5*dot(p,up)/size,id)
   };
   for(let j=1;j<a.length-1;j++){front(a[0]);front(a[j]);front(a[j+1])}
   a.forEach((i,j)=>{
    const k=a[(j+1)%a.length],key=Math.min(i,k)*10+Math.max(i,k);
    if(!edges.has(key))edges.set(key,{i,k,ns:[]});
    edges.get(key).ns.push(N)
   })
  });
  // Rolled gold edge profiles and rounded corner caps share their last vertices.
  for(const {i,k,ns:[a,b]} of edges.values()){
   for(let j=0;j<9;j++){
    let A=unit(blend(a,b,j/9)),B=unit(blend(a,b,(j+1)/9));
    emit(i,A);emit(k,A);emit(k,B);emit(i,A);emit(k,B);emit(i,B);
    for(const v of [i,k]){emit(v,A);emit(v,B);emit(v,unit(pts[v]))}
   }
  }
  return {verts:new Float32Array(verts),axes}
 }
 function atlas(n){
  const cv=document.createElement('canvas'),s=384;
  cv.width=s*4;cv.height=s*2;
  const c=cv.getContext('2d'),cube=n===6,pts=cube?[[0,0],[1,0],[1,1],[0,1]]:[[.5,0],[.933013,.75],[.066987,.75]];
  for(let i=0;i<n;i++){
   c.save();c.translate(i%4*s,Math.floor(i/4)*s);c.scale(s,s);c.fillStyle='black';c.fillRect(0,0,1,1);
   const inset=t=>pts.map(([x,y])=>[.5+(x-.5)*t,.5+(y-.5)*t]);
   c.lineJoin='round';
   path(c,inset(cube?.94:.906),null,'#f00',cube?.017:.014);
   path(c,inset(cube?.86:.814),null,'#bc0000',.005);
   for(const [x,y] of inset(cube?.78:.685)){
    c.save();c.translate(x,y);c.rotate(Math.atan2(y-.5,x-.5));sparkle(c,0,0,cube?.05:.058,'#ff0000');
    circle(c,0,0,.012,'#fff');c.restore()
   }
   if(!cube)for(const x of [.304,.696])circle(c,x,.571,.008,'#f00');
   c.textAlign='center';c.textBaseline='alphabetic';
   // Use a scaled font to avoid minimum CSS text sizes in embedded browsers.
   c.save();c.scale(1/s,1/s);c.font='bold '+Math.round((cube?.72:.46)*s)+'px Georgia,serif';
   const digit=String(i+1),metrics=c.measureText(digit),base=s*(cube?.5:.496)+(metrics.actualBoundingBoxAscent-metrics.actualBoundingBoxDescent)*.5;
   c.fillStyle='#000';c.fillText(digit,s*.50,base+3);
   c.lineWidth=3;c.strokeStyle='#ff1000';c.strokeText(digit,s*.50,base);c.fillStyle='#fff';c.fillText(digit,s*.50,base);c.restore();
   if(i===5&&n===8){c.fillStyle='#f00';c.fillRect(.455,.674,.09,.009)}
   c.restore()
  }
  return cv
 }
 const vertex=[
  'attribute vec3 p,N,tex; uniform mat3 pose; uniform float zoom;',
  'varying vec3 n,v,uv;',
  'void main(){vec3 q=pose*p;n=pose*N;v=vec3(0.,0.,5.)-q;uv=tex;',
  'gl_Position=vec4(q.xy*zoom,-.65*q.z,1.-q.z*.20);}'
 ].join('\n');
 const fragment=[
  'precision highp float; varying vec3 n,v,uv; uniform vec3 jewel; uniform sampler2D ink;',
  'void main(){vec3 N=normalize(n),V=normalize(v),R=reflect(-V,N);',
  'vec2 st=(vec2(mod(uv.z,4.),floor(uv.z/4.))+clamp(uv.xy,.006,.994))/vec2(4.,2.);',
  'vec3 mark=texture2D(ink,st).rgb; if(uv.z<-.5)mark=vec3(1.,0.,0.);',
  'float L=max(0.,dot(N,normalize(vec3(-.48,.81,.72))));',
  'float edge=pow(1.-max(dot(N,V),0.),3.);',
  'float strip=exp(-32.*pow(abs(R.x-.35*R.y+.37),2.))+.75*exp(-69.*pow(abs(R.x+.5*R.y-.65),2.));',
  'float glint=pow(max(0.,dot(R,normalize(vec3(-.54,.49,.88)))),14.);',
  'float d=length(uv.xy-.5);float wash=smoothstep(.15,.58,d);',
  'vec3 enamel=jewel*(.52+.6*L+.11*N.y+.26*(.5-uv.y))*(1.-.61*wash);',
  'enamel+=vec3(.44,.88,1.)*(strip*.13+glint*.24+edge*.28+wash*.10);',
  'float shine=.29+.32*L+.38*strip+.3*glint+.22*smoothstep(-.4,.12,R.y)+.09*sin(11.*R.y);',
  'vec3 gold=mix(vec3(.29,.095,.026),vec3(1.,.70,.23),smoothstep(.12,.78,shine));',
  'gold=mix(gold,vec3(1.,.995,.86),smoothstep(.73,1.17,shine));',
  'vec3 filigree=mix(gold,vec3(1.,.84,.47),step(-.5,uv.z)*.58);',
  'vec3 base=mix(enamel,filigree,mark.r);base=mix(base,vec3(1.,.985,.874),mark.g);',
  'gl_FragColor=vec4(base,1.);}'
 ].join('\n');
 let rig;
 function init(){
  const screen=document.createElement('canvas');screen.width=screen.height=480;
  const gl=screen.getContext('webgl',{alpha:true,antialias:true,preserveDrawingBuffer:true,depth:true});
  if(!gl)return null;
  const pg=gl.createProgram();
  for(const [type,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
   const shader=gl.createShader(type);gl.shaderSource(shader,src);gl.compileShader(shader);
   if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
   gl.attachShader(pg,shader)
  }
  gl.linkProgram(pg);if(!gl.getProgramParameter(pg,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(pg));
  gl.useProgram(pg);gl.enable(gl.DEPTH_TEST);
  const attrs=['p','N','tex'].map(k=>gl.getAttribLocation(pg,k)),uniform=k=>gl.getUniformLocation(pg,k);
  const pose=uniform('pose'),zoom=uniform('zoom'),gem=uniform('jewel'),pool={};
  screen.addEventListener('webglcontextlost',e=>{e.preventDefault();rig=null});
  screen.addEventListener('webglcontextrestored',()=>{rig=undefined;if(!rolling)drawDice(1)});
  return function render(n,number,t,index){
   const count=n||6;
   if(!pool[count]){
    const mesh=body(count);mesh.buffer=gl.createBuffer();mesh.ink=gl.createTexture();
    gl.bindBuffer(gl.ARRAY_BUFFER,mesh.buffer);gl.bufferData(gl.ARRAY_BUFFER,mesh.verts,gl.STATIC_DRAW);
    gl.bindTexture(gl.TEXTURE_2D,mesh.ink);
    for(const mode of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,mode,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,atlas(count));
    pool[count]=mesh
   }
   const m=pool[count],A=m.axes[number-1]||m.axes[0],sign=index%2?-1:1;
   const rest=count===4?.685:count===8?.28:.40;
   const spin=(1-t)**2.08,rock=t<.6?0:sin((t-.6)*Math.PI*9.5)*(1-t)*.33;
   const matrix=seq(3).flatMap(i=>turnPt(A.map(r=>r[i]),sign*(rest+spin*TAU*(1.6+number*.086)+rock), (count===4?.165:.27)+spin*TAU*(1.9+index*.18),sign*((count===4?-.12:.035)-spin*TAU*.74-rock)));
   gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
   gl.uniformMatrix3fv(pose,false,matrix);
   gl.uniform1f(zoom,.888+(count===6?.085:count===8?.075:.06)*ease((t-.62)/.38));
   gl.uniform3fv(gem,n===0?[.79,.345,.052]:n===6?[.105,.37,.86]:n===8?[.51,.225,.86]:index%2?[.13,.415,.82]:[.038,.635,.585]);
   gl.bindBuffer(gl.ARRAY_BUFFER,m.buffer);gl.bindTexture(gl.TEXTURE_2D,m.ink);
   attrs.forEach((a,i)=>{gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,3,gl.FLOAT,false,36,i*12)});
   gl.drawArrays(gl.TRIANGLES,0,m.verts.length/9);return screen
  }
 }
 function paint(cv,n,number,t,index){
  if(rig===undefined)try{rig=init()}catch(err){console.warn('주사위 입체 효과를 불러오지 못했습니다.',err);rig=null}
  if(!rig)return die(cv,n,number,t);
  const size=cv.closest('.castLayer')?480:Math.round(Math.min(360,Math.max(140,cv.offsetWidth*2.2)));
  if(cv.width!==size||cv.height!==size)cv.width=cv.height=size;
  const c=cv.getContext('2d'),frame=rig(n,number,t,index);
  c.clearRect(0,0,size,size);
  c.save();c.scale(size,size);
  const up=Math.abs(sin(3*Math.PI*t))*(1-t)*.135;
  c.save();c.translate(.5,.891);c.scale(.425-up,.088);
  const s=c.createRadialGradient(0,0,0,0,0,1);s.addColorStop(0,'#030412ad');s.addColorStop(1,'#03041200');circle(c,0,0,1,s);c.restore();
  const sizeFactor=.89+.104*ease((t-.63)/.37);
  c.translate(.5,.488-up+(n===4?.035:0));c.scale(sizeFactor,sizeFactor);
  c.drawImage(frame,-.5,-.5,1,1);c.restore()
 }
 return {paint,ease}
})();

