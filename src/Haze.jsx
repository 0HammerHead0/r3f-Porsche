/* eslint-disable react/no-unknown-property */
import { useMemo, useRef } from 'react'
import { useCurrentSheet } from '@theatre/r3f'
import { useFrame, useLoader } from '@react-three/fiber'
import { AdditiveBlending, DoubleSide, TextureLoader } from 'three'

// Keep leaks local to the gallery edge. Animate on tour frames only so the
// stationary opening and closing shots can still sleep.
export default function Haze() {
  const sheet = useCurrentSheet()
  const stone = useLoader(TextureLoader, '/textures/concrete-color.webp')
  const rain = useRef()
  const mist = useRef()
  const drops = useMemo(() => {
    const positions = []
    for (let i = 0; i < 110; i++) {
      const x = (i % 2 === 0 ? -3.5 : 3.95) + 0.44 * Math.sin(i * 73.71)
      const z = -5.4 + 0.38 * Math.cos(i * 19.4)
      const y = (i * 1.618) % 4
      positions.push(x, y, z, x, y, z)
    }
    return new Float32Array(positions)
  }, [])
  useFrame(({ clock }) => {
    const t = sheet.sequence.position
    rain.current.visible = t > 0.01 && t < 12
    rain.current.material.uniforms.time.value = clock.elapsedTime
    mist.current.material.uniforms.time.value = clock.elapsedTime
  })
  return (
    <>
      <lineSegments ref={rain} frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[drops, 3]} />
        </bufferGeometry>
        <shaderMaterial
          transparent
          depthWrite={false}
          uniforms={{ time: { value: 0 } }}
          vertexShader={`
     uniform float time;
     varying float opacity;
     void main(){
       vec3 p=position;
       p.y=mod(p.y-time*(4.8+.7*sin(p.x*16.)),4.);
       p.y+=float(gl_VertexID%2)*.095;
       opacity=.35*smoothstep(.1,.6,p.y)*smoothstep(0.,.6,4.-p.y);
       gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
     }`}
          fragmentShader={`
       varying float opacity;
       void main(){gl_FragColor=vec4(.46,.61,.69,opacity);}
     `}
        />
      </lineSegments>
      <mesh ref={mist} position={[0.9, 1.85, -5.6]}>
        <planeGeometry args={[12, 3.7]} />
        <shaderMaterial
          transparent
          depthWrite={false}
          side={DoubleSide}
          blending={AdditiveBlending}
          uniforms={{ grain: { value: stone }, time: { value: 0 } }}
          vertexShader={`
       varying vec2 v;
       void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
     `}
          fragmentShader={`
       uniform sampler2D grain;
       uniform float time;
       varying vec2 v;
       void main(){
         vec2 p=v*2.-1.;
         float cloud=texture2D(grain,v*vec2(.45,.22)+time*.008,3.).r;
         float smoke=texture2D(grain,v*.25-time*.004,4.).g;
         float fade=smoothstep(0.,.35,1.-abs(p.x))*smoothstep(0.,.24,1.-abs(p.y));
         float shafts=exp(-pow(abs(abs(p.x+.16)-.62)*6.,2.));
         float haze=.21*exp(-abs(p.y+.7)*3.)+.32*shafts;
         gl_FragColor=vec4(vec3(.52,.67,.75)*fade*haze*cloud*smoke,1.);
       }`}
        />
      </mesh>
    </>
  )
}
