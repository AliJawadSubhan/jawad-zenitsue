import React from 'react';
import { type MotionValue, motion, useTransform, useScroll } from 'motion/react';
import { useRef } from 'react';
import { cn } from '@/src/utils/cn';

interface TitleOverlayProps {
  className?: string;
  scrollProgress: MotionValue<number>;
}

export const TitleOverlay: React.FC<TitleOverlayProps> = ({ className, scrollProgress }) => {
  // Split titles into letters for staggered entry effect
  const titleLetters = "Ali Jawad".split('');
  const containerRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start center', 'end center'],
  });

  // Parallax animations for smooth scroll reaction
  const titleY = useTransform(scrollYProgress, [0, 0.5, 1], [40, 0, -40]);
  const subtitleY = useTransform(scrollYProgress, [0, 0.5, 1], [60, 0, -60]);
  const titleOpacity = useTransform(scrollProgress, [0, 1], [1, 0.82]);
  const subtitleScale = useTransform(scrollYProgress, [0, 0.5, 1], [0.95, 1, 0.95]);

  // Individual letter parallax offsets
  const letter0Y = useTransform(scrollYProgress, [0, 0.5, 1], [35, 0, -35]);
  const letter1Y = useTransform(scrollYProgress, [0, 0.5, 1], [38, 0, -38]);
  const letter2Y = useTransform(scrollYProgress, [0, 0.5, 1], [41, 0, -41]);
  const letter3Y = useTransform(scrollYProgress, [0, 0.5, 1], [44, 0, -44]);
  const letter4Y = useTransform(scrollYProgress, [0, 0.5, 1], [42, 0, -42]);
  const letter5Y = useTransform(scrollYProgress, [0, 0.5, 1], [39, 0, -39]);
  const letter6Y = useTransform(scrollYProgress, [0, 0.5, 1], [36, 0, -36]);
  const letter7Y = useTransform(scrollYProgress, [0, 0.5, 1], [33, 0, -33]);
  const letter8Y = useTransform(scrollYProgress, [0, 0.5, 1], [30, 0, -30]);
  const letterYs = [letter0Y, letter1Y, letter2Y, letter3Y, letter4Y, letter5Y, letter6Y, letter7Y, letter8Y];
  
  return (
    <div ref={containerRef} className={cn("relative z-10 flex flex-col items-center justify-center text-center", className)}>
      <motion.h1
        className="font-display font-black tracking-tight leading-[0.9]"
        data-font="TT Norms Pro"
        style={{
          y: titleY,
          opacity: titleOpacity,
          willChange: 'transform',
          fontFamily: 'var(--font-display)',
          fontWeight: 700,
        }}
      >
        <span className="flex justify-center flex-wrap px-4 pb-2 pt-6 overflow-hidden">
          {titleLetters.map((char, i) => (
            <motion.span
              key={i}
              initial={{ y: 120, opacity: 0, scale: 0.9, rotateZ: 5, filter: "blur(10px)" }}
              animate={{ y: 0, opacity: 1, scale: 1, rotateZ: 0, filter: "blur(0px)" }}
              transition={{
                duration: 1.4,
                delay: i * 0.08 + 0.2,
                ease: [0.16, 1, 0.3, 1]
              }}
              className="block text-[15vw] sm:text-[12vw] uppercase font-display"
              style={{
                y: letterYs[i],
                willChange: 'transform',
                WebkitTextStroke: "1.5px #151515",
                color: "transparent",
                marginRight: char === ' ' ? '3vw' : '0'
              }}
            >
              {char}
            </motion.span>
          ))}
        </span>
        <motion.span
          initial={{ y: 30, opacity: 0 }}
          animate={{ y: 0, opacity: 0.6 }}
          transition={{ duration: 1.2, delay: 1.2, ease: [0.16, 1, 0.3, 1] }}
          style={{
            y: subtitleY,
            scale: subtitleScale,
            willChange: 'transform'
          }}
          className="block text-[5vw] sm:text-[3vw] lg:text-[2vw] uppercase mt-2 text-[#151515] opacity-60 tracking-[0.2em] font-display"
        >
          Software Engineer
        </motion.span>
      </motion.h1>
      
      <motion.div
        initial={{ scaleY: 0, opacity: 0 }}
        animate={{ scaleY: 1, opacity: 1 }}
        transition={{ duration: 1.5, delay: 1.5, ease: "circOut" }}
        className="mt-12 origin-top"
      >
        <div className="w-[2px] h-24 bg-[#151515] opacity-20 mx-auto" />
      </motion.div>
    </div>
  );
};
