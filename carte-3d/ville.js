/* Ville 3D en flux : charge et construit les quartiers autour d'un point. */
import * as THREE from "three";
import { U, ZT, ND, lngX, latY, xLng, yLat, metres, nomRue } from "./tuiles.js";
/* Brume avant la conversion des couleurs : elle se fond ainsi exactement dans l'horizon */
THREE.ShaderChunk.tonemapping_fragment = THREE.ShaderChunk.fog_fragment + "\n" + THREE.ShaderChunk.tonemapping_fragment; THREE.ShaderChunk.fog_fragment = "";
const Q = 4, NC = (ND - 1) / Q; // quartiers par tuile, cellules de relief par quartier
const couleur = (c) => new THREE.Color(c), hasard = (n) => { const s = Math.sin(n * 127.1 + 3.7) * 43758.5453; return s - Math.floor(s); };
export const STYLES = {
  provence: { murs: ["#e8c890", "#dcae74", "#efdcb8", "#e2b48a", "#f0e4cc", "#d99c70", "#e9cfa6", "#dcc7a4"], toits: ["#b5694a", "#a85f45", "#c07a58", "#b87150"], volets: 1, balcons: .3, matiere: 0 },
  haussmann: { murs: ["#e6dcc6", "#ded2b9", "#eae2d0", "#d8ccb4", "#e3d8c0"], toits: ["#7d8790", "#6f7982", "#8a929a"], volets: .15, balcons: .85, matiere: 1 },
  pierre: { murs: ["#e2d2ae", "#d9c69e", "#e8dcbf", "#d2bd95", "#e4d7b9"], toits: ["#b0745a", "#a56a50", "#8d8f92"], volets: .45, balcons: .5, matiere: 1 },
  brique: { murs: ["#a8654c", "#96573f", "#b98566", "#c9b79c", "#8c5a48", "#b5a48c", "#d2c6b2"], toits: ["#6d6a68", "#7d7873", "#5d5a5a"], volets: 0, balcons: .15, matiere: 2 },
  moderne: { murs: ["#d9d6cf", "#c4c3bf", "#e6e2d8", "#b3b3b1", "#cdc4b4", "#a9adb0"], toits: ["#a3a19b", "#8f8f8c", "#b5b2aa"], volets: 0, balcons: .4, matiere: 3 },
};

/* Textures communes */
function bruit() { const n = 256, d = new Uint8Array(n * n * 4), g = [4, 8, 16, 32, 64, 128].map((f) => ({ f, v: Array.from({ length: f * f * 2 }, Math.random) }));
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) for (let c = 0; c < 2; c++) { let s = 0, a = 0; for (const { f, v } of g) { const u = x / n * f, w = y / n * f, i = u | 0, j = w | 0, p = u - i, q = w - j, h = (i, j) => v[((j % f) * f + i % f) * 2 + c], sp = p * p * (3 - 2 * p), sq = q * q * (3 - 2 * q); s += ((h(i, j) * (1 - sp) + h(i + 1, j) * sp) * (1 - sq) + (h(i, j + 1) * (1 - sp) + h(i + 1, j + 1) * sp) * sq) * .7; a += .7; } d[(y * n + x) * 4 + c] = s / a * 255; }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t; }
const VIDE = new THREE.DataTexture(new Uint8Array([0]), 1, 1, THREE.RedFormat); VIDE.needsUpdate = true;
export const commun = { proche: { value: 0 }, bruit: { value: bruit() }, fin: { value: VIDE }, finPos: { value: new THREE.Vector3(1e6, 1e6, 1) }, moy: { value: VIDE }, moyPos: { value: new THREE.Vector3(1e6, 1e6, 1) }, temps: { value: 0 }, nuit: { value: 0 }, soleilDir: { value: new THREE.Vector3(0, 1, 0) }, cielH: { value: couleur("#a9cbe8") }, cielB: { value: couleur("#dfeaf2") }, volets: { value: 1 }, balcons: { value: .3 }, matiere: { value: 0 }, enseignes: { value: VIDE } };

