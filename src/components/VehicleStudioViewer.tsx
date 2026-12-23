"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import {
  Eye,
  EyeOff,
  Pause,
  Play,
  RotateCcw,
  Wrench,
  X,
} from "lucide-react";
import { formatRupiah } from "@/lib/format";
import {
  matchVehicleCatalog,
  resolvePaintHex,
  type VehicleBodyType,
} from "@/lib/vehicle-catalog";
import { buildProceduralThreeVehicle } from "@/lib/three-vehicle-builder";

export interface StudioServiceItem {
  id: string;
  label: string;
  category: "jasa" | "part";
  qty: number;
  unit?: string;
  subtotal?: number;
}

export interface VehicleStudioViewerProps {
  jenisKendaraan: string;
  merek: string;
  modelTipe: string;
  platNomor: string;
  warna?: string | null;
  tahun?: number | null;
  serviceItems: StudioServiceItem[];
  showPrices?: boolean;
}

type ZoneId = "engine" | "brakes" | "electrical" | "cabin" | "body";
type CameraPresetId = "hero" | "side" | "rear" | "top";

interface HotspotZoneDef {
  id: ZoneId;
  title: string;
  shortLabel: string;
  pos: [number, number, number];
}

const CAMERA_PRESETS: Record<
  CameraPresetId,
  { label: string; pos: [number, number, number]; target: [number, number, number] }
> = {
  hero: { label: "3/4 Depan", pos: [4.3, 1.85, 3.6], target: [0, 0.58, 0] },
  side: { label: "Samping", pos: [0.01, 1.3, 5.8], target: [0, 0.58, 0] },
  rear: { label: "Belakang", pos: [-4.3, 1.85, 3.6], target: [0, 0.58, 0] },
  top: { label: "Atas", pos: [1.6, 5.8, 2.2], target: [0, 0.45, 0] },
};

const MOTOR_CAMERA_PRESETS: Record<
  CameraPresetId,
  { label: string; pos: [number, number, number]; target: [number, number, number] }
> = {
  hero: { label: "3/4 Depan", pos: [2.75, 1.35, 2.55], target: [0, 0.62, 0] },
  side: { label: "Samping", pos: [0.01, 0.95, 3.65], target: [0, 0.62, 0] },
  rear: { label: "Belakang", pos: [-2.75, 1.35, 2.55], target: [0, 0.62, 0] },
  top: { label: "Atas", pos: [1.1, 3.7, 1.5], target: [0, 0.5, 0] },
};

function getZonesForBody(bodyType: VehicleBodyType): HotspotZoneDef[] {
  const isMotor = bodyType.startsWith("motor");
  if (isMotor) {
    return [
      { id: "engine", title: "Mesin, Oli & CVT", shortLabel: "Mesin & CVT", pos: [-0.28, 0.56, 0.24] },
      { id: "brakes", title: "Rem, Ban & Suspensi", shortLabel: "Rem & Roda", pos: [0.82, 0.36, 0.16] },
      { id: "electrical", title: "Lampu, Aki & Kelistrikan", shortLabel: "Kelistrikan", pos: [0.82, 1.06, 0.18] },
      { id: "cabin", title: "Jok, Setang & Panel", shortLabel: "Setang & Jok", pos: [0.18, 1.06, 0.18] },
      { id: "body", title: "Body & Inspeksi Umum", shortLabel: "Body & Umum", pos: [-0.78, 0.92, 0.2] },
    ];
  }

  return [
    { id: "engine", title: "Mesin, Oli & Tune-Up", shortLabel: "Mesin & Oli", pos: [1.45, 0.88, 0.48] },
    { id: "brakes", title: "Rem, Ban & Kaki-Kaki", shortLabel: "Rem & Roda", pos: [1.28, 0.38, 0.94] },
    { id: "electrical", title: "Lampu, Aki & Kelistrikan", shortLabel: "Kelistrikan", pos: [1.96, 0.66, 0.56] },
    { id: "cabin", title: "AC, Filter & Kabin", shortLabel: "AC & Kabin", pos: [0.15, 1.36, 0.62] },
    { id: "body", title: "Body, Kaca & Inspeksi", shortLabel: "Body & Umum", pos: [-1.45, 0.96, 0.72] },
  ];
}

