// Decimates the rigged samurai (295k tris) to a web-friendly LOD while keeping skin weights,
// downsizes textures to WebP and compresses geometry with Meshopt.
// Input : assets-src/models/samurai-rigged.glb
// Output: public/models/samurai.glb
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions'
import { dedup, prune, weld, simplify, textureCompress, quantize, reorder, resample, flatten } from '@gltf-transform/functions'
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer'
import sharp from 'sharp'
import { statSync, mkdirSync } from 'node:fs'

const IN = 'assets-src/models/samurai-rigged.glb'
const OUT = 'public/models/samurai.glb'
const TARGET_TRIS = Number(process.env.TARGET_TRIS || 52000)
const TEX_SIZE = Number(process.env.TEX_SIZE || 2048)

await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready])
mkdirSync('public/models', { recursive: true })

const io = new NodeIO()
  .registerExtensions([...ALL_EXTENSIONS])
  .registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder })

const doc = await io.read(IN)
const root = doc.getRoot()

const countTris = () => {
  let t = 0
  for (const m of root.listMeshes()) for (const p of m.listPrimitives()) {
    const idx = p.getIndices()
    t += (idx ? idx.getCount() : p.getAttribute('POSITION').getCount()) / 3
  }
  return Math.round(t)
}
const before = countTris()
console.log('source triangles:', before)

await doc.transform(
  weld({ tolerance: 0.0001 }),
  simplify({ simplifier: MeshoptSimplifier, ratio: Math.min(1, TARGET_TRIS / before), error: 0.02, lockBorder: false }),
  resample(),
  dedup(),
  prune(),
  textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [TEX_SIZE, TEX_SIZE], quality: 82 }),
  reorder({ encoder: MeshoptEncoder }),
  quantize({ quantizePosition: 14, quantizeNormal: 10, quantizeTexcoord: 12, quantizeWeight: 8, quantizeColor: 8 }),
)

doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE })
await io.write(OUT, doc)
console.log('output triangles:', countTris())
console.log('output size:', (statSync(OUT).size / 1024 / 1024).toFixed(2), 'MB ->', OUT)
