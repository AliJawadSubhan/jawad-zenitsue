import { Canvas } from '@react-three/fiber';
import { PerspectiveCamera } from '@react-three/drei';

export const KatanaSceneTest = () => {
  return (
    <div className="fixed bottom-0 right-0 w-full md:w-[45%] h-[35vh] md:h-[40vh] bg-red-500 pointer-events-none z-0">
      <Canvas>
        <PerspectiveCamera makeDefault position={[0, 0, 5]} />
        <ambientLight intensity={0.5} />
        <mesh>
          <boxGeometry args={[1, 1, 1]} />
          <meshBasicMaterial color="#00ff00" />
        </mesh>
      </Canvas>
    </div>
  );
};