function classifyServiceItem(label: string): ZoneId {
  const s = label.toLowerCase();
  if (
    s.includes("oli") ||
    s.includes("mesin") ||
    s.includes("tune") ||
    s.includes("busi") ||
    s.includes("filter udara") ||
    s.includes("filter oli") ||
    s.includes("cvt") ||
    s.includes("v-belt") ||
    s.includes("roller") ||
    s.includes("radiator") ||
    s.includes("coolant") ||
    s.includes("injektor") ||
    s.includes("karbu") ||
    s.includes("kopling") ||
    s.includes("transmisi") ||
    s.includes("timing") ||
    s.includes("rantai") ||
    s.includes("gir")
  ) {
    return "engine";
  }
  if (
    s.includes("rem") ||
    s.includes("kampas") ||
    s.includes("ban") ||
    s.includes("velg") ||
    s.includes("spooring") ||
    s.includes("balancing") ||
    s.includes("shock") ||
    s.includes("suspensi") ||
    s.includes("kaki") ||
    s.includes("bearing") ||
    s.includes("tie rod") ||
    s.includes("ball joint")
  ) {
    return "brakes";
  }
  if (
    s.includes("aki") ||
    s.includes("accu") ||
    s.includes("lampu") ||
    s.includes("bohlam") ||
    s.includes("led") ||
    s.includes("listrik") ||
    s.includes("dinamo") ||
    s.includes("starter") ||
    s.includes("sekring") ||
    s.includes("klakson") ||
    s.includes("ecu") ||
    s.includes("sensor")
  ) {
    return "electrical";
  }
  if (
    s.includes("ac") ||
    s.includes("freon") ||
    s.includes("kabin") ||
    s.includes("kompresor") ||
    s.includes("evaporator") ||
    s.includes("wiper") ||
    s.includes("jok") ||
    s.includes("setang") ||
    s.includes("komster")
  ) {
    return "cabin";
  }
  return "body";
}

function getThemePalette(isDark: boolean) {
  return isDark
    ? {
        floor: 0x161619,
        gridA: 0xe07a3a,
        gridB: 0x2b2b32,
        shadowOpacity: 0.58,
      }
    : {
        floor: 0xefece8,
        gridA: 0xc24d12,
        gridB: 0xd4cfc7,
        shadowOpacity: 0.24,
      };
}

