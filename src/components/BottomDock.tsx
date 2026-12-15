import React from 'react';
import { ViewMode } from './ShowroomCanvas';

interface BottomDockProps {
  visible: boolean;
  viewMode: ViewMode;
  onSelectMode: (mode: ViewMode) => void;
}

export const BottomDock: React.FC<BottomDockProps> = ({
  visible,
  viewMode,
  onSelectMode,
}) => {
  if (!visible) return null;

  const isStore = viewMode === 'store';
  const isMan = viewMode === 'man';
  const isWoman = viewMode === 'woman';

  return (
    <div className="fixed bottom-4 sm:bottom-5 left-1/2 -translate-x-1/2 z-30 w-auto max-w-[94vw]">
      <div
        role="tablist"
        aria-label="Showroom sections"
        className="flex items-stretch h-10 shadow-[0_8px_28px_rgba(0,0,0,0.32)] overflow-hidden"
      >
        <button
          type="button"
          role="tab"
          aria-selected={isStore}
          onClick={() => onSelectMode('store')}
          className={`h-full text-[12px] font-medium tracking-[0.02em] whitespace-nowrap shrink-0 transition-all duration-300 cursor-pointer flex items-center justify-center ${
            isStore
              ? 'bg-[#090b0d] text-white px-6 min-w-[200px] sm:min-w-[300px]'
              : 'bg-[#f4ef28] text-[#090b0d] px-4 sm:px-5 hover:bg-[#faf54b]'
          }`}
        >
          Store
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={isMan}
          onClick={() => onSelectMode('man')}
          className={`h-full text-[12px] font-medium tracking-[0.02em] whitespace-nowrap shrink-0 transition-all duration-300 cursor-pointer flex items-center justify-center border-l border-black/15 ${
            isMan
              ? 'bg-[#090b0d] text-white px-6 min-w-[200px] sm:min-w-[300px]'
              : 'bg-[#f4ef28] text-[#090b0d] px-4 sm:px-5 hover:bg-[#faf54b]'
          }`}
        >
          Man
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={isWoman}
          onClick={() => onSelectMode('woman')}
          className={`h-full text-[12px] font-medium tracking-[0.02em] whitespace-nowrap shrink-0 transition-all duration-300 cursor-pointer flex items-center justify-center border-l border-black/15 ${
            isWoman
              ? 'bg-[#090b0d] text-white px-6 min-w-[200px] sm:min-w-[300px]'
              : 'bg-[#f4ef28] text-[#090b0d] px-4 sm:px-5 hover:bg-[#faf54b]'
          }`}
        >
          Woman
        </button>
      </div>
    </div>
  );
};
