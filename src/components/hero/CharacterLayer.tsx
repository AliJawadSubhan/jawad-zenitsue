import React from 'react';
import { type MotionValue, motion, useTransform } from 'motion/react';
import { cn } from '@/src/utils/cn';

interface CharacterLayerProps {
  imageSrc?: string;
  className?: string;
  scrollProgress: MotionValue<number>;
}

export const CharacterLayer: React.FC<CharacterLayerProps> = ({ 
  imageSrc = "/character.png", // Defaulting to common name
  className,
  scrollProgress
}) => {
  const characterY = useTransform(scrollProgress, [0, 1], [0, 48]);
  const characterScale = useTransform(scrollProgress, [0, 1], [1.4, 1.52]);
  const characterOpacity = useTransform(scrollProgress, [0, 1], [0.2, 0.12]);

  return (
    <div className={cn("absolute inset-0 flex items-center justify-center pointer-events-none overflow-hidden", className)}>
      <motion.div
        style={{ y: characterY, scale: characterScale, opacity: characterOpacity, willChange: 'transform' }}
        className="w-full h-full flex items-center justify-center"
      >
        <img 
          src={imageSrc} 
          alt="Character Background" 
          className="w-[120%] h-[120%] object-contain filter grayscale brightness-110"
          referrerPolicy="no-referrer"
        />
      </motion.div>
    </div>
  );
};
