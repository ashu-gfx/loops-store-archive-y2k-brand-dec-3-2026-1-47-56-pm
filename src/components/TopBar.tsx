import React from 'react';
import { ViewMode } from './ShowroomCanvas';

interface TopBarProps {
  entered: boolean;
  viewMode: ViewMode;
  hasInspected: boolean;
  cartCount: number;
  onLogoClick: () => void;
  onBack: () => void;
  onOpenMenu: () => void;
  onOpenCart: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  entered,
  viewMode,
  hasInspected,
  cartCount,
  onLogoClick,
  onBack,
  onOpenMenu,
  onOpenCart,
}) => {
  const showBack = entered && (viewMode !== 'store' || hasInspected);

  return (
    <header className="fixed top-0 left-0 right-0 z-40 flex items-center justify-between px-6 sm:px-8 h-14 pointer-events-none">
      {/* Zone 1: Twin-circle loops® mark */}
      <button
        type="button"
        onClick={onLogoClick}
        aria-label="loops.store home"
        className="pointer-events-auto flex items-center gap-0.5 py-2 pr-3 group focus-visible:outline-2 focus-visible:outline-[#f4ef28]"
      >
        <span className="w-4 h-4 rounded-full bg-white/85 group-hover:bg-[#f4ef28] transition-colors" />
        <span className="w-4 h-4 rounded-full bg-white/85 group-hover:bg-[#f4ef28] transition-colors -ml-0.5" />
      </button>

      {/* Zone 2 & 3: Back (when inside rack/inspect), Menu, and // cart */}
      <nav
        aria-label="Primary"
        className="pointer-events-auto flex items-center gap-6 text-[13px] font-normal tracking-wide text-white/90"
      >
        {showBack && (
          <button
            type="button"
            onClick={onBack}
            className="whitespace-nowrap shrink-0 py-1.5 px-1 hover:text-[#f4ef28] transition-colors cursor-pointer"
          >
            ← back
          </button>
        )}
        <button
          type="button"
          onClick={onOpenMenu}
          className="whitespace-nowrap shrink-0 py-1.5 px-1 hover:text-[#f4ef28] transition-colors cursor-pointer"
        >
          menu
        </button>
        <button
          type="button"
          onClick={onOpenCart}
          className="whitespace-nowrap shrink-0 py-1.5 px-1 font-mono-tech text-[12px] hover:text-[#f4ef28] transition-colors cursor-pointer tabular-nums"
        >
          {cartCount > 0 ? `// cart (${cartCount})` : '// cart'}
        </button>
      </nav>
    </header>
  );
};