const VS = (s, plus, corps) => plus + "varying vec3 vMonde;\n" + s.replace("#include <begin_vertex>", "#include <begin_vertex>\nvMonde=(modelMatrix*vec4(position,1.)).xyz;" + corps);
function matSol(u) {
  const m = new THREE.MeshLambertMaterial(); m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, commun, u);
    s.vertexShader = VS(s.vertexShader, "attribute vec2 place;varying vec2 vPl;\n", "vPl=place;");
    s.fragmentShader = "uniform sampler2D carte,eau,fin,moy,bruit;uniform vec3 finPos,moyPos,soleilDir,cielH,cielB;uniform vec4 cadre;uniform float temps,nuit;varying vec2 vPl;varying vec3 vMonde;\n" + s.fragmentShader
      .replace("#include <map_fragment>", `vec3 sol=texture2D(carte,vPl*cadre.z+cadre.xy).rgb;
        float dist=distance(cameraPosition,vMonde);
        vec4 f=vec4(0.);vec2 fu=(vMonde.xz-finPos.xy)/finPos.z;vec2 fb=abs(fu-.5);
        vec2 gx=dFdx(vMonde.xz),gy=dFdy(vMonde.xz);
        vec2 mu=(vMonde.xz-moyPos.xy)/moyPos.z,mb=abs(mu-.5);float mf=max(mb.x,mb.y),ff=max(fb.x,fb.y);
        if(mf<.5){f=textureGrad(moy,mu,gx/moyPos.z,gy/moyPos.z);f.a*=1.-smoothstep(.42,.5,mf);}
        if(ff<.5)f=mix(f,textureGrad(fin,fu,gx/finPos.z,gy/finPos.z),1.-smoothstep(.4,.49,ff));
        float g1=texture2D(bruit,vMonde.xz*.9).r-.5,g2=texture2D(bruit,vMonde.xz*.07).g-.5,g3=texture2D(bruit,vMonde.xz*4.3).r-.5;
        float pres=1.-smoothstep(25.,140.,dist);
        float net=1.-smoothstep(12.,60.,dist),vert=smoothstep(.0,.03,sol.g-max(sol.r,sol.b));
        vec3 doux=textureLod(carte,vPl*cadre.z+cadre.xy,log2(float(textureSize(carte,0).x)*cadre.z)-4.6).rgb;float gd=dot(doux,vec3(.3,.5,.2));vert=max(vert,smoothstep(.0,.03,doux.g-max(doux.r,doux.b)));
        doux=mix(doux*1.15,vec3(.47,.445,.4)*mix(.8,1.2,clamp(gd*2.,0.,1.)),(1.-vert)*.7);net=1.-smoothstep(18.,75.,dist);sol=mix(sol,doux,net*.95);
        vec2 dl=vMonde.xz/vec2(.9,.6);dl.x+=.5*mod(floor(dl.y),2.);vec2 dj=abs(fract(dl)-.5),dw=fwidth(dl)+.012;float joint=max(smoothstep(.5-dw.x*1.5,.5,dj.x),smoothstep(.5-dw.y*1.5,.5,dj.y));
        float dalle=fract(sin(dot(floor(dl),vec2(12.9,78.2)))*43758.5)-.5;
        sol*=1.+net*(1.-vert)*(dalle*.09-joint*.26*(1.-smoothstep(14.,40.,dist)));
        sol*=1.+pres*(g1*(.3+vert*.4)+g2*.2+g3*(.18+vert*.5));
        float bit=(1.-smoothstep(.16,.3,dot(f.rgb,vec3(.33))))*f.a;f.rgb*=1.+pres*(g1*.16+g2*.14+g3*.3);
        if(bit>.02&&dist<90.){vec2 q=vMonde.xz;float nb=1.-smoothstep(25.,90.,dist),fw=length(gx)+length(gy);float fis=abs(texture2D(bruit,q*.11).r-.5)+.5*abs(texture2D(bruit,q*.47).g-.5);f.rgb*=1.-.42*bit*nb*(1.-smoothstep(.004,.016+fw*.12,fis))*smoothstep(.45,.62,texture2D(bruit,q*.021).r);
          vec2 cq=floor(q/vec2(9.,6.)),lq=fract(q/vec2(9.,6.))-.5;float hr=fract(sin(dot(cq,vec2(41.3,289.1)))*4375.5);vec2 tr=vec2(.13+.2*fract(hr*7.),.12+.2*fract(hr*13.)),ed=tr-abs(lq);float rep=step(.72,hr)*smoothstep(0.,.004+fw*.15,min(ed.x,ed.y));f.rgb*=1.+bit*nb*rep*(fract(hr*31.)-.65)*.4;
          vec2 cp=floor(q/19.),lp=(fract(q/19.)-.5)*19.;float hp=fract(sin(dot(cp,vec2(12.7,78.9)))*9821.3);float dp=length(lp-vec2(fract(hp*5.)-.5,fract(hp*11.)-.5)*9.);float pl=step(.35,hp)*(1.-smoothstep(.33,.33+fw+.01,dp));vec2 tp=lp*9.;f.rgb=mix(f.rgb,vec3(.055,.055,.058)*(1.+.6*step(.5,fract(tp.x))*step(.5,fract(tp.y))-.5*smoothstep(.27,.29,dp)*(1.-smoothstep(.29,.31,dp))),pl*bit*nb);}
        sol=mix(sol,f.rgb,f.a);
        float e=smoothstep(.35,.65,texture2D(eau,vPl).r)*(1.-f.a);
        diffuseColor.rgb=mix(sol,mix(sol,vec3(.012,.07,.105),.62)*.7,e);`)
      .replace("#include <emissivemap_fragment>", `if(e>.01){vec2 o=texture2D(bruit,vMonde.xz*.035+temps*vec2(.006,.004)).rg+texture2D(bruit,vMonde.xz*.13-temps*vec2(.011,.017)).rg-1.;
        vec3 n=normalize(vec3(o.x*.5,1.,o.y*.5)),v=normalize(vMonde-cameraPosition),r=reflect(v,n);r.y=abs(r.y);
        float F=.03+.7*pow(1.-max(0.,-dot(v,n)),4.);
        totalEmissiveRadiance+=e*(mix(cielB,cielH,sqrt(r.y))*F+vec3(1.,.9,.7)*pow(max(0.,dot(r,soleilDir)),260.)*(1.-nuit)*1.6);}
        totalEmissiveRadiance+=vec3(1.,.72,.4)*nuit*f.a*.05;`); };
  return m;
}
function matMur() {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, shadowSide: THREE.DoubleSide }); m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, commun);
    s.vertexShader = VS(s.vertexShader, "attribute vec4 mur;attribute vec2 bat;varying vec4 vMur;flat varying vec2 vBat;\n", "vMur=mur;vBat=bat;");
    s.fragmentShader = `uniform float nuit,volets,balcons,matiere;uniform sampler2D enseignes;float hau=0.;uniform vec3 cielH,cielB,soleilDir;uniform sampler2D bruit;varying vec4 vMur;flat varying vec2 vBat;varying vec3 vMonde;
      float al(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
      float bo(vec2 p,vec2 c,vec2 h,vec2 a){vec2 d=abs(p-c)-h;vec2 s=1.-smoothstep(-a*.5,a*.5,d);return s.x*s.y;}
      // piece imaginaire derriere la vitre : p dans l'ouverture (0..t), v vers l'interieur
      float el2(vec2 p,float r,float a){return 1.-smoothstep(r-a*.5,r+a*.5,length(p));}
      vec3 piece(vec2 p,vec2 t,vec3 v,float r,float prof){vec3 i=1./max(abs(v),vec3(1e-4));float dx=(v.x>0.?t.x-p.x:p.x)*i.x,dy=(v.y>0.?t.y-p.y:p.y)*i.y,dz=prof*i.z,d=min(min(dx,dy),dz);vec3 h=vec3(p,0.)+v*d,m=mix(vec3(.5,.44,.36),r<.5?vec3(.34,.38,.4):vec3(.52,.36,.27),fract(r*7.3));
        vec3 c=d==dz?m*(1.-.35*bo(h.xy,vec2(t.x*fract(r*3.7),t.y*.5),vec2(.35,.3),vec2(.02))):d==dy?(v.y>0.?vec3(.62,.6,.56):vec3(.26,.18,.12)):m*.72;return c*(.75*exp(-h.z*.55)+.13);}\n` + s.fragmentShader
      .replace("#include <color_fragment>", `#include <color_fragment>
        float S=vMur.x,Y=vMur.y,L=vMur.z,H=vMur.w,g=vBat.x,genre=vBat.y;vec2 P=vec2(S,Y);vec2 A=fwidth(P)+.004;float net=1.-smoothstep(.5,1.7,max(A.x,A.y));
        vec3 mu=diffuseColor.rgb,lum=vec3(0.);float gr=texture2D(bruit,vec2(S,Y)*.11).r-.5,gf=texture2D(bruit,vec2(S,Y)*1.7).g-.5;
        mu*=1.+gr*.16+gf*.1*net;float pre=0.;
        if(genre<1.8&&L>.5){float bri=matiere>1.5?smoothstep(1.7,2.3,mu.r/max(mu.g,.01)):0.;vec2 bp=vec2(S/.225,Y/.075);bp.x+=.5*mod(floor(bp.y),2.);vec2 bf=abs(fract(bp)-.5),bw=fwidth(bp);float nb=1.-smoothstep(.12,.42,max(bw.x,bw.y)),jb=max(smoothstep(.45-bw.x,.45,bf.x),smoothstep(.4-bw.y,.4,bf.y));
          mu*=mix(1.,.86+.3*al(floor(bp)),bri*nb);mu=mix(mu,vec3(.47,.43,.38),bri*jb*.75*nb);mu=mix(mu,mu*.93+vec3(.012),bri*(1.-nb)*.8);hau-=.0025*bri*jb*nb;
          if(matiere>.5&&matiere<1.5&&H>6.){vec2 pp=vec2(S/.95,Y/.42);pp.x+=.5*mod(floor(pp.y),2.);vec2 pf=abs(fract(pp)-.5),pw=fwidth(pp);float np=1.-smoothstep(.2,.7,max(pw.x,pw.y)),jp=max(smoothstep(.49-pw.x,.494,pf.x),smoothstep(.478-pw.y,.488,pf.y));mu*=mix(1.,.95+.1*al(floor(pp)+g),np);mu*=1.-.17*jp*np;hau-=.0025*jp*np;}
          if(matiere<.5){float ta=texture2D(bruit,vec2(S*.07+g*3.,Y*.05)).g;mu*=1.+(ta-.5)*.34;float ec=smoothstep(.62,.68,texture2D(bruit,vec2(S*.16+g*7.,Y*.13)).r)*smoothstep(1.3,.2,Y);mu=mix(mu,vec3(.5,.42,.33)*(1.+gf*.4),ec*.45*net);hau-=.005*ec;hau+=gf*.002;}}
        
        bool tour=genre>.5&&genre<1.5||H>38.;
        vec3 px=dFdx(vMonde),py=dFdy(vMonde),NW=normalize(cross(px,py));vec3 vue=normalize(cameraPosition-vMonde);if(dot(NW,vue)<0.)NW=-NW;vec3 TW=normalize(vec3(NW.z,0.,-NW.x)+1e-5);TW*=dot(px,TW)*dFdx(S)+dot(py,TW)*dFdy(S)<0.?-1.:1.;
        vec3 rr=reflect(-vue,NW);rr.xz+=(al(vec2(floor(S*.62),floor(Y*.31)+g*50.))-.5)*.16;vec2 rq=rr.xz/(abs(rr.y)+.25)*.16;float nu=smoothstep(.5,.7,texture2D(bruit,rq).r*.7+texture2D(bruit,rq*3.1).g*.3);vec3 refl=mix(mix(cielB,cielH,smoothstep(0.,.7,rr.y)),vec3(1.),nu*.6);refl=mix(vec3(.2,.19,.175),refl,smoothstep(-.02,.2,rr.y+.12*texture2D(bruit,rr.xz*1.7).r-.03))*(1.-nuit*.85);
        vec3 vw=vec3(dot(vue,TW),vue.y,max(.12,dot(vue,NW))),sw=vec3(dot(soleilDir,TW),soleilDir.y,dot(soleilDir,NW));bool auSol=sw.z>.03&&nuit<.6;vec2 ds=sw.xy/max(sw.z,.12);float relief=net*(1.-smoothstep(45.,90.,distance(cameraPosition,vMonde)));
        mu*=1.-.16*net*smoothstep(.45,.75,texture2D(bruit,vec2(S*.35,Y*.025)).r)*smoothstep(H*.2,H,Y);mu*=mix(.68,1.,smoothstep(-.1,1.3,Y+gr*.6));float moy=.0;
        if(L>1.5&&genre<1.8){
          float rdc=H>6.5?3.7:0.;
          if(tour){ // immeuble moderne : murs rideaux
            float nF=max(1.,floor(L/1.6)),nE=max(1.,floor(H/3.5));vec2 c=vec2(S/L*nF,Y/H*nE),q=fract(c),t=vec2(L/nF,H/nE);
            float v=bo(q*t,t*.5,t*.5-vec2(g>.45?.07:.42,g>.45?.09:.75),A);
            float tg=fract(g*7.7);vec3 te=tg<.3?vec3(.05,.085,.12):tg<.5?vec3(.05,.1,.095):tg<.75?vec3(.075,.08,.085):vec3(.11,.085,.06);vec3 vi=mix(te,refl*mix(vec3(.55),te*4.5,.55),.3+.3*al(floor(c)+g));float on=step(.6,al(floor(c)+g*91.));
            v=mix(g>.45?.86:.33,v,net);diffuseColor.rgb=mix(mu*.85,vi,v);lum=vec3(1.,.8,.5)*nuit*v*mix(.35,on,net)*.6;
          }else{
            float nE=max(1.,floor((H-rdc)/3.05+.25)),hE=(H-rdc)/nE,pas=2.35+g*.8,nF=max(1.,floor(L/pas)),lF=L/nF;
            float et=floor((Y-rdc)/hE),co=floor(S/lF);vec2 q=vec2(S-co*lF,Y-rdc-et*hE);bool bas=Y<rdc;
            float cx=lF*.5,hw=min(.52,lF*.27),hv=min(1.02,hE*.36),cy=hE*.5+.02;
            float ligne=(1.-smoothstep(.09-A.y,.09+A.y,abs(q.y-.02)))*step(Y,H-.6);
            mu=mix(mu,mu*1.13,ligne*net);
            mu*=mix(1.,.72,(1.-smoothstep(0.,.28,abs(Y-(H-.75))))*step(Y,H-.7)*net); // ombre de corniche
            mu=mix(mu,mu*1.15,step(H-.68,Y)*net);
            if(!bas&&Y<H-.75){
              float cad=bo(q,vec2(cx,cy),vec2(hw+.14,hv+.14),A),vit=bo(q,vec2(cx,cy),vec2(hw,hv),A);
              float men=max(1.-smoothstep(.03,.03+A.x,abs(q.x-cx)),max(1.-smoothstep(.025,.025+A.y,abs(q.y-cy-hv*.35)),1.-bo(q,vec2(cx,cy),vec2(hw-.06,hv-.06),A)));
              float e=.2*relief;vec2 qg=q-e*vw.xy/vw.z;float dv=bo(qg,vec2(cx,cy),vec2(hw,hv),A);float clair=auSol?bo(q-e*vw.xy/vw.z+.2*ds,vec2(cx,cy),vec2(hw,hv),A+.02):.6;clair=mix(.75,clair,net);
              men=max(1.-smoothstep(.03,.03+A.x,abs(qg.x-cx)),max(1.-smoothstep(.025,.025+A.y,abs(qg.y-cy-hv*.35)),1.-bo(qg,vec2(cx,cy),vec2(hw-.06,hv-.06),A)));
              float omb=mix(.55,1.,clair),rp=al(vec2(co,et)+g*7.),fr=.1+.75*pow(1.-clamp(dot(vue,NW),0.,1.),3.);vec3 pi=relief>.01?piece(qg-vec2(cx-hw,cy-hv)+vec2(.7,.5),vec2(hw*2.+1.4,hv*2.+.8),vec3(-vw.xy,vw.z),rp,3.2):vec3(.1);pi=mix(vec3(.05,.065,.08),pi*.55,relief);vec3 vi=mix(pi,refl*1.05,clamp(fr+.18*rp,0.,.85));
              float on=step(.62,al(vec2(co,et)+g*131.));float rid=step(.5,al(vec2(co,et)*3.1+g));vi=mix(vi,vec3(.6,.57,.52)*(.75+.25*sin(qg.x*60.))*omb,rid*.6*smoothstep(.38,.42,abs(qg.x-cx)/hw));
              float fro=matiere>.5&&matiere<2.5&&g>.35&&et<nE-1.?bo(q,vec2(cx,cy+hv+.24),vec2(hw+.24,.055),A):0.,cle=matiere<1.5?bo(q,vec2(cx,cy+hv+.09),vec2(.085,.12),A):0.;vec3 f=mix(mu,mu*1.17,cad);f=mix(f,mu*1.24,max(fro,cle*.8)*net);hau+=.05*cad*(1.-vit)+.1*fro+.04*cle+.05*ligne;
              if(auSol)f*=1.-.32*net*(1.-fro)*step(.05,fro+bo(q+.09*ds,vec2(cx,cy+hv+.24),vec2(hw+.24,.055),A))*(1.-vit);vec3 dedans=mix(vi,vec3(.72,.7,.66)*mix(.55,1.,clair),men*.85);dedans=mix(mu*(auSol?mix(.5,.95,clair):.68),dedans,dv);f=mix(f,dedans,vit);
              if(auSol)f*=1.-.3*net*(1.-vit)*bo(q+.07*ds,vec2(cx,cy-hv-.12),vec2(hw+.18,.05),A+.02);f=mix(f,mu*1.28,net*bo(q,vec2(cx,cy-hv-.06),vec2(hw+.17,.055),A));
              lum=vec3(1.,.68,.34)*nuit*vit*(1.-men*.7)*on*(.22+1.5*pi)*1.25;
              if(volets<.6&&fract(g*17.3)>=balcons*.0&&g>.25){float gy=q.y-(cy-hv),gz=step(0.,gy)*step(gy,.42)*step(abs(q.x-cx),hw+.03);float gb=max(1.-smoothstep(.01,.01+A.x,abs(fract((q.x-cx)/.11)-.5)*.11),1.-smoothstep(.014,.014+A.y,min(abs(gy-.4),abs(gy-.06))));gb=mix(gb,.35,smoothstep(.03,.09,A.x));f=mix(f,vec3(.03,.033,.036),gz*gb*.92);}
              if(g<volets&&lF>2.1){float la=min(.5,lF*.21);float vo=bo(q,vec2(cx-hw-la*.5-.04,cy),vec2(la*.5,hv+.03),A)+bo(q,vec2(cx+hw+la*.5+.04,cy),vec2(la*.5,hv+.03),A);
                if(auSol)f*=1.-.38*net*(1.-min(vo,1.))*(1.-vit)*(bo(q+.06*ds,vec2(cx-hw-la*.5-.04,cy),vec2(la*.5,hv+.03),A)+bo(q+.06*ds,vec2(cx+hw+la*.5+.04,cy),vec2(la*.5,hv+.03),A));
                vec3 cv=g<.2?vec3(.22,.33,.27):g<.4?vec3(.27,.37,.45):g<.6?vec3(.42,.29,.2):g<.8?vec3(.5,.52,.5):vec3(.3,.42,.4);
                hau+=.035*min(vo,1.);f=mix(f,cv*(.78+.22*step(.35,fract(q.y*11.))*(1.-smoothstep(.02,.07,A.y))+.1),min(vo,1.));}
              bool bal=fract(g*17.3)<balcons&&(et==1.||et==nE-2.||fract(g*5.1)<.25);
              if(bal&&relief>.02){f*=mix(1.,.8+.2*smoothstep(.0,.9,q.y),relief);} // le vrai balcon est en volume
              if(bal&&relief<.98){vec3 f0=f;float hb=.95;float z=step(q.y,hb)*step(.0,q.y);float ba=1.-smoothstep(.014,.014+A.x,abs(fract(S/.13)-.5)*.13);ba=mix(ba,.3,smoothstep(.03,.09,A.x));float ma=1.-smoothstep(.035,.035+A.y,abs(q.y-hb));float da=1.-step(.14,q.y);
                if(auSol)f*=1.-.35*z*(1.-smoothstep(.3,.9,q.y));f=mix(f,vec3(.05,.055,.06),z*max(ba*.9,ma));f=mix(f,mu*.8,da);f=mix(f,f0,relief);}
              else if(auSol&&fract(g*17.3)<balcons&&(et==0.||et==nE-3.||fract(g*5.1)<.25))f*=1.-.45*net*smoothstep(hE-min(1.3,.75*ds.y),hE-min(1.3,.75*ds.y)+.06,q.y);
              moy=hw*hv*4./(lF*hE);f=mix(mix(mu,vec3(.16,.18,.2),moy*.75),f,net);lum=mix(vec3(1.,.7,.36)*nuit*moy*.13,lum,net);diffuseColor.rgb=f;
            }else if(bas){ // rez-de-chaussee : vitrines ou portes
              float nV=max(1.,floor(L/3.6)),lV=L/nV,iv=floor(S/lV);vec2 w=vec2(S-iv*lV,Y-1.);float r=al(vec2(iv,g*77.));vec3 f=mu*.93;float bj=(1.-smoothstep(.0,.03,abs(fract(Y/.55)-.5)*.5))*step(.6,Y);f*=1.-.16*bj;hau-=.006*bj;f=mix(f,mu*.72,step(Y,.55));hau+=.05*step(Y,.55);
              if(genre<.5&&r<.55&&lV>2.4){vec3 en=r<.1?vec3(.1,.17,.27):r<.2?vec3(.42,.12,.1):r<.3?vec3(.13,.28,.2):r<.42?vec3(.16):vec3(.62,.5,.32);
                float dv=bo(w,vec2(lV*.5,1.25),vec2(lV*.5-.18,1.6),A),vt=bo(w,vec2(lV*.5,1.05),vec2(lV*.5-.32,.88),A);f=mix(f,en,dv);hau+=.07*dv*(1.-vt);{float bd=step(3.02,Y)*step(Y,3.72)*dv;f*=1.-.35*bd*(1.-smoothstep(.0,.02+A.y,min(abs(Y-3.02),abs(Y-3.72))));vec2 eu=vec2(.5-(w.x-lV*.5)/2.72,(Y-3.18)/.34);float li=floor(fract(r*41.7)*16.);if(eu.x>.0&&eu.x<1.&&eu.y>.0&&eu.y<1.){float tx=textureGrad(enseignes,vec2(eu.x,(li+eu.y)/16.),dFdx(vec2(S/2.72,Y/5.44)),dFdy(vec2(S/2.72,Y/5.44))).r*step(2.55,lV)*net;vec3 ce=r>.42?vec3(.05,.045,.04):vec3(.86,.78,.6);f=mix(f,ce,tx*dv);lum+=ce*tx*dv*nuit*.8;}}float mt=1.-smoothstep(.03,.03+A.x,abs(w.x-lV*.36));
                vec2 wg=w-.3*relief*vw.xy/vw.z;float fr=.1+.7*pow(1.-clamp(dot(vue,NW),0.,1.),3.);vec3 iv2=relief>.01?piece(clamp(wg-vec2(.32,.17),vec2(.01),vec2(lV-.65,1.75))+vec2(0.,.0),vec2(lV-.64,2.3),vec3(-vw.xy,vw.z),r*1.7,4.5)*1.1:vec3(.12);
                iv2+=vec3(.5,.36,.2)*relief*step(.5,al(floor(vec2(wg.x*2.6,wg.y*2.2))+r*40.))*bo(fract(vec2(wg.x*2.6,wg.y*2.2)),vec2(.5,.3),vec2(.32,.26),A*2.6)*.35*step(wg.y,1.);iv2=mix(mix(vec3(.09),iv2,relief),refl,fr);if(auSol)iv2*=mix(.7,1.,bo(w+.25*ds,vec2(lV*.5,1.05),vec2(lV*.5-.32,.88),A+.02));f=mix(f,mix(iv2,en,mt),vt);lum+=vec3(1.,.8,.52)*nuit*vt*step(.18,r)*(.1+1.7*iv2);
              }else{float po=bo(w,vec2(lV*.5,1.05),vec2(.62,1.12),A),pc=bo(w,vec2(lV*.5,1.1),vec2(.78,1.3),A);vec3 cp=r<.75?vec3(.2,.13,.09):vec3(.12,.2,.19);
                float pan=bo(w,vec2(lV*.5,.65),vec2(.42,.45),A)+bo(w,vec2(lV*.5,1.62),vec2(.42,.36),A);f=mix(f,mu*1.15,pc);f=mix(f,cp*(1.-.12*pan)*(1.+gf*.25),po);hau+=.06*pc*(1.-po)-.05*po+.02*pan*po;
                float imp=bo(w,vec2(lV*.5,1.93),vec2(.5,.17),A);f=mix(f,mix(vec3(.05,.055,.06),refl,.35),imp);lum+=vec3(1.,.75,.42)*nuit*imp*.5;f*=1.-.6*po*(1.-smoothstep(.0,.006+A.x,abs(w.x-lV*.5)))*step(w.y,1.72);f=mix(f,vec3(.62,.46,.2),el2(w-vec2(lV*.5+.09,.15),.035,A.x));
                f=mix(f,mu*.6+.12,bo(w,vec2(lV*.5,-.88),vec2(.95,.1),A));f=mix(f,vec3(.03,.06,.2),bo(w,vec2(lV*.5+1.0,1.15),vec2(.1,.075),A));}
              diffuseColor.rgb=mix(mix(mu,vec3(.2),.3),f,net);
            }else diffuseColor.rgb=mu;
          }
        }else diffuseColor.rgb=mu*(genre>1.8?(1.-.1*net*(1.-smoothstep(.0,.05,abs(fract(Y/.6)-.5)*.6))):1.);
        if(genre<.5&&H>6.5&&L>4.){float dx=S-.16,tu=1.-smoothstep(.045,.045+A.x,abs(dx));tu*=step(Y,H-.4)*net;diffuseColor.rgb*=1.-(auSol?.3:.12)*net*(1.-smoothstep(.05,.13,abs(dx-.05)));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.3,.29,.27)*(.65+.7*smoothstep(.05,-.03,dx))*(1.-.3*step(.95,fract(Y/2.))),tu);}
        diffuseColor.rgb*=mix(.72,1.,smoothstep(.4,4.,Y));hau*=relief;`)
      .replace("#include <normal_fragment_maps>", `if(relief>.01){vec3 vp=-vViewPosition,sx=dFdx(vp),sy=dFdy(vp),r1=cross(sy,normal),r2=cross(normal,sx);float de=dot(sx,r1)*faceDirection;vec3 gd=sign(de)*(dFdx(hau)*r1+dFdy(hau)*r2);float lg=length(gd),mx=abs(de)*.6;gd*=min(1.,mx/max(lg,1e-9));normal=normalize(abs(de)*normal-gd);}`)
      .replace("#include <emissivemap_fragment>", "totalEmissiveRadiance+=lum;"); };
  return m;
}
/* Garde-corps, stores et drapeaux de vitrine : vrais volumes, vus des deux cotes. fin = (s, y, type, alea) */
const mFin = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, alphaToCoverage: true }); mFin.onBeforeCompile = (s) => {
  s.vertexShader = "attribute vec4 fin;varying vec4 vF;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvF=fin;");
  s.fragmentShader = "varying vec4 vF;\n" + s.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>
    {vec2 p=vF.xy;float ax=fwidth(p.x)+.0005,ay=fwidth(p.y)+.0005,r=vF.w;if(vF.z<.5){float pas=r<.5?.115:.14,d=abs(fract(p.x/pas)-.5)*pas,b=1.-smoothstep(.006,.006+ax,d);b=mix(b,.02/pas+.05,smoothstep(.03,.09,ax));
      float h=1.-smoothstep(.02,.02+ay,abs(p.y-.93));h=max(h,1.-smoothstep(.011,.011+ay,min(abs(p.y-.07),abs(p.y-.76))));
      vec2 c=vec2((fract(p.x/(pas*2.))-.5)*pas*2.,p.y-.845);float an=1.-smoothstep(.009,.009+max(ax,ay),abs(length(c)-.062));if(r>.3&&p.y<.7){vec2 e=vec2((fract(p.x/(pas*2.))-.5)*pas*2.,mod(p.y-.1,.3)-.15);an=max(an,1.-smoothstep(.007,.007+max(ax,ay),abs(length(e*vec2(1.,.62))-.075)));}an*=1.-smoothstep(.012,.035,ax);
      if(p.y>.77)b*=.0;float lo=smoothstep(.03,.1,max(ax,ay));diffuseColor.a=mix(clamp(max(max(b,h),an),0.,1.),.34,lo);}
    else if(vF.z<1.5){float ra=smoothstep(.5-ax*2.,.5+ax*2.,abs(fract(p.x/.44)-.5)*2.);if(r>.45)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.8,.77,.7),ra);if(p.y<0.){float fe=.05*abs(sin(p.x*14.28));diffuseColor.a=step(-.2+fe,p.y);}}
    else{vec2 q=abs(p);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.88,.82,.68),(1.-smoothstep(.012,.012+ax,abs(max(q.x-.22,q.y-.2)))));}if(diffuseColor.a<.02)discard;}`); };
const mFinOmbre = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }); mFinOmbre.onBeforeCompile = (s) => { s.vertexShader = "attribute vec4 fin;varying vec4 vF;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvF=fin;"); s.fragmentShader = "varying vec4 vF;\n" + s.fragmentShader.replace("void main() {", "void main() {if(vF.z<.5&&vF.y<.89&&fract(vF.x/.12)>.25)discard;"); };
/* Mots d'enseigne generiques : aucun commerce reel n'est designe */
export function enseignes(fr) { const l = fr ? ["BOULANGERIE", "CAFÉ", "PHARMACIE", "LIBRAIRIE", "FLEURISTE", "COIFFEUR", "ÉPICERIE", "BRASSERIE", "FROMAGERIE", "OPTICIEN", "PRESSE", "PRIMEUR", "CORDONNIER", "PAPETERIE", "RESTAURANT", "BOUCHERIE"] : ["BAKERY", "CAFE", "PHARMACY", "BOOKS", "FLOWERS", "BARBER", "MARKET", "RESTAURANT", "COFFEE", "OPTICIAN", "NEWS", "FRUIT", "SHOES", "STATIONERY", "BISTRO", "DELI"];
  const cv = document.createElement("canvas"); cv.width = 1024; cv.height = 2048; const g = cv.getContext("2d"); g.fillStyle = "#000"; g.fillRect(0, 0, 1024, 2048); g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; l.forEach((m, i) => { g.font = (i % 3 === 0 ? "600 92px Georgia, serif" : i % 3 === 1 ? "700 84px Arial, sans-serif" : "italic 600 92px Georgia, serif"); g.save(); g.translate(512, 2048 - i * 128 - 62); g.scale(Math.min(1, 960 / g.measureText(m).width), 1); g.fillText(m, 0, 0); g.restore(); });
  commun.enseignes.value?.dispose?.(); const t = new THREE.CanvasTexture(cv); t.anisotropy = 8; commun.enseignes.value = t; }
const geoMur = (p, l, id) => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); for (const [n, a, s] of l) g.setAttribute(n, n === "color" ? new THREE.BufferAttribute(new Uint8Array(a), 3, true) : new THREE.Float32BufferAttribute(a, s)); g.setIndex(id); g.computeBoundingSphere(); return g; };
function matToit(u) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide }); m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, commun, u);
    s.vertexShader = VS(s.vertexShader, "attribute vec2 place;varying vec2 vPl;\n", "vPl=place;");
    s.fragmentShader = "uniform sampler2D carte,bruit;uniform vec4 cadre;uniform float photo;varying vec2 vPl;varying vec3 vMonde;\n" + s.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>
      float gr=texture2D(bruit,vMonde.xz*.23).r-.5;vec3 im=texture2D(carte,vPl*cadre.z+cadre.xy).rgb;
      diffuseColor.rgb=mix(diffuseColor.rgb,im*1.08,photo)*(1.+gr*.3);`); };
  return m;
}
const mMur = matMur();

