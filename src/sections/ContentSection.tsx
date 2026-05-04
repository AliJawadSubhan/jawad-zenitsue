import React from 'react';
import { Container } from '@/src/components/layout/Container';
import { motion } from 'motion/react';

export const ContentSection: React.FC = () => {
  return (
    <section className="py-12 md:py-24">
      <Container>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-20">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
          >
            <h2 className="text-4xl font-black uppercase tracking-tight text-[#151515] mb-8 font-display">
              Crafting Digital <br /> Experiences
            </h2>
            <p className="text-lg text-[#151515]/70 leading-relaxed max-w-md">
              Specialized in building high-performance web applications with a focus on 
              system design and scalable frontend architectures. Currently exploring 
              the intersection of creative coding and robust engineering.
            </p>
          </motion.div>
          
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
            className="flex flex-col gap-6"
          >
            <div className="p-8 border border-[#151515]/10 rounded-2xl hover:border-[#ffe200] transition-colors">
              <span className="text-xs font-bold uppercase tracking-widest text-[#151515]/40 mb-2 block">01</span>
              <h3 className="text-xl font-bold mb-2 font-display">Frontend Architecture</h3>
              <p className="text-[#151515]/60">Building modular system designs using React, TypeScript, and modern styling patterns.</p>
            </div>
            
            <div className="p-8 border border-[#151515]/10 rounded-2xl hover:border-[#ffe200] transition-colors">
              <span className="text-xs font-bold uppercase tracking-widest text-[#151515]/40 mb-2 block">02</span>
              <h3 className="text-xl font-bold mb-2 font-display">Creative Engineering</h3>
              <p className="text-[#151515]/60">Integrating 3D visuals and complex animations into functional user interfaces.</p>
            </div>
          </motion.div>
        </div>
      </Container>
    </section>
  );
};
