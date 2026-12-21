import * as THREE from 'three';
import { createRng, createStickMaterial, normalizeWallpaperConfig } from '@wallpaper-maker/core';

export const finishes = { diffuse: 'matte', glass: 'glass', mirror: 'mirror' };
export const spec = {
  seed: 5178, width: 384, height: 240,
  camera: { span: 8, eye: [0, 4.6, 14], target: [0, 1.55, 0], near: 0.1, far: 50 },
  key: { position: { x: -4, y: 7, z: 5 }, intensity: 3.6 },
  fill: { position: { x: 4, y: 2, z: 3 }, intensity: 1.1 },
  spheres: [[-0.96, 1.65, 1.2], [1, 1.44, -1.4]],
  cardX: 4.5
};

export function fixture(name, samples) {
  const { seed, width, height, camera: lens, key, spheres, cardX } = spec;
  const config = normalizeWallpaperConfig({
    type: 'spheres3d', seed, width, height, texture: finishes[name],
    lighting: { ...key, enabled: true, ambientIntensity: 0, traceSamples: samples },
    environment: { enabled: false }, shadows: { enabled: true }, bloom: { enabled: false }
  });
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x10192b);
  const x = lens.span / 2, y = x * height / width;
  const camera = new THREE.OrthographicCamera(-x, x, y, -y, lens.near, lens.far);
  camera.position.fromArray(lens.eye);
  camera.lookAt(...lens.target);
  camera.updateMatrixWorld();

  const keyLight = new THREE.DirectionalLight(0xffffff, key.intensity);
  keyLight.position.copy(key.position);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.normalBias = 0.015;
  const fill = new THREE.DirectionalLight(0xffffff, spec.fill.intensity);
  fill.position.copy(spec.fill.position);
  scene.add(keyLight, fill);

  function add(geometry, material, position) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.fromArray(position);
    mesh.castShadow = mesh.receiveShadow = true;
    scene.add(mesh);
    return mesh;
  }
  const matte = color => new THREE.MeshStandardMaterial({ color, roughness: 1 });
  const box = (size, color, position) => add(new THREE.BoxGeometry(...size), matte(color), position);
  box([20, 0.1, 20], '#e6d9c6', [0, -0.05, 0]);
  box([16, 9, 0.1], '#234070', [0, 4, -3.55]);
  // Vertical registration marks make the direction of refraction easy to read.
  const random = createRng(seed);
  const colors = ['#499cac', '#ffae62', '#fff4d9', '#ed6048'];
  for (let i = 0; i < 12; i++) {
    box([0.12 + 0.46 * random(), 8, 0.04], colors[i % colors.length], [(i - 5.5) * 0.78, 4, -3.48]);
  }
  // A bright, side-facing reflector. No primary camera ray can see it.
  box([0.1, 4, 5], '#ff4223', [cardX, 2, 2]);
  const finish = createStickMaterial({
    texture: finishes[name], color: '#ecf7ff', stickOpacity: 1, envIntensity: 0, seed,
    textureParams: { glass: { style: 'simple' } }
  });
  const [front, rear] = spheres.map(p => add(new THREE.SphereGeometry(p[1], 64, 40), finish, p));
  const a = front.position.clone().project(camera), b = rear.position.clone().project(camera);
  const sum = spheres[0][1] + spheres[1][1];
  if (cardX - 0.05 <= x || front.position.distanceTo(rear.position) <= sum ||
      Math.hypot((a.x - b.x) * x, (a.y - b.y) * y) >= sum) {
    throw new Error('Expected an off-screen card and disjoint spheres overlapping in projection');
  }
  return { config, scene, camera };
}
