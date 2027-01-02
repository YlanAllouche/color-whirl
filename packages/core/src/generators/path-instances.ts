import { Color, Group, InstancedMesh, Material, Mesh, Object3D, Scene } from 'three';

// The tracer bakes every occurrence into a separate vertex buffer, even when
// all instances reference the same BufferGeometry. Check before allocating.
const limits = { meshes: 512, triangles: 300_000, vertices: 300_000, materials: 1024 };

export function pathInstances(source: Scene, scene: Scene) {
  const branches = new Set<Object3D>();
  let meshes = 0, triangles = 0, vertices = 0, materials = 0;
  source.traverseVisible(object => {
    if (!(object instanceof Mesh)) return;
    const instanced = object instanceof InstancedMesh;
    const copies = instanced ? object.count : 1;
    const positions = object.geometry.getAttribute('position')?.count ?? 0;
    meshes += copies;
    vertices += positions * copies;
    triangles += (object.geometry.index?.count ?? positions) * copies / 3;
    materials += (Array.isArray(object.material) ? object.material.length : 1) * copies;
    if (instanced) {
      for (let node: Object3D | null = object; node && !branches.has(node); node = node.parent) {
        branches.add(node);
      }
    }
  });
  if (!branches.size) return;
  for (const [key, count] of Object.entries({ meshes, triangles, vertices, materials })) {
    const limit = limits[key as keyof typeof limits];
    if (!Number.isFinite(count) || count > limit) {
      throw new RangeError(`GPU path preview exceeds ${limit} ${key}. Reduce object count or geometry quality.`);
    }
  }

  const owned: Material[] = [];
  const updates: (() => void)[] = [];
  const tint = new Color();
  function tinted(material: Material) {
    if (!('color' in material) || !(material.color instanceof Color)) return material;
    const original = material.color;
    const copy = material.clone() as Material & { color: Color };
    owned.push(copy);
    updates.push(() => copy.color.copy(original).multiply(tint));
    return copy;
  }

  function expand(object: Object3D): Object3D {
    // Borrow unaffected subtrees without reparenting raster objects.
    const batch = object instanceof InstancedMesh ? object : null;
    const root = batch ? new Group() : object.clone(false);
    root.matrixAutoUpdate = false;
    updates.push(() => root.matrix.copy(object.matrix));
    if (batch) {
      for (let i = 0; i < batch.count; i++) {
        let material = batch.material;
        if (batch.instanceColor) {
          updates.push(() => batch.getColorAt(i, tint));
          material = Array.isArray(material) ? material.map(tinted) : tinted(material);
        }
        const mesh = new Mesh(batch.geometry, material);
        mesh.matrixAutoUpdate = false;
        mesh.castShadow = batch.castShadow;
        mesh.receiveShadow = batch.receiveShadow;
        updates.push(() => batch.getMatrixAt(i, mesh.matrix));
        root.add(mesh);
      }
    }
    addChildren(object, root);
    return root;
  }

  function addChildren(object: Object3D, root: Object3D) {
    for (const child of object.children) {
      if (branches.has(child)) root.add(expand(child));
      else root.children.push(child);
    }
  }

  function dispose() {
    for (const material of owned) material.dispose();
    owned.length = updates.length = 0;
  }
  try {
    addChildren(source, scene);
    return {
      refresh() { for (const update of updates) update(); },
      dispose
    };
  } catch (error) {
    dispose();
    throw error;
  }
}
