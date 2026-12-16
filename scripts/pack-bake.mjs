import { readFile } from 'node:fs/promises'
import sharp from 'sharp'
const pixels = await readFile('.bake/ground.rgb')
await sharp(pixels, { raw: { width: 2048, height: 2048, channels: 3 } })
  .blur(1.35)
  .webp({ quality: 91 })
  .toFile('public/textures/ground.webp')
