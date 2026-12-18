/* eslint-disable react/no-unknown-property */
import { vehicleProps } from './vehicles'
import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame, useLoader, useThree } from '@react-three/fiber'
import { useGLTF, PerspectiveCamera } from '@react-three/drei'
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing'
import * as T from 'three'
import { val } from '@theatre/core'
import { sampleTour } from './cameraPath'
import TourTitles from './TourTitles'
import { useCurrentSheet } from '@theatre/r3f'
import { finishRoom, services } from './garage'
import { wetFloor } from './floor'
import Haze from './Haze'
import { useTour } from './useTour'

const basement = '/models/studio.glb'
useGLTF.preload(basement, '/draco/', false)
useLoader.preload(T.TextureLoader, '/textures/concrete-color.webp')
useLoader.preload(T.TextureLoader, '/textures/concrete-normal.webp')

export default function Experience({ vehicle }) {
  const { scene: car } = useGLTF(vehicle.model, '/draco/', false)
  const stone = useLoader(T.TextureLoader, '/textures/concrete-color.webp')
  const normal = useLoader(T.TextureLoader, '/textures/concrete-normal.webp')
  const [ground, walls] = useLoader(T.TextureLoader, vehicle.lightmaps)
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
      vehicle.finish(m)
    })
    // Capture the basement and strip lights once, without the car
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
      // The loader retains decoded assets for quick returns. Release GPU
      // resources belonging only to the outgoing car, including its shadow maps.
      const resources = new Set([ground, walls])
      car.traverse((child) => {
        if (!child.isMesh) return
        resources.add(child.geometry)
        resources.add(child.material)
        for (const value of Object.values(child.material)) {
          if (value?.isTexture) resources.add(value)
        }
      })
      resources.forEach((resource) => resource.dispose())
      cube.dispose()
      floor.geometry.dispose()
      floor.dispose()
      fixtures.geometry.dispose()
      fixtures.material.dispose()
    }
  }, [vehicle, car, room, walls, fixtures, floor, stone, normal, ground, gl, scene])
  const sheet = useCurrentSheet()
  const cameraRef = useRef()
  const shot = useMemo(() => new Float64Array(4), [])
  const duration = val(sheet.sequence.pointer.length)
  useTour(sheet)
  useFrame(() => {
    const camera = cameraRef.current
    const [degrees, radius, height, fov] = sampleTour(sheet.sequence.position / duration, shot)
    const angle = T.MathUtils.degToRad(degrees)
    camera.position.set(Math.sin(angle) * radius, height, Math.cos(angle) * radius)
    camera.fov = fov
    camera.zoom = Math.min(1.22, camera.aspect / 1.08)
    camera.updateProjectionMatrix()
    camera.lookAt(0, 0.51 - 0.41 * T.MathUtils.smootherstep(sheet.sequence.position, 10.25, duration), 0)
  }, -1)
  return (
    <>
      <primitive object={room} />
      <primitive object={fixtures} />
      <primitive object={floor} />
      <primitive object={car} position={[0, vehicle.offset, 0]} rotation={[0, 0.78, 0]} />
      <Haze />
      <TourTitles vehicle={vehicle} />
      <fog attach="fog" args={['#33383d', 3.5, 27]} />
      <hemisphereLight args={['#f4f6ff', '#908778', 0.055]} />
      <directionalLight position={[4.3, 4.5, -10]} color="#ffd399" intensity={0.12} />
      <pointLight position={[-3, 2, 3]} intensity={15} distance={6} color="#d7eaff" />
      <pointLight position={[2, 3, 2.5]} intensity={14} distance={6} color="#fff6e9" />
      <EffectComposer multisampling={4} disableNormalPass>
        <Bloom luminanceThreshold={0.92} intensity={0.21} luminanceSmoothing={0.32} height={300} />
        <Vignette eskil={false} offset={0.12} darkness={1.04} />
      </EffectComposer>
      <PerspectiveCamera ref={cameraRef} makeDefault position={[2, 1, 2]} fov={40} />
    </>
  )
}

Experience.propTypes = vehicleProps
