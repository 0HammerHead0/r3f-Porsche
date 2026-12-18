import { readFile, writeFile } from 'node:fs/promises'
import sharp from 'sharp'
for (const name of ['ground', 'walls']) {
  const size = name === 'ground' ? 2048 : 1024
  const pixels = await readFile('.bake/' + name + '.rgb')
  await sharp(pixels, { raw: { width: size, height: size, channels: 3 } })
    .blur(name === 'ground' ? 1.35 : 0.8)
    .webp({ quality: 91 })
    .toFile('public/textures/' + name + '.webp')
}
const uv = new Float32Array(JSON.parse(await readFile('.bake/room-uv.json', 'utf8')))
await writeFile('source-assets/room-uv.bin', new Uint8Array(uv.buffer))
