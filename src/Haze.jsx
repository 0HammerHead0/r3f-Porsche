/* eslint-disable react/no-unknown-property */
import { AdditiveBlending } from 'three'
// Integrate illuminated dust between the back wall and the car. Project each
// sample onto the window along the same sun vector as the Cycles bake.
export default function Haze() {
  return (
    <mesh position={[0, 2.6, -2.12]}>
      <planeGeometry args={[16, 5.2]} />
      <shaderMaterial
        transparent
        depthWrite={false}
        blending={AdditiveBlending}
        vertexShader={`
 varying vec3 pos;
 void main(){
   pos=(modelMatrix*vec4(position,1.)).xyz;
   gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
 }`}
        fragmentShader={`
 varying vec3 pos;
 void main(){
   vec3 ray=normalize(pos-cameraPosition);
   if(ray.z>=-.04)discard;
   float span=min(12.,(-8.-pos.z)/ray.z);
   float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
   float density=0.;
   for(int i=0;i<32;i++){
     vec3 p=pos+ray*span*(float(i)+jitter)/32.;
     vec2 uv=p.xy+vec2(.43,.45)*(p.z+8.)-vec2(1.,2.45);
     vec2 edge=min(uv,vec2(5.,2.)-uv);
     vec2 grid=abs(fract(uv*2.+.5)-.5);
     float beam=smoothstep(-.07,.08,min(edge.x,edge.y))*smoothstep(.01,.13,min(grid.x,grid.y));
     density+=beam*smoothstep(0.,.25,8.-abs(p.x));
   }
   density*=smoothstep(.08,.48,-ray.z)*smoothstep(0.,.42,pos.y)*smoothstep(0.,.5,cameraPosition.z-pos.z);
   float focus=pow(max(dot(ray,normalize(vec3(.43,.45,-1.))),0.),12.);
   gl_FragColor=vec4(vec3(1.,.68,.36)*density*span/32.*(.029+.21*focus),1.);
 }`}
      />
    </mesh>
  )
}
