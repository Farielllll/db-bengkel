import * as THREE from "three";
import type { VehicleBodyType } from "@/lib/vehicle-catalog";

export interface BuiltProceduralVehicle {
  group: THREE.Group;
  bodyMaterial: THREE.MeshPhysicalMaterial;
  wheels: THREE.Object3D[];
}

function createExtrudedShape(
  pts: [number, number][],
  depth: number,
  bevelSize: number,
  material: THREE.Material
): THREE.Mesh {
  const shape = new THREE.Shape();
  shape.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    shape.lineTo(pts[i][0], pts[i][1]);
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevelSize > 0,
    bevelSegments: 4,
    steps: 1,
    bevelSize,
    bevelThickness: bevelSize,
  });
  geo.translate(0, 0, -depth / 2);
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, material);
}

function createWheel(
  radius: number,
  width: number,
  tireMat: THREE.Material,
  rimMat: THREE.Material,
  darkMat: THREE.Material,
  caliperMat: THREE.Material
): THREE.Group {
  const wheelGroup = new THREE.Group();

  const tireGeo = new THREE.CylinderGeometry(radius, radius, width, 28);
  tireGeo.rotateX(Math.PI / 2);
  wheelGroup.add(new THREE.Mesh(tireGeo, tireMat));

  const rimGeo = new THREE.CylinderGeometry(radius * 0.64, radius * 0.64, width + 0.015, 24);
  rimGeo.rotateX(Math.PI / 2);
  wheelGroup.add(new THREE.Mesh(rimGeo, rimMat));

  const innerGeo = new THREE.CylinderGeometry(radius * 0.54, radius * 0.54, width + 0.02, 20);
  innerGeo.rotateX(Math.PI / 2);
  wheelGroup.add(new THREE.Mesh(innerGeo, darkMat));

  for (let i = 0; i < 5; i++) {
    const spoke = new THREE.Mesh(
      new THREE.BoxGeometry(radius * 1.12, radius * 0.12, width + 0.026),
      rimMat
    );
    spoke.rotation.z = (i * Math.PI) / 5;
    wheelGroup.add(spoke);
  }

  const hubGeo = new THREE.CylinderGeometry(radius * 0.18, radius * 0.18, width + 0.032, 16);
  hubGeo.rotateX(Math.PI / 2);
  wheelGroup.add(new THREE.Mesh(hubGeo, rimMat));

  const discGeo = new THREE.CylinderGeometry(radius * 0.44, radius * 0.44, width * 0.25, 20);
  discGeo.rotateX(Math.PI / 2);
  wheelGroup.add(new THREE.Mesh(discGeo, caliperMat));

  return wheelGroup;
}

function addBoxMesh(
  parent: THREE.Group,
  x: number,
  y: number,
  z: number,
  sx: number,
  sy: number,
  sz: number,
  mat: THREE.Material
) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mat);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

