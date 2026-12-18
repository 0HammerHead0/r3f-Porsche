/* eslint-disable react/no-unknown-property */
import { useLoader } from '@react-three/fiber'
import { AdditiveBlending, BackSide, TextureLoader } from 'three'

export default function Haze() {
  const stone = useLoader(TextureLoader, '/textures/concrete-color.webp')
  return (
    <mesh position={[0, 2, 0]}>
      <cylinderGeometry args={[7.6, 7.6, 4, 64, 1, true]} />
      <shaderMaterial
        transparent
        depthWrite={false}
        side={BackSide}
        blending={AdditiveBlending}
        uniforms={{ grain: { value: stone } }}
        vertexShader={`
       varying vec2 v;
       void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
     `}
        fragmentShader={`
       uniform sampler2D grain;
       varying vec2 v;
       void main(){
         vec2 p=vec2(v.x*6.,v.y);
         float cloud=texture2D(grain,p*vec2(.5,.34),3.).r;
         float smoke=texture2D(grain,p*vec2(1.,.39),3.).g;
         float swirl=smoothstep(.19,.58,cloud*.6+smoke*.4);
         float bank=exp(-abs(p.y-.14-.16*swirl)*4.8);
         float fade=smoothstep(0.,.27,p.y)*smoothstep(0.,.36,1.-p.y);
         float haze=fade*(.009+.061*bank)*(.18+swirl);
         haze*=.78+.22*sin(v.x*37.699);
         gl_FragColor=vec4(vec3(.68,.77,.85)*haze,1.);
       }`}
      />
    </mesh>
  )
}
