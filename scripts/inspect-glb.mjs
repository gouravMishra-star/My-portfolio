// Usage: node scripts/inspect-glb.mjs <file.glb>
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { MeshoptDecoder } from 'meshoptimizer'

const file = process.argv[2]
if (!file) {
  console.error('usage: node scripts/inspect-glb.mjs <file.glb>')
  process.exit(1)
}
await MeshoptDecoder.ready
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder })
const doc = await io.read(file)
const root = doc.getRoot()
let tris = 0
for (const mesh of root.listMeshes()) {
  for (const prim of mesh.listPrimitives()) {
    const idx = prim.getIndices()
    tris += (idx ? idx.getCount() : prim.getAttribute('POSITION').getCount()) / 3
  }
}
console.log('triangles', Math.round(tris))
console.log('meshes', root.listMeshes().map((m) => m.getName()))
console.log('skins', root.listSkins().length, 'joints', root.listSkins()[0]?.listJoints().length)
console.log('animations', root.listAnimations().map((a) => a.getName()))
for (const t of root.listTextures()) {
  console.log('texture', t.getName() || t.getURI(), t.getMimeType(), t.getSize(), (t.getImage()?.byteLength / 1024) | 0, 'KB')
}
