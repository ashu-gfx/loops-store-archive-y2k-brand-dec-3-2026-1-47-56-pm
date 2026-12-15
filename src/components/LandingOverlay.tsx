import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';

interface LandingOverlayProps {
  visible: boolean;
  onEnter: () => void;
}

export const LandingOverlay: React.FC<LandingOverlayProps> = ({
  visible,
  onEnter,
}) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!rootRef.current || !contentRef.current) return;
    if (visible) {
      gsap.set(rootRef.current, { display: 'flex', opacity: 1 });
      gsap.fromTo(
        contentRef.current.children,
        { y: 14, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.75,
          stagger: 0.08,
          ease: 'power3.out',
        }
      );
    } else {
      gsap.to(rootRef.current, {
        opacity: 0,
        duration: 0.55,
        ease: 'power2.inOut',
        onComplete: () => {
          if (rootRef.current) {
            rootRef.current.style.display = 'none';
          }
        },
      });
    }
  }, [visible]);

  return (
    <div
      ref={rootRef}
      onClick={onEnter}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onEnter();
        }
      }}
      aria-label="Enter loops.store virtual showroom"
      className="fixed inset-0 z-30 flex flex-col items-center justify-between py-16 px-6 cursor-pointer bg-black/15"
    >
      <div
        ref={contentRef}
        className="flex flex-col items-center justify-between w-full h-full max-w-4xl mx-auto"
      >
        {/* Top center title: Archive Y2K Brand */}
        <div className="pt-8 text-center">
          <h1 className="text-[28px] sm:text-[34px] font-medium leading-[1.08] tracking-[-0.02em] text-white/95">
            Archive Y2K
            <br />
            Brand
          </h1>
        </div>

        {/* Centerpiece: loops® wordmark + yellow Y2K highlight tags */}
        <div className="relative flex flex-col items-center my-auto select-none">
          {/* Twin circles nestled above l & o */}
          <div className="relative flex items-center">
            <div className="absolute -top-3 sm:-top-5 left-4 sm:left-6 flex items-center pointer-events-none">
              <span className="w-7 h-7 sm:w-10 sm:h-10 rounded-full bg-white/30 border border-white/40" />
              <span className="w-7 h-7 sm:w-10 sm:h-10 rounded-full bg-white/30 border border-white/40 -ml-1" />
            </div>

            <div className="loops-glass-wordmark text-[88px] sm:text-[148px] md:text-[176px] font-semibold leading-none">
              loops<sup className="text-[46px] sm:text-[74px] align-super font-normal ml-0.5">®</sup>
            </div>

            {/* Right-side overlapping yellow highlight strips matching 00:00 */}
            <div className="absolute right-[-14px] sm:right-[-36px] top-[46%] flex flex-col items-start gap-1">
              <div className="loops-yellow-tag px-2.5 py-0.5 text-[15px] sm:text-[21px] font-medium tracking-[-0.02em] leading-tight shadow-sm">
                Rare pieces
              </div>
              <div className="bg-[#f4ef28] text-[#0b0d10] px-2 py-0.5 text-[14px] sm:text-[18px] font-medium tracking-[-0.02em] leading-tight ml-7">
                Re-worn
              </div>
              <div className="loops-yellow-tag px-2 py-0.5 text-[13px] sm:text-[17px] font-medium tracking-[-0.02em] leading-tight ml-2">
                2k27
              </div>
            </div>
          </div>

          {/* Lower-left staggered editorial copy: Curated / Drops / Weekly */}
          <div className="self-start pl-6 sm:pl-14 mt-2 flex flex-col text-[16px] sm:text-[21px] font-normal leading-[1.15] text-white/92">
            <span>Curated</span>
            <span className="pl-12">Drops</span>
            <span className="pl-8">Weekly</span>
          </div>
        </div>

        {/* Bottom center enter CTA: loops.store */}
        <div className="pb-2 text-center">
          <span className="inline-block text-[13px] tracking-[0.04em] text-white/90 border-b border-white/40 pb-0.5 hover:text-[#f4ef28] hover:border-[#f4ef28] transition-colors">
            loops.store
          </span>
        </div>
      </div>
    </div>
  );
};
