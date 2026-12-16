import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS, EXTTextureWebP } from '@gltf-transform/extensions'
import { dedup, draco, prune, flatten, join } from '@gltf-transform/functions'
import draco3d from 'draco3dgltf'

import sharp from 'sharp'
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  'draco3d.decoder': await draco3d.createDecoderModule(),
  'draco3d.encoder': await draco3d.createEncoderModule(),
})
const doc = await io.read('source-assets/compressed.glb')
const floorNormal = doc
  .getRoot()
  .listTextures()
  .find((t) => t.getName() === 'lumpy-wet-concrete_normal-ogl')
const floorColor = doc
  .getRoot()
  .listTextures()
  .find((t) => t.getName() === 'concrete_BaseColor')
await webp(floorNormal.getImage(), 1024, 91).toFile('public/textures/concrete-normal.webp')
await webp(floorColor.getImage(), 1024, 88).toFile('public/textures/concrete-color.webp')

function webp(input, size, quality) {
  return sharp(input).resize(size, size, { fit: 'inside', withoutEnlargement: true }).webp({ quality })
}
const car = await io.read('source-assets/mustang.glb')
await car.transform(
  dedup(),
  flatten(),
  join(),
  prune(),
  draco({ quantizePosition: 16, quantizeNormal: 12, quantizeTexcoord: 14 }),
)
for (const texture of car.getRoot().listTextures()) {
  const data = await webp(texture.getImage(), 2048, 91).toBuffer()
  texture.setImage(data).setMimeType('image/webp')
}
car.createExtension(EXTTextureWebP).setRequired(true)
await io.write('public/models/mustang.glb', car)
