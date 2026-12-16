import { cleanRoom } from './room.mjs'
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { prune } from '@gltf-transform/functions'
import draco3d from 'draco3dgltf'
import { Matrix4, Vector3 } from 'three'
import { mkdir, writeFile } from 'node:fs/promises'

await mkdir('.bake', { recursive: true })
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  'draco3d.decoder': await draco3d.createDecoderModule(),
})
const doc = await io.read('source-assets/compressed.glb')

const env = cleanRoom(doc)
const matrix = new Matrix4().fromArray(env.getWorldMatrix())
const room = env
  .getMesh()
  .listPrimitives()
  .filter((p) => p.getMode() === 4)
  .map((p) => {
    const positions = p.getAttribute('POSITION')
    return {
      name: p.getMaterial().getName(),
      vertices: Array.from({ length: positions.getCount() }, (_, i) => {
        const { x, y, z } = new Vector3(...positions.getElement(i, [])).applyMatrix4(matrix)
        return [x, -z, y]
      }),
      indices: Array.from(p.getIndices().getArray()),
    }
  })
await writeFile('.bake/room.json', JSON.stringify(room))
const car = await io.read('public/models/carrera.glb')
for (const mesh of car.getRoot().listMeshes()) {
  for (const p of mesh.listPrimitives())
    if (['coat', 'Material'].includes(p.getMaterial().getName())) p.dispose()
}
for (const m of car.getRoot().listMaterials()) m.dispose()
for (const e of car.getRoot().listExtensionsUsed()) e.dispose()
await car.transform(prune())
await io.write('.bake/shadow.glb', car)
