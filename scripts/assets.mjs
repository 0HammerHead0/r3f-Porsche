import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS, EXTTextureWebP } from '@gltf-transform/extensions'
import { dedup, draco, prune, simplifyPrimitive, weld } from '@gltf-transform/functions'
import draco3d from 'draco3dgltf'
import { MeshoptSimplifier } from 'meshoptimizer'
import sharp from 'sharp'
import { readFile, writeFile } from 'node:fs/promises'
import { FloatType } from 'three'
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js'

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  'draco3d.decoder': await draco3d.createDecoderModule(),
  'draco3d.encoder': await draco3d.createEncoderModule(),
})
const doc = await io.read('source-assets/compressed.glb')
await MeshoptSimplifier.ready
// Discard loose export points and lines without usable surface coordinates.
for (const mesh of doc.getRoot().listMeshes()) {
  for (const primitive of mesh.listPrimitives()) {
    if (primitive.getMode() !== 4) primitive.dispose()
  }
}
await doc.transform(dedup(), weld())
const car = doc
  .getRoot()
  .listNodes()
  .find((node) => node.getName() === 'car')
  .getMesh()
for (const primitive of car.listPrimitives()) {
  const name = primitive.getMaterial()?.getName()
  if (name === 'Black-mesh') {
    // Let meshoptimizer cross split normals on the densely tessellated grille.
    const grille = {
      simplify: (indices, positions, stride, count, error) =>
        MeshoptSimplifier.simplify(indices, positions, stride, count, error, ['Permissive']),
    }
    simplifyPrimitive(primitive, { simplifier: grille, ratio: 0.18, error: 0.001 })
  } else if (name === 'Wheel_Ft_t') {
    simplifyPrimitive(primitive, { simplifier: MeshoptSimplifier, ratio: 0.19, error: 0.0008 })
  } else if (primitive.getIndices()?.getCount() > 12000) {
    simplifyPrimitive(primitive, { simplifier: MeshoptSimplifier, ratio: 0.32, error: 0.0006 })
  }
}
await doc.transform(prune(), draco({ quantizePosition: 14, quantizeNormal: 10 }))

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
await io.write('public/models/porsche.glb', doc)
for (const name of ['normal', 'color', 'roughness', 'ao']) {
  const file = 'concrete-' + name
  const ext = name === 'normal' ? 'png' : 'jpg'
  await webp('source-assets/textures/' + file + '.' + ext, 1024, 93).toFile(
    'public/textures/' + file + '.webp',
  )
}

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
