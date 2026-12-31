import { constrained } from '../engine/viewport.mjs';
import * as T from 'three';
import { cutMaterial } from '../people/tailoring.js';
import { makeUniformParts, portraitParts, dressPortrait } from '../people/uniform.js';
import { flatJacket } from '../people/uniform-pattern.js';

// Read-only, on-demand 3D turntable. No additional RAF runs while walking.
// Reuse the exact school meshes, rather than approximating the four outfits.
export function uniformViewer(canvas, repaint) {
  let renderer;
  const helper = document.createElement('canvas');
  let context;
  try {
    // Never restart WebGL from the recovery album. Elsewhere copy the
    // preview synchronously into the card, avoiding a retained back buffer.
    if (globalThis.campusBoot?.mode!=='album' && !(constrained && document.body.dataset.ready==='tour')) {
      context = helper.getContext('webgl2', {
        antialias: !constrained, alpha: true, preserveDrawingBuffer: !constrained,
      });
    }
  } catch {
    // Some embedded webviews reject a second context rather than returning null.
  }
  const g = canvas.getContext('2d');
  const flat = {
    spin: false,
    show(code, girl = false, face = {}, editing = false, photo = false) {
      g.clearRect(0, 0, canvas.width, canvas.height);
      // A local, neutral portrait keeps the selection visible if WebGL
      // is unavailable. The same shape is used for all four jackets.
      g.save();
      if (editing) {
        g.translate(400, 317);
        g.scale(2.1, 2.1);
        g.translate(-400, -129);
      } else if (!photo) {
        g.translate(400, 34);
        g.scale(.604, .604);
        g.translate(-400, 0);
        for (const side of [-1,1]) {
          g.save();
          g.translate(400+side*73,639);g.rotate(-side*.074);
          g.fillStyle='#1e252c';g.fillRect(-67,0,134,424);
          g.fillStyle=code==='black'?'#161d29':'#fffdf6';
          g.beginPath();g.ellipse(side*12,434,86,36,0,0,2*Math.PI);g.fill();
          g.restore();
        }
      }
      const hair = '#2c2629',
        skin = ['#efc3a2', '#daa57f', '#bc8763', '#955e46'][face.tone] || '#e5b393';
      const oval = (x, y, rx, ry, fill, angle = 0) => {
        g.fillStyle = fill;
        g.beginPath();
        g.ellipse(x, y, rx, ry, angle, 0, 2 * Math.PI);
        g.fill();
      };
      if (face.hair === 'bob') oval(400, 125, 95, 133, hair);
      if (face.hair === 'tail') {
        oval(478, 99, 41, 26, hair, -0.5);
        oval(493, 165, 33, 104, hair, -0.29);
      }
      g.fillStyle = skin;
      g.fillRect(366, 160, 68, 98);
      oval(400, 129, 76 + (face.jaw || 0) * 0.12, 90, skin);
      oval(397, 77, 80, 50, hair, face.hair === 'part' ? -0.294 : 0.051);
      if (girl) for (const s of [-1, 1]) oval(400 + s * 66, 104, 17, 61, hair, -s * 0.138);
      for (const s of [-1, 1]) {
        const x = 400 + s * (26 + (face.gap || 0) * 0.061),
          r = 1 + (face.eye || 0) * 0.0034;
        oval(x, 140, 5 * r, 7 * r, '#392f31');
        oval(x, 125, 13, 2.6, hair, s * (face.brow || 0) * 0.003);
        g.strokeStyle = hair;
        g.lineWidth = 3;
        if (face.frames === 'round') {
          g.beginPath();
          g.arc(400 + s * 26, 141, 22, 0, Math.PI * 2);
          g.stroke();
        }
        if (face.frames === 'square') g.strokeRect(400 + s * 26 - 21, 127, 42, 27);
      }
      if (['round', 'square'].includes(face.frames)) g.fillRect(393, 137, 14, 3);
      g.strokeStyle = '#ad6755';
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(385, 173);
      g.quadraticCurveTo(400, 175 + (face.smile || 0) * 0.15, 415, 173);
      g.stroke();
      flatJacket(g, 117, 201, 566, code, girl);
      g.restore();
    },
  };
  // One portrait per outfit / local face. Keep the last image on a 2D
  // canvas, so typing in the book never rebuilds meshes or creates a GL
  // context. The turntable and the card share the same scene and renderer.
  let portrait, lastKey = '';
  function cachedPortrait(draw) {
    return (code, girl, face) => {
      const key = JSON.stringify([code, girl, face]);
      if (key !== lastKey) {
        if (!portrait) {
          portrait = document.createElement('canvas');
          portrait.width = canvas.width;
          portrait.height = canvas.height;
        }
        draw(code, girl, face);
        const copy = portrait.getContext('2d');
        copy.clearRect(0, 0, portrait.width, portrait.height);
        copy.drawImage(canvas, 0, 0);
        portrait.dataset.revision = String(Number(portrait.dataset.revision || 0) + 1);
        lastKey = key;
      }
      return portrait;
    };
  }
  flat.portrait = cachedPortrait((code, girl, face) => flat.show(code, girl, face,false,true));
  if (!context) return flat;
  try {
    renderer = new T.WebGLRenderer({
      canvas: helper,
      context,
      alpha: true,
      antialias: !constrained,
      preserveDrawingBuffer: !constrained,
    });
  } catch {
    return flat;
  }
  const ratio=constrained ? .7 : 1;
  renderer.setSize(canvas.width*ratio, canvas.height*ratio, false);
  renderer.setClearColor(0, 0);
  const scene = new T.Scene(),
    model = new T.Group(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 20);
  const light = new T.HemisphereLight(0xfffcf7, 0xe4dacf, 1.84);
  function softLight(x, y, z, hue, intensity) {
    const l = new T.DirectionalLight(hue, intensity);
    l.position.set(x, y, z);
    scene.add(l);
  }
  scene.add(model, light);
  softLight(-3, 4, 5, 0xfff9f4, 1.56);
  softLight(3, 2, -4, 0xf0f5ff, 1.32);
  softLight(4, 0, 1, 0xe5edff, 0.565);
  const geometry = makeUniformParts();
  const base = new T.MeshLambertMaterial({ vertexColors: true }),
    fabric = cutMaterial(null);
  const render = (photo = false) => {
    if (context.isContextLost()) return;
    const half = photo ? 0.475 : editingFace ? 0.267 : 0.924,
      hw = (half * canvas.width) / canvas.height;
    Object.assign(camera, { top: half, bottom: -half, left: -hw, right: hw });
    const focus = photo ? 1.235 : editingFace ? 1.437 : 0.82;
    camera.position.set(0, focus + 0.21, 4.8);
    camera.lookAt(0, focus, 0);
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
    g.clearRect(0, 0, canvas.width, canvas.height);
    if (!photo && !editingFace) {
      g.save();
      g.translate(400, 709);
      g.scale(1, 0.14);
      const soft = g.createRadialGradient(0, 0, 0, 0, 0, 209);
      soft.addColorStop(0, '#10252a5e');
      soft.addColorStop(1, '#112e2400');
      g.fillStyle = soft;
      g.fillRect(-212, -212, 424, 424);
      g.restore();
    }
    g.drawImage(helper, 0, 0, canvas.width, canvas.height);
  };
  let editingFace = false, faceKey = '', poseKey = '';
  function put(part, x, y, z, rx = 0, ry = 0, rz = 0) {
    const geo = geometry[part];
    const mesh = new T.Mesh(geo, geo.userData.tailored ? fabric : base);
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx, ry, rz, 'YXZ');
    model.add(mesh);
    return mesh;
  }
  model.rotation.y = 0.244;
  const show = (code, girl = false, profile = null, editing = false, photo = false) => {
    editingFace = editing;
    if (context.isContextLost()) return flat.show(code, girl, profile || {}, editing, photo);
    // A zoom or a turn reuses the existing rig. Sliders only rebuild the
    // face when the profile actually changed.
    const key = JSON.stringify(profile);
    if (profile && key !== faceKey) {
      faceKey = key;
      for (const [name, geo] of Object.entries(portraitParts(profile))) {
        geometry[name]?.dispose();
        geometry[name] = geo;
      }
    }
    const next = code + ':' + girl + ':' + key;
    if (next !== poseKey) {
      poseKey = next;
      model.clear();
      dressPortrait(put, code, girl, profile, true);
    }
    render(photo);
  };
  const takePhoto = cachedPortrait((code, girl, face) => {
    // The print always faces slightly into the card even if the visitor
    // turned the preview around, enlarged a face or chose full length.
    const angle = model.rotation.y;
    model.rotation.y = girl ? -0.32 : -0.18;
    try {
      show(code, girl, face, false, true);
    } finally {
      model.rotation.y = angle;
    }
  });
  let dragging = null,
    drawPending = false;
  const redraw = () => {
    if (drawPending) return;
    drawPending = true;
    requestAnimationFrame(() => {
      drawPending = false;
      render();
    });
  };
  canvas.addEventListener('pointerdown', (e) => {
    if (dragging || e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    dragging = { id: e.pointerId, x: e.clientX, angle: model.rotation.y };
  });
  canvas.addEventListener('pointermove', (e) => {
    if (dragging?.id !== e.pointerId) return;
    model.rotation.y = dragging.angle + ((e.clientX - dragging.x) * Math.PI * 2) / canvas.clientWidth;
    redraw();
  });
  canvas.addEventListener('lostpointercapture', () => {
    dragging = null;
  });
  // The visible canvas is 2D. It can keep showing the most recent
  // selection even while the browser is rebuilding the 3D turntable.
  function refreshContext() {
    dragging = null;
    lastKey = '';
    if (repaint) repaint();
    else redraw();
  }
  helper.addEventListener('webglcontextlost', refreshContext);
  helper.addEventListener('webglcontextrestored', refreshContext);
  return {
    show,
    get spin() { return !context.isContextLost(); },
    portrait: takePhoto,
    turn(direction) {
      model.rotation.y += (direction * Math.PI) / 4;
      render();
    },
    center() { model.rotation.y=0; },
  };
}
