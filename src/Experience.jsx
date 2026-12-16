/* eslint-disable react/no-unknown-property */
import { useLayoutEffect, useRef } from 'react'
import { useFrame, useLoader } from '@react-three/fiber'
import { useGLTF, Text } from '@react-three/drei'
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing'
import * as THREE from 'three'
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js'
import { editable as e, PerspectiveCamera, useCurrentSheet } from '@theatre/r3f'
import { tubeReflections } from './tubeReflections'
import { useTour } from './useTour'

const modelUrl = '/models/carrera.glb'
const roomUrl = '/models/studio.glb'
const hdrUrl = '/hdri/studio.hdr'
const maps = ['concrete-roughness', 'concrete-normal', 'concrete-color', 'ground', 'walls'].map(
  (name) => '/textures/' + name + '.webp',
)

useGLTF.preload(modelUrl, '/draco/', false)
useGLTF.preload(roomUrl, '/draco/', false)
useLoader.preload(RGBELoader, hdrUrl)
useLoader.preload(THREE.TextureLoader, maps)

// The HDR contains no car. Use the contact shadow from Cycles to occlude
// reflections under the chassis without drawing the car a second time.
function shadeGround(shader) {
  shader.defines.PUDDLES = 1
  shader.fragmentShader = shader.fragmentShader
    .replace(
      '#include <roughnessmap_fragment>',
      `
      #include <roughnessmap_fragment>
      // The original puddles occupy the dark plateau in the roughness map.
      float water = 1.0 - smoothstep(0.425, 0.49, texelRoughness.g);
      roughnessFactor = mix(roughnessFactor, 0.065, water);
      diffuseColor.rgb *= mix(vec3(1.0), vec3(0.44, 0.48, 0.52), water);
    `,
    )
    .replace(
      '#include <normal_fragment_maps>',
      `
      vec3 flatNormal = normal;
      #include <normal_fragment_maps>
      normal = normalize(mix(normal, flatNormal, 0.96 * water));
    `,
    )
    .replace(
      '#include <aomap_fragment>',
      `
    #include <aomap_fragment>
    float visibility = smoothstep(0.04,0.82,lightMapTexel.g);
    reflectedLight.indirectSpecular *= visibility * mix(1.0, 5.5, water);
    reflectedLight.indirectDiffuse *= mix(0.24,1.0,visibility);
  `,
    )
}

function Model() {
  const { scene } = useGLTF(modelUrl, '/draco/', false)
  const { scene: room } = useGLTF(roomUrl, '/draco/', false)
  const envMap = useLoader(RGBELoader, hdrUrl)
  const walls = useLoader(THREE.TextureLoader, maps)[4]
  useLayoutEffect(() => {
    envMap.mapping = THREE.EquirectangularReflectionMapping
    walls.flipY = false
    walls.channel = 1
    walls.colorSpace = THREE.SRGBColorSpace
    room.getObjectByName('Env').traverse((child) => {
      if (!child.isMesh) return
      const m = child.material
      if (['base.001', 'concrete'].includes(m.name)) {
        m.lightMap = walls
        m.lightMapIntensity = 3.7
        m.metalness = 0
      }
    })
    const reflect = tubeReflections(room)
    scene.traverse((child) => {
      if (!child.isMesh) return
      const m = child.material
      // Skip the configurator's shadow card and extra transparent varnish shell.
      if (['Material', 'coat'].includes(m.name)) {
        child.visible = false
        return
      }
      m.envMap = envMap
      m.envMapIntensity = 1.15
      if (m.name === 'silver') {
        m.metalness = 0.78
        m.envMapIntensity = 2.1
      }
      if (m.name === 'rubber') {
        m.color.set('#232328')
        m.metalness = 0.06
        m.envMapIntensity = 1.55
      }
      if (['paint', 'glass', 'window'].includes(m.name)) m.onBeforeCompile = reflect
      m.forceSinglePass = true
      if (m.name === 'paint') {
        m.color.set('#8ba5c0')
        m.metalnessMap = null
        m.roughnessMap = null
        m.metalness = 0.64
        m.roughness = 0.21
        m.side = THREE.FrontSide
      }
      if (m.name === 'window') {
        m.depthWrite = true
        m.transparent = false
        m.opacity = 1
        m.side = THREE.DoubleSide
        m.roughness = 0.14
      }
      if (m.name === 'glass') {
        m.opacity = 0.55
        m.depthWrite = false
      }
      if (m.name === 'lights') {
        m.transmission = 0
        m.emissive.set('#ebf6ff')
        m.emissiveIntensity = 2.1
        m.opacity = 1
        m.depthWrite = true
        m.transparent = false
      }
    })
  }, [scene, room, walls, envMap])
  return (
    <>
      <primitive object={room} />
      <group position={[-0.03, 0.645, 0.03]} rotation={[0, 0.82, 0]}>
        <primitive object={scene} />
      </group>
    </>
  )
}

