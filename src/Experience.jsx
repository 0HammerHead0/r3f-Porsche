/* eslint-disable react/no-unknown-property */
import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame, useLoader, useThree } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing'
import * as T from 'three'
import { PerspectiveCamera, useCurrentSheet } from '@theatre/r3f'
import { finishRoom, services } from './garage'
import { wetFloor } from './floor'
import Haze from './Haze'
import { useTour } from './useTour'

const url = '/models/mustang.glb'
const basement = '/models/studio.glb'
useGLTF.preload(basement, '/draco/', false)
const maps = ['concrete-normal', 'ground', 'walls'].map((name) => '/textures/' + name + '.webp')
useGLTF.preload(url, '/draco/', false)
useLoader.preload(T.TextureLoader, '/textures/concrete-color.webp')
useLoader.preload(T.TextureLoader, maps)

export default function Experience() {
  const { scene: car } = useGLTF(url, '/draco/', false)
  const stone = useLoader(T.TextureLoader, '/textures/concrete-color.webp')
  const [normal, ground, walls] = useLoader(T.TextureLoader, maps)
  const { scene: room } = useGLTF(basement, '/draco/', false)
  const fixtures = useMemo(services, [])
  const floor = useMemo(() => wetFloor(stone, normal, ground), [stone, normal, ground])
  const gl = useThree((s) => s.gl)
  const scene = useThree((s) => s.scene)
  useLayoutEffect(() => {
    stone.colorSpace = ground.colorSpace = T.SRGBColorSpace
    for (const map of [stone, normal]) {
      map.wrapS = map.wrapT = T.RepeatWrapping
      map.anisotropy = 8
    }
    finishRoom(room, stone, walls)
    car.traverse((child) => {
      if (!child.isMesh) return
      const m = child.material
      m.forceSinglePass = true
      if (m.name === 'Carpaint_Flakes_Ruby') {
        m.color.set('#595b5d')
        m.metalness = 0.84
        m.roughness = 0.127
        m.envMapIntensity = 1.56
      }
      if (m.name === 'Material_205') {
        m.color.set('#646566')
        m.metalness = 0.73
        m.roughness = 0.31
      }
      if (m.name === 'MainMat') {
        m.emissive.set('#fff2da')
        m.emissiveIntensity = 30
      }
      if (m.name === 'Glass_Clear' || m.name === 'tintedglass') {
        m.depthWrite = false
        m.color.set('#151718')
        m.opacity = 0.65
        m.metalness = 0.15
        m.roughness = 0.075
        m.envMapIntensity = 2.5
      }
      if (m.name === 'redglass' || m.name === 'reddrk') {
        m.emissive.set('#fa1002')
        m.emissiveIntensity = 0.75
        m.opacity = 0.78
      }
    })
    // Capture the actual windows and strip lights once, without the car
    // or the planar reflector feeding back into their own environment.
    const cube = new T.WebGLCubeRenderTarget(512, { type: T.HalfFloatType })
    const probe = new T.CubeCamera(0.05, 30, cube)
    probe.position.y = 0.94
    car.visible = floor.visible = false
    probe.update(gl, scene)
    car.visible = floor.visible = true
    scene.environment = cube.texture
    return () => {
      scene.environment = null
      cube.dispose()
      floor.geometry.dispose()
      floor.dispose()
      fixtures.geometry.dispose()
      fixtures.material.dispose()
    }
  }, [car, room, walls, fixtures, floor, stone, normal, ground, gl, scene])
  const sheet = useCurrentSheet()
  const cameraRef = useRef()
  useTour(sheet)
  useFrame(() => {
    const camera = cameraRef.current
    const zoom = Math.min(1.22, camera.aspect / 1.08)
    if (camera.zoom !== zoom) {
      camera.zoom = zoom
      camera.updateProjectionMatrix()
    }
    const p = camera.position
    const distance = Math.hypot(p.x, p.z)
    if (distance < 2.65 && distance > 0) {
      p.x *= 2.65 / distance
      p.z *= 2.65 / distance
    }
    camera.lookAt(0, 0.51, 0)
  }, -1)
  return (
    <>
      <primitive object={room} />
      <primitive object={fixtures} />
      <primitive object={floor} />
      <primitive object={car} position={[0, -0.006, 0]} rotation={[0, 0.78, 0]} />
      <Haze />
      <fog attach="fog" args={['#33383d', 3.5, 27]} />
      <hemisphereLight args={['#f4f6ff', '#908778', 0.055]} />
      <directionalLight position={[4.3, 4.5, -10]} color="#ffd399" intensity={0.12} />
      <pointLight position={[-3, 2, 3]} intensity={15} distance={6} color="#d7eaff" />
      <pointLight position={[2, 3, 2.5]} intensity={14} distance={6} color="#fff6e9" />
      <EffectComposer multisampling={4} disableNormalPass>
        <Bloom luminanceThreshold={0.92} intensity={0.21} luminanceSmoothing={0.32} height={300} />
        <Vignette eskil={false} offset={0.12} darkness={1.04} />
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
