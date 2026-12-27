// The barzakh scene: two seas seen from above, each with its own colour and its own waves, running up to a line where
// they meet and never mix. A fragment shader: each sea is a sum of travelling waves that mirrors a sky with a low sun
// (HDR, tone-mapped at the end), with foam along the meeting line. The intro's scroll sets how far the seas have come
// together (canvas.bzC) and how much of the line shows (canvas.bzL).
const FS = `precision highp float;
uniform vec2 uR; uniform float uT, uC, uL;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float nz(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),u.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),u.x),u.y);}
float fbm(vec2 p){float v=0.,a=.5;mat2 m=mat2(1.6,1.2,-1.2,1.6);for(int i=0;i<5;i++){v+=a*nz(p);p=m*p;a*=.5;}return v;}
float seam(float y){return .05*sin(y*1.7+uT*.21)+.024*sin(y*4.1-uT*.37)+.03*(fbm(vec2(y*1.6,uT*.04))-.5);}
// height of each sea: a sum of travelling waves with sharp crests (exp(sin - 1)) and fine ripples on top.
// a (left): ocean swell, long and slow, rolling right. b (right): silty chop, short and quick, rolling left.
float sea(vec2 p,float side,float d){
  float dir=side<0.?1.:-1.,f0=side<0.?1.7:2.5,h=0.,amp=1.,f=f0;
  vec2 q=p+vec2(0.,uT*.12*exp(-abs(d)*5.)*side);                    // near the line the water slides along it
  float warp=fbm(q*.45+vec2(uT*.02*dir,0.))*1.3;
  for(int i=0;i<9;i++){
    float an=(h1(vec2(float(i),side))-.5)*(side<0.?.9:1.);
    vec2 D=vec2(cos(an)*dir,sin(an));
    float x=dot(D,q)*f+warp*(1.-float(i)*.1)-uT*sqrt(f)*(side<0.?.9:1.25)+h1(vec2(side,float(i)))*6.28;
    h+=amp*exp(sin(x)-1.);amp*=.7;f*=1.3;
  }
  h+=.18*fbm(q*f0*3.5+vec2(uT*.35*dir,uT*.1));
  return h*.42;
}
// the sky the water reflects: deep at the top, glowing towards the horizon, thin cloud, and a low sun many times
// brighter than 1, so the glints bloom instead of clipping
vec3 sky(vec3 R,float side){
  vec3 S=normalize(vec3(.02,.13,1.));
  float hz=pow(1.-max(R.z,0.),2.2),cl=fbm(R.xy*3.+vec2(uT*.01,0.))*.5;
  vec3 zen=side<0.?vec3(.008,.075,.085):vec3(.11,.045,.012),hor=side<0.?vec3(.26,.80,.74):vec3(1.25,.66,.22);
  vec3 c=mix(zen,hor,hz)*(.75+cl*.6);
  float sd=max(dot(R,S),0.);
  c+=(side<0.?vec3(.42,.86,.78):vec3(1.,.72,.34))*(pow(sd,2400.)*40.+pow(sd,260.)*2.2+pow(sd,24.)*.22);
  return c;
}
vec3 shade(vec2 p,vec2 uv,float side,float d){
  float e=.0025,h=sea(p,side,d),gx=(sea(p+vec2(e,0),side,d)-h)/e,gy=(sea(p+vec2(0,e),side,d)-h)/e;
  vec3 n=normalize(vec3(-gx*.2,-gy*.2,1.));
  vec3 V=normalize(vec3(-uv*.32,1.));                               // a camera at a height: the sun's path gathers
  vec3 R=reflect(-V,n);
  float F=.06+.94*pow(1.-max(dot(n,V),0.),3.);F=mix(F,1.,.38);      // water as a mirror, stronger at grazing slopes
  vec3 deep=side<0.?vec3(.002,.022,.026):vec3(.045,.016,.004),body=side<0.?vec3(.012,.17,.16):vec3(.40,.17,.035);
  return mix(mix(deep,body,smoothstep(.15,.9,h)),sky(R,side),F);
}
// the window's brass frame: a cut-cornered box, stepped, riveted and gone green in places
float box(vec2 p,vec2 b,float c){vec2 q=abs(p)-b;return max(max(q.x,q.y),(q.x+q.y+c)*.7071);}
float rise(float d){return smoothstep(0.,-.012,d)*.6+smoothstep(-.026,-.034,d)*.4-smoothstep(-.092,-.1,d)*.35+smoothstep(-.108,-.114,d)*.35-smoothstep(-.126,-.138,d);}
vec4 frame(vec2 p,vec2 b,float c,float px){
  float d=box(p,b,c),e=.004;vec2 g=vec2(box(p+vec2(e,0.),b,c)-d,box(p+vec2(0.,e),b,c)-d)/e;
  float s=(rise(d+.003)-rise(d-.003))/.006*.022;vec3 n=vec3(-g*s,1.);
  vec2 a=abs(p);bool side=a.x-b.x>a.y-b.y;float L=side?p.y:p.x,E=(side?b.y:b.x)-c-.055,k=E/max(1.,floor(E/.105)),r=.017;
  vec2 q=vec2(L-k*clamp(floor(L/k+.5),-floor(E/k+.5),floor(E/k+.5)),d+.064);
  vec2 co2=a-(b-c*.5-.0453);if(length(co2)<r*1.6){q=vec2((co2.x-co2.y)*.7071,(co2.x+co2.y)*.7071);side=false;}float l=length(q);
  if(l<r){vec2 m=q.y*g+q.x*(side?vec2(0.,1.):vec2(1.,0.));if(length(co2)<r*1.6)m=co2*sign(p);n=vec3(m/r*1.5,1.);}
  n=normalize(n);float t=fbm(p*5.+3.),pa=smoothstep(.5,.68,t)*(1.-.7*min(1.,length(n.xy)*2.));
  float wm=max(0.,dot(n,normalize(vec3(-.55,.7,.6)))),co=max(0.,dot(n,normalize(vec3(.8,-.1,.5)))),gr=.5+.5*sin(p.x*2.3-p.y*3.1+t*3.);
  vec3 c0=vec3(.50,.25,.075)*(.16+.75*wm*gr+.35*wm)+vec3(1.,.72,.36)*pow(wm,14.)*1.1+vec3(.10,.42,.38)*pow(co,3.)*.45;
  c0=mix(c0*(.7+.5*fbm(p*17.)),vec3(.035,.15,.125)*(.45+wm),pa*.85);
  c0*=1.-.55*smoothstep(r+.012,r,l)*step(r,l);
  return vec4(c0,smoothstep(-.138-px,-.138+px,d));
}
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){
  vec2 uv=(gl_FragCoord.xy-.5*uR)/uR.y*2.;vec2 p=uv*4.;
  float d=uv.x-seam(uv.y),g=(1.-uC)*.42*uR.x/uR.y,aa=1.5/uR.y,op=smoothstep(0.,.04,g);
  // while the seas are still apart, each front is ragged and white with foam
  float wa=op*.035*(fbm(vec2(uv.y*5.,uT*.5))-.5),wb=op*.035*(fbm(vec2(uv.y*5.+7.,uT*.55))-.5),sf=aa+op*.01;
  float eA=d+g+wa,eB=d-g+wb,mA=1.-smoothstep(-sf,sf,eA),mB=smoothstep(-sf,sf,eB);
  // behind the seas, while they are apart: the abyss, with a little light sinking into it
  vec3 c=vec3(.002,.016,.018)+vec3(.01,.06,.055)*pow(nz(vec2((uv.x+.3)/(2.6-uv.y)*14.+uT*.05,1.)),2.)*smoothstep(-1.2,1.,uv.y);
  if(mA>0.)c=mix(c,shade(p,uv,-1.,d+g),mA);
  if(mB>0.)c=mix(c,shade(p,uv,1.,d-g),mB);
  // the line: a thin band of foam where the seas meet, broken and moving, and a fine glow
  float fo=uL*exp(-pow(abs(d)/.011,2.))*(.55+.75*fbm(vec2(uv.y*18.-uT*.9,uT*.4)))*(1.-smoothstep(0.,.15,g));
  float st=uL*(1.-smoothstep(0.,.06,abs(d)))*smoothstep(.62,.9,nz(vec2(d*120.,uv.y*9.-uT*1.4)))*.35;
  c+=vec3(1.,.95,.85)*(fo+st)*1.5+vec3(1.,.78,.4)*uL*(exp(-abs(d)*40.)*.35+exp(-abs(d)*10.)*.05);
  float ff=op*(exp(-pow(abs(eA)/.016,2.))*mA+exp(-pow(abs(eB)/.016,2.))*mB)*(.45+.6*fbm(vec2(uv.y*22.,uT*.8)));
  c+=vec3(.9,.92,.9)*ff*.75;
  vec2 B=vec2(uR.x/uR.y,1.)-.012;float in0=box(uv,B,.2)+.138;
  c*=1.-.62*exp(in0*7.);                                             // the frame's shadow on the water
  vec4 fr=frame(uv,B,.2,1.2/uR.y);c=mix(c,fr.rgb,fr.a);
  c=aces(c*1.45);c=pow(c,vec3(1./1.08));
  float a=1.-smoothstep(-1.2/uR.y,1.2/uR.y,box(uv,B,.2));             // nothing outside the frame
  gl_FragColor=vec4(c*a,a);
}`;
const VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

