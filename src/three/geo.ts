import { BoxGeometry, BufferAttribute, BufferGeometry, CylinderGeometry, Matrix4, Quaternion, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export function merge(list: BufferGeometry[]) {
  const norm = list.map((g) => {
    const n = g.index ? g.toNonIndexed() : g
    // strip attributes the merge does not share
    for (const k of Object.keys(n.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) n.deleteAttribute(k)
    return n
  })
  return mergeGeometries(norm, false)!
}

export function tint(g: BufferGeometry, r: number, gr: number, b: number) {
  const n = g.attributes.position.count
  const c = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) {
    c[i * 3] = r
    c[i * 3 + 1] = gr
    c[i * 3 + 2] = b
  }
  g.setAttribute('color', new BufferAttribute(c, 3))
  return g
}

/** Curved beam: a box whose ends sweep upward (kasagi of a torii, eaves of a roof). */
export function curvedBeam(w: number, h: number, d: number, lift: number, power = 2.5) {
  const g = new BoxGeometry(w, h, d, 32, 1, 1)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i)
    p.setY(i, p.getY(i) + Math.pow(Math.abs(x) / (w / 2), power) * lift)
  }
  g.computeVertexNormals()
  return g
}

const _m = new Matrix4()
const _q = new Quaternion()
const _up = new Vector3(0, 1, 0)

/** Cylinder from point a to b (for branches, cables, poles). */
export function cylinderBetween(a: Vector3, b: Vector3, r0: number, r1: number, radial = 6) {
  const len = a.distanceTo(b)
  const g = new CylinderGeometry(r1, r0, len, radial, 1, false)
  g.translate(0, len / 2, 0)
  const dir = new Vector3().subVectors(b, a).normalize()
  _q.setFromUnitVectors(_up, dir)
  _m.compose(a, _q, new Vector3(1, 1, 1))
  g.applyMatrix4(_m)
  return g
}
