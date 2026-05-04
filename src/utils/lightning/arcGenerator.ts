import * as THREE from 'three';

export interface LightningArc {
  id: string;
  points: THREE.Vector3[];
  startTime: number;
  lifetime: number;
  opacity: number;
}

export interface LightningConfig {
  colors: {
    core: string;      // #e6ffff
    main: string;      // #b8f6ff
    outerGlow: string; // #7feaff
    edgeDepth: string; // #4fd3e0
  };
  segmentCount: {
    min: number;
    max: number;
  };
  lifetime: {
    min: number;
    max: number;
  };
  displacement: {
    min: number;
    max: number;
  };
}

export const DEFAULT_LIGHTNING_CONFIG: LightningConfig = {
  colors: {
    core: '#e6ffff',
    main: '#b8f6ff',
    outerGlow: '#7feaff',
    edgeDepth: '#4fd3e0',
  },
  segmentCount: {
    min: 5,
    max: 15,
  },
  lifetime: {
    min: 100,
    max: 500,
  },
  displacement: {
    min: 0.05,
    max: 0.25,
  },
};

/**
 * Generate random point on or around blade surface
 */
export function generateBladePoint(
  bladeBounds: THREE.Box3,
  distanceFromSurface: number = 0.1
): THREE.Vector3 {
  const size = bladeBounds.getSize(new THREE.Vector3());
  const center = bladeBounds.getCenter(new THREE.Vector3());

  const randomX = center.x + (Math.random() - 0.5) * size.x;
  const randomY = center.y + (Math.random() - 0.5) * size.y;
  const randomZ = center.z + (Math.random() - 0.5) * size.z;

  // Add slight random distance from surface for glow effect
  const offsetDist = Math.random() * distanceFromSurface;
  const offsetX = (Math.random() - 0.5) * offsetDist;
  const offsetY = (Math.random() - 0.5) * offsetDist;
  const offsetZ = (Math.random() - 0.5) * offsetDist;

  return new THREE.Vector3(
    randomX + offsetX,
    randomY + offsetY,
    randomZ + offsetZ
  );
}

/**
 * Generate a single lightning arc with jagged, segmented path
 */
export function generateArc(
  bladeBounds: THREE.Box3,
  config: LightningConfig
): LightningArc {
  const segmentCount = Math.floor(
    config.segmentCount.min +
      Math.random() * (config.segmentCount.max - config.segmentCount.min)
  );

  const startPoint = generateBladePoint(bladeBounds, 0.05);
  const endPoint = generateBladePoint(bladeBounds, 0.08);

  const points: THREE.Vector3[] = [startPoint];

  // Generate intermediate segments with random displacement
  for (let i = 1; i < segmentCount - 1; i++) {
    const t = i / (segmentCount - 1);
    const basePoint = startPoint.clone().lerp(endPoint, t);

    // Random displacement per segment
    const displacement =
      config.displacement.min +
      Math.random() * (config.displacement.max - config.displacement.min);

    const offsetX = (Math.random() - 0.5) * displacement;
    const offsetY = (Math.random() - 0.5) * displacement;
    const offsetZ = (Math.random() - 0.5) * displacement;

    points.push(
      new THREE.Vector3(
        basePoint.x + offsetX,
        basePoint.y + offsetY,
        basePoint.z + offsetZ
      )
    );
  }

  points.push(endPoint);

  const lifetime =
    config.lifetime.min +
    Math.random() * (config.lifetime.max - config.lifetime.min);

  return {
    id: `arc-${Date.now()}-${Math.random()}`,
    points,
    startTime: Date.now(),
    lifetime,
    opacity: 1,
  };
}

/**
 * Compute unified bounding box from multiple meshes
 */
export function computeBladeBounds(meshes: THREE.Mesh[]): THREE.Box3 {
  const bounds = new THREE.Box3();

  meshes.forEach((mesh) => {
    const geometry = mesh.geometry as THREE.BufferGeometry;
    geometry.computeBoundingBox();

    if (geometry.boundingBox) {
      // Transform bounding box to world space
      const worldBounds = geometry.boundingBox.clone();
      worldBounds.applyMatrix4(mesh.matrixWorld);
      bounds.union(worldBounds);
    }
  });

  return bounds;
}

/**
 * Extract blade meshes from model based on hierarchy
 */
export function extractBladeMeshes(
  model: THREE.Group,
  excludeBelow: string = 'Cube_5'
): THREE.Mesh[] {
  const bladeMeshes: THREE.Mesh[] = [];
  let foundExcludePoint = false;

  const traverse = (object: THREE.Object3D) => {
    // Check if we've hit the exclude point
    if (object.name === excludeBelow) {
      foundExcludePoint = true;
      return; // Don't traverse children
    }

    if (object instanceof THREE.Mesh && !foundExcludePoint) {
      bladeMeshes.push(object);
    }

    // Continue traversing if not at exclude point
    if (!foundExcludePoint) {
      object.children.forEach(traverse);
    }
  };

  model.children.forEach(traverse);

  return bladeMeshes;
}
