import React from 'react';
import { useRef } from 'react';
import { motion, useScroll, useTransform } from 'motion/react';
import { CharacterLayer } from './CharacterLayer';
import { TitleOverlay } from './TitleOverlay';
import { cn } from '@/src/utils/cn';

interface HeroSectionProps {
  className?: string;
}

export const HeroSection: React.FC<HeroSectionProps> = ({ className }) => {
  const sectionRef = useRef<HTMLElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end start'],
  });
  const sectionY = useTransform(scrollYProgress, [0, 1], [0, 18]);

  return (
    <motion.section
      ref={sectionRef}
      style={{ y: sectionY, willChange: 'transform' }}
      className={cn(
        "relative w-full h-full flex flex-col items-center justify-center overflow-hidden bg-transparent",
        className
      )}
    >
      {/* Layer 1: Character */}
      <CharacterLayer scrollProgress={scrollYProgress} className="z-[2]" />
      
      {/* Layer 2: Text Overlay */}
      <TitleOverlay scrollProgress={scrollYProgress} className="z-[3]" />
    </motion.section>
  );
};
