import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useLoader } from '@react-three/fiber';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader';

export const KatanaModel = ({ onModelLoad, scale = 1, position = [0, 0, 0], rotation = [0, 0, 0] }) => {
  const groupRef = useRef(null);

  const gltf = useLoader(GLTFLoader, '/katana.glb');

  useEffect(() => {
    if (!gltf || !groupRef.current) return;

    const model = gltf.scene.clone();

    // Ensure all materials support rendering
    model.traverse((node) => {
      if (node instanceof THREE.Mesh) {
        if (Array.isArray(node.material)) {
          node.material.forEach((mat) => {
            mat.side = THREE.DoubleSide;
          });
        } else {
          node.material.side = THREE.DoubleSide;
        }
      }
    });

    groupRef.current.clear();
    groupRef.current.add(model);

    if (onModelLoad) {
      onModelLoad(model);
    }
  }, [gltf, onModelLoad]);

  return (
    <group
      ref={groupRef}
      scale={scale}
      position={position}
      rotation={rotation}
    />
  );
};