export function buildProceduralThreeVehicle(
  bodyType: VehicleBodyType,
  paintHex: string
): BuiltProceduralVehicle {
  const group = new THREE.Group();
  const wheels: THREE.Object3D[] = [];

  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(paintHex),
    metalness: 0.78,
    roughness: 0.28,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
  });

  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x1e242c,
    metalness: 0.2,
    roughness: 0.72,
  });

  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x181c21,
    metalness: 0.08,
    roughness: 0.88,
  });

  const rimMat = new THREE.MeshStandardMaterial({
    color: 0xd7e0e8,
    metalness: 0.92,
    roughness: 0.2,
  });

  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xe8eff5,
    metalness: 0.96,
    roughness: 0.14,
  });

  const caliperMat = new THREE.MeshStandardMaterial({
    color: 0x9aa4b0,
    metalness: 0.75,
    roughness: 0.35,
  });

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x162530,
    metalness: 0.15,
    roughness: 0.05,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.84,
  });

  const headLightMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xdff4ff,
    emissiveIntensity: 0.9,
    roughness: 0.1,
  });

  const tailLightMat = new THREE.MeshStandardMaterial({
    color: 0xd9262e,
    emissive: 0xe62e36,
    emissiveIntensity: 0.85,
    roughness: 0.15,
  });

  const seatMat = new THREE.MeshStandardMaterial({
    color: 0x1b2026,
    metalness: 0.05,
    roughness: 0.92,
  });

  const addCarWheels = (
    frontX: number,
    rearX: number,
    halfTrackZ: number,
    radius: number,
    width: number
  ) => {
    const positions: [number, number, number][] = [
      [frontX, radius, halfTrackZ],
      [frontX, radius, -halfTrackZ],
      [rearX, radius, halfTrackZ],
      [rearX, radius, -halfTrackZ],
    ];
    for (const [wx, wy, wz] of positions) {
      const w = createWheel(radius, width, tireMat, rimMat, trimMat, caliperMat);
      w.position.set(wx, wy, wz);
      group.add(w);
      wheels.push(w);
    }
  };

  if (bodyType === "suv") {
    const lower: [number, number][] = [
      [-2.02, 0.38], [2.04, 0.38], [2.1, 0.58], [2.0, 0.88],
      [1.06, 0.95], [-1.72, 0.97], [-2.04, 0.86], [-2.08, 0.52],
    ];
    group.add(createExtrudedShape(lower, 1.66, 0.08, bodyMat));
    addBoxMesh(group, 0, 0.31, 0, 4.02, 0.13, 1.72, trimMat);

    const cabin: [number, number][] = [
      [-1.58, 0.93], [1.02, 0.93], [0.42, 1.46], [-1.04, 1.44],
    ];
    group.add(createExtrudedShape(cabin, 1.42, 0.07, bodyMat));

    const glass: [number, number][] = [
      [-1.36, 0.98], [0.9, 0.98], [0.39, 1.4], [-0.95, 1.39],
    ];
    group.add(createExtrudedShape(glass, 1.46, 0.04, glassMat));

    addBoxMesh(group, -0.32, 1.52, 0.56, 1.36, 0.045, 0.055, trimMat);
    addBoxMesh(group, -0.32, 1.52, -0.56, 1.36, 0.045, 0.055, trimMat);
    addBoxMesh(group, 0.72, 1.0, 0.95, 0.18, 0.11, 0.18, bodyMat);
    addBoxMesh(group, 0.72, 1.0, -0.95, 0.18, 0.11, 0.18, bodyMat);

    addBoxMesh(group, 2.11, 0.66, 0, 0.08, 0.26, 1.04, trimMat);
    addBoxMesh(group, 2.13, 0.72, 0, 0.05, 0.04, 0.96, chromeMat);
    addBoxMesh(group, 2.08, 0.78, 0.62, 0.12, 0.09, 0.36, headLightMat);
    addBoxMesh(group, 2.08, 0.78, -0.62, 0.12, 0.09, 0.36, headLightMat);
    addBoxMesh(group, -2.07, 0.82, 0, 0.08, 0.08, 1.48, tailLightMat);

    addCarWheels(1.28, -1.26, 0.86, 0.37, 0.24);
  } else if (bodyType === "big_suv") {
    const lower: [number, number][] = [
      [-2.24, 0.44], [2.26, 0.44], [2.32, 0.68], [2.22, 1.04],
      [1.16, 1.1], [-2.12, 1.12], [-2.26, 0.96], [-2.3, 0.56],
    ];
    group.add(createExtrudedShape(lower, 1.78, 0.09, bodyMat));
    addBoxMesh(group, 0, 0.36, 0, 4.44, 0.15, 1.84, trimMat);
    addBoxMesh(group, 0, 0.33, 0.96, 2.1, 0.06, 0.16, trimMat);
    addBoxMesh(group, 0, 0.33, -0.96, 2.1, 0.06, 0.16, trimMat);

    const cabin: [number, number][] = [
      [-2.04, 1.08], [1.14, 1.08], [0.6, 1.74], [-1.78, 1.72],
    ];
    group.add(createExtrudedShape(cabin, 1.54, 0.07, bodyMat));

    const glass: [number, number][] = [
      [-1.88, 1.14], [1.0, 1.14], [0.56, 1.66], [-1.66, 1.65],
    ];
    group.add(createExtrudedShape(glass, 1.58, 0.04, glassMat));

    addBoxMesh(group, -0.58, 1.79, 0.62, 2.1, 0.055, 0.065, chromeMat);
    addBoxMesh(group, -0.58, 1.79, -0.62, 2.1, 0.055, 0.065, chromeMat);
    addBoxMesh(group, 0.82, 1.16, 1.02, 0.2, 0.13, 0.2, chromeMat);
    addBoxMesh(group, 0.82, 1.16, -1.02, 0.2, 0.13, 0.2, chromeMat);

    addBoxMesh(group, 2.33, 0.78, 0, 0.09, 0.38, 1.18, trimMat);
    addBoxMesh(group, 2.35, 0.84, 0, 0.06, 0.05, 1.12, chromeMat);
    addBoxMesh(group, 2.35, 0.72, 0, 0.06, 0.05, 1.06, chromeMat);
    addBoxMesh(group, 2.28, 0.92, 0.68, 0.14, 0.11, 0.36, headLightMat);
    addBoxMesh(group, 2.28, 0.92, -0.68, 0.14, 0.11, 0.36, headLightMat);
    addBoxMesh(group, -2.28, 0.92, 0.64, 0.1, 0.16, 0.36, tailLightMat);
    addBoxMesh(group, -2.28, 0.92, -0.64, 0.1, 0.16, 0.36, tailLightMat);

    addCarWheels(1.42, -1.42, 0.92, 0.42, 0.27);
  } else if (bodyType === "mpv") {
    const lower: [number, number][] = [
      [-2.14, 0.34], [2.12, 0.34], [2.18, 0.56], [2.06, 0.86],
      [1.18, 0.94], [-2.04, 0.96], [-2.16, 0.84], [-2.18, 0.48],
    ];
    group.add(createExtrudedShape(lower, 1.62, 0.08, bodyMat));
    addBoxMesh(group, 0, 0.28, 0, 4.2, 0.11, 1.68, trimMat);

    const cabin: [number, number][] = [
      [-1.98, 0.92], [1.14, 0.9], [0.56, 1.54], [-1.74, 1.52],
    ];
    group.add(createExtrudedShape(cabin, 1.44, 0.06, bodyMat));

    const glass: [number, number][] = [
      [-1.82, 0.98], [1.0, 0.96], [0.52, 1.47], [-1.64, 1.46],
    ];
    group.add(createExtrudedShape(glass, 1.48, 0.04, glassMat));

    addBoxMesh(group, 0.84, 0.98, 0.92, 0.18, 0.11, 0.17, bodyMat);
    addBoxMesh(group, 0.84, 0.98, -0.92, 0.18, 0.11, 0.17, bodyMat);

    addBoxMesh(group, 2.18, 0.64, 0, 0.08, 0.28, 1.12, trimMat);
    addBoxMesh(group, 2.2, 0.72, 0, 0.05, 0.04, 1.04, chromeMat);
    addBoxMesh(group, 2.14, 0.76, 0.6, 0.12, 0.11, 0.34, headLightMat);
    addBoxMesh(group, 2.14, 0.76, -0.6, 0.12, 0.11, 0.34, headLightMat);
    addBoxMesh(group, -2.18, 0.8, 0, 0.08, 0.1, 1.44, tailLightMat);

    addCarWheels(1.34, -1.36, 0.82, 0.34, 0.22);
  } else if (bodyType === "hatch") {
    const lower: [number, number][] = [
      [-1.68, 0.29], [1.74, 0.29], [1.8, 0.48], [1.68, 0.78],
      [0.88, 0.86], [-1.54, 0.88], [-1.72, 0.76], [-1.74, 0.44],
    ];
    group.add(createExtrudedShape(lower, 1.54, 0.07, bodyMat));
    addBoxMesh(group, 0, 0.24, 0, 3.4, 0.09, 1.58, trimMat);

    const cabin: [number, number][] = [
      [-1.48, 0.84], [0.88, 0.82], [0.3, 1.34], [-1.2, 1.32],
    ];
    group.add(createExtrudedShape(cabin, 1.36, 0.06, bodyMat));

    const glass: [number, number][] = [
      [-1.34, 0.89], [0.76, 0.87], [0.26, 1.28], [-1.1, 1.27],
    ];
    group.add(createExtrudedShape(glass, 1.4, 0.04, glassMat));

    addBoxMesh(group, -1.28, 1.36, 0, 0.24, 0.05, 1.22, trimMat);
    addBoxMesh(group, 0.62, 0.9, 0.87, 0.16, 0.1, 0.16, trimMat);
    addBoxMesh(group, 0.62, 0.9, -0.87, 0.16, 0.1, 0.16, trimMat);

    addBoxMesh(group, 1.79, 0.58, 0, 0.08, 0.22, 0.98, trimMat);
    addBoxMesh(group, 1.76, 0.68, 0.55, 0.12, 0.11, 0.3, headLightMat);
    addBoxMesh(group, 1.76, 0.68, -0.55, 0.12, 0.11, 0.3, headLightMat);
    addBoxMesh(group, -1.74, 0.72, 0.52, 0.08, 0.14, 0.3, tailLightMat);
    addBoxMesh(group, -1.74, 0.72, -0.52, 0.08, 0.14, 0.3, tailLightMat);

    addCarWheels(1.08, -1.06, 0.78, 0.31, 0.21);
  } else if (bodyType === "sedan") {
    const lower: [number, number][] = [
      [-2.18, 0.28], [2.18, 0.28], [2.24, 0.48], [2.08, 0.76],
      [1.04, 0.84], [-1.36, 0.86], [-2.14, 0.84], [-2.22, 0.5],
    ];
    group.add(createExtrudedShape(lower, 1.66, 0.08, bodyMat));
    addBoxMesh(group, 0, 0.23, 0, 4.34, 0.09, 1.7, trimMat);

    const cabin: [number, number][] = [
      [-1.38, 0.83], [1.02, 0.82], [0.36, 1.3], [-0.74, 1.29],
    ];
    group.add(createExtrudedShape(cabin, 1.4, 0.06, bodyMat));

    const glass: [number, number][] = [
      [-1.24, 0.88], [0.9, 0.87], [0.32, 1.25], [-0.68, 1.24],
    ];
    group.add(createExtrudedShape(glass, 1.44, 0.04, glassMat));

    addBoxMesh(group, 0.68, 0.88, 0.94, 0.18, 0.1, 0.16, bodyMat);
    addBoxMesh(group, 0.68, 0.88, -0.94, 0.18, 0.1, 0.16, bodyMat);

    addBoxMesh(group, 2.22, 0.56, 0, 0.08, 0.2, 1.06, trimMat);
    addBoxMesh(group, 2.18, 0.66, 0.6, 0.12, 0.09, 0.36, headLightMat);
    addBoxMesh(group, 2.18, 0.66, -0.6, 0.12, 0.09, 0.36, headLightMat);
    addBoxMesh(group, -2.2, 0.74, 0.58, 0.08, 0.1, 0.38, tailLightMat);
    addBoxMesh(group, -2.2, 0.74, -0.58, 0.08, 0.1, 0.38, tailLightMat);

    addCarWheels(1.36, -1.32, 0.84, 0.32, 0.22);
  } else if (bodyType === "pickup") {
    const lower: [number, number][] = [
      [-2.24, 0.42], [2.16, 0.42], [2.22, 0.66], [2.12, 0.98],
      [1.1, 1.04], [-0.22, 1.04], [-0.22, 0.98], [-2.22, 0.98], [-2.26, 0.54],
    ];
    group.add(createExtrudedShape(lower, 1.72, 0.07, bodyMat));
    addBoxMesh(group, 0, 0.34, 0, 4.38, 0.14, 1.76, trimMat);
    addBoxMesh(group, -1.24, 0.96, 0, 1.84, 0.14, 1.5, trimMat);

    const cabin: [number, number][] = [
      [-0.24, 1.02], [1.08, 1.02], [0.58, 1.64], [-0.22, 1.64],
    ];
    group.add(createExtrudedShape(cabin, 1.54, 0.06, bodyMat));

    const glass: [number, number][] = [
      [-0.18, 1.08], [0.96, 1.08], [0.54, 1.58], [-0.14, 1.58],
    ];
    group.add(createExtrudedShape(glass, 1.58, 0.04, glassMat));

    addBoxMesh(group, -0.34, 1.36, 0.72, 0.07, 0.66, 0.07, trimMat);
    addBoxMesh(group, -0.34, 1.36, -0.72, 0.07, 0.66, 0.07, trimMat);
    addBoxMesh(group, -0.34, 1.66, 0, 0.07, 0.07, 1.5, trimMat);

    addBoxMesh(group, 2.22, 0.74, 0, 0.09, 0.34, 1.14, trimMat);
    addBoxMesh(group, 2.18, 0.86, 0.64, 0.12, 0.11, 0.34, headLightMat);
    addBoxMesh(group, 2.18, 0.86, -0.64, 0.12, 0.11, 0.34, headLightMat);
    addBoxMesh(group, -2.26, 0.78, 0.72, 0.08, 0.24, 0.18, tailLightMat);
    addBoxMesh(group, -2.26, 0.78, -0.72, 0.08, 0.24, 0.18, tailLightMat);

    addCarWheels(1.38, -1.36, 0.88, 0.4, 0.25);
  } else if (bodyType === "motor_matic" || bodyType === "motor_maxi") {
    const isMaxi = bodyType === "motor_maxi";
    const s = isMaxi ? 1.12 : 1.0;

    const fairing: [number, number][] = [
      [-1.18 * s, 0.6], [-0.42 * s, 0.38], [0.46 * s, 0.38], [0.9 * s, 0.56],
      [1.06 * s, 1.08], [0.68 * s, 1.14], [0.48 * s, 0.6], [-0.22 * s, 0.6],
      [-0.5 * s, 0.86], [-1.24 * s, 0.92],
    ];
    group.add(createExtrudedShape(fairing, isMaxi ? 0.52 : 0.42, 0.06, bodyMat));

    addBoxMesh(group, -0.52 * s, 0.94, 0, 0.96 * s, 0.15, isMaxi ? 0.44 : 0.36, seatMat);
    addBoxMesh(group, -1.08 * s, 0.98, 0, 0.22, 0.06, isMaxi ? 0.44 : 0.36, trimMat);

    addBoxMesh(group, 0.76 * s, 1.24, 0, 0.24, 0.14, 0.26, trimMat);
    addBoxMesh(group, 0.74 * s, 1.24, 0, 0.07, 0.06, 0.86 * s, trimMat);
    addBoxMesh(group, 0.94 * s, isMaxi ? 1.38 : 1.3, 0, 0.07, isMaxi ? 0.38 : 0.22, isMaxi ? 0.36 : 0.26, glassMat);
    addBoxMesh(group, 0.72 * s, 1.44, 0.34 * s, 0.06, 0.09, 0.16, trimMat);
    addBoxMesh(group, 0.72 * s, 1.44, -0.34 * s, 0.06, 0.09, 0.16, trimMat);

    addBoxMesh(group, 0.96 * s, 0.64, 0.12, 0.09, 0.56, 0.07, chromeMat);
    addBoxMesh(group, 0.96 * s, 0.64, -0.12, 0.09, 0.56, 0.07, chromeMat);
    addBoxMesh(group, -0.56 * s, 0.4, 0.2, 0.78 * s, 0.18, 0.14, trimMat);
    const muffler = new THREE.Mesh(
      new THREE.CylinderGeometry(0.075, 0.095, 0.76 * s, 14),
      trimMat
    );
    muffler.rotation.z = Math.PI / 2 - 0.18;
    muffler.position.set(-0.68 * s, 0.44, -0.25);
    group.add(muffler);

    addBoxMesh(group, 1.07 * s, 0.94, 0, 0.09, 0.14, 0.36, headLightMat);
    addBoxMesh(group, -1.25 * s, 0.84, 0, 0.07, 0.1, 0.26, tailLightMat);

    const rWheel = isMaxi ? 0.36 : 0.34;
    const fw = createWheel(rWheel, 0.15, tireMat, rimMat, trimMat, caliperMat);
    fw.position.set(1.06 * s, rWheel, 0);
    const rw = createWheel(rWheel, 0.18, tireMat, rimMat, trimMat, caliperMat);
    rw.position.set(-0.86 * s, rWheel, 0);
    group.add(fw, rw);
    wheels.push(fw, rw);
  } else {
    const fairing: [number, number][] = [
      [-1.26, 0.94], [-0.46, 0.78], [0.16, 0.96], [0.64, 1.04],
      [1.12, 1.02], [0.92, 0.54], [0.34, 0.42], [-0.32, 0.46], [-0.56, 0.72],
    ];
    group.add(createExtrudedShape(fairing, 0.36, 0.05, bodyMat));

    addBoxMesh(group, 0.16, 1.04, 0, 0.62, 0.24, 0.38, bodyMat);
    addBoxMesh(group, -0.46, 0.88, 0, 0.52, 0.1, 0.32, seatMat);
    addBoxMesh(group, -0.96, 1.0, 0, 0.42, 0.09, 0.26, seatMat);

    addBoxMesh(group, 0.86, 1.24, 0, 0.28, 0.24, 0.3, glassMat);
    addBoxMesh(group, 0.68, 1.08, 0, 0.07, 0.06, 0.78, trimMat);

    const forkL = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.78, 12), chromeMat);
    forkL.rotation.z = 0.34;
    forkL.position.set(0.92, 0.72, 0.12);
    const forkR = forkL.clone();
    forkR.position.z = -0.12;
    group.add(forkL, forkR);

    addBoxMesh(group, 0.02, 0.56, 0, 0.54, 0.38, 0.32, trimMat);
    addBoxMesh(group, -0.58, 0.44, 0.14, 0.72, 0.09, 0.06, rimMat);
    addBoxMesh(group, -0.58, 0.44, -0.14, 0.72, 0.09, 0.06, rimMat);

    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.82, 14), chromeMat);
    pipe.rotation.z = Math.PI / 2 - 0.34;
    pipe.position.set(-0.62, 0.52, -0.24);
    group.add(pipe);

    addBoxMesh(group, 1.12, 0.96, 0, 0.1, 0.12, 0.32, headLightMat);
    addBoxMesh(group, -1.28, 0.98, 0, 0.07, 0.08, 0.22, tailLightMat);

    const fw = createWheel(0.38, 0.14, tireMat, rimMat, trimMat, caliperMat);
    fw.position.set(1.1, 0.38, 0);
    const rw = createWheel(0.38, 0.19, tireMat, rimMat, trimMat, caliperMat);
    rw.position.set(-0.92, 0.38, 0);
    group.add(fw, rw);
    wheels.push(fw, rw);
  }

  return { group, bodyMaterial: bodyMat, wheels };
}
