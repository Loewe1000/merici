// Das Meer von oben: Mondglanz, flaches Wasser und Schaum um Land, Kästchen. Eine Fläche mit eigenem Shader.
import * as THREE from "three";

export const VIEL = 16; // so viel Land passt hinein
export function baueWasser() {
  const m = new THREE.ShaderMaterial({
    uniforms: {
      zeit: { value: 0 },
      feld: { value: new THREE.Vector4() },
      mond: { value: new THREE.Vector2() },
      land: { value: Array.from({ length: VIEL }, () => new THREE.Vector3(99, 99, 0.5)) },
      ufer: { value: -9 },
      licht: { value: Array.from({ length: 3 }, () => new THREE.Vector3(99, 99, 0)) },
      gitter: { value: 1 },
    },
    vertexShader: "varying vec2 p; void main(){ vec4 q=modelMatrix*vec4(position,1.); p=q.xz; gl_Position=projectionMatrix*viewMatrix*q; }",
    fragmentShader: `varying vec2 p; uniform float zeit,ufer,gitter; uniform vec4 feld; uniform vec2 mond; uniform vec3 land[${VIEL}];
      uniform vec3 licht[3];
      float z(vec2 q){ return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453); }
      float n(vec2 q){ vec2 i=floor(q),f=fract(q); f=f*f*(3.-2.*f);
        return mix(mix(z(i),z(i+vec2(1,0)),f.x),mix(z(i+vec2(0,1)),z(i+vec2(1,1)),f.x),f.y); }
      void main(){
        float t=zeit;
        float a=n(p*.45+vec2(t*.04,-t*.03)), b=n(p*1.3+vec2(-t*.12,t*.09)),
          c=.62*n(mat2(.8,.6,-.6,.8)*p*vec2(2.4,5.)+vec2(t*.22,t*.16))+.38*n(p*vec2(4.7,10.3)-vec2(t*.2,-t*.3));
        vec2 mi=(feld.xy+feld.zw)*.5, ha=(feld.zw-feld.xy)*.5;
        float raus=length(max(abs(p-mi)-ha,0.));
        vec3 f=mix(vec3(.004,.026,.066),vec3(.008,.068,.122),a*.7+b*.3);
        f=mix(f,vec3(.005,.022,.052),smoothstep(.2,4.5,raus)*.8);
        // kurze Wellenstriche
        f+=vec3(.05,.13,.17)*smoothstep(.62,.86,c)*smoothstep(.3,.9,b)*.55;
        // Mondglanz
        vec2 dm=(p-mond)*vec2(.46,.2); float g=exp(-dot(dm,dm));
        float gl=smoothstep(.6,.92,n(p*vec2(3.,11.)+vec2(t*.35,t*.5))*.62+n(p*vec2(6.,21.)-vec2(t*.3,t*.7))*.5);
        f+=vec3(1.,.93,.72)*g*(gl*.5+.03);
        // Licht der Türme auf dem Wasser
        for(int i=0;i<3;i++){ vec2 d=p-licht[i].xy;
          f+=vec3(1.,.62,.2)*licht[i].z*(.2*exp(-dot(d,d)*.7)+.045*smoothstep(.55,.8,c)*exp(-dot(d,d)*.22)); }
        // Land: flach, Schatten, Schaum
        float schaum=0.;
        for(int i=0;i<${VIEL};i++){
          vec2 v=p-land[i].xy; float q=length(v); if(q>3.) continue;
          float d=q-land[i].z+.035*sin(atan(v.y,v.x)*5.+float(i)*2.);
          f=mix(f,vec3(.02,.24,.27),exp(-max(d,0.)*3.4)*.75);
          f*=1.-.45*smoothstep(.55,.0,length(v-vec2(.24,.14))-land[i].z*.75);
          float w=fract(t*.16+float(i)*.37);
          schaum+=smoothstep(.045,.0,abs(d-.05))*.8+smoothstep(.035,.0,abs(d-.08-w*.34))*(1.-w)*.4;
        }
        float du=p.x-ufer-.16*sin(p.y*1.1+1.)-.07*sin(p.y*2.7);
        f=mix(f,vec3(.02,.22,.25),exp(-max(du,0.)*2.6)*.7);
        f+=vec3(.8,.95,.95)*min(schaum,1.)*.3*(.65+.35*b);
        // Kästchen
        vec2 k=p-feld.xy, br=fwidth(k), l=abs(fract(k-.5)-.5)/br;
        vec2 dr=step(-.02,k)*step(k,feld.zw-feld.xy+.02);
        float li=max((1.-min(l.x/1.1,1.)),(1.-min(l.y/1.1,1.)))*dr.x*dr.y;
        vec2 e=abs(fract(k-.5)-.5); float pu=(1.-smoothstep(.028,.045,length(e)))*dr.x*dr.y;
        f+=vec3(.55,.86,.95)*(li*.085+pu*.12)*gitter;
        gl_FragColor=vec4(f,1.);
        #include <colorspace_fragment>
      }`,
  });
  const netz = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), m);
  netz.rotation.x = -Math.PI / 2;
  netz.position.y = -0.03;
  return netz;
}