export default function Experience() {
  const { scene: room } = useGLTF(roomUrl, '/draco/', false)
  const hdr = useLoader(RGBELoader, hdrUrl)
  const [roughness, normal, color, ground] = useLoader(THREE.TextureLoader, maps)
  useLayoutEffect(() => {
    color.colorSpace = THREE.SRGBColorSpace
    ground.colorSpace = THREE.SRGBColorSpace
    for (const texture of [normal, roughness, color]) {
      texture.wrapS = texture.wrapT = THREE.RepeatWrapping
      const repeat = texture === roughness ? 4 : 6
      texture.repeat.set(repeat, repeat)
      texture.anisotropy = 4
    }
  }, [normal, roughness, color, ground])

  const sheet = useCurrentSheet()
  const cameraRef = useRef()
  const intro = useRef()
  const thrill = useRef()
  const porsche = useRef()
  const badge = useRef()
  useTour(sheet)
  useFrame(() => {
    const camera = cameraRef.current
    const zoom = Math.min(1, camera.aspect / 1.43)
    if (camera.zoom !== zoom) {
      camera.zoom = zoom
      camera.updateProjectionMatrix()
    }
    camera.lookAt(0, 0, 0)
    const time = sheet.sequence.position
    const opening = 1 - THREE.MathUtils.smoothstep(time, 0.6, 0.84)
    const closing = THREE.MathUtils.smoothstep(time, 11.5, 12.7)
    intro.current.material.opacity = thrill.current.material.opacity = opening
    porsche.current.material.opacity = badge.current.material.opacity = closing
    intro.current.visible = thrill.current.visible = opening > 0
    porsche.current.visible = badge.current.visible = closing > 0
  }, -1)

  return (
    <>
      <e.mesh theatreKey="floor" rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[2, 2]} />
        <meshStandardMaterial
          roughnessMap={roughness}
          normalMap={normal}
          map={color}
          lightMap={ground}
          lightMapIntensity={1.12}
          normalScale={[0.2, 0.2]}
          envMap={hdr}
          onBeforeCompile={(shader) => {
            shadeGround(shader)
            tubeReflections(room)(shader)
          }}
          envMapIntensity={0.14}
          metalness={0.12}
          roughness={0.78}
        />
      </e.mesh>
      <e.group theatreKey="unleash-the" position={[0, 0, 0]} rotation={[0, 0, 0]} scale={[1, 1, 1]}>
        <Text position={[-0.85, 0.12, 0]} ref={intro} font={'typeface/TrinosStencil.ttf'}>
          UNLEASH the
          <meshStandardMaterial
            transparent
            color="white"
            emissive="white"
            emissiveIntensity={1.5}
            side={THREE.DoubleSide}
          />
        </Text>
      </e.group>
      <e.group theatreKey="thrill" position={[0, 0, 0]} rotation={[0, 0, 0]} scale={[1, 1, 1]}>
        <Text position={[-0.85, 0.16, 0]} ref={thrill} font={'typeface/TrinosStencil.ttf'}>
          THRILL
          <meshStandardMaterial
            transparent
            color="white"
            emissive="white"
            emissiveIntensity={1.5}
            side={THREE.DoubleSide}
          />
        </Text>
      </e.group>
      <e.group theatreKey="Porsche-911" position={[0, 0, 0]} rotation={[0, 0, 0]} scale={[1, 1, 1]}>
        <Text ref={porsche} font={'typeface/911.ttf'}>
          PORSCHE{'\n'}911
          <meshStandardMaterial
            transparent
            opacity={0}
            color="white"
            emissive="white"
            emissiveIntensity={1.75}
            side={THREE.DoubleSide}
          />
        </Text>
      </e.group>
      <e.group theatreKey="GT2-RS" position={[0, 0, 0]} rotation={[0, 0, 0]} scale={[1, 1, 1]}>
        <Text ref={badge} font={'typeface/911.ttf'}>
          4S
          <meshStandardMaterial
            transparent
            opacity={0}
            color="white"
            emissive="white"
            emissiveIntensity={1.75}
            side={THREE.DoubleSide}
          />
        </Text>
      </e.group>
      <fog attach="fog" color={new THREE.Color('#525762')} near={5} far={34} />
      <e.pointLight theatreKey="tubelight-enhance" />
      <e.group theatreKey="Model">
        <Model />
      </e.group>

      <EffectComposer multisampling={4} disableNormalPass>
        <Bloom luminanceThreshold={0} luminanceSmoothing={10} height={300} />
        <Vignette eskil={false} offset={0} darkness={0.82} />
      </EffectComposer>
      <PerspectiveCamera
        ref={cameraRef}
        makeDefault
        theatreKey="PerspectiveCamera"
        position={[2, 1, 2]}
        fov={40}
      />
    </>
  )
}