export function VehicleStudioViewer({
  jenisKendaraan,
  merek,
  modelTipe,
  platNomor,
  warna,
  tahun,
  serviceItems,
  showPrices = true,
}: VehicleStudioViewerProps) {
  const matched = useMemo(
    () => matchVehicleCatalog(jenisKendaraan, merek, modelTipe),
    [jenisKendaraan, merek, modelTipe]
  );

  const isMotor = matched.bodyType.startsWith("motor");
  const presets = isMotor ? MOTOR_CAMERA_PRESETS : CAMERA_PRESETS;

  const paintHex = useMemo(
    () => (warna?.trim() ? resolvePaintHex(warna) : matched.catalogMatch?.defaultColor || "#ECEFF2"),
    [warna, matched]
  );

  const paintLabel = useMemo(
    () => warna?.trim() || matched.catalogMatch?.defaultColorName || "Standar Pabrik",
    [warna, matched]
  );

  const zones = useMemo(() => getZonesForBody(matched.bodyType), [matched.bodyType]);

  const itemsByZone = useMemo(() => {
    const map: Record<ZoneId, StudioServiceItem[]> = {
      engine: [],
      brakes: [],
      electrical: [],
      cabin: [],
      body: [],
    };
    for (const item of serviceItems) {
      map[classifyServiceItem(item.label)].push(item);
    }
    return map;
  }, [serviceItems]);

  const activeZones = useMemo(
    () => zones.filter((z) => itemsByZone[z.id].length > 0),
    [zones, itemsByZone]
  );

  const [activePreset, setActivePreset] = useState<CameraPresetId>("hero");
  const [autoSpin, setAutoSpin] = useState(false);
  const [showHotspots, setShowHotspots] = useState(true);
  const [selectedZone, setSelectedZone] = useState<ZoneId | null>(null);
  const [webglError, setWebglError] = useState(false);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const hotspotRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const autoSpinRef = useRef(autoSpin);
  const showHotspotsRef = useRef(showHotspots);
  const activeZonesRef = useRef(activeZones);

  const cameraGoalRef = useRef<{
    pos: THREE.Vector3;
    target: THREE.Vector3;
    lerping: boolean;
  } | null>(null);

  useEffect(() => {
    autoSpinRef.current = autoSpin;
  }, [autoSpin]);

  useEffect(() => {
    showHotspotsRef.current = showHotspots;
  }, [showHotspots]);

  useEffect(() => {
    activeZonesRef.current = activeZones;
  }, [activeZones]);

  useEffect(() => {
    if (selectedZone && itemsByZone[selectedZone].length === 0) {
      setSelectedZone(null);
    }
  }, [itemsByZone, selectedZone]);

  function applyPreset(presetId: CameraPresetId) {
    setActivePreset(presetId);
    const p = presets[presetId];
    cameraGoalRef.current = {
      pos: new THREE.Vector3(...p.pos),
      target: new THREE.Vector3(...p.target),
      lerping: true,
    };
  }

  function handleReset() {
    setAutoSpin(false);
    setSelectedZone(null);
    applyPreset("hero");
  }

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      setWebglError(true);
      return;
    }

    setWebglError(false);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(dpr);
    renderer.setSize(container.clientWidth || 640, container.clientHeight || 300);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.innerHTML = "";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    renderer.domElement.style.cursor = "grab";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmrem.dispose();

    const width = container.clientWidth || 640;
    const height = container.clientHeight || 300;
    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 100);
    const initPreset = presets.hero;
    camera.position.set(...initPreset.pos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.enablePan = false;
    controls.minDistance = isMotor ? 1.9 : 3.2;
    controls.maxDistance = isMotor ? 6.2 : 9.8;
    controls.minPolarAngle = 0.22;
    controls.maxPolarAngle = Math.PI / 2 - 0.04;
    controls.target.set(...initPreset.target);
    controls.update();

    const onControlStart = () => {
      if (cameraGoalRef.current) {
        cameraGoalRef.current.lerping = false;
      }
      if (autoSpinRef.current) {
        autoSpinRef.current = false;
        setAutoSpin(false);
      }
      renderer.domElement.style.cursor = "grabbing";
    };
    const onControlEnd = () => {
      renderer.domElement.style.cursor = "grab";
    };
    controls.addEventListener("start", onControlStart);
    controls.addEventListener("end", onControlEnd);

    // Studio Lighting
    const hemiLight = new THREE.HemisphereLight(0xffffff, 0x3b484d, 0.7);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfffaf2, 1.9);
    keyLight.position.set(5.5, 8.5, 6.0);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 24;
    const shadowExtent = isMotor ? 3.2 : 4.5;
    keyLight.shadow.camera.left = -shadowExtent;
    keyLight.shadow.camera.right = shadowExtent;
    keyLight.shadow.camera.top = shadowExtent;
    keyLight.shadow.camera.bottom = -shadowExtent;
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xcfe8e4, 0.8);
    fillLight.position.set(-5.0, 4.0, -4.5);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xffffff, 0.65);
    rimLight.position.set(-4.0, 5.5, 4.0);
    scene.add(rimLight);

    // Studio Floor & Subtle Turntable Grid
    const isDarkNow = () =>
      document.documentElement.getAttribute("data-theme") === "dusk";

    let palette = getThemePalette(isDarkNow());

    const floorGeo = new THREE.CircleGeometry(isMotor ? 4.2 : 6.2, 64);
    const floorMat = new THREE.MeshStandardMaterial({
      color: palette.floor,
      roughness: 0.82,
      metalness: 0.06,
    });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    const shadowPlaneGeo = new THREE.PlaneGeometry(
      isMotor ? 3.2 : 5.4,
      isMotor ? 1.8 : 3.2
    );
    const shadowCanvas = document.createElement("canvas");
    shadowCanvas.width = 128;
    shadowCanvas.height = 128;
    const sctx = shadowCanvas.getContext("2d");
    if (sctx) {
      const grad = sctx.createRadialGradient(64, 64, 10, 64, 64, 62);
      grad.addColorStop(0, "rgba(0,0,0,0.68)");
      grad.addColorStop(0.65, "rgba(0,0,0,0.22)");
      grad.addColorStop(1, "rgba(0,0,0,0)");
      sctx.fillStyle = grad;
      sctx.fillRect(0, 0, 128, 128);
    }
    const shadowTex = new THREE.CanvasTexture(shadowCanvas);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: palette.shadowOpacity,
      depthWrite: false,
    });
    const shadowPlane = new THREE.Mesh(shadowPlaneGeo, shadowMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = 0.004;
    scene.add(shadowPlane);

    let polarGrid = new THREE.PolarGridHelper(
      isMotor ? 2.4 : 3.6,
      12,
      5,
      64,
      palette.gridA,
      palette.gridB
    );
    polarGrid.position.y = 0.006;
    const gridMat = polarGrid.material as THREE.Material;
    gridMat.transparent = true;
    gridMat.opacity = 0.28;
    scene.add(polarGrid);

    // Build Procedural PBR 3D Vehicle
    const built = buildProceduralThreeVehicle(matched.bodyType, paintHex);
    built.group.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });

    const vehiclePivot = new THREE.Group();
    vehiclePivot.add(built.group);
    scene.add(vehiclePivot);

    // Theme observer for live light <-> dark switching
    const syncTheme = () => {
      palette = getThemePalette(isDarkNow());
      floorMat.color.setHex(palette.floor);
      shadowMat.opacity = palette.shadowOpacity;

      scene.remove(polarGrid);
      polarGrid.geometry.dispose();
      (polarGrid.material as THREE.Material).dispose();
      polarGrid = new THREE.PolarGridHelper(
        isMotor ? 2.4 : 3.6,
        12,
        5,
        64,
        palette.gridA,
        palette.gridB
      );
      polarGrid.position.y = 0.006;
      const newMat = polarGrid.material as THREE.Material;
      newMat.transparent = true;
      newMat.opacity = 0.28;
      scene.add(polarGrid);
    };

    const themeObserver = new MutationObserver(syncTheme);
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });

    // ResizeObserver
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(1, Math.floor(entry.contentRect.width));
        const h = Math.max(1, Math.floor(entry.contentRect.height));
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    resizeObserver.observe(container);

    // Animation loop + 3D Hotspot Projection
    let rafId = 0;
    const projVec = new THREE.Vector3();
    let prevTime = performance.now();

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min((now - prevTime) / 1000, 0.05);
      prevTime = now;

      if (cameraGoalRef.current?.lerping) {
        camera.position.lerp(cameraGoalRef.current.pos, 0.1);
        controls.target.lerp(cameraGoalRef.current.target, 0.1);
        if (
          camera.position.distanceTo(cameraGoalRef.current.pos) < 0.03 &&
          controls.target.distanceTo(cameraGoalRef.current.target) < 0.02
        ) {
          cameraGoalRef.current.lerping = false;
        }
      }

      if (autoSpinRef.current) {
        vehiclePivot.rotation.y += dt * 0.28;
        for (const w of built.wheels) {
          w.rotation.z -= dt * 0.65;
        }
      }

      controls.update();
      renderer.render(scene, camera);

      // Update projected 2D hotspot coordinates
      const cw = container.clientWidth || 1;
      const ch = container.clientHeight || 1;
      const visible = showHotspotsRef.current;

      for (const zone of activeZonesRef.current) {
        const btn = hotspotRefs.current[zone.id];
        if (!btn) continue;
        if (!visible) {
          btn.style.opacity = "0";
          btn.style.pointerEvents = "none";
          continue;
        }
        projVec.set(zone.pos[0], zone.pos[1], zone.pos[2]);
        vehiclePivot.localToWorld(projVec);
        projVec.project(camera);

        if (projVec.z > 1) {
          btn.style.opacity = "0";
          btn.style.pointerEvents = "none";
          continue;
        }

        const x = (projVec.x * 0.5 + 0.5) * cw;
        const y = (-projVec.y * 0.5 + 0.5) * ch;
        const clampedX = Math.max(24, Math.min(cw - 24, x));
        const clampedY = Math.max(24, Math.min(ch - 24, y));

        btn.style.transform = `translate3d(${clampedX}px, ${clampedY}px, 0) translate(-50%, -50%)`;
        btn.style.opacity = "1";
        btn.style.pointerEvents = "auto";
      }
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      themeObserver.disconnect();
      controls.removeEventListener("start", onControlStart);
      controls.removeEventListener("end", onControlEnd);
      controls.dispose();

      scene.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        if (mesh.material) {
          if (Array.isArray(mesh.material)) {
            mesh.material.forEach((m) => m.dispose());
          } else {
            mesh.material.dispose();
          }
        }
      });
      shadowTex.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [matched.bodyType, paintHex, isMotor, presets]);

  const activeSelectedZoneDef = selectedZone
    ? zones.find((z) => z.id === selectedZone) || null
    : null;
  const activeSelectedItems = selectedZone ? itemsByZone[selectedZone] : [];

  return (
    <div
      className="relative rounded-2xl overflow-hidden border"
      style={{
        borderColor: "var(--border-soft)",
        background:
          "radial-gradient(circle at 50% 35%, color-mix(in srgb, var(--accent) 8%, var(--bg-soft)) 0%, var(--bg-soft) 72%)",
      }}
    >
      {/* Top Overlay Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 border-b" style={{ borderColor: "var(--border-soft)" }}>
        <div className="flex items-center gap-2 min-w-0">
          <span
            className="w-3 h-3 rounded-full shrink-0 border"
            style={{
              backgroundColor: paintHex,
              borderColor: "var(--border-input)",
            }}
            title={`Warna: ${paintLabel}`}
          />
          <span className="text-xs font-semibold truncate">
            {merek} {modelTipe}
            {tahun ? ` (${tahun})` : ""}
          </span>
          <span className="ui-tag text-[11px] shrink-0">
            {isMotor ? "Motor" : "Mobil"}
          </span>
          <span className="text-[11px] ui-muted hidden sm:inline truncate">
            · {paintLabel}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <span className="font-tech text-[11px] ui-muted px-2 py-0.5 rounded-md border hidden md:inline" style={{ borderColor: "var(--border-soft)" }}>
            {platNomor}
          </span>
          <button
            type="button"
            onClick={() => setShowHotspots((v) => !v)}
            className="ui-btn-soft px-2.5 min-h-[30px] text-[11px] inline-flex items-center gap-1"
            title={showHotspots ? "Sembunyikan titik servis" : "Tampilkan titik servis"}
          >
            {showHotspots ? (
              <Eye className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span>Titik ({activeZones.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setAutoSpin((v) => !v)}
            className="ui-btn-soft px-2.5 min-h-[30px] text-[11px] inline-flex items-center gap-1"
            title={autoSpin ? "Jeda putaran otomatis" : "Putar otomatis"}
          >
            {autoSpin ? (
              <Pause className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <Play className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">{autoSpin ? "Jeda" : "Putar"}</span>
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="ui-btn-soft px-2 min-h-[30px] text-[11px] inline-flex items-center justify-center"
            title="Reset kamera 3D"
            aria-label="Reset kamera 3D"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* 3D WebGL Canvas Stage */}
      <div className="relative h-[240px] sm:h-[280px] w-full select-none">
        {webglError ? (
          <div className="h-full w-full flex flex-col items-center justify-center gap-2 p-6 text-center">
            <Wrench className="w-6 h-6 ui-muted" aria-hidden="true" />
            <p className="text-xs font-semibold">Pratinjau 3D WebGL tidak tersedia di browser ini</p>
            <p className="text-[11px] ui-muted max-w-sm">
              Aktifkan akselerasi hardware / WebGL untuk melihat model 3D interaktif {merek} {modelTipe}.
            </p>
          </div>
        ) : (
          <div ref={containerRef} className="w-full h-full" />
        )}

        {/* 3D-Projected Service Hotspots */}
        {!webglError &&
          activeZones.map((zone) => {
            const count = itemsByZone[zone.id].length;
            const isSelected = selectedZone === zone.id;
            return (
              <button
                key={zone.id}
                ref={(el) => {
                  hotspotRefs.current[zone.id] = el;
                }}
                type="button"
                onClick={() =>
                  setSelectedZone((prev) => (prev === zone.id ? null : zone.id))
                }
                className="absolute top-0 left-0 z-10 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold shadow-md transition-colors border"
                style={{
                  opacity: 0,
                  background: isSelected ? "var(--accent)" : "var(--bg-surface)",
                  color: isSelected ? "var(--accent-fg)" : "var(--text-primary)",
                  borderColor: isSelected ? "var(--accent)" : "var(--border-soft)",
                }}
                title={`${zone.title} (${count} item)`}
              >
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{
                    backgroundColor: isSelected ? "var(--accent-fg)" : "var(--accent)",
                  }}
                />
                <span className="whitespace-nowrap">{zone.shortLabel}</span>
                <span
                  className="font-tech text-[10px] px-1.5 py-0.2 rounded-full"
                  style={{
                    background: isSelected
                      ? "rgba(255,255,255,0.22)"
                      : "var(--bg-soft)",
                  }}
                >
                  {count}
                </span>
              </button>
            );
          })}

        {/* Selected Hotspot Popover Card */}
        {activeSelectedZoneDef && activeSelectedItems.length > 0 && (
          <div
            className="absolute bottom-3 left-3 right-3 sm:right-auto sm:w-80 z-20 rounded-xl p-3 shadow-lg border backdrop-blur-md"
            style={{
              background: "color-mix(in srgb, var(--bg-surface) 92%, transparent)",
              borderColor: "var(--border-soft)",
            }}
          >
            <div className="flex items-center justify-between gap-2 mb-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <Wrench
                  className="w-3.5 h-3.5 shrink-0"
                  style={{ color: "var(--accent)" }}
                  aria-hidden="true"
                />
                <p className="text-xs font-semibold truncate">
                  {activeSelectedZoneDef.title}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedZone(null)}
                className="p-1 rounded-md ui-muted hover:opacity-80"
                aria-label="Tutup detail area servis"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
            <ul className="space-y-1.5 max-h-32 overflow-y-auto pr-1">
              {activeSelectedItems.map((it) => (
                <li
                  key={it.id}
                  className="flex items-center justify-between gap-2 text-[11px] py-1 border-t first:border-t-0"
                  style={{ borderColor: "var(--border-soft)" }}
                >
                  <div className="min-w-0">
                    <span className="font-medium truncate block">{it.label}</span>
                    <span className="ui-muted text-[10px]">
                      {it.category === "jasa" ? "Jasa" : "Suku Cadang"} · {it.qty}{" "}
                      {it.unit || "x"}
                    </span>
                  </div>
                  {showPrices && typeof it.subtotal === "number" && (
                    <span className="font-tech font-semibold shrink-0">
                      {formatRupiah(it.subtotal)}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Bottom Camera Presets & Interaction Hint */}
      <div
        className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 border-t text-[11px]"
        style={{ borderColor: "var(--border-soft)" }}
      >
        <div className="flex flex-wrap items-center gap-1">
          {(Object.keys(presets) as CameraPresetId[]).map((presetKey) => {
            const active = activePreset === presetKey;
            return (
              <button
                key={presetKey}
                type="button"
                onClick={() => applyPreset(presetKey)}
                className="px-2.5 py-1 rounded-lg font-medium transition-colors"
                style={{
                  background: active ? "var(--accent)" : "var(--bg-surface)",
                  color: active ? "var(--accent-fg)" : "var(--text-secondary)",
                  border: `1px solid ${active ? "var(--accent)" : "var(--border-soft)"}`,
                }}
              >
                {presets[presetKey].label}
              </button>
            );
          })}
        </div>

        <span className="ui-muted text-[11px]">
          Seret untuk putar 360° · Scroll untuk zoom
        </span>
      </div>
    </div>
  );
}
