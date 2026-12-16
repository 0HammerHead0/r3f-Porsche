import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { prune } from '@gltf-transform/functions'
import draco3d from 'draco3dgltf'
import { mkdir } from 'node:fs/promises'

await mkdir('.bake', { recursive: true })
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  'draco3d.decoder': await draco3d.createDecoderModule(),
})
const car = await io.read('public/models/mustang.glb')
for (const m of car.getRoot().listMaterials()) m.dispose()
for (const e of car.getRoot().listExtensionsUsed()) e.dispose()
await car.transform(prune())
await io.write('.bake/shadow.glb', car)
