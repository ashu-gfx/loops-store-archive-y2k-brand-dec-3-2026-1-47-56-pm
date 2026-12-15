import React from 'react';
import { X, ArrowUpRight } from 'lucide-react';
import { GarmentItem, MAN_GARMENTS, WOMAN_GARMENTS } from '../data/catalog';
import { ViewMode } from './ShowroomCanvas';

interface MenuDrawerProps {
  open: boolean;
  onClose: () => void;
  onNavigate: (mode: ViewMode) => void;
  onReturnIntro: () => void;
  onQuickInspect: (item: GarmentItem) => void;
}

export const MenuDrawer: React.FC<MenuDrawerProps> = ({
  open,
  onClose,
  onNavigate,
  onReturnIntro,
  onQuickInspect,
}) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/55">
      <div
        role="dialog"
        aria-label="Archive Menu"
        className="w-full max-w-[420px] h-full bg-[#0e1217] border-l border-white/12 text-white flex flex-col justify-between p-6 sm:p-8 overflow-y-auto"
      >
        <div>
          <div className="flex items-center justify-between border-b border-white/10 pb-4">
            <div className="flex items-center gap-2">
              <span className="text-[14px] font-semibold tracking-tight">
                loops®
              </span>
              <span className="text-[12px] text-white/50">·</span>
              <span className="text-[12px] text-white/60">2k27 Archive</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close menu"
              className="p-2 text-white/70 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Primary Showroom Navigation */}
          <div className="mt-6 space-y-1">
            <p className="text-[11px] font-mono-tech text-white/45 mb-2">
              Showroom Spaces
            </p>
            {[
              { label: 'Store Overview', mode: 'store' as ViewMode },
              { label: 'Man / Clothing (10)', mode: 'man' as ViewMode },
              { label: 'Woman / Clothing (10)', mode: 'woman' as ViewMode },
            ].map((nav) => (
              <button
                key={nav.mode}
                type="button"
                onClick={() => {
                  onNavigate(nav.mode);
                  onClose();
                }}
                className="w-full flex items-center justify-between py-2.5 text-left text-[18px] font-medium hover:text-[#f4ef28] transition-colors cursor-pointer border-b border-white/8"
              >
                <span>{nav.label}</span>
                <ArrowUpRight className="w-4 h-4 opacity-60" />
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                onReturnIntro();
                onClose();
              }}
              className="w-full flex items-center justify-between py-2.5 text-left text-[14px] text-white/65 hover:text-white transition-colors cursor-pointer"
            >
              <span>Return to Title Screen</span>
              <ArrowUpRight className="w-4 h-4 opacity-50" />
            </button>
          </div>

          {/* Curated Drop Highlights */}
          <div className="mt-8">
            <p className="text-[11px] font-mono-tech text-white/45 mb-3">
              Curated Weekly Drop Index
            </p>
            <div className="space-y-1.5">
              {[
                MAN_GARMENTS[4],
                MAN_GARMENTS[1],
                MAN_GARMENTS[6],
                WOMAN_GARMENTS[4],
                WOMAN_GARMENTS[8],
              ].map((piece) => (
                <button
                  key={piece.id}
                  type="button"
                  onClick={() => {
                    onQuickInspect(piece);
                    onClose();
                  }}
                  className="w-full flex items-center justify-between py-2 px-3 bg-white/[0.03] hover:bg-white/[0.08] transition-colors text-left cursor-pointer"
                >
                  <div>
                    <div className="text-[12px] font-medium tracking-wide">
                      {piece.name}
                    </div>
                    <div className="text-[11px] text-white/50">
                      {piece.category === 'man' ? 'Man' : 'Woman'} · {piece.era}
                    </div>
                  </div>
                  <span className="text-[12px] font-mono-tech text-[#f4ef28] tabular-nums">
                    ${piece.price}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="pt-6 border-t border-white/10 text-[12px] text-white/50 flex items-center justify-between">
          <span>loops.store</span>
          <span>Rare pieces · Re-worn · 2k27</span>
        </div>
      </div>
    </div>
  );
};
