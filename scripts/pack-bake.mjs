import { readFile, writeFile } from 'node:fs/promises'
import sharp from 'sharp'
for (const name of ['ground', 'walls']) {
  const pixels = await readFile('.bake/' + name + '.rgb')
  await sharp(pixels, { raw: { width: 1024, height: 1024, channels: 3 } })
    .blur(0.8)
    .webp({ quality: 95 })
    .toFile('public/textures/' + name + '.webp')
}
const uv = new Float32Array(JSON.parse(await readFile('.bake/room-uv.json', 'utf8')))
await writeFile('source-assets/room-uv.bin', new Uint8Array(uv.buffer))
