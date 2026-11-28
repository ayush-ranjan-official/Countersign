import { PerspectiveCamera, Scene, WebGLRenderer } from "three";
import { createRefractionBackdrop } from "./readinessCoinOptics";

export function renderOverviewBackdrop(canvas: HTMLCanvasElement) {
  const renderer = new WebGLRenderer({ canvas });
  const camera = new PerspectiveCamera(36, 1, .1, 120);
  camera.position.set(1.15, .48, 7.15);
  camera.lookAt(0, 0, 0);

  const scene = new Scene();
  const backdrop = createRefractionBackdrop();
  scene.add(backdrop.mesh);

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  let frame = 0;
  let elapsed = 0;
  let previous: number | undefined;
  function draw(timestamp: number) {
    if (previous !== undefined) elapsed += Math.min((timestamp - previous) / 1000, .05);
    previous = timestamp;
    backdrop.uniforms.uTime.value = elapsed;
    renderer.render(scene, camera);
    frame = requestAnimationFrame(draw);
  }
  function syncMotion() {
    cancelAnimationFrame(frame);
    previous = undefined;
    if (!reduced.matches) frame = requestAnimationFrame(draw);
  }
  function resize() {
    const { clientWidth, clientHeight } = canvas;
    if (!clientWidth || !clientHeight) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(clientWidth, clientHeight, false);
    camera.aspect = clientWidth / clientHeight;
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  }

  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  reduced.addEventListener("change", syncMotion);
  resize();
  syncMotion();

  return () => {
    cancelAnimationFrame(frame);
    observer.disconnect();
    reduced.removeEventListener("change", syncMotion);
    backdrop.mesh.geometry.dispose();
    backdrop.mesh.material.dispose();
    renderer.dispose();
  };
}
