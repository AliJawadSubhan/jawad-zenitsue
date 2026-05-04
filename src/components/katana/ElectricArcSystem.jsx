import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import {
  generateArc,
  computeBladeBounds,
  extractBladeMeshes,
  DEFAULT_LIGHTNING_CONFIG,
} from '../../utils/lightning/arcGenerator';

export const ElectricArcSystem = ({ model, isScrolling = false }) => {
  const [arcs, setArcs] = useState([]);
  const [bladeBounds, setBladeBounds] = useState(null);
  const [geometry, setGeometry] = useState(null);
  const [material, setMaterial] = useState(null);
  const meshRef = useRef(null);
  const arcsRef = useRef([]);
  const bladeModelsRef = useRef([]);
  const boundsRef = useRef(null);
  const spawnRateRef = useRef(2); // arcs per 100ms
  const lastSpawnRef = useRef(0);
  const scrollTriggerRef = useRef(false);

  // Initialize blade meshes and bounds
  useEffect(() => {
    if (!model) return;

    try {
      const bladeMeshes = extractBladeMeshes(model);
      bladeModelsRef.current = bladeMeshes;

      const bounds = computeBladeBounds(bladeMeshes);
      boundsRef.current = bounds;
      setBladeBounds(bounds);
    } catch (error) {
      console.warn('Failed to extract blade meshes:', error);
    }
  }, [model]);

  // Create BufferGeometry and Material for lightning
  useEffect(() => {
    const geom = new THREE.BufferGeometry();
    const mat = new THREE.LineBasicMaterial({
      color: 0xb8f6ff,
      transparent: true,
      opacity: 1,
      blending: THREE.AdditiveBlending,
      linewidth: 2,
    });

    setGeometry(geom);
    setMaterial(mat);
  }, []);

  // Handle scroll triggers
  useEffect(() => {
    const handleScroll = () => {
      scrollTriggerRef.current = true;
      // Create burst of arcs
      setTimeout(() => {
        scrollTriggerRef.current = false;
      }, 100);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Update geometry from arcs
  useFrame(() => {
    if (!boundsRef.current || !geometry || !material) return;

    const now = Date.now();
    const deltaTime = 16.67; // ~60fps

    // Spawn new arcs based on trigger or continuous rate
    const shouldSpawnBurst = scrollTriggerRef.current;
    const timeSinceLastSpawn = now - lastSpawnRef.current;
    const burstSpawnRate = shouldSpawnBurst ? 8 : spawnRateRef.current;

    if (timeSinceLastSpawn > 100 / burstSpawnRate) {
      const newArc = generateArc(boundsRef.current, DEFAULT_LIGHTNING_CONFIG);
      arcsRef.current.push(newArc);
      lastSpawnRef.current = now;
    }

    // Update existing arcs
    const activateArcs = arcsRef.current.filter((arc) => {
      const elapsed = now - arc.startTime;
      const progress = elapsed / arc.lifetime;

      if (progress >= 1) {
        return false; // Remove dead arcs
      }

      // Flickering effect
      arc.opacity = Math.random() > 0.3 ? 0.8 + Math.random() * 0.2 : 0.3;

      // Slightly shift shape during animation
      if (arc.points.length > 2 && Math.random() > 0.8) {
        const randomIdx = Math.floor(Math.random() * arc.points.length);
        const displacement = 0.02 * (Math.random() - 0.5);
        arc.points[randomIdx].x += displacement;
        arc.points[randomIdx].y += displacement;
      }

      return true;
    });

    arcsRef.current = activateArcs;
    setArcs([...activateArcs]);

    // Build geometry from all active arcs
    const positions = [];
    const colors = [];

    const colorCore = new THREE.Color(DEFAULT_LIGHTNING_CONFIG.colors.core);
    const colorMain = new THREE.Color(DEFAULT_LIGHTNING_CONFIG.colors.main);
    const colorOuter = new THREE.Color(DEFAULT_LIGHTNING_CONFIG.colors.outerGlow);

    activateArcs.forEach((arc) => {
      for (let i = 0; i < arc.points.length; i++) {
        const point = arc.points[i];
        positions.push(point.x, point.y, point.z);

        // Layer colors based on distance through arc
        const t = i / arc.points.length;
        let color;

        if (t < 0.3) {
          color = colorCore;
        } else if (t < 0.7) {
          color = colorMain;
        } else {
          color = colorOuter;
        }

        colors.push(color.r * arc.opacity, color.g * arc.opacity, color.b * arc.opacity);
      }
    });

    geometry.setAttribute(
      'position',
      new THREE.BufferAttribute(new Float32Array(positions), 3)
    );
    geometry.setAttribute(
      'color',
      new THREE.BufferAttribute(new Float32Array(colors), 3)
    );

    if (material) {
      material.vertexColors = true;
      material.needsUpdate = true;
    }
  });

  if (!geometry || !material) return null;

  return (
    <lineSegments ref={meshRef} geometry={geometry} material={material} />
  );
};
