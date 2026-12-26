// Satu untai cahaya, lima bentuk. Tiap titik tahu nomor untainya (aS) dan posisinya di sepanjang untai (aU).
export const vert = /* glsl */`
attribute float aS, aU; attribute vec3 aAcak, aBohlam;
uniform float uS, uV; uniform float uT, uG, uBuka, uTerang, uTitik, uPx;
varying vec3 vC; varying float vA;
const float PI=3.14159265;
vec3 m289(vec3 x){return x-floor(x/289.)*289.;} vec4 m289(vec4 x){return x-floor(x/289.)*289.;}
vec4 perm(vec4 x){return m289(((x*34.)+1.)*x);}
float sn(vec3 v){const vec2 C=vec2(1./6.,1./3.);vec3 i=floor(v+dot(v,C.yyy)),x0=v-i+dot(i,C.xxx);vec3 g=step(x0.yzx,x0.xyz),l=1.-g;vec3 i1=min(g,l.zxy),i2=max(g,l.zxy);vec3 x1=x0-i1+C.xxx,x2=x0-i2+C.yyy,x3=x0-.5;i=m289(i);
 vec4 p=perm(perm(perm(i.z+vec4(0.,i1.z,i2.z,1.))+i.y+vec4(0.,i1.y,i2.y,1.))+i.x+vec4(0.,i1.x,i2.x,1.));vec3 ns=.142857142857*vec3(2.,.5,1.)-vec3(0.,.5,0.)*0.;ns=vec3(.285714285714,-.928571428571,.142857142857);
 vec4 j=p-49.*floor(p*ns.z*ns.z);vec4 x_=floor(j*ns.z),y_=floor(j-7.*x_);vec4 x=x_*ns.x+ns.yyyy,y=y_*ns.x+ns.yyyy,h=1.-abs(x)-abs(y);vec4 b0=vec4(x.xy,y.xy),b1=vec4(x.zw,y.zw);vec4 s0=floor(b0)*2.+1.,s1=floor(b1)*2.+1.,sh=-step(h,vec4(0.));
 vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy,a1=b1.xzyw+s1.xzyw*sh.zzww;vec3 p0=vec3(a0.xy,h.x),p1=vec3(a0.zw,h.y),p2=vec3(a1.xy,h.z),p3=vec3(a1.zw,h.w);vec4 n=1.79284291400159-.85373472095314*vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3));p0*=n.x;p1*=n.y;p2*=n.z;p3*=n.w;
 vec4 m=max(.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.);m*=m;return 42.*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));}

// .a = terang, .b = kehangatan (0 biru bulan, 1 bara)
vec3 cincin(out float a,out float w){
  float t=2.*PI*aU+PI*.5; vec2 d=vec2(cos(t),sin(t));
  float halus=sn(vec3(d*1.3,aS*1.6+uT*.22)), kasar=sn(vec3(d*4.2,aS*5.+uT*.5)), listrik=sn(vec3(d*13.,aS*11.-uT*.9));
  float jaring=smoothstep(.80,1.,aS);                       // seperlima untai jadi jaring tipis di dalam
  float R=1.62+halus*.13+kasar*.055*(1.+aAcak.y*.3)+listrik*.022;
  R-=jaring*(.15+1.1*fract(aS*97.))*.35;
  a=mix(1.,.16,jaring)*(.55+.75*smoothstep(-.3,.7,kasar)); w=smoothstep(-.9,.9,d.y*.75+d.x*.55+halus*.3);
  return vec3(d*R,(aS-.5)*.5+kasar*.12);
}
vec3 pilin(out float a,out float w){
  // uS = posisi gulir. Pilinan naik bersama halaman (naik) dan berputar (putar).
  float naik=uS*22., putar=uS*13.-uT*.12;
  if(aS>.87){                                              // anak tangga di antara dua untai
    float q=floor(aU*16.),fr=fract(aU*16.); float y=mod(3.6-(q+.5)*.45+naik+3.6,7.2)-3.6;
    float t=(y-naik)*1.75-putar, x=clamp((fr-.09)/.82,0.,1.)*2.-1.; float lebar=.70*x;
    vec3 c=vec3(cos(t)*lebar,y,sin(t)*lebar); c+=(aAcak.x-.5)*vec3(.03,.075,.03)*(1.+uV*2.)+.018*sn(vec3(x*3.,y*2.+aS*30.,uT*.8))*vec3(1.);
    a=step(.075,fr)*step(fr,.925)*(.55+.35*sin(t)*x)*(.35+.65*abs(x)); w=.62+.30*sin((y-naik)*.9+.6)+.1; return c;
  }
  float s2=step(.5,aU), v=s2>.5?(1.-aU)*2.:aU*2.; float y=mix(3.6,-3.6,v), yj=y-naik;
  float t=yj*1.75+s2*PI-putar; vec3 c=vec3(cos(t)*.70,y,sin(t)*.70);
  float g=yj*15.+aS*2.*PI*3.; float r=(.05+.12*aAcak.x*aAcak.x)*(1.+uV*1.1);   // gulungan kedua, mengembang saat digulir cepat
  c+=vec3(cos(t)*cos(g),sin(g)*.7,sin(t)*cos(g))*r*(1.+.4*sn(vec3(yj,aS*4.,uT*.3)));
  a=(.58+.42*sin(t))*(1.+uV*.5); w=.74+.26*sin(yj*.9+.6); return c;
}
vec3 bohlam(out float a,out float w){
  float fil=step(.825,aS); vec3 p=aBohlam; float n=sn(p*2.2+vec3(0.,uT*.3,0.));
  if(fil<.5) p+=normalize(p+vec3(0.,.001,0.))*n*.012;
  a=mix((.04+.12*smoothstep(.1,.9,n))*smoothstep(.76,.70,aU),.12*uTerang,fil); w=mix(.35+.5*smoothstep(-.6,.6,p.x),.95,fil);
  return p*1.02+vec3(1.15,.55,0.);
}
vec3 ufuk(out float a,out float w){
  float x=(aU-.5)*11.; float d=pow(aS,1.7);
  float puncak=-.16*x*x*.22+.16*x+.35*sn(vec3(x*.22,1.3,uT*.05))+.07*sn(vec3(x*1.1,aS*2.5,uT*.18))*(1.+d*3.)+.02*sn(vec3(x*5.,aS*9.,uT*.5));
  vec3 p=vec3(x,-.85+puncak-d*2.6,-.6+d*2.6);
  a=mix(2.6,.42,smoothstep(0.,.30,aS))*(.45+.75*smoothstep(-.4,.6,sn(vec3(x*1.4,aS*6.,uT*.2)))); w=smoothstep(-.6,2.1,x+.3*sn(vec3(x,aS*3.,0.)));
  return p;
}
vec3 sumur(out float a,out float w){
  float r=.66+4.6*pow(aS,1.35); float t=2.*PI*aU+PI*.5+1.1/r+uT*.10/r+uS*7./r;
  float n=sn(vec3(cos(t)*2.,sin(t)*2.,r*1.4-uT*.3)); r+=n*.05*(r-.62);
  vec3 p=vec3(cos(t)*r,sin(t)*r,-1.3/r+n*.18);
  float celah=smoothstep(.10,.55,abs(atan(cos(t),sin(t))));      // celah gelap di atas
  a=celah*(1.05+2.0*exp(-(r-.62)*1.8))*(.45+.9*smoothstep(-.5,.7,n)); w=smoothstep(-1.4,1.4,p.x+n*.5);
  return p;
}
vec3 bentuk(float i,out float a,out float w){
  if(i<.5)return cincin(a,w); if(i<1.5)return pilin(a,w); if(i<2.5)return bohlam(a,w); if(i<3.5)return ufuk(a,w); return sumur(a,w);
}
vec3 suhu(float w){ // 6500 K ke 2700 K, lewat putih, tidak lewat ungu
  vec3 bulan=vec3(.05,.24,1.),putih=vec3(.80,.78,.72),bara=vec3(1.,.27,.035);
  return w<.5?mix(bulan,putih,smoothstep(.12,.5,w)):mix(putih,bara,smoothstep(.5,.86,w));
}
void main(){
  float i=min(floor(uG),3.),f=uG-i,a0,w0,a1,w1;
  float k=clamp(f*1.5-.5*(.7*aS+.3*abs(aU*2.-1.)),0.,1.); k=k*k*(3.-2.*k);
  vec3 A=bentuk(i,a0,w0),B=bentuk(i+1.,a1,w1);
  vec3 p=mix(A,B,k); float g=k*(1.-k)*4.;
  p+=g*.28*vec3(sn(vec3(p.yz*.7,aS*2.+uT*.2)),sn(vec3(p.zx*.7,aS*2.+7.)),sn(vec3(p.xy*.7,aS*2.+13.)));
  float a=mix(a0,a1,k),w=mix(w0,w1,k);
  float buka=smoothstep(0.,.25,uBuka*1.25-abs(aU*2.-1.)*1.);           // cincin menyala dari bawah ke atas
  a*=mix(1.,buka,step(uG,.999));
  p+=vec3(0.,0.,1.)*0.;
  vec4 mv=modelViewMatrix*vec4(p,1.);
  if(uTitik>.5){ p=p; float acak=pow(aAcak.z,6.); mv.xyz+=(aAcak-.5)*.05; gl_PointSize=uPx*(1.1+acak*3.2)*(5./max(.8,-mv.z)); a*=(.30+acak*1.2)*(1.+1.6*smoothstep(3.2,4.,uG)); a*=.7+.5*sin(uT*(1.+aAcak.x*3.)+aAcak.y*40.); }
  gl_Position=projectionMatrix*mv; vC=suhu(w); vA=a*smoothstep(.2,1.2,-mv.z);
}`;
export const frag = /* glsl */`
varying vec3 vC; varying float vA; uniform float uTitik,uKuat;
void main(){ float a=vA*uKuat; if(uTitik>.5){float d=length(gl_PointCoord-.5); a*=smoothstep(.5,.05,d);} gl_FragColor=vec4(vC*a,1.); }`;
