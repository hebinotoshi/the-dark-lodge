import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

export default function BlackLodgeFloor() {
  const mountRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const [info, setInfo] = useState({ azimuth: 30, elevation: 40 });

  useEffect(() => {
    const mount = mountRef.current;
    const width = mount.clientWidth;
    const height = mount.clientHeight;

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(window.devicePixelRatio);
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x000000);
    scene.fog = new THREE.FogExp2(0x000000, 0.03);

    const camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 200);

    const texSize = 256;
    const cv = document.createElement('canvas');
    cv.width = texSize;
    cv.height = texSize;
    const ctx = cv.getContext('2d');
    const imgData = ctx.createImageData(texSize, texSize);
    const data = imgData.data;

    const stripeW = 16;
    const bandH = stripeW;

    for (let y = 0; y < texSize; y++) {
      const band = Math.floor(y / bandH);
      for (let x = 0; x < texSize; x++) {
        let stripeIndex;
        if (band % 2 === 0) {
          stripeIndex = Math.floor((x + y) / stripeW);
        } else {
          stripeIndex = Math.floor((x - y + texSize * 4) / stripeW);
        }
        const white = stripeIndex % 2 === 0;
        const val = white ? 255 : 0;
        const idx = (y * texSize + x) * 4;
        data[idx] = val;
        data[idx + 1] = val;
        data[idx + 2] = val;
        data[idx + 3] = 255;
      }
    }
    ctx.putImageData(imgData, 0, 0);

    const texture = new THREE.CanvasTexture(cv);
    texture.needsUpdate = true;
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(10, 10);
    texture.anisotropy = renderer.capabilities.getMaxAnisotropy();

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(80, 80),
      new THREE.MeshStandardMaterial({
        map: texture,
        roughness: 0.12,
        metalness: 0.05,
      })
    );
    floor.rotation.x = -Math.PI / 2;
    scene.add(floor);

    const curtainMat = new THREE.MeshStandardMaterial({
      color: 0x7a0000,
      roughness: 0.9,
      side: THREE.DoubleSide,
    });
    [
      { x: -5, z: -20 },
      { x: 5, z: -20 },
      { x: -13, z: -16 },
      { x: 13, z: -16 },
      { x: -19, z: -5 },
      { x: -19, z: 5 },
      { x: 19, z: -5 },
      { x: 19, z: 5 },
    ].forEach(({ x, z }) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(6, 10), curtainMat);
      m.position.set(x, 5, z);
      m.lookAt(0, 5, 0);
      scene.add(m);
    });

    const lampMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.25, 16, 16),
      new THREE.MeshStandardMaterial({
        color: 0xfff5cc,
        emissive: 0xfff5aa,
        emissiveIntensity: 3,
      })
    );
    lampMesh.position.set(0, 7, 0);
    scene.add(lampMesh);

    scene.add(new THREE.AmbientLight(0x333333));
    const keyLight = new THREE.PointLight(0xfffaee, 4, 50);
    keyLight.position.set(0, 7, 0);
    scene.add(keyLight);
    const redL = new THREE.PointLight(0xff1100, 2, 30);
    redL.position.set(-14, 4, -14);
    scene.add(redL);
    const redR = new THREE.PointLight(0xff1100, 2, 30);
    redR.position.set(14, 4, -14);
    scene.add(redR);

    let azimuth = 30,
      elevation = 40,
      radius = 18;
    let mouseDown = false,
      last = { x: 0, y: 0 };

    function updateCamera() {
      const az = (azimuth * Math.PI) / 180;
      const el = (elevation * Math.PI) / 180;
      camera.position.set(
        radius * Math.cos(el) * Math.sin(az),
        radius * Math.sin(el),
        radius * Math.cos(el) * Math.cos(az)
      );
      camera.lookAt(0, 0, 0);
      setInfo({
        azimuth: Math.round(((azimuth % 360) + 360) % 360),
        elevation: Math.round(elevation),
      });
    }
    updateCamera();

    const onDown = (e) => {
      mouseDown = true;
      last = { x: e.clientX, y: e.clientY };
      setIsDragging(true);
    };
    const onUp = () => {
      mouseDown = false;
      setIsDragging(false);
    };
    const onMove = (e) => {
      if (!mouseDown) return;
      azimuth -= (e.clientX - last.x) * 0.4;
      elevation = Math.max(
        5,
        Math.min(85, elevation + (e.clientY - last.y) * 0.3)
      );
      last = { x: e.clientX, y: e.clientY };
      updateCamera();
    };
    const onWheel = (e) => {
      radius = Math.max(4, Math.min(45, radius + e.deltaY * 0.02));
      updateCamera();
    };
    let lt = null;
    const onTS = (e) => {
      lt = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      mouseDown = true;
    };
    const onTE = () => {
      mouseDown = false;
      lt = null;
    };
    const onTM = (e) => {
      if (!lt) return;
      azimuth -= (e.touches[0].clientX - lt.x) * 0.4;
      elevation = Math.max(
        5,
        Math.min(85, elevation + (e.touches[0].clientY - lt.y) * 0.3)
      );
      lt = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      updateCamera();
    };

    mount.addEventListener('mousedown', onDown);
    window.addEventListener('mouseup', onUp);
    window.addEventListener('mousemove', onMove);
    mount.addEventListener('wheel', onWheel);
    mount.addEventListener('touchstart', onTS);
    mount.addEventListener('touchend', onTE);
    mount.addEventListener('touchmove', onTM);

    let animId;
    const animate = () => {
      animId = requestAnimationFrame(animate);
      const t = Date.now() * 0.001;
      redL.intensity = 1.5 + 0.7 * Math.sin(t * 1.2);
      redR.intensity = 1.5 + 0.7 * Math.sin(t * 1.7 + 1);
      renderer.render(scene, camera);
    };
    animate();

    const onResize = () => {
      const w = mount.clientWidth,
        h = mount.clientHeight;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    window.addEventListener('resize', onResize);

    return () => {
      cancelAnimationFrame(animId);
      mount.removeEventListener('mousedown', onDown);
      window.removeEventListener('mouseup', onUp);
      window.removeEventListener('mousemove', onMove);
      mount.removeEventListener('wheel', onWheel);
      mount.removeEventListener('touchstart', onTS);
      mount.removeEventListener('touchend', onTE);
      mount.removeEventListener('touchmove', onTM);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
      if (mount.contains(renderer.domElement))
        mount.removeChild(renderer.domElement);
    };
  }, []);

  return (
    <div
      style={{
        width: '100vw',
        height: '100vh',
        background: '#000',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          position: 'absolute',
          top: 20,
          left: 0,
          right: 0,
          textAlign: 'center',
          zIndex: 10,
          fontFamily: "'Palatino Linotype', serif",
          color: '#cc0000',
          textShadow: '0 0 20px #ff0000, 0 0 40px #aa0000',
          letterSpacing: '0.35em',
          fontSize: '1.1rem',
          pointerEvents: 'none',
        }}
      >
        ✦ THE BLACK LODGE ✦
      </div>
      <div
        ref={mountRef}
        style={{
          width: '100%',
          height: '100%',
          cursor: isDragging ? 'grabbing' : 'grab',
        }}
      />
      <div
        style={{
          position: 'absolute',
          bottom: 20,
          left: 0,
          right: 0,
          textAlign: 'center',
          fontFamily: 'monospace',
          color: '#660000',
          fontSize: '0.75rem',
          pointerEvents: 'none',
          letterSpacing: '0.15em',
        }}
      >
        DRAG TO ROTATE · SCROLL TO ZOOM · AZ {info.azimuth}° · EL{' '}
        {info.elevation}°
      </div>
    </div>
  );
}
