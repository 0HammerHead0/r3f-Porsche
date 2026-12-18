import { Vector3 } from 'three'

// The source export contains collapsed triangles that can stall UV packing.
export function cleanRoom(doc) {
  const env = doc
    .getRoot()
    .listNodes()
    .find((n) => n.getName() === 'Env')
  const mesh = env.getMesh()
  for (const p of mesh.listPrimitives()) {
    if (p.getMode() !== 4) {
      p.dispose()
      continue
    }
    const position = p.getAttribute('POSITION')
    const pos = (i) => new Vector3(...position.getElement(i, []))
    const indices = p.getIndices().getArray()
    const valid = []
    for (let i = 0; i < indices.length; i += 3) {
      const [a, b, c] = indices.slice(i, i + 3)
      const origin = pos(a)
      if (pos(b).sub(origin).cross(pos(c).sub(origin)).lengthSq() > 1e-12) valid.push(a, b, c)
    }
    if (!valid.length) p.dispose()
    else p.getIndices().setArray(new Uint32Array(valid))
  }
  return env
}
