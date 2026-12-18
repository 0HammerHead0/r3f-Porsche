/* eslint-disable react/no-unknown-property */
import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useLoader, useThree } from '@react-three/fiber'
import { AdditiveBlending, BackSide, TextureLoader, Vector3 } from 'three'

export default function Haze() {
  const invalidate = useThree((state) => state.invalidate)
  const previous = useRef(new Vector3())
  const speed = useRef(0)

  // Theatre already invalidates on movement. Keep a lower cadence at rest.
  useEffect(() => {
    const timer = setInterval(() => {
      if (!document.hidden) invalidate()
    }, 1000 / 24)
    return () => {
      clearInterval(timer)
    }
  }, [invalidate])
  const stone = useLoader(TextureLoader, '/textures/concrete-color.webp')
  // Keep the same uniform object bound across canvas resizes.
  const uniforms = useMemo(() => ({ grain: { value: stone }, weatherTime: { value: 0 } }), [stone])
  const rain = useRef()
  const mist = useRef()
  const drops = useMemo(() => {
    const positions = []
    for (let i = 0; i < 184; i++) {
      const x = (i % 2 === 0 ? -3.5 : 3.95) + 0.83 * Math.sin(i * 73.71)
      const z = (i % 4 < 2 ? -5.4 : 5.4) + 0.38 * Math.cos(i * 19.4)
      const y = (i * 1.618) % 4
      positions.push(x, y, z, x, y, z)
    }
    return new Float32Array(positions)
  }, [])
  useFrame(({ camera }, delta) => {
    // Only the active camera sees the moving weather layer.
    camera.layers.enable(1)
    rain.current.layers.set(1)
    mist.current.layers.set(1)
    // Integrate velocity instead of scaling absolute time, so changes in
    // camera speed cannot rewind the rain or jump the fog forward.
    const travel = previous.current.distanceTo(camera.position)
    previous.current.copy(camera.position)
    const dt = Math.min(delta, 0.1)
    const velocity = travel > 1.8 || delta > 0.25 ? 0 : travel / Math.max(delta, 0.001)
    speed.current += (Math.min(velocity, 8) - speed.current) * (1 - Math.exp(-dt * 8))
    uniforms.weatherTime.value += dt * (0.42 + speed.current * 0.17)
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
          uniforms={uniforms}
          vertexShader={`
     uniform float weatherTime;
     varying float opacity;
     void main(){
       vec3 p=position;
       p.y=mod(p.y-weatherTime*(4.8+.7*sin(p.x*16.)),4.);
       float tail=float(gl_VertexID%2);
       p.y+=tail*(.11+.055*sin(p.z*42.));
       p.x+=tail*.009;
       opacity=(1.-tail)*(.32+.15*sin(p.x*35.))*smoothstep(.1,.6,p.y)*smoothstep(0.,.6,4.-p.y);
       gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
     }`}
          fragmentShader={`
       varying float opacity;
       void main(){gl_FragColor=vec4(.46,.61,.69,opacity);}
     `}
        />
      </lineSegments>
      <mesh ref={mist} position={[0, 2, 0]}>
        <cylinderGeometry args={[7.6, 7.6, 4, 64, 1, true]} />
        <shaderMaterial
          transparent
          depthWrite={false}
          side={BackSide}
          blending={AdditiveBlending}
          uniforms={uniforms}
          vertexShader={`
       varying vec2 v;
       void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
     `}
          fragmentShader={`
       uniform sampler2D grain;
       uniform float weatherTime;
       varying vec2 v;
       void main(){
         vec2 p=vec2(v.x*6.,v.y);
         float cloud=texture2D(grain,p*vec2(.5,.34)+vec2(weatherTime*.033,-weatherTime*.007),3.).r;
         float smoke=texture2D(grain,p*vec2(1.,.39)-vec2(weatherTime*.021,weatherTime*.013),3.).g;
         float swirl=smoothstep(.19,.58,cloud*.6+smoke*.4);
         float bank=exp(-abs(p.y-.14-.16*swirl)*4.8);
         float fade=smoothstep(0.,.13,p.y)*smoothstep(0.,.36,1.-p.y);
         float haze=fade*(.009+.081*bank)*(.18+swirl);
         haze*=.78+.22*sin(v.x*37.699+weatherTime*.24);
         gl_FragColor=vec4(vec3(.68,.77,.85)*haze,1.);
       }`}
        />
      </mesh>
    </>
  )
}
