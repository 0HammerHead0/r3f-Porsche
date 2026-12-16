import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS, EXTTextureWebP } from '@gltf-transform/extensions'
import { dedup, draco, prune, unweldPrimitive, weld } from '@gltf-transform/functions'
import draco3d from 'draco3dgltf'
import { cleanRoom } from './room.mjs'
import sharp from 'sharp'
import { readFile, writeFile } from 'node:fs/promises'
import { FloatType } from 'three'
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js'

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
await sharp('source-assets/textures/concrete-roughness.jpg')
  .resize(1024)
  .linear(0.55, 90)
  .webp({ quality: 86 })
  .toFile('public/textures/concrete-roughness.webp')
// Box-filter in linear light before encoding flat Radiance RGBE.
const hdr = await readFile('source-assets/final.hdr')
const { data, width, height } = new RGBELoader()
  .setDataType(FloatType)
  .parse(hdr.buffer.slice(hdr.byteOffset, hdr.byteOffset + hdr.length))
const pixels = Buffer.alloc(width * height)
for (let y = 0; y < height; y += 2) {
  for (let x = 0; x < width; x += 2) {
    const i = (y * width + x) * 4
    const j = i + width * 4
    const rgb = [0, 1, 2].map((c) => (data[i + c] + data[i + 4 + c] + data[j + c] + data[j + 4 + c]) / 4)
    const exp = Math.floor(Math.log2(Math.max(...rgb))) + 1
    if (!Number.isFinite(exp)) continue
    const offset = y * width + x * 2
    pixels.set(
      rgb.map((v) => Math.round((v * 255) / 2 ** exp)),
      offset,
    )
    pixels[offset + 3] = exp + 128
  }
}
const header = '#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y ' + height / 2 + ' +X ' + width / 2 + '\n'
await writeFile('public/hdri/studio.hdr', Buffer.concat([Buffer.from(header), pixels]))