async function start(cv) {
  const gl = cv.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false });
  if (!gl) throw new Error('no WebGL');
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
  const pr = gl.createProgram(), fs = sh(gl.FRAGMENT_SHADER, FS); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, fs); gl.linkProgram(pr);
  // the water takes a second or two to prepare: let the browser do it on the side, with the still showing, instead of freezing the page
  const par = gl.getExtension('KHR_parallel_shader_compile');
  while (par && !gl.isContextLost() && !gl.getProgramParameter(pr, par.COMPLETION_STATUS_KHR)) await new Promise(r => setTimeout(r, 40));
  if (!cv.isConnected) return;
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getShaderInfoLog(fs) || gl.getProgramInfoLog(pr) || 'lost');
  gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = n => gl.getUniformLocation(pr, n), uR = U('uR'), uT = U('uT'), uC = U('uC'), uL = U('uL');
  cv.bzC ??= 1; cv.bzL ??= 1;
  let fine = 1, last = 0, slow = 0; // fine drops when a device can't keep up: a little less sharp, but smooth
  const size = () => { const r = Math.min(devicePixelRatio || 1, 1.5) * fine, w = Math.round(cv.clientWidth * r), h = Math.round(cv.clientHeight * r); if (w && (cv.width !== w || cv.height !== h)) { cv.width = w; cv.height = h; } gl.viewport(0, 0, cv.width, cv.height); };
  const draw = t => { size(); gl.uniform2f(uR, cv.width, cv.height); gl.uniform1f(uT, t); gl.uniform1f(uC, cv.bzC); gl.uniform1f(uL, cv.bzL); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  cv.closest('.bz-wrap')?.classList.remove('nogl'); draw(4);
  if (reduce) { new ResizeObserver(() => draw(4)).observe(cv); return; }       // one still frame, redrawn only on resize
  const sc = cv.closest('.scene'), t0 = performance.now(); let on = false, raf = 0;
  const loop = now => { raf = 0; if (!on || !cv.isConnected) return; if (!sc || sc.style.visibility !== 'hidden') {
    const dt = now - last; if (dt < 1500) { slow = Math.max(0, slow + (dt > 26 ? Math.min(6, dt / 26) : -.5)); if (slow > 24 && fine > .55) { fine *= .8; slow = 0; } }
    draw(4 + (now - t0) / 1000);
  } last = now; raf = requestAnimationFrame(loop); };
  new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on && !raf) raf = requestAnimationFrame(loop); }).observe(cv);
  cv.addEventListener('webglcontextlost', () => { on = false; cv.closest('.bz-wrap')?.classList.add('nogl'); });
}
document.querySelectorAll('canvas.barzakh').forEach(cv => {
  cv.closest('.bz-wrap')?.classList.add('nogl'); // the still, until the water is ready
  start(cv).catch(e => console.warn('barzakh:', e.message));
});
