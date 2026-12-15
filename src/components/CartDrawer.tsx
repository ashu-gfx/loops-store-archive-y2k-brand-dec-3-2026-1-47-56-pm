import React, { useState } from 'react';
import { X, Trash2, Plus, Minus, Check } from 'lucide-react';
import { GarmentItem } from '../data/catalog';

export interface CartEntry {
  item: GarmentItem;
  size: string;
  quantity: number;
}

interface CartDrawerProps {
  open: boolean;
  entries: CartEntry[];
  onClose: () => void;
  onUpdateQty: (id: string, size: string, delta: number) => void;
  onRemove: (id: string, size: string) => void;
  onClear: () => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  open,
  entries,
  onClose,
  onUpdateQty,
  onRemove,
  onClear,
}) => {
  const [checkedOut, setCheckedOut] = useState(false);

  if (!open) return null;

  const subtotal = entries.reduce(
    (sum, e) => sum + e.item.price * e.quantity,
    0
  );

  const handleCheckout = () => {
    setCheckedOut(true);
    window.setTimeout(() => {
      onClear();
      setCheckedOut(false);
      onClose();
    }, 1800);
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/55">
      <div
        role="dialog"
        aria-label="Shopping Cart"
        className="w-full max-w-[400px] h-full bg-[#0e1217] border-l border-white/12 text-white flex flex-col justify-between p-6"
      >
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <h2 className="font-mono-tech text-[14px] tracking-wide">
            // cart ({entries.reduce((s, e) => s + e.quantity, 0)})
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close cart"
            className="p-2 text-white/70 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto py-4 space-y-3">
          {checkedOut ? (
            <div className="h-full flex flex-col items-center justify-center text-center px-4">
              <div className="w-11 h-11 bg-[#f4ef28] text-[#090b0d] flex items-center justify-center mb-3">
                <Check className="w-5 h-5" />
              </div>
              <p className="text-[15px] font-semibold">Archive Order Reserved</p>
              <p className="mt-1 text-[13px] text-white/60">
                Your curated Y2K pieces are queued for dispatch from loops.store.
              </p>
            </div>
          ) : entries.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center px-4">
              <p className="text-[14px] text-white/70">Your bag is empty.</p>
              <p className="mt-1 text-[12px] text-white/45">
                Hover and click any garment on the Man or Woman rack to inspect and add it.
              </p>
            </div>
          ) : (
            entries.map((entry) => (
              <div
                key={`${entry.item.id}-${entry.size}`}
                className="flex items-center justify-between gap-3 p-3 bg-white/[0.04] border border-white/8"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="w-10 h-12 shrink-0 border border-white/15"
                    style={{
                      background: `linear-gradient(135deg, ${entry.item.baseColor}, ${entry.item.accentColor})`,
                    }}
                  />
                  <div className="min-w-0">
                    <p className="text-[12px] font-semibold truncate">
                      {entry.item.name}
                    </p>
                    <p className="text-[11px] text-white/55">
                      Size {entry.size} · ${entry.item.price}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateQty(entry.item.id, entry.size, -1)
                    }
                    aria-label="Decrease quantity"
                    className="w-7 h-7 flex items-center justify-center border border-white/15 hover:border-white/50 cursor-pointer"
                  >
                    <Minus className="w-3 h-3" />
                  </button>
                  <span className="text-[12px] font-mono-tech w-4 text-center tabular-nums">
                    {entry.quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateQty(entry.item.id, entry.size, 1)
                    }
                    aria-label="Increase quantity"
                    className="w-7 h-7 flex items-center justify-center border border-white/15 hover:border-white/50 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemove(entry.item.id, entry.size)}
                    aria-label="Remove item"
                    className="p-1.5 text-white/50 hover:text-red-400 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {entries.length > 0 && !checkedOut && (
          <div className="border-t border-white/10 pt-4 space-y-3">
            <div className="flex items-center justify-between text-[13px]">
              <span className="text-white/65">Subtotal</span>
              <span className="font-mono-tech text-[15px] font-medium tabular-nums">
                ${subtotal}
              </span>
            </div>
            <button
              type="button"
              onClick={handleCheckout}
              className="w-full h-11 bg-[#f4ef28] hover:bg-[#faf54b] text-[#090b0d] text-[12px] font-semibold tracking-[0.05em] uppercase transition-colors cursor-pointer"
            >
              Checkout Archive Bag
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
