/*
 * Pizza Pecahan 3D — procedural Premium Clay Kitchen World
 * The original V2.1 game script remains the source of truth for all rules,
 * scoring, timers, profiles, achievements and leaderboard behavior.
 */

(async function bootPizzaClayWorld() {
  const stateReader = () => window.__pizza3dReadState?.();
  const fail = (reason) => {
    console.warn('[Pizza Pecahan 3D] Three.js unavailable; enabling original SVG fallback.', reason);
    document.body.classList.add('three-unavailable');
    ['learnSvg', 'cutSvg', 'plateSvg', 'rushSvg'].forEach(id => {
      const el = document.getElementById(id);
      if (el) { el.style.opacity = '1'; el.style.pointerEvents = 'auto'; el.style.position = 'relative'; }
    });
    const tray = document.getElementById('tray');
    if (tray) { tray.style.position = 'relative'; tray.style.left = 'auto'; tray.style.opacity = '1'; tray.style.pointerEvents = 'auto'; }
    const game = document.getElementById('rushGame');
    const fallback = document.getElementById('rushFallback');
    if (game) game.hidden = true;
    if (fallback) fallback.hidden = false;
    const note = document.getElementById('rushEngineNote');
    if (note) note.textContent = 'Mode kompatibel aktif · visual 2D';
  };

  let THREE;
  try {
    THREE = await import('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js');
  } catch (error) {
    fail(error);
    return;
  }

  const $ = (selector) => document.querySelector(selector);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const mat = (color, roughness = .88) => new THREE.MeshStandardMaterial({
    color, roughness, metalness: 0, flatShading: false
  });
  const materials = {
    cream: mat('#fff6e6'), plate: mat('#fffdf7'), crust: mat('#c98242'),
    crustLight: mat('#e2a65f'), sauce: mat('#c94f3e'), cheese: mat('#f5c85d'),
    cheeseLight: mat('#ffdc7b'), basil: mat('#668d5c'), tomato: mat('#b83c32'),
    tomatoLight: mat('#d65e4d'), olive: mat('#4e4b35'), green: mat('#7fa77a'),
    greenDark: mat('#527d5a'), counter: mat('#b6c9aa'), wall: mat('#e7eee0'),
    wood: mat('#b98258'), white: mat('#fffaf1'), panda: mat('#f5f0e6'),
    black: mat('#343735'), pink: mat('#d99b91'), metal: mat('#b9c5c5', .38),
    knifeHandle: mat('#d97860'), blue: mat('#a9c9d1'), jar: mat('#e3c9a4'),
    cutGroove: mat('#784329'), cutHighlight: mat('#fff0c9'), cutDone: mat('#477b4e')
  };

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#f2eee3');
  scene.fog = new THREE.Fog('#f2eee3', 16, 34);
  // A slightly higher three-quarter view keeps the fraction boundaries readable.
  const camera = new THREE.OrthographicCamera(-5, 5, 3.7, -3.7, .1, 80);
  camera.position.set(0, 12.4, 10.2);
  camera.lookAt(0, .42, 0);

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (error) {
    fail(error);
    return;
  }
  const compactDevice = window.matchMedia?.('(max-width: 760px)').matches || (navigator.hardwareConcurrency || 8) <= 4;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, compactDevice ? 1.25 : 1.65));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.setAttribute('aria-label', 'Dunia permainan Pizza Pecahan 3D');
  renderer.domElement.tabIndex = 0;
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';

  try {
  scene.add(new THREE.HemisphereLight('#fff9e9', '#8c9e83', 1.35));
  const keyLight = new THREE.DirectionalLight('#fff3d9', 2.35);
  keyLight.position.set(-4.5, 10, 6);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(compactDevice ? 512 : 1024, compactDevice ? 512 : 1024);
  keyLight.shadow.camera.left = -9;
  keyLight.shadow.camera.right = 9;
  keyLight.shadow.camera.top = 9;
  keyLight.shadow.camera.bottom = -9;
  keyLight.shadow.bias = -.00035;
  scene.add(keyLight);
  const fillLight = new THREE.DirectionalLight('#dceeff', .52);
  fillLight.position.set(5, 5, -5);
  scene.add(fillLight);

  const kitchen = new THREE.Group();
  const dynamic = new THREE.Group();
  scene.add(kitchen, dynamic);
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const clock = new THREE.Clock();
  const viewportMap = {};
  let activeMode = '';
  let lastSignature = '';
  let currentState = null;
  let pizzaFloat = null;
  let mascot = null;
  let knife = null;
  let lastWidth = 0;
  let lastHeight = 0;
  let lastViewHeight = 0;
  let lastAspect = 0;

  function shadow(mesh, cast = true, receive = true) {
    mesh.castShadow = cast;
    mesh.receiveShadow = receive;
    return mesh;
  }
  function roundedCounterShape(width, depth, radius) {
    const s = new THREE.Shape();
    const x = -width / 2, z = -depth / 2;
    s.moveTo(x + radius, z);
    s.lineTo(x + width - radius, z);
    s.quadraticCurveTo(x + width, z, x + width, z + radius);
    s.lineTo(x + width, z + depth - radius);
    s.quadraticCurveTo(x + width, z + depth, x + width - radius, z + depth);
    s.lineTo(x + radius, z + depth);
    s.quadraticCurveTo(x, z + depth, x, z + depth - radius);
    s.lineTo(x, z + radius);
    s.quadraticCurveTo(x, z, x + radius, z);
    return s;
  }
  function addKitchen() {
    // Warm matte floor beneath the miniature kitchen.
    const floor = shadow(new THREE.Mesh(new THREE.PlaneGeometry(120, 120), mat('#e9e2d3')), false, true);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -1.34;
    kitchen.add(floor);

    // Rounded, pastel kitchen island.
    const topShape = roundedCounterShape(10.8, 7.2, .48);
    const topGeo = new THREE.ExtrudeGeometry(topShape, { depth: .34, bevelEnabled: true, bevelSegments: 3, bevelSize: .09, bevelThickness: .08, curveSegments: 8 });
    topGeo.rotateX(Math.PI / 2);
    const top = shadow(new THREE.Mesh(topGeo, materials.counter));
    top.position.y = .28;
    kitchen.add(top);

    const apron = shadow(new THREE.Mesh(new THREE.BoxGeometry(9.8, .45, 6.3), materials.wood));
    apron.position.set(0, -.16, 0);
    kitchen.add(apron);
    for (const x of [-4.35, 4.35]) for (const z of [-2.7, 2.7]) {
      const leg = shadow(new THREE.Mesh(new THREE.CylinderGeometry(.16, .2, 1.05, 16), materials.wood));
      leg.position.set(x, -.75, z);
      kitchen.add(leg);
    }

    const wall = shadow(new THREE.Mesh(new THREE.BoxGeometry(11.8, 5.8, .34), materials.wall), false, true);
    wall.position.set(0, 2.9, -4.05);
    kitchen.add(wall);
    const shelf = shadow(new THREE.Mesh(new THREE.BoxGeometry(5.4, .18, .62), materials.wood));
    shelf.position.set(0, 2.75, -3.55);
    kitchen.add(shelf);
    for (let i = 0; i < 3; i++) {
      const jar = shadow(new THREE.Mesh(new THREE.CylinderGeometry(.22, .24, .52, 24), [materials.jar, materials.blue, materials.pink][i]));
      jar.position.set(-1.55 + i * 1.25, 3.12, -3.58);
      kitchen.add(jar);
      const lid = new THREE.Mesh(new THREE.CylinderGeometry(.23, .23, .08, 24), materials.cream);
      lid.position.set(jar.position.x, 3.42, jar.position.z);
      kitchen.add(lid);
    }

    // Small basil pot and leaves.
    const pot = shadow(new THREE.Mesh(new THREE.CylinderGeometry(.28, .22, .48, 24), materials.pink));
    pot.position.set(4.25, .72, -2.35);
    kitchen.add(pot);
    const soil = new THREE.Mesh(new THREE.CylinderGeometry(.22, .22, .05, 24), materials.wood);
    soil.position.set(4.25, .98, -2.35);
    kitchen.add(soil);
    for (let i = 0; i < 7; i++) {
      const a = i * Math.PI * 2 / 7;
      const leaf = shadow(new THREE.Mesh(new THREE.SphereGeometry(.19, 16, 12), materials.basil));
      leaf.scale.set(.48, .16, 1.05);
      leaf.position.set(4.25 + Math.cos(a) * .22, 1.2 + (i % 2) * .08, -2.35 + Math.sin(a) * .22);
      leaf.rotation.y = -a;
      kitchen.add(leaf);
    }

    // Soft round lights and wall decor.
    const sign = new THREE.Group();
    const signBase = new THREE.Mesh(new THREE.BoxGeometry(2.7, .82, .13), materials.greenDark);
    sign.add(signBase);
    const signText = makeTextSprite('PIZZA KITCHEN', '#fff9e9', '#527d5a', 2.2, .45);
    signText.position.set(0, .02, .09);
    sign.add(signText);
    sign.position.set(0, 3.8, -3.78);
    kitchen.add(sign);

    const lamp = new THREE.Group();
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(.025, .025, 1.0, 8), materials.wood);
    cord.position.y = -.5;
    lamp.add(cord);
    const shade = new THREE.Mesh(new THREE.ConeGeometry(.48, .5, 32, 1, true), materials.cheese);
    shade.position.y = -1.05;
    lamp.add(shade);
    const glow = new THREE.PointLight('#ffe5ae', .45, 5);
    glow.position.y = -1.1;
    lamp.add(glow);
    lamp.position.set(-3.2, 4.5, -1.7);
    kitchen.add(lamp);
  }

  function makeTextSprite(text, foreground = '#315842', background = '#fff8e8', width = 2.1, height = .55) {
    const canvas = document.createElement('canvas');
    canvas.width = 512; canvas.height = 128;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = background;
    roundRect(ctx, 10, 10, 492, 108, 42);
    ctx.fill();
    ctx.fillStyle = foreground;
    ctx.font = '700 52px Nunito, Arial, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(text), 256, 65, 460);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false }));
    sprite.scale.set(width, height, 1);
    sprite.userData.ownedTexture = texture;
    return sprite;
  }
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  // Build the static kitchen once; game modes only replace their dynamic props.
  addKitchen();

  function createPanda() {
    const root = new THREE.Group();
    const body = shadow(new THREE.Mesh(new THREE.SphereGeometry(.55, 28, 22), materials.panda));
    body.scale.set(.9, 1.05, .78); body.position.y = .68; root.add(body);
    const head = shadow(new THREE.Mesh(new THREE.SphereGeometry(.68, 32, 24), materials.panda));
    head.position.set(0, 1.48, -.03); root.add(head);
    for (const x of [-.48, .48]) {
      const ear = shadow(new THREE.Mesh(new THREE.SphereGeometry(.25, 20, 16), materials.black));
      ear.position.set(x, 1.95, -.02); root.add(ear);
      const patch = new THREE.Mesh(new THREE.SphereGeometry(.22, 20, 16), materials.black);
      patch.scale.set(.82, 1.18, .28); patch.position.set(x * .62, 1.5, .56); root.add(patch);
      const eye = new THREE.Mesh(new THREE.SphereGeometry(.075, 16, 12), materials.white);
      eye.position.set(x * .62, 1.54, .75); root.add(eye);
    }
    const muzzle = new THREE.Mesh(new THREE.SphereGeometry(.25, 20, 16), materials.white);
    muzzle.scale.set(1.15, .7, .65); muzzle.position.set(0, 1.24, .58); root.add(muzzle);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(.09, 16, 12), materials.black);
    nose.position.set(0, 1.31, .78); root.add(nose);
    const smile = new THREE.Mesh(new THREE.TorusGeometry(.11, .018, 8, 24, Math.PI), materials.black);
    smile.position.set(0, 1.12, .79); smile.rotation.z = Math.PI; root.add(smile);
    // Puffy chef hat.
    const hatBase = new THREE.Mesh(new THREE.CylinderGeometry(.42, .42, .16, 24), materials.white);
    hatBase.position.set(0, 2.08, -.02); root.add(hatBase);
    for (const [x, y, r] of [[-.22,2.27,.23],[0,2.38,.25],[.22,2.27,.23]]) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 14), materials.white);
      puff.position.set(x, y, -.02); root.add(puff);
    }
    const scarf = new THREE.Mesh(new THREE.TorusGeometry(.48, .1, 10, 32), materials.tomatoLight);
    scarf.position.set(0, 1.0, 0); scarf.rotation.x = Math.PI / 2; root.add(scarf);
    root.userData.float = true;
    return root;
  }

  function clearGroup(group) {
    while (group.children.length) {
      const child = group.children[group.children.length - 1];
      group.remove(child);
      child.traverse?.(obj => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach(m => {
            if (!Object.values(materials).includes(m)) {
              if (m.map && !obj.userData?.ownedTexture) m.map.dispose();
              m.dispose();
            }
          });
        }
        if (obj.userData?.ownedTexture) obj.userData.ownedTexture.dispose();
      });
    }
  }

  function addPlate(group, x, z, radius) {
    const plate = shadow(new THREE.Mesh(new THREE.CylinderGeometry(radius, radius * .97, .16, 64), materials.plate));
    plate.position.set(x, .36, z); group.add(plate);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(radius * .91, .045, 12, 64), materials.cream);
    rim.rotation.x = Math.PI / 2; rim.position.set(x, .46, z); group.add(rim);
    return plate;
  }

  function wedgeShapeGeometry(radius, startDeg, endDeg, depth = .19) {
    const a0 = (startDeg - 90) * Math.PI / 180;
    const a1 = (endDeg - 90) * Math.PI / 180;
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.lineTo(Math.cos(a0) * radius, Math.sin(a0) * radius);
    shape.absarc(0, 0, radius, a0, a1, false);
    shape.lineTo(0, 0);
    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth, bevelEnabled: true, bevelSegments: 2, steps: 1,
      bevelSize: .035, bevelThickness: .035, curveSegments: 18
    });
    geometry.rotateX(Math.PI / 2);
    geometry.computeVertexNormals();
    return geometry;
  }

  function addToppings(group, x, z, radius, startDeg, endDeg, seed = 1, count = 4, yBase = 1.0) {
    const rand = (n) => { const v = Math.sin(seed * 127.1 + n * 311.7) * 43758.5453; return v - Math.floor(v); };
    for (let i = 0; i < count; i++) {
      const f = .16 + rand(i + 1) * .65;
      const deg = startDeg + (endDeg - startDeg) * (.12 + rand(i + 7) * .76);
      const theta = (deg - 90) * Math.PI / 180;
      const r = radius * f;
      const px = x + Math.cos(theta) * r;
      const pz = z + Math.sin(theta) * r;
      const topping = shadow(new THREE.Mesh(new THREE.SphereGeometry(.105 + rand(i + 14) * .035, 14, 10), i % 3 === 0 ? materials.olive : materials.tomato));
      topping.scale.set(1.05, .42, .9);
      topping.position.set(px, yBase, pz);
      group.add(topping);
      if (i % 3 === 1) {
        const herb = new THREE.Mesh(new THREE.SphereGeometry(.12, 12, 8), materials.basil);
        herb.scale.set(1.25, .18, .48); herb.rotation.y = rand(i + 22) * Math.PI;
        herb.position.set(px + .12, yBase + .03, pz - .08); group.add(herb);
      }
    }
  }

  // Thick 3D radial seams replace WebGL line primitives (whose linewidth is
  // effectively 1px on most browsers). The dark groove + cream edge stays
  // readable on desktop, mobile and Canva's embedded viewport.
  function addRadialSeam(group, x, z, radius, angleDeg, y, done = false, scale = 1) {
    const theta = (angleDeg - 90) * Math.PI / 180;
    const start = .075;
    const end = radius - .12;
    const points = [
      new THREE.Vector3(x + Math.cos(theta) * start, y, z + Math.sin(theta) * start),
      new THREE.Vector3(x + Math.cos(theta) * (end * .52), y, z + Math.sin(theta) * (end * .52)),
      new THREE.Vector3(x + Math.cos(theta) * end, y, z + Math.sin(theta) * end)
    ];
    const curve = new THREE.CatmullRomCurve3(points);
    const groove = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 18, .032 * scale, 8, false),
      done ? materials.cutDone : materials.cutGroove
    );
    groove.renderOrder = 4;
    group.add(groove);
    const highlightPoints = points.map(point => new THREE.Vector3(point.x, point.y + .018 * scale, point.z));
    const highlight = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(highlightPoints), 18, .009 * scale, 6, false),
      materials.cutHighlight
    );
    highlight.renderOrder = 5;
    group.add(highlight);
  }

  function addWholePizza(group, x = 0, z = .45, radius = 1.9, opts = {}) {
    addPlate(group, x, z, radius + .31);
    const crust = shadow(new THREE.Mesh(new THREE.CylinderGeometry(radius, radius * .98, .27, 64), materials.crust));
    crust.position.set(x, .57, z); group.add(crust);
    const sauce = shadow(new THREE.Mesh(new THREE.CylinderGeometry(radius - .11, radius - .11, .055, 64), materials.sauce));
    sauce.position.set(x, .73, z); group.add(sauce);
    const cheese = shadow(new THREE.Mesh(new THREE.CylinderGeometry(radius - .17, radius - .17, .07, 64), materials.cheese));
    cheese.position.set(x, .78, z); group.add(cheese);
    const cheeseDots = new THREE.Group();
    for (let i = 0; i < 14; i++) {
      const a = i * 2.399;
      const rr = radius * (.24 + (i % 4) * .13);
      const dot = new THREE.Mesh(new THREE.SphereGeometry(.13, 14, 10), materials.cheeseLight);
      dot.scale.set(1.3, .22, .9);
      dot.position.set(x + Math.cos(a) * rr, .83, z + Math.sin(a) * rr);
      cheeseDots.add(dot);
    }
    group.add(cheeseDots);
    // Keep toppings close to the cheese surface instead of floating above it.
    addToppings(group, x, z, radius - .28, 0, 360, 13, 13, .86);
    if (opts.guides) {
      for (let i = 0; i < opts.guides.n; i++) {
        const angle = opts.guides.offset + i * 360 / opts.guides.n;
        addRadialSeam(group, x, z, radius - .04, angle, .865,
          Boolean(opts.guides.done?.includes(i)), 1.05);
      }
      const center = new THREE.Mesh(new THREE.SphereGeometry(.075, 18, 12), materials.crustLight);
      center.position.set(x, .875, z);
      group.add(center);
    }
    return { x, z, radius };
  }

  function addWedges(group, x, z, radius, n, selected = [], action = 'learn', offset = 0, opts = {}) {
    const wedges = [];
    const step = 360 / n;
    for (let i = 0; i < n; i++) {
      const isSelected = selected.includes(i);
      const start = offset + i * step;
      const end = start + step;
      const mid = (start + end) / 2;
      const theta = (mid - 90) * Math.PI / 180;
      const lift = isSelected ? .17 : .015;
      const radial = isSelected ? .12 : 0;
      const wx = x + Math.cos(theta) * radial;
      const wz = z + Math.sin(theta) * radial;
      const material = isSelected ? materials.green : materials.cheese;
      const mesh = shadow(new THREE.Mesh(wedgeShapeGeometry(radius, start, end), material));
      mesh.position.set(wx, .89 + lift, wz);
      mesh.userData = { action, index: i, kind: action };
      group.add(mesh);
      const arcPoints = [];
      for (let j = 0; j <= 18; j++) {
        const a = ((start + (end - start) * j / 18) - 90) * Math.PI / 180;
        arcPoints.push(new THREE.Vector3(wx + Math.cos(a) * (radius - .025), .955 + lift, wz + Math.sin(a) * (radius - .025)));
      }
      const arc = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(arcPoints), 24, .065, 8, false), materials.crustLight);
      group.add(arc);
      addToppings(group, wx, wz, radius - .23, start, end, 20 + i, Math.max(2, Math.floor(10 / n) + 1), .94 + lift);
      // Each wedge gets two raised, high-contrast cut edges. They remain visible
      // even when a selected slice lifts away from the pizza.
      addRadialSeam(group, wx, wz, radius - .04, start, .945 + lift, isSelected, 1);
      addRadialSeam(group, wx, wz, radius - .04, end, .945 + lift, isSelected, 1);
      if (isSelected) {
        const glow = new THREE.Mesh(new THREE.SphereGeometry(.07, 12, 8), materials.white);
        glow.position.set(wx, 1.23 + lift, wz); group.add(glow);
      }
      wedges.push(mesh);
    }
    return wedges;
  }

  function addKnife(group, angle = 0) {
    const root = new THREE.Group();
    const blade = shadow(new THREE.Mesh(new THREE.BoxGeometry(.12, .11, 1.65), materials.metal));
    blade.position.set(0, 1.0, -.9); root.add(blade);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(.09, .3, 16), materials.metal);
    tip.rotation.x = -Math.PI / 2; tip.position.set(0, 1.0, -1.82); root.add(tip);
    const handle = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(.14, .52, 4, 12), materials.knifeHandle));
    handle.rotation.x = Math.PI / 2; handle.position.set(0, 1.18, -2.05); root.add(handle);
    const guard = new THREE.Mesh(new THREE.BoxGeometry(.38, .13, .12), materials.wood);
    guard.position.set(0, 1.08, -.22); root.add(guard);
    root.rotation.y = -angle * Math.PI / 180;
    root.userData.kind = 'cut-knife';
    root.traverse(o => { if (o.isMesh) o.userData.kind = 'cut-knife'; });
    group.add(root);
    return root;
  }

  function createCustomerAnimal(emoji) {
    if (!emoji || emoji === '🐼') return createPanda();
    const presets = {
      '🐱': { fur: '#dca879', inner: '#f0b9ad', muzzle: '#fff0dc', ear: 'point' },
      '🦊': { fur: '#e68b4c', inner: '#f5d5ad', muzzle: '#fff0dc', ear: 'point' },
      '🐸': { fur: '#83b98a', inner: '#b8d9a2', muzzle: '#dff0c8', ear: 'round' },
      '🐻': { fur: '#a97b59', inner: '#d5ae8c', muzzle: '#f1dfc9', ear: 'round' },
      '🐰': { fur: '#f3eee5', inner: '#e9a9ae', muzzle: '#fffaf2', ear: 'long' }
    };
    const preset = presets[emoji] || presets['🐱'];
    const fur = mat(preset.fur), inner = mat(preset.inner), muzzleMat = mat(preset.muzzle);
    const dark = mat('#343735'), white = mat('#fffdf7'), blush = mat('#df9c91');
    const root = new THREE.Group();
    const body = shadow(new THREE.Mesh(new THREE.SphereGeometry(.54, 26, 20), fur));
    body.scale.set(.9, 1.04, .78); body.position.y = .67; root.add(body);
    const head = shadow(new THREE.Mesh(new THREE.SphereGeometry(.66, 30, 22), fur));
    head.position.set(0, 1.48, -.02); root.add(head);

    for (const side of [-1, 1]) {
      let ear;
      if (preset.ear === 'point') {
        ear = new THREE.Mesh(new THREE.ConeGeometry(emoji === '🦊' ? .25 : .21, emoji === '🦊' ? .72 : .58, 18), fur);
        ear.position.set(side * .4, 2.0, -.02);
        ear.rotation.z = side * -.12;
      } else if (preset.ear === 'long') {
        ear = new THREE.Mesh(new THREE.SphereGeometry(.22, 20, 16), fur);
        ear.scale.set(.55, 1.8, .62); ear.position.set(side * .28, 2.12, -.04);
        ear.rotation.z = side * -.12;
      } else {
        ear = new THREE.Mesh(new THREE.SphereGeometry(.25, 20, 16), fur);
        ear.position.set(side * .48, 1.95, -.02);
      }
      shadow(ear); root.add(ear);
      if (preset.ear !== 'round') {
        const earInner = new THREE.Mesh(new THREE.SphereGeometry(.12, 16, 12), inner);
        earInner.scale.set(.75, preset.ear === 'long' ? 1.65 : 1.2, .28);
        earInner.position.set(side * .4, preset.ear === 'long' ? 2.12 : 1.99, .15);
        root.add(earInner);
      }
      const eyeWhite = new THREE.Mesh(new THREE.SphereGeometry(.105, 16, 12), white);
      eyeWhite.position.set(side * .23, 1.54, .56); root.add(eyeWhite);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(.055, 14, 10), dark);
      pupil.position.set(side * .23, 1.54, .65); root.add(pupil);
      const glint = new THREE.Mesh(new THREE.SphereGeometry(.018, 8, 8), white);
      glint.position.set(side * .23 - .02, 1.57, .7); root.add(glint);
      const cheek = new THREE.Mesh(new THREE.SphereGeometry(.095, 14, 10), blush);
      cheek.scale.set(1.2, .6, .22); cheek.position.set(side * .39, 1.31, .51); root.add(cheek);
    }
    const snout = new THREE.Mesh(new THREE.SphereGeometry(.24, 18, 14), muzzleMat);
    snout.scale.set(1.15, .7, .66); snout.position.set(0, 1.25, .55); root.add(snout);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(.075, 14, 10), dark);
    nose.position.set(0, 1.34, .73); root.add(nose);
    const collar = new THREE.Mesh(new THREE.TorusGeometry(.45, .085, 10, 28), mat('#d97860'));
    collar.position.set(0, .98, 0); collar.rotation.x = Math.PI / 2; root.add(collar);
    root.userData.float = true;
    return root;
  }

  function addPandaAt(group, x, z, scale = .72) {
    const panda = createPanda();
    panda.scale.setScalar(scale);
    panda.position.set(x, .19, z);
    group.add(panda);
    return panda;
  }

  function addCustomerAt(group, x, z, scale = .72, emoji = '🐱') {
    const customer = createCustomerAnimal(emoji);
    customer.scale.setScalar(scale);
    customer.position.set(x, .19, z);
    group.add(customer);
    return customer;
  }

  function addTargetSector(group, x, z, radius, p, q) {
    const geo = wedgeShapeGeometry(radius, 0, 360 * p / q, .018);
    const target = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: '#82ad80', transparent: true, opacity: .35, roughness: .9, side: THREE.DoubleSide }));
    target.position.set(x, .49, z);
    target.userData.kind = 'drag-target';
    group.add(target);
  }

  function addDragScene(state, aspect) {
    const compact = aspect < 1.12;
    const scale = compact ? .78 : 1;
    const px = compact ? -1.18 : -1.75;
    const pz = .35;
    const radius = 1.42 * scale;
    addPlate(dynamic, px, pz, radius + .28);
    addTargetSector(dynamic, px, pz, radius - .08, state.drag.p, state.drag.q);
    let angle = 0;
    state.drag.pieces.forEach((d, index) => {
      const step = 360 / d;
      const geo = wedgeShapeGeometry(radius - .08, angle, angle + step, .16);
      const mesh = shadow(new THREE.Mesh(geo, materials.cheese));
      mesh.position.set(px, .61, pz);
      mesh.userData = { kind: 'drag-plate', index };
      dynamic.add(mesh);
      const mid = angle + step / 2;
      addToppings(dynamic, px, pz, radius - .26, angle, angle + step, index + 41, 3, .69);
      const label = makeTextSprite('1/' + d, '#fffaf0', '#6c9270', .62, .22);
      const t = (mid - 90) * Math.PI / 180;
      label.position.set(px + Math.cos(t) * radius * .55, .78, pz + Math.sin(t) * radius * .55);
      dynamic.add(label);
      angle += step;
    });

    const trayX = compact ? 1.75 : 2.45;
    const trayZ = -.1;
    const tray = shadow(new THREE.Mesh(new THREE.BoxGeometry(compact ? 1.8 : 2.5, .12, 4.25), materials.cream));
    tray.position.set(trayX, .53, trayZ); dynamic.add(tray);
    const title = makeTextSprite('POTONGAN', '#55745b', '#fff5df', 1.45, .36);
    title.position.set(trayX, .83, trayZ - 2.0); dynamic.add(title);
    const allowed = state.drag.allowed || [];
    const rows = compact ? 2 : 2;
    allowed.forEach((d, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const ix = trayX + (col === 0 ? -.48 : .48);
      const iz = trayZ - .65 + row * 1.38;
      const miniPlate = new THREE.Mesh(new THREE.CylinderGeometry(.48, .48, .08, 32), materials.plate);
      miniPlate.position.set(ix, .67, iz); dynamic.add(miniPlate);
      const mini = shadow(new THREE.Mesh(wedgeShapeGeometry(.39, 0, 360 / d, .13), materials.cheese));
      mini.position.set(ix, .76, iz);
      mini.userData = { kind: 'drag-tray', denominator: d };
      dynamic.add(mini);
      const arc = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 9 }, (_, j) => {
        const a = (0 + (360 / d) * j / 8 - 90) * Math.PI / 180;
        return new THREE.Vector3(ix + Math.cos(a) * .39, .94, iz + Math.sin(a) * .39);
      })), 12, .055, 7, false), materials.crustLight);
      dynamic.add(arc);
      const label = makeTextSprite('1/' + d, '#fffaf0', '#789b76', .72, .25);
      label.position.set(ix, 1.02, iz + .48); dynamic.add(label);
    });
    const fraction = makeTextSprite(`${state.drag.p}/${state.drag.q} PIZZA`, '#fffaf0', '#d97860', 1.75, .4);
    fraction.position.set(px, 1.72, pz - 1.95); dynamic.add(fraction);
  }

  function buildScene(state, aspect) {
    clearGroup(dynamic);
    dynamic.position.set(0, 0, 0);
    pizzaFloat = null; mascot = null; knife = null;
    if (!state) return;
    const mode = state.mode;
    if (mode === 'home') {
      const pizza = addWholePizza(dynamic, -.35, .4, 1.5);
      const wedges = addWedges(dynamic, pizza.x, pizza.z, 1.5, 6, [0, 2], 'decor', 0);
      wedges.forEach(w => { w.userData.kind = 'decor'; });
      mascot = addPandaAt(dynamic, 2.35, -.35, .76);
      const label = makeTextSprite('KOKI CILIK', '#fffaf0', '#789b76', 1.65, .38);
      label.position.set(2.35, 2.9, -.35); dynamic.add(label);
      pizzaFloat = dynamic;
      return;
    }
    if (mode === 'learn') {
      const pizza = addWholePizza(dynamic, 0, .35, 1.9);
      addWedges(dynamic, pizza.x, pizza.z, 1.9, state.learn.n, state.learn.taken, 'learn');
      mascot = addPandaAt(dynamic, -3.05, -1.25, .68);
      const label = makeTextSprite(`${state.learn.taken.length}/${state.learn.n} POTONG`, '#fffaf0', '#789b76', 1.85, .4);
      label.position.set(0, 2.25, -.35); dynamic.add(label);
      pizzaFloat = dynamic;
      return;
    }
    if (mode === 'cut') {
      const isTake = state.cut.phase === 'take' || state.cut.phase === 'done';
      if (isTake) {
        const pizza = addWholePizza(dynamic, 0, .35, 1.9);
        addWedges(dynamic, pizza.x, pizza.z, 1.9, state.cut.n, state.cut.sel, 'cut-select', state.cut.offset);
      } else {
        addWholePizza(dynamic, 0, .35, 1.9, { guides: { n: state.cut.n, offset: state.cut.offset, done: state.cut.cuts } });
        knife = addKnife(dynamic, state.cut.angle || 0);
      }
      mascot = addPandaAt(dynamic, -3.05, -1.25, .68);
      const labelText = state.cut.phase === 'done' ? 'PESANAN SELESAI' : (isTake ? 'AMBIL POTONGAN' : 'IRIS SAMA BESAR');
      const label = makeTextSprite(labelText, '#fffaf0', '#d97860', 2.05, .4);
      label.position.set(0, 2.28, -.45); dynamic.add(label);
      pizzaFloat = dynamic;
      return;
    }
    if (mode === 'drag') {
      addDragScene(state, aspect);
      return;
    }
    if (mode === 'rush') {
      const pizza = addWholePizza(dynamic, 0, .35, 1.9);
      addWedges(dynamic, pizza.x, pizza.z, 1.9, state.rush.denominator, state.rush.selected, 'rush');
      mascot = addCustomerAt(dynamic, -3.1, -1.25, .72, state.rush.customerEmoji);
      const label = makeTextSprite(`${state.rush.selected.length}/${state.rush.numerator} POTONG DIPILIH`, '#fffaf0', '#789b76', 2.45, .42);
      label.position.set(0, 2.28, -.45); dynamic.add(label);
      pizzaFloat = dynamic;
    }
  }

  function createViewport(host, name) {
    if (!host) return null;
    const viewport = document.createElement('div');
    viewport.className = 'three-viewport';
    viewport.dataset.threeMode = name;
    const caption = document.createElement('div');
    caption.className = 'three-caption';
    caption.textContent = name === 'home' ? 'DAPUR PECahan 3D' : 'DUNIA PIZZA 3D';
    viewport.appendChild(caption);
    host.appendChild(viewport);
    viewportMap[name] = viewport;
    return viewport;
  }

  // Keep all original SVG nodes in the DOM for the legacy rule engine.
  const learnHost = $('#learnSvg')?.parentElement;
  const cutHost = $('#cutSvg')?.parentElement;
  const dragHost = $('#plateSvg')?.parentElement;
  const rushHost = $('#rushGame');
  const homeHost = $('.hero-art');
  createViewport(learnHost, 'learn');
  createViewport(cutHost, 'cut');
  createViewport(dragHost, 'drag');
  createViewport(rushHost, 'rush');
  createViewport(homeHost, 'home');
  window.__pizza3dSetEngine?.();
  const rushNote = $('#rushEngineNote');
  if (rushNote) rushNote.textContent = 'Three.js aktif · Premium Clay 3D';

  function resizeFor(viewport) {
    if (!viewport) return;
    const width = Math.max(1, viewport.clientWidth);
    const height = Math.max(1, viewport.clientHeight);
    const aspect = width / height;
    if (width !== lastWidth || height !== lastHeight) {
      lastWidth = width; lastHeight = height;
      renderer.setSize(width, height, false);
    }
    const viewHeight = aspect < .92 ? 7.85 : (aspect < 1.12 ? 7.35 : 6.95);
    if (viewHeight !== lastViewHeight || aspect !== lastAspect) {
      lastViewHeight = viewHeight; lastAspect = aspect;
      camera.left = -viewHeight * aspect / 2;
      camera.right = viewHeight * aspect / 2;
      camera.top = viewHeight / 2;
      camera.bottom = -viewHeight / 2;
      camera.updateProjectionMatrix();
    }
  }

  function attachMode(mode) {
    const viewport = viewportMap[mode];
    if (!viewport) return;
    if (renderer.domElement.parentElement !== viewport) viewport.appendChild(renderer.domElement);
    Object.values(viewportMap).forEach(v => { v.style.visibility = v === viewport ? 'visible' : 'hidden'; });
    renderer.domElement.style.visibility = 'visible';
    lastWidth = 0; lastHeight = 0; lastViewHeight = 0; lastAspect = 0;
    resizeFor(viewport);
    activeMode = mode;
  }

  function signature(state) {
    if (!state) return '';
    const common = state.mode;
    if (common === 'learn') return JSON.stringify([common, state.learn.n, state.learn.taken]);
    if (common === 'cut') return JSON.stringify([common, state.cut.phase, state.cut.n, state.cut.offset, state.cut.cuts, state.cut.sel, state.cut.burn]);
    if (common === 'drag') return JSON.stringify([common, state.drag.round, state.drag.p, state.drag.q, state.drag.allowed, state.drag.pieces, state.drag.solved]);
    if (common === 'rush') return JSON.stringify([common, state.rush.denominator, state.rush.numerator, state.rush.selected, state.rush.running, state.rush.paused, state.rush.customerEmoji]);
    if (common === 'home') return JSON.stringify([common, state.profile.level, state.profile.avatar]);
    return common;
  }

  function raycastAt(event) {
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    return raycaster.intersectObjects(dynamic.children, true);
  }

  let dragCandidate = null;
  renderer.domElement.addEventListener('pointerdown', (event) => {
    if (currentState?.mode !== 'drag') return;
    const hits = raycastAt(event);
    const hit = hits.find(h => h.object.userData?.kind === 'drag-tray');
    if (hit) {
      dragCandidate = { denominator: hit.object.userData.denominator, x: event.clientX, y: event.clientY };
      try { renderer.domElement.setPointerCapture(event.pointerId); } catch (_) {}
    }
  });

  function onPointerUp(event) {
    if (!currentState || !['learn', 'cut', 'drag', 'rush'].includes(currentState.mode)) return;
    const hits = raycastAt(event);
    if (currentState.mode === 'drag' && dragCandidate) {
      const source = dragCandidate;
      dragCandidate = null;
      const moved = Math.hypot(event.clientX - source.x, event.clientY - source.y) > 8;
      if (!moved) { window.__pizza3dAction?.('drag-add', source.denominator); return; }
      const point = new THREE.Vector3();
      const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -.61);
      if (raycaster.ray.intersectPlane(plane, point)) {
        const viewport = viewportMap.drag;
        const aspect = viewport.clientWidth / Math.max(1, viewport.clientHeight);
        const compact = aspect < 1.12;
        const scale = compact ? .78 : 1;
        const plateX = compact ? -1.18 : -1.75;
        const plateRadius = 1.42 * scale + .32;
        if (Math.hypot(point.x - plateX, point.z - .35) <= plateRadius) {
          window.__pizza3dAction?.('drag-add', source.denominator);
        }
      }
      return;
    }
    let hit = hits.find(h => h.object.userData?.kind);
    if (currentState.mode === 'cut' && currentState.cut.phase === 'cut') {
      // Only a tap on the knife or pizza surface triggers a cut; tapping the mascot does not.
      const onPizza = hits.some(h => Math.hypot(h.point.x, h.point.z - .35) <= 2.12);
      if (hit?.object.userData.kind === 'cut-knife' || onPizza) window.__pizza3dAction?.('cut');
      return;
    }
    if (!hit) return;
    const data = hit.object.userData;
    if (currentState.mode === 'learn' && data.kind === 'learn') window.__pizza3dAction?.('learn', data.index);
    else if (currentState.mode === 'cut' && currentState.cut.phase === 'take' && data.kind === 'cut-select') window.__pizza3dAction?.('cut-select', data.index);
    else if (currentState.mode === 'drag' && data.kind === 'drag-tray') window.__pizza3dAction?.('drag-add', data.denominator);
    else if (currentState.mode === 'drag' && data.kind === 'drag-plate') window.__pizza3dAction?.('drag-remove', data.index);
    else if (currentState.mode === 'rush' && data.kind === 'rush') window.__pizza3dAction?.('rush', data.index);
  }
  renderer.domElement.addEventListener('pointerup', onPointerUp);

  function update() {
    const state = stateReader();
    if (state) {
      currentState = state;
      if (state.mode !== 'board' && viewportMap[state.mode]) {
        if (activeMode !== state.mode) attachMode(state.mode);
        const viewport = viewportMap[state.mode];
        resizeFor(viewport);
        const sig = signature(state);
        if (sig !== lastSignature) {
          buildScene(state, viewport.clientWidth / Math.max(1, viewport.clientHeight));
          lastSignature = sig;
        }
      } else {
        renderer.domElement.style.visibility = 'hidden';
      }
      if (state.mode === 'cut' && knife) knife.rotation.y = -(state.cut.angle || 0) * Math.PI / 180;
    }
    const t = clock.getElapsedTime();
    if (mascot) {
      mascot.position.y = .19 + Math.sin(t * 1.7) * .045;
      mascot.rotation.z = Math.sin(t * 1.1) * .035;
    }
    if (pizzaFloat && currentState?.mode === 'home') pizzaFloat.position.y = Math.sin(t * 1.15) * .025;
    renderer.render(scene, camera);
    requestAnimationFrame(update);
  }

  // Initial active scene is the home kitchen. The loop also watches for legacy tab changes.
  attachMode('home');
  buildScene(stateReader(), 1.2);
  lastSignature = signature(stateReader());
  requestAnimationFrame(update);

  // Recalculate canvas dimensions after mobile rotation, iframe resize, and tab changes.
  const ro = new ResizeObserver(() => {
    if (activeMode && viewportMap[activeMode]) resizeFor(viewportMap[activeMode]);
  });
  Object.values(viewportMap).forEach(v => ro.observe(v));
  window.addEventListener('resize', () => { lastWidth = 0; lastHeight = 0; lastViewHeight = 0; lastAspect = 0; });
  } catch (error) {
    fail(error);
  }
})();
