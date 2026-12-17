'use client';

/**
 * 3D cat room for «قطة سفرة» (Three.js). Cute stylized cat built from
 * primitives: body/head/ears/animated tail/eyes, soft light + shadows,
 * room with floor, cushion, food bowl and yarn ball.
 * Animations: eat / play / clean / sleep / pet + idle breathing, blinking,
 * tail wag. Light drag-to-rotate on the scene only (not gameplay control);
 * a tap pets the cat. Mobile-friendly: capped pixel ratio, pauses when
 * the tab is hidden. Calls onFallback if WebGL is unavailable.
 */

import { useEffect, useRef } from 'react';

export type CatMood = 'idle' | 'eat' | 'play' | 'clean' | 'sleep' | 'pet';

interface Props {
  mood: CatMood;
  progress: number;
  equippedItems: readonly string[];
  onTap: () => void;
  onFallback: () => void;
}

export default function CatScene3D({ mood, progress, equippedItems, onTap, onFallback }: Props) {
  const mountRef = useRef<HTMLDivElement>(null);
  const moodRef = useRef<CatMood>(mood);
  const moodStartRef = useRef(0);
  const progressRef = useRef(progress);
  const equippedRef = useRef<readonly string[]>(equippedItems);
  const tapRef = useRef(onTap);
  tapRef.current = onTap;

  useEffect(() => {
    moodRef.current = mood;
    moodStartRef.current = performance.now();
  }, [mood]);
  useEffect(() => {
    progressRef.current = progress;
  }, [progress]);
  useEffect(() => {
    equippedRef.current = equippedItems;
  }, [equippedItems]);

  useEffect(() => {
    let disposed = false;
    let cleanup = () => {};

    (async () => {
      let THREE: typeof import('three');
      try {
        THREE = await import('three');
      } catch {
        onFallback();
        return;
      }
      const mount = mountRef.current;
      if (!mount || disposed) return;

      let renderer: import('three').WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      } catch {
        onFallback();
        return;
      }
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      mount.appendChild(renderer.domElement);
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      renderer.domElement.style.display = 'block';
      renderer.domElement.style.touchAction = 'pan-y';

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
      camera.position.set(0, 2.35, 7.1);
      camera.lookAt(0, 1.25, 0);

      scene.add(new THREE.HemisphereLight(0xfff6e8, 0xc9a0b8, 1.45));
      const sun = new THREE.DirectionalLight(0xffe3b3, 2.2);
      sun.position.set(4, 7, 5);
      sun.castShadow = true;
      sun.shadow.mapSize.set(1024, 1024);
      sun.shadow.camera.left = -6;
      sun.shadow.camera.right = 6;
      sun.shadow.camera.top = 6;
      sun.shadow.camera.bottom = -4;
      scene.add(sun);
      const fill = new THREE.PointLight(0xffc4d6, 12, 20);
      fill.position.set(-4, 3, 4);
      scene.add(fill);

      const mat = (color: number, rough = 0.85) =>
        new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0.02 });
      const ORANGE = 0xf7b267;
      const ORANGE_D = 0xd97f36;
      const CREAM = 0xfff1de;
      const PINK = 0xffb3c1;

      const world = new THREE.Group();
      scene.add(world);

      // ---- room ----
      const floor = new THREE.Mesh(new THREE.CircleGeometry(7, 48), mat(0xf0c193, 0.95));
      floor.rotation.x = -Math.PI / 2;
      floor.receiveShadow = true;
      world.add(floor);
      const rug = new THREE.Mesh(new THREE.CircleGeometry(2.5, 48), mat(0xf49ac1, 1));
      rug.rotation.x = -Math.PI / 2;
      rug.position.y = 0.02;
      rug.receiveShadow = true;
      world.add(rug);
      const rugInner = new THREE.Mesh(new THREE.CircleGeometry(1.7, 48), mat(0xffcfdd, 1));
      rugInner.rotation.x = -Math.PI / 2;
      rugInner.position.y = 0.035;
      rugInner.receiveShadow = true;
      world.add(rugInner);

      // window with moon (back-left)
      const winGroup = new THREE.Group();
      winGroup.position.set(-3.4, 3.1, -2.6);
      const winFrame = new THREE.Mesh(new THREE.BoxGeometry(1.9, 2.3, 0.12), mat(0xfff7ec));
      const winGlass = new THREE.Mesh(
        new THREE.PlaneGeometry(1.6, 2.0),
        new THREE.MeshStandardMaterial({ color: 0x35306e, roughness: 0.4, emissive: 0x1c1a45 }),
      );
      winGlass.position.z = 0.07;
      const moon = new THREE.Mesh(
        new THREE.SphereGeometry(0.3, 24, 24),
        new THREE.MeshStandardMaterial({ color: 0xffe9a8, emissive: 0xffd54f, emissiveIntensity: 0.7 }),
      );
      moon.position.set(0.35, 0.55, 0.16);
      moon.scale.z = 0.35;
      winGroup.add(winFrame, winGlass, moon);
      world.add(winGroup);

      // shelf with suitcase (back-right)
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.14, 0.7), mat(0xb07a4f));
      shelf.position.set(3.3, 3.5, -2.4);
      shelf.castShadow = true;
      world.add(shelf);
      const suitcase = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.8, 0.45), mat(0x4db6d9, 0.6));
      suitcase.position.set(3.05, 4.0, -2.4);
      suitcase.castShadow = true;
      const suitStripe = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.16, 0.49), mat(0xffd54f, 0.6));
      suitStripe.position.copy(suitcase.position);
      world.add(suitcase, suitStripe);
      const globe = new THREE.Mesh(new THREE.SphereGeometry(0.42, 28, 28), mat(0x66bb8a, 0.5));
      globe.position.set(4.15, 4.0, -2.4);
      globe.castShadow = true;
      world.add(globe);

      // cushion
      const cushion = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.7, 0.34, 40), mat(0x9575ff, 1));
      cushion.position.y = 0.17;
      cushion.receiveShadow = true;
      cushion.castShadow = true;
      world.add(cushion);

      // food bowl (front-left)
      const bowlGroup = new THREE.Group();
      bowlGroup.position.set(-1.9, 0, 1.55);
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.42, 0.34, 32), mat(0xe56b8c, 0.5));
      bowl.position.y = 0.17;
      bowl.castShadow = true;
      const foodTop = new THREE.Mesh(new THREE.CircleGeometry(0.55, 32), mat(0x8c5a2b, 1));
      foodTop.rotation.x = -Math.PI / 2;
      foodTop.position.y = 0.345;
      bowlGroup.add(bowl, foodTop);
      for (let i = 0; i < 7; i++) {
        const kibble = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 12), mat(0xa9713a, 1));
        kibble.position.set((Math.random() - 0.5) * 0.7, 0.37, (Math.random() - 0.5) * 0.7);
        bowlGroup.add(kibble);
      }
      world.add(bowlGroup);

      // yarn ball (front-right)
      const yarn = new THREE.Group();
      yarn.position.set(2.0, 0.42, 1.5);
      const yarnCore = new THREE.Mesh(new THREE.SphereGeometry(0.42, 28, 28), mat(0xe56b8c, 0.9));
      yarnCore.castShadow = true;
      yarn.add(yarnCore);
      for (let i = 0; i < 5; i++) {
        const wrap = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.045, 10, 40), mat(0xc94f73, 0.9));
        wrap.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
        yarn.add(wrap);
      }
      world.add(yarn);

      // ---- cat ----
      const cat = new THREE.Group();
      cat.position.y = 0.34;
      world.add(cat);
      const shadowed = (m: import('three').Mesh) => {
        m.castShadow = true;
        return m;
      };

      const body = shadowed(new THREE.Mesh(new THREE.SphereGeometry(1.02, 36, 36), mat(ORANGE)));
      body.scale.set(1, 0.92, 0.95);
      body.position.y = 0.82;
      cat.add(body);
      const belly = new THREE.Mesh(new THREE.SphereGeometry(0.72, 32, 32), mat(CREAM));
      belly.scale.set(0.85, 1, 0.55);
      belly.position.set(0, 0.72, 0.62);
      cat.add(belly);

      // paws
      for (const x of [-0.52, 0.52]) {
        const paw = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.3, 24, 24), mat(ORANGE)));
        paw.scale.set(1, 0.55, 1.35);
        paw.position.set(x, 0.14, 0.78);
        cat.add(paw);
        for (let t = -1; t <= 1; t++) {
          const toe = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 12), mat(PINK));
          toe.position.set(x + t * 0.15, 0.12, 1.16);
          cat.add(toe);
        }
      }
      // side legs
      for (const x of [-0.92, 0.92]) {
        const leg = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.42, 24, 24), mat(ORANGE)));
        leg.scale.set(0.7, 0.9, 1.1);
        leg.position.set(x, 0.42, 0.25);
        cat.add(leg);
      }

      // tail (animated group with curved tube)
      const tailGroup = new THREE.Group();
      tailGroup.position.set(0.85, 0.55, -0.55);
      const tailCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0.65, 0.05, -0.35),
        new THREE.Vector3(0.95, 0.55, -0.45),
        new THREE.Vector3(0.8, 1.15, -0.3),
      ]);
      const tail = shadowed(new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 32, 0.17, 14), mat(ORANGE)));
      tailGroup.add(tail);
      const tailTip = new THREE.Mesh(new THREE.SphereGeometry(0.19, 18, 18), mat(CREAM));
      tailTip.position.set(0.8, 1.15, -0.3);
      tailGroup.add(tailTip);
      cat.add(tailGroup);

      // head group (animated for eat/sleep)
      const headGroup = new THREE.Group();
      headGroup.position.set(0, 1.95, 0.12);
      cat.add(headGroup);
      const head = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.92, 40, 40), mat(ORANGE)));
      head.scale.set(1.05, 0.95, 0.95);
      headGroup.add(head);

      // ears
      const ears: import('three').Group[] = [];
      for (const side of [-1, 1]) {
        const ear = new THREE.Group();
        ear.position.set(side * 0.58, 0.78, 0);
        ear.rotation.z = -side * 0.28;
        const outer = shadowed(new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.72, 24), mat(ORANGE)));
        outer.scale.z = 0.55;
        const inner = new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.44, 20), mat(PINK));
        inner.scale.z = 0.4;
        inner.position.set(0, -0.05, 0.13);
        ear.add(outer, inner);
        headGroup.add(ear);
        ears.push(ear);
      }
      // forehead stripes
      for (const x of [-0.28, 0, 0.28]) {
        const stripe = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.22, 6, 12), mat(ORANGE_D));
        stripe.position.set(x, 0.78, 0.62);
        stripe.rotation.x = 0.7;
        headGroup.add(stripe);
      }
      // muzzle + nose + mouth
      const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.46, 28, 28), mat(CREAM));
      muzzle.scale.set(1.05, 0.72, 0.7);
      muzzle.position.set(0, -0.32, 0.68);
      headGroup.add(muzzle);
      const nose = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.1, 20), mat(0xe56b8c, 0.5));
      nose.rotation.x = Math.PI;
      nose.scale.z = 0.6;
      nose.position.set(0, -0.18, 1.02);
      headGroup.add(nose);
      const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.028, 10, 24, Math.PI), mat(0x4a2c14));
      mouth.rotation.z = Math.PI;
      mouth.position.set(0, -0.34, 0.98);
      headGroup.add(mouth);

      // eyes
      const eyes: import('three').Group[] = [];
      for (const side of [-1, 1]) {
        const eye = new THREE.Group();
        eye.position.set(side * 0.38, 0.14, 0.8);
        const iris = new THREE.Mesh(
          new THREE.SphereGeometry(0.155, 24, 24),
          new THREE.MeshStandardMaterial({ color: 0x33241a, roughness: 0.25 }),
        );
        iris.scale.set(0.85, 1.25, 0.55);
        const sparkle = new THREE.Mesh(
          new THREE.SphereGeometry(0.05, 12, 12),
          new THREE.MeshBasicMaterial({ color: 0xffffff }),
        );
        sparkle.position.set(0.05, 0.08, 0.07);
        eye.add(iris, sparkle);
        headGroup.add(eye);
        eyes.push(eye);
      }
      // cheeks + whiskers
      for (const side of [-1, 1]) {
        const cheek = new THREE.Mesh(
          new THREE.SphereGeometry(0.17, 18, 18),
          new THREE.MeshStandardMaterial({ color: PINK, roughness: 1, transparent: true, opacity: 0.85 }),
        );
        cheek.scale.set(1.2, 0.65, 0.4);
        cheek.position.set(side * 0.68, -0.3, 0.66);
        headGroup.add(cheek);
        for (let w = 0; w < 3; w++) {
          const whisker = new THREE.Mesh(
            new THREE.CylinderGeometry(0.012, 0.012, 0.62, 6),
            mat(0xc98a54),
          );
          whisker.rotation.z = Math.PI / 2 + side * (w - 1) * 0.16;
          whisker.position.set(side * 0.95, -0.28 + (w - 1) * 0.09, 0.72);
          headGroup.add(whisker);
        }
      }

      // accessories by growth stage (toggled by progress)
      const bow = new THREE.Group();
      bow.position.set(0.62, 0.95, 0.35);
      for (const side of [-1, 1]) {
        const wing = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.42, 20), mat(0xe56b8c, 0.7));
        wing.rotation.z = side * (Math.PI / 2);
        wing.position.x = side * 0.2;
        wing.scale.z = 0.5;
        bow.add(wing);
      }
      const bowCore = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 16), mat(0xc94f73, 0.7));
      bow.add(bowCore);
      headGroup.add(bow);

      const collar = new THREE.Group();
      const collarBand = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.1, 14, 40), mat(0x7c4dff, 0.6));
      collarBand.rotation.x = Math.PI / 2 - 0.25;
      collarBand.position.set(0, 1.28, 0.18);
      const bell = new THREE.Mesh(
        new THREE.SphereGeometry(0.16, 20, 20),
        new THREE.MeshStandardMaterial({ color: 0xffd54f, roughness: 0.3, metalness: 0.65 }),
      );
      bell.position.set(0, 1.08, 0.92);
      collar.add(collarBand, bell);
      cat.add(collar);

      const hat = new THREE.Group();
      hat.position.set(0, 0.92, 0);
      hat.rotation.z = 0.12;
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.08, 36), mat(0x7c4dff, 0.7));
      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.5, 0.55, 36), mat(0x9575ff, 0.7));
      top.position.y = 0.3;
      const hatBand = new THREE.Mesh(new THREE.CylinderGeometry(0.51, 0.51, 0.14, 36), mat(0xffd54f, 0.6));
      hatBand.position.y = 0.1;
      hat.add(brim, top, hatBand);
      headGroup.add(hat);

      const crown = new THREE.Group();
      crown.position.set(0, 0.95, 0);
      const crownBase = new THREE.Mesh(
        new THREE.CylinderGeometry(0.52, 0.56, 0.3, 24, 1, true),
        new THREE.MeshStandardMaterial({ color: 0xffd54f, roughness: 0.3, metalness: 0.7, side: THREE.DoubleSide }),
      );
      crown.add(crownBase);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const spike = new THREE.Mesh(
          new THREE.ConeGeometry(0.13, 0.36, 12),
          new THREE.MeshStandardMaterial({ color: 0xffd54f, roughness: 0.3, metalness: 0.7 }),
        );
        spike.position.set(Math.cos(a) * 0.52, 0.3, Math.sin(a) * 0.52);
        crown.add(spike);
      }
      const gem = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 16), mat(0xe56b8c, 0.3));
      gem.position.set(0, 0, 0.56);
      crown.add(gem);
      headGroup.add(crown);

      // bought accessories, worn on the cat itself (toggled from the wardrobe)
      const scarf = new THREE.Group();
      const scarfBand = shadowed(new THREE.Mesh(new THREE.TorusGeometry(0.82, 0.17, 16, 44), mat(0x159a9c, 0.75)));
      scarfBand.rotation.x = Math.PI / 2 - 0.22;
      scarfBand.position.set(0, 1.3, 0.18);
      scarf.add(scarfBand);
      for (const offset of [-0.34, 0, 0.34]) {
        const stripe = new THREE.Mesh(new THREE.TorusGeometry(0.83, 0.045, 10, 44), mat(0xffd54f, 0.65));
        stripe.rotation.x = Math.PI / 2 - 0.22;
        stripe.position.set(0, 1.3 + offset * 0.18, 0.18 + offset * 0.42);
        stripe.scale.set(1, 1, 0.55);
        scarf.add(stripe);
      }
      const scarfKnot = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.2, 20, 20), mat(0x0f7476, 0.75)));
      scarfKnot.scale.set(1.15, 0.85, 0.75);
      scarfKnot.position.set(0.48, 1.16, 0.88);
      scarf.add(scarfKnot);
      const scarfTail = shadowed(new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.48, 8, 16), mat(0x159a9c, 0.8)));
      scarfTail.scale.set(1.05, 1, 0.42);
      scarfTail.rotation.z = -0.14;
      scarfTail.position.set(0.55, 0.72, 0.94);
      scarf.add(scarfTail);
      for (const y of [0.86, 0.62]) {
        const tailStripe = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.07, 0.04), mat(0xffd54f, 0.65));
        tailStripe.rotation.z = -0.14;
        tailStripe.position.set(0.55 + (0.72 - y) * 0.14, y, 1.03);
        scarf.add(tailStripe);
      }
      for (let i = -1; i <= 1; i++) {
        const fringe = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.18, 8), mat(0x0f7476, 0.8));
        fringe.position.set(0.62 + i * 0.11, 0.32, 0.94);
        fringe.rotation.z = -0.14;
        scarf.add(fringe);
      }
      scarf.visible = false;
      cat.add(scarf);

      const glasses = new THREE.Group();
      const frameMat = new THREE.MeshStandardMaterial({ color: 0x263238, roughness: 0.35, metalness: 0.25 });
      const lensMat = new THREE.MeshStandardMaterial({
        color: 0x263238, roughness: 0.18, metalness: 0.1, transparent: true, opacity: 0.72,
      });
      for (const side of [-1, 1]) {
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.045, 12, 36), frameMat);
        rim.scale.set(1.08, 0.92, 1);
        rim.position.set(side * 0.38, 0.14, 0.94);
        const lens = new THREE.Mesh(new THREE.CircleGeometry(0.255, 36), lensMat);
        lens.scale.set(1.08, 0.92, 1);
        lens.position.set(side * 0.38, 0.14, 0.935);
        const shine = new THREE.Mesh(
          new THREE.BoxGeometry(0.045, 0.34, 0.012),
          new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55 }),
        );
        shine.rotation.z = -0.65;
        shine.position.set(side * 0.38 - 0.05, 0.14, 0.965);
        const temple = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.82, 10), frameMat);
        temple.rotation.x = Math.PI / 2;
        temple.rotation.y = side * 0.1;
        temple.position.set(side * 0.69, 0.28, 0.58);
        glasses.add(rim, lens, shine, temple);
      }
      const bridge = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.24, 10), frameMat);
      bridge.rotation.z = Math.PI / 2;
      bridge.position.set(0, 0.24, 0.95);
      glasses.add(bridge);
      glasses.visible = false;
      headGroup.add(glasses);

      const captain = new THREE.Group();
      captain.position.set(0, 0.82, 0.02);
      captain.rotation.z = -0.05;
      const captainDome = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.74, 36, 24), mat(0xffffff, 0.72)));
      captainDome.scale.set(1.04, 0.58, 0.98);
      captainDome.position.y = 0.12;
      const captainBand = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.78, 0.2, 40), mat(0x17365d, 0.65)));
      captainBand.scale.z = 0.94;
      captainBand.position.y = -0.02;
      const captainBrim = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.07, 40), mat(0x17365d, 0.55)));
      captainBrim.scale.set(1.12, 1, 0.72);
      captainBrim.position.set(0, -0.08, 0.68);
      const captainBadge = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.14, 0.045, 24),
        new THREE.MeshStandardMaterial({ color: 0xffd54f, roughness: 0.3, metalness: 0.65 }),
      );
      captainBadge.rotation.x = Math.PI / 2;
      captainBadge.position.set(0, 0.02, 0.76);
      const badgeMarkV = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.17, 0.02), mat(0x17365d, 0.5));
      badgeMarkV.position.set(0, 0.02, 0.79);
      const badgeMarkH = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.035, 0.02), mat(0x17365d, 0.5));
      badgeMarkH.position.set(0, 0.02, 0.79);
      captain.add(captainDome, captainBand, captainBrim, captainBadge, badgeMarkV, badgeMarkH);
      captain.visible = false;
      headGroup.add(captain);

      // hearts (pet) + bubbles (clean), pooled sprites as small spheres groups
      const makeHeart = () => {
        const h = new THREE.Group();
        const m = mat(0xe56b8c, 0.5);
        const l = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 14), m);
        l.position.x = -0.09;
        const r = l.clone();
        r.position.x = 0.09;
        const tip = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.26, 14), m);
        tip.rotation.x = Math.PI;
        tip.position.y = -0.14;
        h.add(l, r, tip);
        h.visible = false;
        scene.add(h);
        return h;
      };
      const hearts = Array.from({ length: 6 }, makeHeart);
      const bubbles: import('three').Mesh[] = [];
      for (let i = 0; i < 10; i++) {
        const b = new THREE.Mesh(
          new THREE.SphereGeometry(0.09 + Math.random() * 0.1, 16, 16),
          new THREE.MeshStandardMaterial({
            color: 0xbfe9ff,
            roughness: 0.15,
            transparent: true,
            opacity: 0.55,
          }),
        );
        b.visible = false;
        scene.add(b);
        bubbles.push(b);
      }
      const zzz = new THREE.Group();
      scene.add(zzz);

      // ---- sizing ----
      const resize = () => {
        const w = mount.clientWidth || 360;
        const h = mount.clientHeight || 380;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
      };
      resize();
      const ro = new ResizeObserver(resize);
      ro.observe(mount);

      // ---- light drag rotate + tap to pet ----
      let rotY = 0;
      let targetRotY = 0;
      let dragging = false;
      let downX = 0;
      let downY = 0;
      let downT = 0;
      let lastX = 0;
      const el = renderer.domElement;
      const onDown = (e: PointerEvent) => {
        dragging = true;
        downX = lastX = e.clientX;
        downY = e.clientY;
        downT = performance.now();
        el.setPointerCapture(e.pointerId);
      };
      const onMove = (e: PointerEvent) => {
        if (!dragging) return;
        targetRotY = THREE.MathUtils.clamp(targetRotY + (e.clientX - lastX) * 0.008, -0.85, 0.85);
        lastX = e.clientX;
      };
      const onUp = (e: PointerEvent) => {
        dragging = false;
        const moved = Math.hypot(e.clientX - downX, e.clientY - downY);
        if (moved < 7 && performance.now() - downT < 350) tapRef.current();
      };
      el.addEventListener('pointerdown', onDown);
      el.addEventListener('pointermove', onMove);
      el.addEventListener('pointerup', onUp);
      el.addEventListener('pointercancel', onUp);

      // ---- animation loop ----
      let raf = 0;
      let running = true;
      const clock = new THREE.Clock();
      const onVis = () => {
        running = !document.hidden;
        if (running) {
          clock.getDelta();
          raf = requestAnimationFrame(tick);
        }
      };
      document.addEventListener('visibilitychange', onVis);

      const tick = () => {
        if (disposed || !running) return;
        raf = requestAnimationFrame(tick);
        const t = clock.getElapsedTime();
        const mood = moodRef.current;
        const moodAge = (performance.now() - moodStartRef.current) / 1000;
        const progress = progressRef.current;

        // growth stage
        const scale = progress >= 100 ? 1.22 : progress >= 95 ? 1.17 : progress >= 85 ? 1.12 : progress >= 50 ? 1.08 : progress >= 25 ? 1.0 : 0.92;
        const equipped = equippedRef.current;
        scarf.visible = equipped.includes('scarf');
        glasses.visible = equipped.includes('glasses');
        captain.visible = equipped.includes('captain');
        // Growth-stage pieces yield to a bought piece in the same place,
        // so the cat never wears two hats or two neck pieces at once.
        bow.visible = progress >= 50 && progress < 85 && !captain.visible;
        collar.visible = progress >= 85 && progress < 95 && !scarf.visible;
        hat.visible = progress >= 95 && progress < 100 && !captain.visible;
        crown.visible = progress >= 100 && !captain.visible;

        rotY += (targetRotY - rotY) * 0.08;
        world.rotation.y = rotY;

        // idle life
        const breathe = Math.sin(t * 2.2) * 0.02;
        tailGroup.rotation.y = Math.sin(t * 2.6) * 0.45;
        tailGroup.rotation.z = Math.sin(t * 1.7) * 0.12;
        ears[0].rotation.x = Math.sin(t * 0.9) > 0.96 ? -0.35 : 0;
        ears[1].rotation.x = Math.sin(t * 0.7 + 2) > 0.97 ? -0.35 : 0;
        const blink = mood === 'sleep' || Math.sin(t * 1.4) > 0.985 ? 0.08 : 1;
        for (const eye of eyes) eye.scale.y += (blink - eye.scale.y) * 0.5;

        // mood animation (envelope fades after ~2.2s)
        const env = mood === 'idle' ? 0 : Math.max(0, Math.min(1, (2.2 - moodAge) / 0.5));
        let catY = 0.34 + breathe;
        let catRotZ = 0;
        let catRotX = 0;
        let headRotX = Math.sin(t * 1.3) * 0.05;
        let headY = 1.95;
        yarn.position.set(2.0, 0.42, 1.5);
        bowlGroup.position.set(-1.9, 0, 1.55);

        if (mood === 'eat' && env > 0) {
          headRotX = (0.55 + Math.sin(moodAge * 9) * 0.16) * env;
          headY = 1.95 - 0.28 * env;
          catRotX = 0.12 * env;
          bowlGroup.position.x = -1.9 + 0.55 * env;
        } else if (mood === 'play' && env > 0) {
          catY += Math.abs(Math.sin(moodAge * 6.5)) * 0.55 * env;
          catRotZ = Math.sin(moodAge * 6.5) * 0.14 * env;
          yarn.position.x = 2.0 - Math.abs(Math.sin(moodAge * 3.2)) * 0.9 * env;
          yarn.position.y = 0.42 + Math.abs(Math.sin(moodAge * 6.5 + 1)) * 0.35 * env;
          yarn.rotation.z -= 0.12 * env;
        } else if (mood === 'clean' && env > 0) {
          catRotZ = Math.sin(moodAge * 16) * 0.06 * env;
          headRotX = Math.sin(moodAge * 16) * 0.1 * env;
        } else if (mood === 'sleep' && env > 0) {
          catRotZ = 0.16 * env;
          catY = 0.34 - 0.08 * env + Math.sin(t * 1.4) * 0.015;
          headRotX = 0.3 * env;
          headY = 1.95 - 0.18 * env;
        } else if (mood === 'pet' && env > 0) {
          catY += Math.abs(Math.sin(moodAge * 7)) * 0.3 * env;
          headRotX = -0.18 * env;
          tailGroup.rotation.y = Math.sin(t * 9) * 0.7;
        }

        cat.position.y = catY;
        cat.rotation.z = catRotZ;
        cat.rotation.x = catRotX;
        cat.scale.setScalar(scale);
        headGroup.rotation.x = headRotX;
        headGroup.position.y = headY;
        headGroup.rotation.y = Math.sin(t * 0.6) * 0.14 * (mood === 'idle' ? 1 : 0.3);

        // hearts on pet
        hearts.forEach((h, i) => {
          const active = mood === 'pet' && env > 0;
          h.visible = active;
          if (active) {
            const ph = (moodAge * 0.7 + i / hearts.length) % 1;
            h.position.set(Math.sin(i * 2.4) * 0.9, 2.6 + ph * 1.5, 0.9);
            h.scale.setScalar(0.7 + ph * 0.7);
            h.rotation.y = t * 2 + i;
          }
        });
        // bubbles on clean
        bubbles.forEach((b, i) => {
          const active = mood === 'clean' && env > 0;
          b.visible = active;
          if (active) {
            const ph = (moodAge * 0.55 + i / bubbles.length) % 1;
            b.position.set(Math.sin(i * 3.1) * 1.1, 0.6 + ph * 2.6, 0.7 + Math.cos(i * 2.2) * 0.4);
          }
        });

        renderer.render(scene, camera);
      };
      raf = requestAnimationFrame(tick);

      cleanup = () => {
        cancelAnimationFrame(raf);
        ro.disconnect();
        document.removeEventListener('visibilitychange', onVis);
        el.removeEventListener('pointerdown', onDown);
        el.removeEventListener('pointermove', onMove);
        el.removeEventListener('pointerup', onUp);
        el.removeEventListener('pointercancel', onUp);
        scene.traverse((obj) => {
          const mesh = obj as import('three').Mesh;
          if (mesh.geometry) mesh.geometry.dispose();
          const material = mesh.material as import('three').Material | import('three').Material[] | undefined;
          if (Array.isArray(material)) material.forEach((m) => m.dispose());
          else material?.dispose();
        });
        renderer.dispose();
        el.remove();
      };
    })();

    return () => {
      disposed = true;
      cleanup();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      ref={mountRef}
      style={{ position: 'absolute', inset: 0, cursor: 'grab' }}
      role="img"
      aria-label="قطة سفرة ثلاثية الأبعاد — اسحب للتدوير واضغط للمداعبة"
    />
  );
}
