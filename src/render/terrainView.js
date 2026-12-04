import {
  AmbientLight, BufferAttribute, BufferGeometry, DirectionalLight, Mesh,
  MeshLambertMaterial, PerspectiveCamera, Scene, WebGLRenderer,
} from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { buildTerrainMesh, createTerrainTexture } from './terrainMesh.js';

export function createTerrainView({ canvas, resetButton, status }) {
  const view = canvas.ownerDocument.defaultView;

  function showStatus(message) {
    status.textContent = message;
    status.hidden = !message;
    resetButton.disabled = Boolean(message);
  }

  let renderer;
  try {
    const context = canvas.getContext('webgl2', { antialias: true });
    if (context) renderer = new WebGLRenderer({ canvas, context });
  } catch {
    // Browsers can reject context creation even when WebGL2 is present.
  }
  if (!renderer) {
    showStatus('3D terrain needs WebGL2. The 2D elevation and biome maps are still available.');
    return null;
  }

  const scene = new Scene();
  const camera = new PerspectiveCamera(42, 1, 1, 900);
  camera.position.set(145, 124, 183);
  const controls = new OrbitControls(camera, canvas);
  controls.target.set(0, 12, 0);
  controls.minDistance = 45;
  controls.maxDistance = 420;
  controls.maxPolarAngle = Math.PI / 2 - 0.12;
  controls.update();
  controls.saveState();

  renderer.setClearColor(0x202628, 1);
  const material = new MeshLambertMaterial();
  scene.add(new AmbientLight(0xffffff, 1.6));
  const sunlight = new DirectionalLight(0xffffff, 1.15);
  sunlight.position.set(-60, 110, 45);
  scene.add(sunlight);

  const mesh = new Mesh(new BufferGeometry(), material);
  scene.add(mesh);
  let hasTerrain = false;
  let contextLost = false;

  function draw() {
    if (hasTerrain && !contextLost) renderer.render(scene, camera);
  }

  function resize() {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (contextLost || !width || !height) return;
    const pixelRatio = Math.min(view.devicePixelRatio || 1, 2);
    if (renderer.getPixelRatio() !== pixelRatio) renderer.setPixelRatio(pixelRatio);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    draw();
  }

  function resetCamera() {
    controls.reset();
  }

  function loseContext() {
    contextLost = true;
    controls.enabled = false;
    showStatus('The 3D display paused because the graphics context was lost.');
  }

  function restoreContext() {
    contextLost = false;
    controls.enabled = true;
    showStatus('');
    resize();
  }

  const observer = new view.ResizeObserver(resize);
  observer.observe(canvas);
  resize();
  view.addEventListener('resize', resize);
  controls.addEventListener('change', draw);
  resetButton.addEventListener('click', resetCamera);
  canvas.addEventListener('webglcontextlost', loseContext);
  canvas.addEventListener('webglcontextrestored', restoreContext);

  return {
    setTerrain(preview, width, height, biomePixels) {
      const { positions, normals, uvs, indices } = buildTerrainMesh(preview, width, height);
      const geometry = new BufferGeometry();
      geometry.setAttribute('position', new BufferAttribute(positions, 3));
      geometry.setAttribute('normal', new BufferAttribute(normals, 3));
      geometry.setAttribute('uv', new BufferAttribute(uvs, 2));
      geometry.setIndex(new BufferAttribute(indices, 1));
      mesh.geometry.dispose();
      mesh.geometry = geometry;

      const pixels = new Uint8Array(biomePixels.buffer, biomePixels.byteOffset, biomePixels.byteLength);
      const previousMap = material.map;
      if (previousMap?.image.width === width && previousMap.image.height === height) {
        previousMap.image.data = pixels;
        previousMap.needsUpdate = true;
      } else {
        previousMap?.dispose();
        material.map = createTerrainTexture(pixels, width, height);
        if (!previousMap) material.needsUpdate = true;
      }
      hasTerrain = true;
      draw();
    },
    dispose() {
      observer.disconnect();
      view.removeEventListener('resize', resize);
      resetButton.removeEventListener('click', resetCamera);
      canvas.removeEventListener('webglcontextlost', loseContext);
      canvas.removeEventListener('webglcontextrestored', restoreContext);
      controls.removeEventListener('change', draw);
      controls.dispose();
      mesh.geometry.dispose();
      material.map?.dispose();
      material.dispose();
      renderer.dispose();
    },
  };
}
