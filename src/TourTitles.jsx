/* eslint-disable react/no-unknown-property */
import { vehicleProps } from './vehicles'
import { useRef } from 'react'
import { Text } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { editable as e, useCurrentSheet } from '@theatre/r3f'
import { MathUtils } from 'three'

const titles = [
  ['unleash-the', [-0.85, 0.12, 0]],
  ['thrill', [-0.85, 0.16, 0]],
  ['Porsche-911', [0, 0, 0]],
  ['GT2-RS', [0, 0, 0]],
]

export default function TourTitles({ vehicle }) {
  const sheet = useCurrentSheet()
  const anchors = useRef([])
  const labels = useRef([])
  useFrame(({ camera }) => {
    const time = sheet.sequence.position
    const intro = 1 - MathUtils.smootherstep(time, 0.6, 0.84)
    const outro = MathUtils.smootherstep(time, 11.5, 12.7)
    const narrow = 1 - MathUtils.smoothstep(camera.aspect, 1.32, 1.78)
    const stack = camera.aspect < 1.7
    camera.layers.enable(1)
    labels.current.forEach((label, i) => {
      if (!label) return
      // Keep the authored 3D placements, shifting the title blocks inward
      // on narrow displays where there isn't room beside the car.
      const anchor = anchors.current[i]
      if (i < 2) {
        anchor.position.set(0.32 * narrow, 0.18 * narrow, 0)
        label.scale.setScalar(1 - 0.31 * narrow)
      } else if (i === 2) {
        anchor.position.set(0, stack ? 0.14 : 0, stack ? -0.21 : 0)
        label.scale.setScalar((stack ? 0.78 : 1) * vehicle.titleScale)
      } else {
        anchor.position.set(0, stack ? 1.32 : 0, stack ? 0.93 : 0.04)
        label.scale.setScalar(stack ? 0.71 : 0.76)
      }
      const opacity = i < 2 ? intro : outro
      label.layers.set(1)
      label.visible = opacity > 0
      label.material.opacity = opacity
    })
  })
  return titles.map(([key, position], i) => (
    <group
      key={key}
      ref={(node) => {
        anchors.current[i] = node
      }}
    >
      <e.group theatreKey={key}>
        <Text
          ref={(node) => {
            labels.current[i] = node
          }}
          position={position}
          font={'/typeface/' + (i < 2 ? 'TrinosStencil' : vehicle.font) + '.ttf'}
          textAlign="left"
        >
          {vehicle.titles[i]}
          <meshBasicMaterial transparent depthWrite={false} fog={false} color="white" />
        </Text>
      </e.group>
    </group>
  ))
}

TourTitles.propTypes = vehicleProps
