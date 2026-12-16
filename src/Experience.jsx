/* eslint-disable react/no-unknown-property */
import { useLayoutEffect, useRef } from 'react'
import { useFrame, useLoader } from '@react-three/fiber'
import { useGLTF, Text, BakeShadows, MeshReflectorMaterial } from '@react-three/drei'
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing'
import * as THREE from 'three'
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js'
import { editable as e, PerspectiveCamera, useCurrentSheet } from '@theatre/r3f'
import { useTour } from './useTour'

const modelUrl = '/models/porsche.glb'
const hdrUrl = '/hdri/studio.hdr'
const maps = ['roughness', 'normal', 'color', 'ao'].map((name) => '/textures/concrete-' + name + '.webp')
const blur = [10, 10]

// Start all downloads together, before any component suspends.
useGLTF.preload(modelUrl, '/draco/', false)
useLoader.preload(RGBELoader, hdrUrl)
useLoader.preload(THREE.TextureLoader, maps)

function Model() {
  const { scene } = useGLTF(modelUrl, '/draco/', false)
  const envMap = useLoader(RGBELoader, hdrUrl)
  useLayoutEffect(() => {
    envMap.mapping = THREE.EquirectangularReflectionMapping
    scene.traverse((child) => {
      if (!child.isMesh) return
      const { name, material } = child
      const fixture = /^(Cube|string)/.test(name)
      child.castShadow = !fixture
      child.receiveShadow = true
      if (fixture) material.toneMapped = false
      if (!fixture && (!name.startsWith('Env') || name.startsWith('Env001'))) {
        material.envMap = envMap
        material.envMapIntensity = name.startsWith('Env001') ? 0.1 : 0.7
        material.side = THREE.DoubleSide
      }
      // Tinted glazing avoids a full transmission pass in both cameras.
      if (material.transmission) {
        material.transmission = 0
        material.transparent = true
        material.opacity = name.startsWith('car') && material.name === 'clear-glass' ? 0.85 : 0.2
        material.depthWrite = false
        material.forceSinglePass = true
      }
    })
  }, [scene, envMap])
  return <primitive object={scene} />
}

export default function Experience() {
  const [roughness, normal, color, ao] = useLoader(THREE.TextureLoader, maps)
  useLayoutEffect(() => {
    for (const texture of [normal, roughness, color, ao]) {
      texture.wrapS = texture.wrapT = THREE.RepeatWrapping
      texture.repeat.set(4, 4)
    }
  }, [normal, roughness, color, ao])

  const sheet = useCurrentSheet()
  const cameraRef = useRef()
  const intro = useRef()
  const thrill = useRef()
  const porsche = useRef()
  const gt = useRef()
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
    porsche.current.material.opacity = gt.current.material.opacity = closing
    intro.current.visible = thrill.current.visible = opening > 0
    porsche.current.visible = gt.current.visible = closing > 0
  }, -1)

  return (
    <>
      <e.mesh receiveShadow theatreKey="floor" rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[2, 2]} />
        <MeshReflectorMaterial
          roughnessMap={roughness}
          normalMap={normal}
          map={color}
          aoMap={ao}
          blur={blur}
          resolution={512}
          mixBlur={1}
          mixStrength={5}
          mixContrast={1.3}
          metalness={0.9}
          depthScale={1}
          minDepthThreshold={0}
          maxDepthThreshold={0.5}
          depthToBlurRatioBias={10}
          roughness={1}
          mirror={0}
        />
      </e.mesh>
      <e.group theatreKey="unleash-the" position={[0, 0, 0]} rotation={[0, 0, 0]} scale={[1, 1, 1]}>
        <Text ref={intro} font={'typeface/TrinosStencil.ttf'}>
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
        <Text ref={thrill} font={'typeface/TrinosStencil.ttf'}>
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
        <Text ref={gt} font={'typeface/911.ttf'}>
          GT3 R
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
      <fog attach="fog" color={new THREE.Color('#a3a3a3')} near={3} far={30} />
      <e.ambientLight theatreKey="AmbientLight" intensity={0.02} />
      <e.spotLight
        theatreKey="SpotLight"
        castShadow
        position={[0, 10, 0]}
        angle={Math.PI / 10}
        penumbra={1}
        decay={1.7}
        distance={15}
        intensity={50}
        shadow-bias={-0.001}
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-filter={THREE.PCFSoftShadowMap}
        shadow-camera-near={1}
        shadow-camera-far={20}
        fov={30}
      />
      <e.pointLight theatreKey="tubelight-enhance" />
      <e.pointLight theatreKey="PointLight2" />
      <e.pointLight theatreKey="PointLight4" />
      <e.pointLight theatreKey="PointLight7" />
      <e.pointLight theatreKey="PointLight8" />
      <e.pointLight theatreKey="PointLight9" />
      <e.pointLight theatreKey="PointLight10" />
      <e.group theatreKey="Model">
        <Model />
      </e.group>
      <BakeShadows />
      <EffectComposer multisampling={2} disableNormalPass>
        <Bloom luminanceThreshold={0} luminanceSmoothing={10} height={300} />
        <Vignette eskil={false} offset={0} darkness={1.1} />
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