/* Arbres et lampadaires */
const fusion = (l) => { const p = [], c = []; for (const [g0, k] of l) { const g = g0.index ? g0.toNonIndexed() : g0, a = g.attributes.position, q = couleur(k); for (let i = 0; i < a.count; i++) { p.push(a.getX(i), a.getY(i), a.getZ(i)); c.push(q.r, q.g, q.b); } } const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); return g; };
/* Feuillage : touffes de feuilles dessinees, nettes de pres. Le coin opaque sert au tronc et au coeur du houppier. */
const NF = 512, imageFeuilles = () => { const cv = document.createElement("canvas"); cv.width = cv.height = NF; const g = cv.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, 60, 60); let n = 1; const h = () => hasard(n++);
  for (let i = 0; i < 430; i++) { const a = h() * 6.283, r = Math.sqrt(h()) * 196, x = 292 + Math.cos(a) * r, y = 292 + Math.sin(a) * r, l = 13 + h() * 13, v = 105 + i / 430 * 110 + h() * 40; g.save(); g.translate(x, y); g.rotate(h() * 6.283); g.fillStyle = `rgb(${v * .93 | 0},${v | 0},${v * .8 | 0})`; g.beginPath(); g.moveTo(-l, 0); g.quadraticCurveTo(0, -l * .72, l, 0); g.quadraticCurveTo(0, l * .72, -l, 0); g.fill(); g.strokeStyle = "rgba(0,0,0,.16)"; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-l, 0); g.lineTo(l, 0); g.stroke(); g.restore(); }
  const t = new THREE.CanvasTexture(cv); Object.assign(t, { flipY: false, colorSpace: THREE.SRGBColorSpace, anisotropy: 4 }); return t; };
