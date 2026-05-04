import { Suspense, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { PerspectiveCamera } from '@react-three/drei';
import * as THREE from 'three';
import { KatanaModel } from './KatanaModel';
import { ElectricArcSystem } from './ElectricArcSystem';

const KatanaSceneContent = () => {
  const [model, setModel] = useState(null);
  const cameraRef = useRef(null);

  const handleModelLoad = (loadedModel) => {
    setModel(loadedModel);
  };

  return (
    <>
      <PerspectiveCamera
        ref={cameraRef}
        makeDefault
        position={[0, 0, 8]}
        fov={50}
        near={0.1}
        far={1000}
      />

      {/* Lighting */}
      <ambientLight intensity={0.8} />
      <directionalLight position={[5, 5, 5]} intensity={1.2} />
      <pointLight position={[-5, 3, 5]} intensity={0.6} color="#b8f6ff" />

      {/* Katana Model */}
      <Suspense fallback={null}>
        <KatanaModel
          onModelLoad={handleModelLoad}
          scale={2.5}
          position={[0, -2, 0]}
          rotation={[0, Math.PI * 0.15, 0]}
        />
      </Suspense>

      {/* Lightning System */}
      {model && <ElectricArcSystem model={model} />}
    </>
  );
};

export const KatanaScene = () => {
  return (
    <div className="fixed bottom-0 right-0 w-full md:w-[45%] h-[35vh] md:h-[40vh] pointer-events-none z-0">
      <Suspense fallback={<div />}>
        <Canvas
          gl={{
            antialias: true,
            alpha: true,
            preserveDrawingBuffer: true,
          }}
          style={{
            background: 'transparent',
          }}
        >
          <KatanaSceneContent />
        </Canvas>
      </Suspense>
    </div>
  );
};
