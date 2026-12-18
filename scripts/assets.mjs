import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS, EXTTextureWebP } from '@gltf-transform/extensions'
import { dedup, draco, prune, unweldPrimitive, weld, join, flatten } from '@gltf-transform/functions'
import draco3d from 'draco3dgltf'
import { cleanRoom } from './room.mjs'
import sharp from 'sharp'
import { readFile } from 'node:fs/promises'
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
const env = cleanRoom(doc)
for (const node of doc.getRoot().listNodes()) {
  if (['car', 'G'].includes(node.getName())) node.dispose()
}
const dataUV = await readFile('source-assets/room-uv.bin')
const uv = new Float32Array(dataUV.buffer, dataUV.byteOffset, dataUV.byteLength / 4)
let offset = 0
for (const p of env.getMesh().listPrimitives()) {
  if (!['base.001', 'concrete'].includes(p.getMaterial().getName())) continue
  // The weathering shader samples the shared concrete WebP in world space.
  p.getMaterial().setBaseColorTexture(null)
  unweldPrimitive(p)
  const count = p.getAttribute('POSITION').getCount() * 2
  p.setAttribute(
    'TEXCOORD_1',
    doc
      .createAccessor()
      .setType('VEC2')
      .setArray(uv.slice(offset, offset + count))
      .setBuffer(doc.getRoot().listBuffers()[0]),
  )
  offset += count
}
if (offset !== uv.length) throw new Error('Room topology changed. Re-bake the lightmaps.')
await doc.transform(prune({ keepAttributes: true }), dedup(), weld(), draco({ quantizeTexcoord: 14 }))
// Bound peak encoder memory by working on one image at a time.
function webp(input, size, quality) {
  return sharp(input).resize(size, size, { fit: 'inside', withoutEnlargement: true }).webp({ quality })
}
for (const texture of doc.getRoot().listTextures()) {
  const detail = /normal|metal|rough/i.test(texture.getName())
  const data = await webp(texture.getImage(), 1024, detail ? 93 : 87).toBuffer()
  texture.setImage(data).setMimeType('image/webp')
}
doc.createExtension(EXTTextureWebP).setRequired(true)
await io.write('public/models/studio.glb', doc)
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