function geoArbre(nb, taille, seg) { // hauteur 1 : tronc, coeur sombre, puis nb touffes
  const p = [], n = [], c = [], uv = [], C = [0, .66, 0], plein = (g0, k, lisse) => { const g = g0.index ? g0.toNonIndexed() : g0, a = g.attributes.position, m = g.attributes.normal, q = couleur(k); for (let i = 0; i < a.count; i++) { p.push(a.getX(i), a.getY(i), a.getZ(i)); if (lisse) n.push(a.getX(i), a.getY(i) - C[1], a.getZ(i)); else n.push(m.getX(i), m.getY(i), m.getZ(i)); c.push(q.r, q.g, q.b); uv.push(.03, .03); } };
  plein(new THREE.CylinderGeometry(.015, .026, .5, seg, 1, true).translate(0, .25, 0), "#8a7863"); if (seg > 4) for (const [a, i] of [[.3, .5], [2.4, .55], [4.4, .45]]) plein(new THREE.CylinderGeometry(.006, .013, .26, 4, 1, true).translate(0, .13, 0).rotateZ(i).rotateY(a).translate(0, .4, 0), "#8a7863"); plein(new THREE.IcosahedronGeometry(1, seg > 4 ? 1 : 0).scale(.2, .19, .2).translate(...C), "#33441f", true);
  const u = new THREE.Vector3(), v = new THREE.Vector3(), d = new THREE.Vector3(), o = new THREE.Vector3(); for (let i = 0; i < nb; i++) { const y = 1 - 2 * (i + .5) / nb, a = i * 2.39996, r = Math.sqrt(1 - y * y), e = .72 + hasard(i + 3) * .34; d.set(Math.cos(a) * r, y, Math.sin(a) * r); o.set(d.x * .3 * e, C[1] + d.y * .25 * e, d.z * .3 * e); const w = d.clone().add(new THREE.Vector3(hasard(i) - .5, hasard(i + 50) - .5, hasard(i + 90) - .5).multiplyScalar(1.5)).normalize(); u.set(w.z, 0, -w.x).normalize(); v.crossVectors(w, u); const s = taille * (.8 + hasard(i + 7) * .45), t = hasard(i + 21) * 6.28, cu = Math.cos(t) * s, su = Math.sin(t) * s, k = couleur(["#8fae62", "#7c9d55", "#9dbb6e", "#94b266"][i % 4]).multiplyScalar(1.15 + .5 * (d.y * .5 + .5));
    const S = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => { const x = a * cu - b * su, z = a * su + b * cu; return [o.x + u.x * x + v.x * z, o.y + u.y * x + v.y * z, o.z + u.z * x + v.z * z, .17 + (a + 1) * .4, .17 + (b + 1) * .4]; }); for (const q of [0, 1, 2, 0, 2, 3]) { const m = S[q]; p.push(m[0], m[1], m[2]); n.push(m[0], (m[1] - .55) * 1.2, m[2]); c.push(k.r, k.g, k.b); uv.push(m[3], m[4]); } }
  const g = new THREE.BufferGeometry(); for (const [k, a, t] of [["position", p, 3], ["normal", n, 3], ["color", c, 3], ["uv", uv, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, t)); g.normalizeNormals(); return g; }
const gArbre = geoArbre(54, .15, 7), gArbreMoy = geoArbre(20, .24, 3), gArbreLoin = geoArbre(8, .34, 3);
const mArbre = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, map: imageFeuilles(), alphaTest: .42, alphaToCoverage: true });
mArbre.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace("#include <map_fragment>", `#include <map_fragment>
    {vec2 t=vMapUv*512.;float nv=max(0.,.5*log2(max(dot(dFdx(t),dFdx(t)),dot(dFdy(t),dFdy(t)))));diffuseColor.a*=1.+nv*.22;}`).replace("#include <normal_fragment_begin>", "#include <normal_fragment_begin>\nnormal=normalize(vNormal);"); };
const gLampe = fusion([[new THREE.CylinderGeometry(.05, .09, 5.6, 6).translate(0, 2.8, 0), "#2f3a3d"], [new THREE.BoxGeometry(1.1, .06, .06).translate(.5, 5.6, 0), "#2f3a3d"]]), mLampe = new THREE.MeshLambertMaterial({ vertexColors: true });
const gFeu = new THREE.BoxGeometry(.5, .09, .2).translate(.9, 5.55, 0), mFeu = new THREE.MeshBasicMaterial({ color: "#d8d4c8" });
export const majLampes = (n) => mFeu.color.set("#c9c6bd").lerp(couleur("#ffd9a0"), n);

/* Tout objet fin colle a la camera s'efface en trame, pour ne jamais cacher le personnage */
let nFondu = 0; const fondu = (m) => { const av = m.onBeforeCompile, id = "fondu" + nFondu++; m.onBeforeCompile = (s, r) => { av.call(m, s, r); s.uniforms.proche = commun.proche; s.fragmentShader = "uniform float proche;\n" + s.fragmentShader.replace("void main() {", "void main() {\nif(proche>1.&&vViewPosition.z<proche*.96&&abs(vViewPosition.x)<.75&&smoothstep(proche*.6,proche*.96,vViewPosition.z)*.85<=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))))discard;"); }; m.customProgramCacheKey = () => id; return m; };
const gChem = fusion([[new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0), "#ffffff"], [new THREE.BoxGeometry(1.14, .07, 1.2).translate(0, 1, 0), "#d8d2c8"], ...[-.3, 0, .3].map((x) => [new THREE.CylinderGeometry(.09, .12, .2, 4, 1, true).translate(x, 1.13, 0), "#b8674a"])]), mChem = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
const gChemLoin = new THREE.BoxGeometry(1, 1.05, 1).translate(0, .525, 0); gChemLoin.setAttribute("color", new THREE.BufferAttribute(new Float32Array(72).fill(1), 3));
const dedans = (v, x, z) => { let k = false; for (let i = 0, j = v.length - 1; i < v.length; j = i++) if (v[i].y > z !== v[j].y > z && x < (v[j].x - v[i].x) * (z - v[i].y) / (v[j].y - v[i].y) + v[i].x) k = !k; return k; };
/* Voiture : 4,2 m, avant vers -z. La teinte de l'instance ne marque que la carrosserie claire. */
export const gVoiture = (() => { const f = (pts, l, b) => { const s = new THREE.Shape(pts.map(([a, c]) => new THREE.Vector2(a, c))); return new THREE.ExtrudeGeometry(s, { depth: l - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 1, curveSegments: 4 }).translate(0, 0, -l / 2 + b).rotateY(-Math.PI / 2); };
  const l = [[f([[-1.93, .24], [-1.62, .22], [-1.6, .42], [-1.45, .62], [-1.24, .68], [-1.02, .62], [-.88, .42], [-.86, .2], [.86, .2], [.88, .42], [1.02, .62], [1.24, .68], [1.46, .62], [1.6, .42], [1.62, .22], [1.96, .24], [2.04, .5], [1.98, .72], [1.72, .86], [1.0, .95], [.4, .97], [-1.6, .99], [-1.97, .94], [-2.03, .66]], 1.76, .05), "#ffffff"], [f([[-1.86, .97], [1.02, .95], [.62, 1.2], [.26, 1.4], [-.4, 1.47], [-1.2, 1.42], [-1.6, 1.22]], 1.44, .09), "#1b252c"], [f([[-1.3, 1.42], [-.4, 1.5], [.2, 1.46], [.14, 1.5], [-.4, 1.54], [-1.24, 1.47]], 1.24, .03), "#ffffff"], ...[-.62, .62].flatMap((x) => [[new THREE.BoxGeometry(.2, .12, .1).translate(x * 1.5, 1.0, -.62), "#ffffff"]]), [new THREE.BoxGeometry(1.6, .3, 3).translate(0, .45, 0), "#141414"]];
  for (const z of [-1.25, 1.22]) for (const x of [-.79, .79]) l.push([new THREE.CylinderGeometry(.32, .32, .2, 16).rotateZ(Math.PI / 2).translate(x, .32, z), "#141414"], [new THREE.CylinderGeometry(.19, .19, .215, 8).rotateZ(Math.PI / 2).translate(x, .32, z), "#8f949a"]);
  for (const x of [-.6, .6]) l.push([new THREE.BoxGeometry(.36, .13, .05).translate(x, .66, -2.05), "#fdf6e0"], [new THREE.BoxGeometry(.3, .13, .05).translate(x, .8, 2.06), "#a3180f"]); l.push([new THREE.BoxGeometry(.5, .11, .03).translate(0, .52, 2.08), "#e8e8e4"], [new THREE.BoxGeometry(1.1, .16, .03).translate(0, .42, -2.07), "#1a1d20"]);
  const g = fusion(l); g.computeVertexNormals(); return g; })();
const gVoitureLoin = fusion([[new THREE.BoxGeometry(1.7, .56, 4).translate(0, .62, 0), "#ffffff"], [new THREE.BoxGeometry(1.45, .46, 2).translate(0, 1.14, .3), "#20272d"], [new THREE.BoxGeometry(1.72, .3, 3.2).translate(0, .22, 0), "#141414"]]);
export const mVoiture = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 120, specular: "#6a7078" });
mVoiture.onBeforeCompile = (s) => { Object.assign(s.uniforms, commun); s.vertexShader = "varying vec3 vMonde;varying vec2 vMat;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvMat=vec2(step(.95,color.r)*step(.95,color.b),step(.0095,color.r)*step(color.r,.02));if(vMat.x<.5)vColor.rgb=color.rgb;vMonde=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;");
  s.fragmentShader = "uniform vec3 cielH,cielB;uniform float nuit;varying vec3 vMonde;varying vec2 vMat;\n" + s.fragmentShader.replace("#include <emissivemap_fragment>", `vec3 nw=normalize(cross(dFdx(vMonde),dFdy(vMonde))),vv=normalize(vMonde-cameraPosition);if(dot(nw,vv)>0.)nw=-nw;vec3 rr=reflect(vv,nw);float vit=vMat.y,fr=mix(.055,.16,vit)*max(vMat.x,vit)+max(vMat.x,vit)*.55*pow(1.-max(0.,-dot(vv,nw)),4.);
    totalEmissiveRadiance+=mix(vec3(.16,.15,.14),mix(vec3(dot(cielB,vec3(.33))),mix(cielB,cielH,.45),clamp(rr.y,0.,1.)),smoothstep(-.05,.12,rr.y))*fr*(1.-nuit*.85);if(vColor.r>.9&&vColor.b<.8&&vColor.b>.5)totalEmissiveRadiance+=vec3(1.,.9,.7)*nuit;`); };
