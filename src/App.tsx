import React from 'react';
import { HeroSection } from './components/hero/HeroSection';
import { ContentSection } from './sections/ContentSection';
import { Container } from './components/layout/Container';
import { SmoothScroll } from './components/layout/SmoothScroll';
import { KatanaSceneStandalone } from './components/katana/KatanaSceneStandalone';

export default function App() {
  return (
    <>
      <KatanaSceneStandalone />
      <SmoothScroll>
        <main className="relative min-h-screen overflow-x-hidden bg-[#e69500] selection:bg-black selection:text-[#e69500]">
          {/* Hero lives in normal page flow so the browser handles scrolling */}
          <section className="relative w-full h-[60vh] md:h-[85vh]">
            <HeroSection />
          </section>

      <div className="relative z-10 w-full -mt-10 md:-mt-16 flex justify-center px-0 md:px-6">
        <div className="w-full md:w-[90%] lg:w-[80%] xl:max-w-[1000px] bg-[#222222] md:rounded-t-[40px] min-h-screen shadow-[0_-20px_60px_rgba(0,0,0,0.1)] pb-12 flex flex-col">
          <div className="pt-12 md:pt-20 flex-1">
            <ContentSection />
          </div>

          <section className="py-24 border-t border-[#151515]/5 px-6 md:px-10 mt-12">
            <Container>
              <div className="flex flex-col md:flex-row items-center justify-between gap-12">
                <div>
                  <p className="text-sm font-bold uppercase tracking-widest text-[#151515]/40 mb-4 font-display">Availability</p>
                  <h2 className="text-3xl md:text-4xl font-black uppercase text-[#151515] font-display">Open for Projects 2026</h2>
                </div>
                <a 
                  href="mailto:contact@alijawad.dev" 
                  className="px-10 py-5 bg-[#e69500] font-black uppercase text-sm md:text-base tracking-widest hover:translate-y-[-4px] transition-transform text-[#151515] whitespace-nowrap font-display"
                >
                  Get In Touch
                </a>
              </div>
            </Container>
          </section>

          <footer className="py-12 border-t border-[#151515]/5 text-center px-6 md:px-10">
            <p className="text-xs uppercase tracking-widest text-[#151515]/30">
              &copy; {new Date().getFullYear()} Ali Jawad. Built with Precision.
            </p>
          </footer>
        </div>
      </div>
      </main>
      </SmoothScroll>
    </>
  );
}
