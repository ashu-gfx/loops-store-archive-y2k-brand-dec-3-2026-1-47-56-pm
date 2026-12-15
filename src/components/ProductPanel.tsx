import React, { useState, useEffect } from 'react';
import { X, ChevronLeft, ChevronRight } from 'lucide-react';
import { GarmentItem } from '../data/catalog';

interface ProductPanelProps {
  item: GarmentItem | null;
  onClose: () => void;
  onStep: (dir: -1 | 1) => void;
  onAddToCart: (item: GarmentItem, size: string) => void;
}

export const ProductPanel: React.FC<ProductPanelProps> = ({
  item,
  onClose,
  onStep,
  onAddToCart,
}) => {
  const [selectedSize, setSelectedSize] = useState<string>('M');
  const [addedFeedback, setAddedFeedback] = useState(false);

  useEffect(() => {
    if (item) {
      setSelectedSize(item.sizes.includes('M') ? 'M' : item.sizes[0]);
      setAddedFeedback(false);
    }
  }, [item]);

  if (!item) return null;

  const handleAdd = () => {
    onAddToCart(item, selectedSize);
    setAddedFeedback(true);
    window.setTimeout(() => setAddedFeedback(false), 1400);
  };

  return (
    <aside
      aria-label="Garment details"
      className="fixed bottom-18 right-5 sm:right-8 z-30 w-[calc(100vw-40px)] sm:w-[340px] bg-[#0e1217]/95 border border-white/12 text-white p-5 shadow-2xl"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[11px] font-mono-tech text-white/60 tracking-wider">
            {item.era} · {item.condition}
          </p>
          <h2 className="mt-1 text-[18px] font-semibold tracking-[0.02em] uppercase">
            {item.name}
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close garment details"
          className="p-1.5 text-white/70 hover:text-white transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="mt-3 flex items-baseline justify-between border-b border-white/10 pb-3">
        <span className="text-[20px] font-medium tabular-nums">
          ${item.price}
        </span>
        <span className="text-[11px] text-white/60">{item.material}</span>
      </div>

      <p className="mt-3 text-[13px] leading-relaxed text-white/78">
        {item.description}
      </p>

      {/* Size Selector */}
      <div className="mt-4">
        <div className="flex items-center justify-between text-[11px] text-white/60 mb-2">
          <span>Archive Size</span>
          <span>Drag garment to rotate</span>
        </div>
        <div className="flex items-center gap-1.5">
          {item.sizes.map((size) => (
            <button
              key={size}
              type="button"
              onClick={() => setSelectedSize(size)}
              className={`h-9 min-w-[44px] px-3 text-[12px] font-medium transition-colors cursor-pointer border ${
                selectedSize === size
                  ? 'bg-white text-[#0e1217] border-white'
                  : 'bg-transparent text-white/80 border-white/20 hover:border-white/50'
              }`}
            >
              {size}
            </button>
          ))}
        </div>
      </div>

      {/* Actions */}
      <div className="mt-5 flex items-center gap-2">
        <button
          type="button"
          onClick={() => onStep(-1)}
          aria-label="Previous garment"
          className="h-10 w-10 flex items-center justify-center border border-white/20 hover:border-white/60 text-white transition-colors cursor-pointer shrink-0"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={handleAdd}
          className="flex-1 h-10 bg-[#f4ef28] hover:bg-[#faf54b] text-[#090b0d] text-[12px] font-semibold tracking-[0.04em] uppercase transition-colors cursor-pointer whitespace-nowrap"
        >
          {addedFeedback ? 'Added to Cart' : `Add to Cart — $${item.price}`}
        </button>

        <button
          type="button"
          onClick={() => onStep(1)}
          aria-label="Next garment"
          className="h-10 w-10 flex items-center justify-center border border-white/20 hover:border-white/60 text-white transition-colors cursor-pointer shrink-0"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </aside>
  );
};