export const TEINTES_AUTO = ["#e9eaea", "#c5c8ca", "#8d9296", "#4c5156", "#2c3034", "#2b4666", "#7a1f1c", "#dcd7ca", "#4b5a50", "#f2f2f0"].map(couleur);
for (const m of [mArbre, mLampe, mVoiture]) fondu(m);
const COMMUNES = new Set([gChem, gChemLoin, gVoiture, gVoitureLoin, gArbre, gArbreMoy, gArbreLoin, gLampe, gFeu]);
export class Ville {
  constructor(source, options) { this.groupe = new THREE.Group(); this.source = source; this.opt = options; this.tuiles = new Map(); this.quartiers = new Map(); this.style = STYLES.provence; this.gen = 0; this.encours = null; this.change = 0; }
  ouvrir(lat, lng, style) {
    for (const q of this.quartiers.values()) this.jeter(q); this.quartiers.clear(); this.tuiles.clear(); this.gen++; this.encours = null; this.change++;
    this.ox = lngX(lng); this.oy = latY(lat); this.cote = metres(Math.floor(this.oy)); this.k = this.cote / U;
    this.style = STYLES[style] ?? STYLES.moderne; commun.volets.value = this.style.volets; commun.balcons.value = this.style.balcons; commun.matiere.value = this.style.matiere; this.sansFin();
  }
  sansFin() { commun.finPos.value.set(1e6, 1e6, 1); commun.moyPos.value.set(1e6, 1e6, 1); this.finC = this.moyC = null; }
  geo(x, z) { return [yLat(this.oy + z / this.cote), xLng(this.ox + x / this.cote)]; }
  local(lat, lng) { return [(lngX(lng) - this.ox) * this.cote, (latY(lat) - this.oy) * this.cote]; }
  tuileEn(x, z) { return this.tuiles.get(Math.floor(this.ox + x / this.cote) + "-" + Math.floor(this.oy + z / this.cote)); }
  async chargerTuile(X, Y) {
    const c = X + "-" + Y; if (this.tuiles.has(c)) return this.tuiles.get(c)?.attend ?? null;
    const gen = this.gen, t = { X, Y, x0: (X - this.ox) * this.cote, z0: (Y - this.oy) * this.cote }; this.tuiles.set(c, t);
    t.attend = (async () => { let T = null; try { T = await this.source.tuile(X, Y); } catch (e) { console.error(e); } if (gen !== this.gen) return; if (!T) { t.vide = true; return; } this.indexer(t, T); t.pret = true; this.pretes = (this.pretes ?? 0) + 1; })(); return t.attend;
  }
  indexer(t, T) {
    const k = this.k, X = (v) => t.x0 + v * k, Z = (v) => t.z0 + v * k, conv = (p) => { const r = new Float32Array(p.length); for (let i = 0; i < p.length; i += 2) { r[i] = X(p[i]); r[i + 1] = Z(p[i + 1]); } return r; }, boite = (r) => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (let i = 0; i < r.length; i += 2) { a = Math.min(a, r[i]); c = Math.max(c, r[i]); b = Math.min(b, r[i + 1]); d = Math.max(d, r[i + 1]); } return [a, b, c, d]; };
    t.d = T.d; t.src = T.src; t.bats = Array.from({ length: Q * Q }, () => []); t.arbres = Array.from({ length: Q * Q }, () => []);
    const q = (x, y) => Math.min(Q - 1, Math.max(0, x / U * Q | 0)) + Q * Math.min(Q - 1, Math.max(0, y / U * Q | 0));
    for (const b of T.b) t.bats[q(b.r[0][0], b.r[0][1])].push(b); for (let i = 0; i < T.t.length; i += 3) t.arbres[q(T.t[i], T.t[i + 1])].push(X(T.t[i]), Z(T.t[i + 1]), T.t[i + 2] / 10);
    const deg = new Map(); for (const r of T.r) if (r.k === 0) for (const i of [0, r.p.length - 2]) { const c = Math.round(r.p[i] / 10) + "," + Math.round(r.p[i + 1] / 10); deg.set(c, (deg.get(c) ?? 0) + 1); }
    t.rues = T.r.map((r) => { const p = conv(r.p), n = r.p.length, dg = (i) => deg.get(Math.round(r.p[i] / 10) + "," + Math.round(r.p[i + 1] / 10)) ?? 0; return { ...r, n: r.n && nomRue(r.n), p, bb: boite(p), c0: dg(0) > 2, c1: dg(n - 2) > 2 }; });
    t.eau = T.w.map((rs) => rs.map(conv)).map((r) => ({ r, bb: boite(r[0]) })); t.verts = T.v.map((v) => { const r = v.r.map(conv); return { k: v.k, r, bb: boite(r[0]) }; });
    t.hors = t.rues.some((r) => r.k === 9);
    t.lieux = T.l.map(([nom, type, x, y]) => ({ nom, type, x: X(x), z: Z(y) })); t.ponts = t.rues.filter((r) => r.z);
  }
  sol(x, z) {
    const t = this.tuileEn(x, z); if (!t?.pret) return 0; const n = ND - 1, u = Math.min(n - 1e-4, Math.max(0, (x - t.x0) / this.cote * n)), v = Math.min(n - 1e-4, Math.max(0, (z - t.z0) / this.cote * n)), i = u | 0, j = v | 0, p = u - i, q = v - j, d = t.d, k = j * ND + i, a = d[k], b = d[k + ND], c = d[k + ND + 1], e = d[k + 1];
    return (p + q <= 1 ? a + p * (e - a) + q * (b - a) : c + (1 - p) * (b - c) + (1 - q) * (e - c)) / 10;
  }
  pont(x, z, y) { // hauteur du tablier sous les pieds, ou null
    const t = this.tuileEn(x, z); let m = null; for (const r of t?.ponts ?? []) { const g = r.w / 2 + 1.6; if (x < r.bb[0] - g || x > r.bb[2] + g || z < r.bb[1] - g || z > r.bb[3] + g) continue; for (let i = 0; i < r.z.length - 1; i++) { const ax = r.p[2 * i], az = r.p[2 * i + 1], bx = r.p[2 * i + 2] - ax, bz = r.p[2 * i + 3] - az, l = bx * bx + bz * bz; if (!l) continue; const s = Math.min(1, Math.max(0, ((x - ax) * bx + (z - az) * bz) / l)); if (Math.hypot(x - ax - s * bx, z - az - s * bz) > g) continue; const h = (r.z[i] + (r.z[i + 1] - r.z[i]) * s) / 10; if (h < y + 1.8 && (m == null || h > m)) m = h; } } return m;
  }
  libre(x, z) { // hors chaussee, et a l'ecart des passages pietons
    for (const r of this.tuileEn(x, z)?.rues ?? []) { if (r.k !== 0 || x < r.bb[0] - 25 || x > r.bb[2] + 25 || z < r.bb[1] - 25 || z > r.bb[3] + 25) continue; const p = r.p, n = p.length;
      if (r.c0 && Math.hypot(x - p[0], z - p[1]) < r.w / 2 + 9 || r.c1 && Math.hypot(x - p[n - 2], z - p[n - 1]) < r.w / 2 + 9) return false;
      for (let i = 0; i < n - 2; i += 2) { const bx = p[i + 2] - p[i], bz = p[i + 3] - p[i + 1], l = bx * bx + bz * bz || 1, s = Math.min(1, Math.max(0, ((x - p[i]) * bx + (z - p[i + 1]) * bz) / l)); if (Math.hypot(x - p[i] - s * bx, z - p[i + 1] - s * bz) < r.w / 2 + .75) return false; } } return true; }
  eauEn(x, z) { const t = this.tuileEn(x, z); for (const { r, bb } of t?.eau ?? []) if (x > bb[0] && x < bb[2] && z > bb[1] && z < bb[3]) { let k = false; for (const p of r) for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if (p[i + 1] > z !== p[j + 1] > z && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) k = !k; if (k) return true; } return false; }
  rueProche(x, z, max = 80, nommee = false) {
    let m = null, dm = max; const t = this.tuileEn(x, z); for (const r of t?.rues ?? []) { if (nommee ? !r.n || /platform|ホーム|番線/i.test(r.n) : r.k !== 0 || r.z || r.w < 3) continue; if (x < r.bb[0] - dm || x > r.bb[2] + dm || z < r.bb[1] - dm || z > r.bb[3] + dm) continue; const p = r.p; for (let i = 0; i < p.length - 2; i += 2) { const ax = p[i], az = p[i + 1], bx = p[i + 2] - ax, bz = p[i + 3] - az, l = bx * bx + bz * bz; if (!l) continue; const s = Math.min(1, Math.max(0, ((x - ax) * bx + (z - az) * bz) / l)), d = Math.hypot(x - ax - s * bx, z - az - s * bz); if (d < dm) { dm = d; const n = Math.sqrt(l); m = { x: ax + s * bx, z: az + s * bz, dx: bx / n, dz: bz / n, w: r.w, n: r.n, d }; } } } return m;
  }
  /* murs proches, indexes par cases de 12 m */
  murs(x, z) { const t = this.tuileEn(x, z); if (!t?.pret) return []; if (!t.cases) { t.cases = new Map(); const k = this.k, aj = (c, s) => { let l = t.cases.get(c); if (!l) t.cases.set(c, l = []); l.push(s); };
      for (const l of t.bats) for (const b of l) if (b.g / 10 < this.sol(t.x0 + b.r[0][0] * k, t.z0 + b.r[0][1] * k) + 2.2) for (const r of b.r) for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) { const s = [t.x0 + r[j] * k, t.z0 + r[j + 1] * k, t.x0 + r[i] * k, t.z0 + r[i + 1] * k, b.h / 10], i0 = Math.floor(Math.min(s[0], s[2]) / 12), i1 = Math.floor(Math.max(s[0], s[2]) / 12), j0 = Math.floor(Math.min(s[1], s[3]) / 12), j1 = Math.floor(Math.max(s[1], s[3]) / 12); for (let a = i0; a <= i1; a++) for (let c = j0; c <= j1; c++) aj(a + "," + c, s); } }
    return t.cases.get(Math.floor(x / 12) + "," + Math.floor(z / 12)) ?? []; }
  obstacle(t, x, z, a, w, l) { this.murs(x, z); const s = Math.sin(a), k = Math.cos(a), C = [[-w, -l], [w, -l], [w, l], [-w, l]].map(([u, v]) => [x + u * k + v * s, z - u * s + v * k]); C.forEach((p, i) => { const q = C[(i + 1) % 4], m = [...p, ...q, -99], vu = new Set(); for (let n = 0; n <= 4; n++) { const c = Math.floor((p[0] + (q[0] - p[0]) * n / 4) / 12) + "," + Math.floor((p[1] + (q[1] - p[1]) * n / 4) / 12); if (vu.has(c)) continue; vu.add(c); const d = t.cases.get(c); if (d) d.push(m); else t.cases.set(c, [m]); } }); }
  repousser(p, rayon) { for (let n = 0; n < 3; n++) for (const dx of [0, -1, 1]) for (const dz of [0, -1, 1]) { if (dx && Math.floor((p.x + dx * rayon) / 12) === Math.floor(p.x / 12) || dz && Math.floor((p.z + dz * rayon) / 12) === Math.floor(p.z / 12)) continue; for (const [ax, az, bx, bz] of this.murs(p.x + dx * rayon, p.z + dz * rayon)) { const ex = bx - ax, ez = bz - az, l = ex * ex + ez * ez; if (!l) continue; const s = Math.min(1, Math.max(0, ((p.x - ax) * ex + (p.z - az) * ez) / l)), qx = p.x - ax - s * ex, qz = p.z - az - s * ez, d = Math.hypot(qx, qz); if (d < rayon && d > 1e-5) { p.x += qx / d * (rayon - d); p.z += qz / d * (rayon - d); } } } }
  coupe(ax, az, bx, bz, y = 0) { // premier mur traverse, fraction 0..1
    let m = 1; const vu = new Set(), L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(L / 5)); for (let i = 0; i <= n; i++) for (const s of this.murs(ax + (bx - ax) * i / n, az + (bz - az) * i / n)) { if (vu.has(s) || s[4] < y) continue; vu.add(s); const rx = bx - ax, rz = bz - az, sx = s[2] - s[0], sz = s[3] - s[1], d = rx * sz - rz * sx; if (Math.abs(d) < 1e-9) continue; const t = ((s[0] - ax) * sz - (s[1] - az) * sx) / d, u = ((s[0] - ax) * rz - (s[1] - az) * rx) / d; if (t >= 0 && t < m && u >= 0 && u <= 1) m = t; } return m; }
  dansBat(x, z) { const t = this.tuileEn(x, z); if (!t?.pret) return false; const k = this.k, X = (x - t.x0) / k, Y = (z - t.z0) / k, c = Math.floor(X / U * Q), l = Math.floor(Y / U * Q); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const i = c + a, j = l + b; if (i < 0 || j < 0 || i >= Q || j >= Q) continue; for (const b of t.bats[j * Q + i]) { const r = b.r; let B = b.bb; if (!B) { B = b.bb = [1e9, 1e9, -1e9, -1e9]; const p = r[0]; for (let n = 0; n < p.length; n += 2) { if (p[n] < B[0]) B[0] = p[n]; if (p[n] > B[2]) B[2] = p[n]; if (p[n + 1] < B[1]) B[1] = p[n + 1]; if (p[n + 1] > B[3]) B[3] = p[n + 1]; } } if (X < B[0] || X > B[2] || Y < B[1] || Y > B[3]) continue; let o = false; for (const p of r) for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if (p[i + 1] > Y !== p[j + 1] > Y && X < (p[j] - p[i]) * (Y - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) o = !o; if (o) return true; } } return false; }

  /* Dessin du sol en plan : rues, trottoirs, marquages. Sert au sol fin, au sol sans photo et au plan. */
  peindre(ctx, px, x0, z0, cote, { fond, fin, plan }) {
    const e = px / cote, x1 = x0 + cote, z1 = z0 + cote, vu = (b, m = 0) => b[2] + m > x0 && b[0] - m < x1 && b[3] + m > z0 && b[1] - m < z1, trace = (rs) => { for (const r of rs) { for (let i = 0; i < r.length; i += 2) i ? ctx.lineTo(r[i], r[i + 1]) : ctx.moveTo(r[0], r[1]); ctx.closePath(); } };
    const T = [...this.tuiles.values()].filter((t) => t.pret && t.x0 < x1 && t.x0 + this.cote > x0 && t.z0 < z1 && t.z0 + this.cote > z0);
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, px, px); if (fond) { ctx.fillStyle = fond; ctx.fillRect(0, 0, px, px); } ctx.setTransform(e, 0, 0, e, -x0 * e, -z0 * e); ctx.lineJoin = ctx.lineCap = "round";
    if (fond) for (const t of T) { for (const v of t.verts) if (vu(v.bb)) { ctx.fillStyle = ["#8aa464", "#6f8a50", "#dcc99c", "#7fa35e"][v.k]; ctx.beginPath(); trace(v.r); ctx.fill("evenodd"); } ctx.fillStyle = plan ? "#5b8fb0" : "#3d6c80"; for (const v of t.eau) if (vu(v.bb)) { ctx.beginPath(); trace(v.r); ctx.fill("evenodd"); } }
    if (plan) for (const t of T) { ctx.fillStyle = "#a89f92"; const k = this.k; ctx.beginPath(); t.bats.forEach((l, i) => { const a = t.x0 + (i % Q) * this.cote / Q, b = t.z0 + (i / Q | 0) * this.cote / Q, c = this.cote / Q; if (a - 60 < x1 && a + c + 60 > x0 && b - 60 < z1 && b + c + 60 > z0) for (const o of l) { const r = o.r[0]; for (let i = 0; i < r.length; i += 2) i ? ctx.lineTo(t.x0 + r[i] * k, t.z0 + r[i + 1] * k) : ctx.moveTo(t.x0 + r[0] * k, t.z0 + r[1] * k); ctx.closePath(); } }); ctx.fill(); }
    const R = []; for (const t of T) for (const r of t.rues) if (r.k !== 9 && (!r.z || plan) && vu(r.bb, 14)) R.push(r);
    const passe = (f, w, c, tirets) => { ctx.strokeStyle = c; ctx.setLineDash(tirets ?? []); for (const r of R) if (f(r)) { ctx.lineWidth = w(r); ctx.beginPath(); for (let i = 0; i < r.p.length; i += 2) i ? ctx.lineTo(r.p[i], r.p[i + 1]) : ctx.moveTo(r.p[0], r.p[1]); ctx.stroke(); } ctx.setLineDash([]); };
    const auto = (r) => r.k === 0, tr = (r) => r.w < 4 ? .8 : 1.9;
    if (fond) passe((r) => r.k === 1, (r) => r.w, plan ? "#d9cfbd" : "#c9bda6");
    if (!plan) { passe(auto, (r) => r.w + 2 * tr(r), "#aca79d"); if (fin) { passe(auto, (r) => r.w + 2 * tr(r) - .12, "#b8b3a8"); passe(auto, (r) => r.w + .5, "#8d8a84"); passe(auto, (r) => r.w + .34, "#d0ccc2"); passe(auto, (r) => r.w + .06, "#3d3e40"); } }
    passe(auto, (r) => r.w, plan ? "#f4f1ea" : fin ? "#56585a" : "#5e5f60");
    if (plan) return;
    passe((r) => r.d && r.w >= 6.5, () => .13, "#e4e1d8", [3, 4.5]);
    if (fin) for (const r of R) if (auto(r) && r.w >= 5) for (const [c, i, j] of [[r.c0, 0, 2], [r.c1, r.p.length - 2, r.p.length - 4]]) { if (!c) continue; const dx = r.p[j] - r.p[i], dz = r.p[j + 1] - r.p[i + 1], l = Math.hypot(dx, dz); if (l < 13) continue; const ux = dx / l, uz = dz / l, D = r.w / 2 + 3.2; ctx.strokeStyle = "#e9e7df"; ctx.lineCap = "butt"; ctx.lineWidth = .5; ctx.beginPath(); for (let s = -r.w / 2 + .45; s < r.w / 2 - .2; s += 1) { const x = r.p[i] - uz * s, z = r.p[i + 1] + ux * s; ctx.moveTo(x + ux * D, z + uz * D); ctx.lineTo(x + ux * (D + 2.8), z + uz * (D + 2.8)); } ctx.stroke(); ctx.lineCap = "round"; }
  }
  /* Deux anneaux nets autour du marcheur. Un seul est redessine par image, pour ne pas saccader. */
  solFin(x, z) {
    const { finPx, finM, moyPx, moyM } = this.opt, loin = (c, m) => !c || Math.hypot(x - c[0], z - c[1]) > m * .16;
    for (const [n, px, m, c] of [["fin", finPx, finM, this.finC], ["moy", moyPx, moyM, this.moyC]]) if (loin(c, m) || c[2] !== this.pretes) {
      let a = (this.anneaux ??= {})[n]; if (!a) { const cv = document.createElement("canvas"); cv.width = cv.height = px; a = this.anneaux[n] = new THREE.CanvasTexture(cv); Object.assign(a, { colorSpace: THREE.SRGBColorSpace, flipY: false, anisotropy: this.opt.aniso }); }
      this.peindre(a.image.getContext("2d"), px, x - m / 2, z - m / 2, m, { fin: true }); a.needsUpdate = true; commun[n].value = a; commun[n + "Pos"].value.set(x - m / 2, z - m / 2, m); this[n + "C"] = [x, z, this.pretes]; return; }
  }

  /* Moulures, balcons et stores d'un quartier : calcules seulement quand on s'en approche */
  *orner(q) {
    const G = q.G, S = this.style, geo = geoMur, murs = q.murs, pose = (g, m) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; o.matrixAutoUpdate = false; G.add(o); };
    const op = [], oc = [], om = [], ob = [], oi = [], fp = [], fc = [], ff = [], fi = [], fer = couleur("#23272a"), fr1 = (x) => x - Math.floor(x), al = (x, y) => { let a = fr1(x * .1031), b2 = fr1(y * .1031), c2 = a; const d = a * (b2 + 33.33) + b2 * (c2 + 33.33) + c2 * (a + 33.33); a += d; b2 += d; c2 += d; return fr1((a + b2) * c2); };
    const TE = [[.1, "#5a7391"], [.2, "#ae625a"], [.3, "#658f7c"], [.42, "#6f6f6f"], [1, "#cdbb9a"]];
    /* Moulures, balcons et stores d'un mur : p origine, (dx,dz) direction, (nx,nz) vers la rue */
    const orner = (p, dx, dz, L, y0, Hm, g, genre, col) => {
      const nx = dz, nz = -dx, pt = (s, o, y) => [p.x + dx * s + nx * o, y0 + y, p.y + dz * s + nz * o];
      const quad = (P, Yv, pierre) => { const e = op.length / 3; for (let n = 0; n < 4; n++) { op.push(...P[n]); om.push(0, Math.max(5, Yv), 1, Hm); oc.push(pierre.r * 255, pierre.g * 255, pierre.b * 255); ob.push(g, 0); } oi.push(e, e + 2, e + 1, e, e + 3, e + 2); };
      const profil = (s0, s1, l, pierre, bouts) => { for (let n = 0; n < l.length - 1; n++) { const [a, ya] = l[n], [b, yb] = l[n + 1]; quad([pt(s0, a, ya), pt(s1, a, ya), pt(s1, b, yb), pt(s0, b, yb)], ya, pierre); } if (bouts) { const y = l.map((q) => q[1]), o = Math.max(...l.map((q) => q[0])), a = Math.min(...y), b = Math.max(...y); quad([pt(s0, 0, a), pt(s0, o, a), pt(s0, o, b), pt(s0, 0, b)], a, pierre); quad([pt(s1, o, a), pt(s1, 0, a), pt(s1, 0, b), pt(s1, o, b)], a, pierre); } };
      const fine = (P, uv, type, r, k) => { const e = fp.length / 3; for (let n = 0; n < 4; n++) { fp.push(...P[n]); ff.push(uv[n][0], uv[n][1], type, r); fc.push(k.r * 255, k.g * 255, k.b * 255); } fi.push(e, e + 2, e + 1, e, e + 3, e + 2); };
      const clair = col.clone().multiplyScalar(1.1), h2 = hasard(g * 53); for (const c of "rgb") clair[c] = Math.min(1, clair[c]); 
      profil(-.02, L + .02, [[0, Hm - .78], [.09, Hm - .72], [.11, Hm - .5], [.3, Hm - .36], [.33, Hm - .18], [0, Hm - .12]], clair, true);
      const rdc = Hm > 6.5 ? 3.7 : 0; if (rdc) profil(0, L, [[0, 3.8], [.09, 3.86], [.09, 3.98], [0, 4.04]], clair, true);
      const nE = Math.max(1, Math.floor((Hm - rdc) / 3.05 + .25)), hE = (Hm - rdc) / nE;
      if (rdc && fr1(g * 17.3) < S.balcons && L > 2.6) for (let et = 0; et < nE; et++) { if (!(et === 1 || et === nE - 2 || fr1(g * 5.1) < .25) || et === 0 && nE > 1 && fr1(g * 5.1) >= .25) continue; const y = rdc + et * hE, a = .22, z = L - .22, o = .52; if (y + 1.2 > Hm - .8) continue; profil(a, z, [[0, y - .17], [.36, y - .14], [o, y - .03], [o, y + .03], [0, y + .03]], clair, true); const Y0 = y + .03, Y1 = y + 1, k = o - .05;
        fine([pt(a + .04, k, Y0), pt(z - .04, k, Y0), pt(z - .04, k, Y1), pt(a + .04, k, Y1)], [[0, 0], [z - a, 0], [z - a, .97], [0, .97]], 0, h2, fer); for (const s of [a + .04, z - .04]) fine([pt(s, 0, Y0), pt(s, k, Y0), pt(s, k, Y1), pt(s, 0, Y1)], [[0, 0], [k, 0], [k, .97], [0, .97]], 0, h2, fer); }
      if (rdc && genre < .5) { const nV = Math.max(1, Math.floor(L / 3.6)), lV = L / nV; if (lV > 2.4) for (let v = 0; v < nV; v++) { const r = al(v, g * 77); if (r >= .545) continue; const k = couleur(TE.find((q) => r < q[0])[1]).multiplyScalar(.75), h3 = fr1(r * 37), a = v * lV + .2, z = (v + 1) * lV - .2;
        if (h3 < .42) { const o = 1.15; fine([pt(a, o, 2.52), pt(z, o, 2.52), pt(z, .02, 3), pt(a, .02, 3)], [[0, .1], [z - a, .1], [z - a, 1], [0, 1]], 1, h2, k); fine([pt(a, o, 2.3), pt(z, o, 2.3), pt(z, o, 2.52), pt(a, o, 2.52)], [[0, -.2], [z - a, -.2], [z - a, .02], [0, .02]], 1, h2, k); for (const s of [a, z]) fine([pt(s, .02, 2.52), pt(s, o, 2.52), pt(s, o, 2.52), pt(s, .02, 3)], [[.33, .1], [.33, .1], [.33, .1], [.33, 1]], 1, 0, k); }
        else if (h3 > .72) { const s = v * lV + .1; fine([pt(s, .16, 2.95), pt(s, .64, 2.95), pt(s, .64, 3.39), pt(s, .16, 3.39)], [[-.24, -.22], [.24, -.22], [.24, .22], [-.24, .22]], 2, h3, k); } } }
    };
    q.murs = null; let nb = 0; for (const [p, dx, dz, L, ...reste] of murs) { if (++nb % 40 === 0) yield; if (!this.dansBat(p.x + dx * L / 2 + dz * .7, p.y + dz * L / 2 - dx * .7)) orner(p, dx, dz, L, ...reste); }
    q.orne = []; yield; if (oi.length) { const n = G.children.length; pose(geo(op, [["color", oc], ["mur", om, 4], ["bat", ob, 2]], oi), mMur); if (fi.length) { const g = geo(fp, [["color", fc], ["fin", ff, 4]], fi); g.computeVertexNormals(); pose(g, mFin); G.children.at(-1).customDepthMaterial = mFinOmbre; } q.orne = G.children.slice(n); for (const o of q.orne) o.updateMatrixWorld(true); }
  }
  *construire(t, i, j) { // rend la main regulierement : voir maj()
    const c = this.cote / Q, x0 = t.x0 + i * c, z0 = t.z0 + j * c, G = new THREE.Group(), k = this.k, u = { carte: { value: VIDE }, eau: { value: VIDE }, cadre: { value: new THREE.Vector4(0, 0, 1, 0) }, photo: { value: 0 } }, q = { t, i, j, chem: [], murs: [], x: x0 + c / 2, z: z0 + c / 2, u, G };
    { const n = NC + 1, p = [], s = [], id = []; for (let b = 0; b < n; b++) for (let a = 0; a < n; a++) { p.push(x0 + a / NC * c, t.d[(j * NC + b) * ND + i * NC + a] / 10, z0 + b / NC * c); s.push(a / NC, b / NC); if (a < NC && b < NC) { const v = b * n + a; id.push(v, v + n, v + 1, v + n, v + n + 1, v + 1); } }
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("place", new THREE.Float32BufferAttribute(s, 2)); g.setIndex(id); g.computeVertexNormals(); const m = new THREE.Mesh(g, matSol(u)); m.receiveShadow = true; G.add(m); } yield;
    if (t.eau.some(({ bb }) => bb[2] > x0 && bb[0] < x0 + c && bb[3] > z0 && bb[1] < z0 + c)) { const n = 512, cv = document.createElement("canvas"); cv.width = cv.height = n; const g = cv.getContext("2d", { willReadFrequently: true }); g.setTransform(n / c, 0, 0, n / c, -x0 * n / c, -z0 * n / c); g.fillStyle = "#fff"; for (const { r } of t.eau) { g.beginPath(); for (const p of r) { for (let i = 0; i < p.length; i += 2) i ? g.lineTo(p[i], p[i + 1]) : g.moveTo(p[0], p[1]); g.closePath(); } g.fill("evenodd"); }
      const d = g.getImageData(0, 0, n, n).data, o = new Uint8Array(n * n); for (let i = 0; i < o.length; i++) o[i] = d[i * 4 + 3]; const e = new THREE.DataTexture(o, n, n, THREE.RedFormat); e.magFilter = e.minFilter = THREE.LinearFilter; e.needsUpdate = true; u.eau.value = e; yield; }
    // batiments
    const mp = [], mc = [], mm = [], mb = [], mi = [], tp = [], tc = [], ts = [], ti = [], col = new THREE.Color(), S = this.style, murs = S.murs.map(couleur), toits = S.toits.map(couleur), tuile = (x, y, z, a) => { tp.push(x, y, z); ts.push((x - x0) / c, (z - z0) / c); tc.push(a.r * 255, a.g * 255, a.b * 255); };
    let nb = 0; for (const b of t.bats[j * Q + i]) { if (++nb % 25 === 0) yield;
      const r0 = b.r[0], g = hasard(r0[0] + r0[1] * 1.7), y0 = b.g / 10, h = b.h / 10, H = h - y0; const cs = b.c?.split(";")[0].trim(); if (cs && (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(cs) || cs.toLowerCase() in THREE.Color.NAMES)) { try { col.set(cs.toLowerCase()); const m = (col.r + col.g + col.b) / 3; col.lerp(couleur("#b9b2a6"), Math.max(Math.abs(col.r - m), Math.abs(col.g - m), Math.abs(col.b - m)) > .12 ? .6 : .2); } catch { col.copy(murs[0]); } } else col.copy(b.k === 1 ? couleur("#c3c4c2") : b.k === 2 ? couleur("#e2d8c4") : murs[g * murs.length | 0]).multiplyScalar(.93 + hasard(g * 99) * .14);
      const an = b.r.map((r, n) => { const v = []; for (let i = 0; i < r.length; i += 2) v.push(new THREE.Vector2(t.x0 + r[i] * k, t.z0 + r[i + 1] * k)); if (THREE.ShapeUtils.isClockWise(v) === (n === 0)) v.reverse(); return v; }), A = Math.abs(THREE.ShapeUtils.area(an[0])), pente = an[0].length === 4 && an.length === 1 && A < 650 && H < 30 && b.k !== 1, haut = pente ? h : h + .45;
      let teinte = null; const q0 = q; for (const v of an) for (let n = 0; n < v.length; n++) { const p = v[n], o = v[(n + 1) % v.length], L = p.distanceTo(o), e = mp.length / 3; if (L < .05) continue; mp.push(p.x, y0, p.y, o.x, y0, o.y, o.x, haut, o.y, p.x, haut, p.y); mm.push(0, 0, L, haut - y0, L, 0, L, haut - y0, L, haut - y0, L, haut - y0, 0, haut - y0, L, haut - y0); for (let q = 0; q < 4; q++) { mc.push(col.r * 255, col.g * 255, col.b * 255); mb.push(g, b.k ?? 0); } mi.push(e, e + 2, e + 1, e, e + 3, e + 2);
        const Hm = haut - y0; if (L > 2.2 && Hm > 5 && Hm <= 38 && b.k !== 1 && (b.k ?? 0) < 1.8) { const dx = (o.x - p.x) / L, dz = (o.y - p.y) / L; q0.murs.push([p, dx, dz, L, y0, Hm, g, b.k ?? 0, teinte ??= col.clone()]); } }
      if (nb % 25 === 12) yield; if (H > 5 && A > 45 && A < 2500 && b.k !== 1) for (let n = 0, m = 1 + (hasard(g * 71) * 3 | 0); n < m; n++) { const v = an[0], w = v[hasard(g * 13 + n) * v.length | 0], o = v[hasard(g * 41 + n * 3) * v.length | 0]; let X = 0, Z = 0; for (const p of v) { X += p.x / v.length; Z += p.y / v.length; } const f = .3 + hasard(g + n) * .3, x = X + ((w.x + o.x) / 2 - X) * f, z = Z + ((w.y + o.y) / 2 - Z) * f; if (dedans(v, x, z)) q.chem.push([x, h - .2, z, Math.atan2(v[1].y - v[0].y, v[1].x - v[0].x) * -1, .6 + hasard(g * 3 + n) * 1.1, 1.7 + hasard(g * 7 + n) * 1.1 + (pente ? 1 : 0), col.clone().lerp(couleur("#9a5f45"), S === STYLES.moderne ? 0 : .45)]); }
      const e = tp.length / 3, ct = toits[hasard(g * 31) * toits.length | 0], v = an[0];
      if (pente) { const a = v[0].distanceTo(v[1]) + v[2].distanceTo(v[3]) < v[1].distanceTo(v[2]) + v[3].distanceTo(v[0]) ? 0 : 1, [p, q, r, s] = [0, 1, 2, 3].map((n) => v[(n + a) % 4]), m1 = p.clone().lerp(q, .5), m2 = r.clone().lerp(s, .5), l = p.distanceTo(q), D = m1.distanceTo(m2), f = Math.min(.42, l * .3 / Math.max(D, .1)), y = h + Math.min(3.6, l * .2), n1 = m1.clone().lerp(m2, f), n2 = m2.clone().lerp(m1, f); for (const w of [p, q, r, s]) tuile(w.x, h, w.y, ct); tuile(n1.x, y, n1.y, ct); tuile(n2.x, y, n2.y, ct); ti.push(e, e + 1, e + 4, e + 1, e + 2, e + 5, e + 1, e + 5, e + 4, e + 2, e + 3, e + 5, e + 3, e, e + 4, e + 3, e + 4, e + 5); }
      else { const plat = S === STYLES.provence || S === STYLES.haussmann ? ct : couleur("#a8a49b").lerp(ct, .3); for (const w of an.flat()) tuile(w.x, h, w.y, plat); for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(an[0], an.slice(1))) ti.push(e + a, e + c, e + b); }
    }
    const geo = geoMur, pose = (g, m) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; G.add(o); };
    yield; if (mi.length) { pose(geo(mp, [["color", mc], ["mur", mm, 4], ["bat", mb, 2]], mi), mMur); yield; yield; pose(geo(tp, [["color", tc], ["place", ts, 2]], ti), matToit(u)); }
    yield; // ponts
    { const p = [], cl = [], id = [], gris = couleur("#77777a"), pi = couleur("#c9c0ae"); for (const r of t.ponts) { const mx = r.p[0], mz = r.p[1]; if (mx < x0 || mx >= x0 + c || mz < z0 || mz >= z0 + c) continue; const n = r.z.length, w = r.w / 2 + (r.k ? 0 : 1.4); for (let i = 0; i < n; i++) { const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), dx = r.p[2 * b] - r.p[2 * a], dz = r.p[2 * b + 1] - r.p[2 * a + 1], l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l, y = r.z[i] / 10 + .06; const o = p.length / 3; for (const [s, h, q] of [[-w, -1.3, pi], [-w, .02, pi], [-r.w / 2, .02, pi], [-r.w / 2, 0, gris], [r.w / 2, 0, gris], [r.w / 2, .02, pi], [w, .02, pi], [w, -1.3, pi]]) { p.push(r.p[2 * i] + nx * s, y + h, r.p[2 * i + 1] + nz * s); cl.push(q.r * 255, q.g * 255, q.b * 255); } if (i < n - 1) for (const s of [0, 1, 3, 5, 6]) id.push(o + s, o + s + 8, o + s + 1, o + s + 1, o + s + 8, o + s + 9); } } if (id.length) pose(geo(p, [["color", cl]], id), mPont); }
    // arbres et lampadaires
    // cheminees et edicules sur les toits
    if (q.chem.length) { const m = q.cheminees = new THREE.InstancedMesh(gChemLoin, mChem, q.chem.length), M = new THREE.Matrix4(); q.chem.forEach(([x, y, z, a, s, h, c], n) => { M.makeRotationY(a).scale(new THREE.Vector3(s, h, .55 + s * .2)).setPosition(x, y, z); m.setMatrixAt(n, M); m.setColorAt(n, c); }); m.castShadow = m.receiveShadow = true; G.add(m); }
    const M = new THREE.Matrix4(), qq = new THREE.Quaternion(), Yv = new THREE.Vector3(0, 1, 0), ar = t.arbres[j * Q + i], na = Math.floor(ar.length / 3 * this.opt.arbres); if (na) { const m = q.arbres = new THREE.InstancedMesh(gArbreLoin, mArbre, na); for (let n = 0; n < na; n++) { if (n % 250 === 249) yield; const x = ar[n * 3], z = ar[n * 3 + 1], h = ar[n * 3 + 2], s = hasard(x + z), l = Math.min(h, 4.5 + h * .55) * (.95 + s * .3); M.compose(new THREE.Vector3(x, this.sol(x, z) - .1, z), qq.setFromAxisAngle(Yv, s * 6.3), new THREE.Vector3(l, h, l)); m.setMatrixAt(n, M); m.setColorAt(n, col.setHSL(.24 + s * .06, .12, .78 + hasard(s) * .2)); } m.castShadow = true; m.receiveShadow = true; G.add(m); }
    yield; const rp = t.rues.filter((r) => r.k === 0 && !r.z && r.bb[2] > x0 - 9 && r.bb[0] < x0 + c + 9 && r.bb[3] > z0 - 9 && r.bb[1] < z0 + c + 9);
    const surRue = (x, z, moi, g) => { for (const r of rp) { const e = r.w / 2 + g; if (r === moi || x < r.bb[0] - e || x > r.bb[2] + e || z < r.bb[1] - e || z > r.bb[3] + e) continue; for (let i = 0; i < r.p.length - 2; i += 2) { const ax = r.p[i], az = r.p[i + 1], dx = r.p[i + 2] - ax, dz = r.p[i + 3] - az, s = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(x - ax - s * dx, z - az - s * dz) < e) return true; } } return false; };
    const lp = []; for (const r of t.rues) if (r.k === 0 && r.w >= 5 && !r.z && r.bb[2] > x0 && r.bb[0] < x0 + c && r.bb[3] > z0 && r.bb[1] < z0 + c) { let s = 14, cote = 1; for (let n = 0; n < r.p.length - 2; n += 2) { const ax = r.p[n], az = r.p[n + 1], dx = r.p[n + 2] - ax, dz = r.p[n + 3] - az, l = Math.hypot(dx, dz); for (; s < l; s += 27) { cote = -cote; const w = (r.w / 2 + .7) * cote, x = ax + dx / l * s - dz / l * w, z = az + dz / l * s + dx / l * w; if (x >= x0 && x < x0 + c && z >= z0 && z < z0 + c && !this.dansBat(x, z) && !surRue(x, z, r, .2)) lp.push([x, z, Math.atan2(dx / l * cote, -dz / l * cote) + Math.PI / 2 + Math.PI / 2]); } s -= l; } }
    yield; const vo = []; for (const r of t.rues) if (r.k === 0 && r.w >= 6.4 && !r.z && (r.n || t.hors) && r.bb[2] > x0 && r.bb[0] < x0 + c && r.bb[3] > z0 && r.bb[1] < z0 + c) for (const cote of r.w >= 8 ? [1, -1] : [1]) for (let n = 0; n < r.p.length - 2; n += 2) { const ax = r.p[n], az = r.p[n + 1], dx = r.p[n + 2] - ax, dz = r.p[n + 3] - az, l = Math.hypot(dx, dz); for (let s = 13; s < l - 12; s += 5.7) { const w = (r.w / 2 - 1.02) * cote, x = ax + dx / l * s - dz / l * w, z = az + dz / l * s + dx / l * w, f = hasard(x * .7 + z); if (f > .5 || x < x0 || x >= x0 + c || z < z0 || z >= z0 + c || (this.eviter ?? []).some(([a, b]) => Math.hypot(a - x, b - z) < 17) || this.dansBat(x, z) || surRue(x, z, r, .9)) continue; vo.push([x, z, Math.atan2(-dx * cote, -dz * cote), f * 2]); } }
    if (vo.length) { yield; const o = q.autos = new THREE.InstancedMesh(gVoitureLoin, mVoiture, vo.length); vo.forEach(([x, z, a, f], n) => { const s = Math.sin(a), k = Math.cos(a), av = this.sol(x - s * 1.3, z - k * 1.3), ar = this.sol(x + s * 1.3, z + k * 1.3); M.makeRotationFromEuler(new THREE.Euler(Math.atan2(av - ar, 2.6), a, 0, "YXZ")).setPosition(x, (av + ar) / 2 + .02, z); o.setMatrixAt(n, M); o.setColorAt(n, TEINTES_AUTO[f * TEINTES_AUTO.length | 0]); this.obstacle(t, x, z, a, .92, 2.08); }); o.castShadow = o.receiveShadow = true; G.add(o); }
    if (lp.length) for (const [g, m] of [[gLampe, mLampe], [gFeu, mFeu]]) { const o = new THREE.InstancedMesh(g, m, lp.length); lp.forEach(([x, z, a], n) => { M.compose(new THREE.Vector3(x, this.sol(x, z), z), qq.setFromAxisAngle(Yv, a), new THREE.Vector3(1, 1, 1)); o.setMatrixAt(n, M); }); o.castShadow = m === mLampe; G.add(o); }
    G.traverse((o) => { o.matrixAutoUpdate = false; }); return q;
  }
  async fond(q) { // photo d'ensemble si elle existe, sinon sol dessine
    const { t, i, j, u } = q, c = this.cote / Q;
    const im = await (t.photo ??= this.source.photo(ZT, t.X, t.Y).then((b) => b && this.texture(b)).catch(() => null)); if (q.mort) return;
    if (im) { if (!q.det) { u.carte.value = im; u.cadre.value.set(i / Q, j / Q, 1 / Q, 0); } u.photo.value = 1; q.ens = im; }
    else { const cv = document.createElement("canvas"); cv.width = cv.height = this.opt.fondPx; this.peindre(cv.getContext("2d"), cv.width, t.x0 + i * c, t.z0 + j * c, c, { fond: "#bdb6a8", fin: false }); u.carte.value = q.pro = this.texture(cv); }
  }
  texture(b) { const x = new THREE.Texture(b); Object.assign(x, { flipY: false, colorSpace: THREE.SRGBColorSpace, anisotropy: this.opt.aniso, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); x.needsUpdate = true; return x; }
  async detail(q, oui) {
    if (oui === !!q.det) return; if (!oui) { q.det = null; q.u.carte.value = q.ens ?? VIDE; q.u.cadre.value.set(q.i / Q, q.j / Q, 1 / Q, 0); q.dTex?.dispose(); q.dTex = null; return; }
    if (!q.ens || q.absent) return; const jet = q.det = {}; const b = await this.source.photo(16, q.t.X * Q + q.i, q.t.Y * Q + q.j).catch(() => null); if (q.mort || q.det !== jet) return; if (!b) { q.det = null; q.absent = true; return; } q.dTex = this.texture(b); this.change++; q.u.carte.value = q.dTex; q.u.cadre.value.set(0, 0, 1, 0);
  }
  jeter(q) { q.mort = true; this.groupe.remove(q.G); q.G.traverse((o) => { if (o.geometry && !COMMUNES.has(o.geometry)) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); }); q.pro?.dispose(); q.dTex?.dispose(); if (q.u.eau.value !== VIDE) q.u.eau.value.dispose(); }
  /* A appeler a chaque image : construit pendant `budget` ms au plus, puis reprend a l'image suivante */
  maj(x, z, rayon, nDetail, budget = 4) {
    const fin = performance.now() + budget;
    const c = this.cote / Q, cx = Math.floor((this.ox + x / this.cote) * Q), cy = Math.floor((this.oy + z / this.cote) * Q), n = Math.ceil(rayon / c); let mieux = null, dm = 1e9, reste = 0;
    for (let b = -n; b <= n; b++) for (let a = -n; a <= n; a++) { const X = cx + a, Y = cy + b, qx = ((X + .5) / Q - this.ox) * this.cote, qz = ((Y + .5) / Q - this.oy) * this.cote, d = Math.hypot(qx - x, qz - z); if (d > rayon) continue; const cle = X + "/" + Y; if (this.quartiers.has(cle)) continue; if (this.encours?.cle === cle) { reste++; continue; } const TX = Math.floor(X / Q), TY = Math.floor(Y / Q), t = this.tuiles.get(TX + "-" + TY); if (!t) { this.chargerTuile(TX, TY); reste++; continue; } if (t.vide) continue; reste++; if (t.pret && d < dm) { dm = d; mieux = [cle, t, X - TX * Q, Y - TY * Q]; } }
    if (!this.encours && mieux) this.encours = { cle: mieux[0], g: this.construire(mieux[1], mieux[2], mieux[3]) };
    if (this.ornant) { if (!this.quartiers.has(this.ornant.cle) || this.ornant.gen !== this.gen) this.ornant = null; } else { let p = null, d = 300; for (const [cle, q] of this.quartiers) if (q.murs?.length && q.d < d) { d = q.d; p = { cle, q }; } if (p && (!this.encours || p.q.d < dm)) this.ornant = { cle: p.cle, gen: this.gen, g: this.orner(p.q) }; }
    if (this.ornant) { do { if (this.ornant.g.next().done) { this.ornant = null; this.change++; break; } } while (performance.now() < fin); }
    else if (this.encours) do { const { done, value } = this.encours.g.next(); if (done) { this.quartiers.set(this.encours.cle, value); this.groupe.add(value.G); value.G.updateMatrixWorld(true); this.fond(value); this.encours = null; this.change++; break; } } while (performance.now() < fin);
    const l = []; for (const [k, q] of this.quartiers) { q.d = Math.hypot(q.x - x, q.z - z); if (q.d > rayon + c * 1.2) { this.jeter(q); this.quartiers.delete(k); } else { l.push(q); if (q.orne?.length) { const v = q.d < 300; if (q.orne[0].visible !== v) { for (const o of q.orne) o.visible = v; this.change++; } } if (q.cheminees) q.cheminees.geometry = q.d < 300 ? gChem : gChemLoin; if (q.autos) { const g = q.d < 260 ? gVoiture : gVoitureLoin; if (q.autos.geometry !== g) { q.autos.geometry = g; this.change++; } } if (q.arbres) { const g = q.d < 170 ? gArbre : q.d < 420 ? gArbreMoy : gArbreLoin; if (q.arbres.geometry !== g) { q.arbres.geometry = g; this.change++; } } } }
    l.sort((a, b) => a.d - b.d).forEach((q, i) => { if (i < nDetail) this.detail(q, true); else if (i > nDetail + 2) this.detail(q, false); });
    for (const [k, t] of this.tuiles) if ((t.pret || t.vide) && Math.hypot(t.x0 + this.cote / 2 - x, t.z0 + this.cote / 2 - z) > rayon + this.cote * 1.6) { t.photo?.then((p) => p?.dispose()); this.tuiles.delete(k); }
    return reste;
  }
}
const mPont = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide });
