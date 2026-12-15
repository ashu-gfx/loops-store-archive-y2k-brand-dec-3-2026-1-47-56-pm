import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ALL_GARMENTS,
  GarmentItem,
  MAN_GARMENTS,
  RackCategory,
  WOMAN_GARMENTS,
} from './data/catalog';
import { ShowroomCanvas, ViewMode } from './components/ShowroomCanvas';
import { TopBar } from './components/TopBar';
import { LandingOverlay } from './components/LandingOverlay';
import { BottomDock } from './components/BottomDock';
import { ProductPanel } from './components/ProductPanel';
import { MenuDrawer } from './components/MenuDrawer';
import { CartDrawer, CartEntry } from './components/CartDrawer';

export default function App() {
  const [entered, setEntered] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>('store');
  const [activeGarmentId, setActiveGarmentId] = useState<string | null>(null);
  const [inspectedGarmentId, setInspectedGarmentId] = useState<string | null>(
    null
  );
  const [menuOpen, setMenuOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [cart, setCart] = useState<CartEntry[]>([]);

  const inspectedItem = useMemo(
    () => ALL_GARMENTS.find((g) => g.id === inspectedGarmentId) || null,
    [inspectedGarmentId]
  );

  const handleEnterStore = useCallback(() => {
    setEntered(true);
    setViewMode('store');
    setActiveGarmentId(null);
    setInspectedGarmentId(null);
  }, []);

  const handleSelectMode = useCallback((mode: ViewMode) => {
    setEntered(true);
    setViewMode(mode);
    setInspectedGarmentId(null);
    if (mode === 'man') {
      // Focus the iconic center HARNESS TEE on entry just like frame 00:03
      setActiveGarmentId(MAN_GARMENTS[4].id);
    } else if (mode === 'woman') {
      setActiveGarmentId(WOMAN_GARMENTS[4].id);
    } else {
      setActiveGarmentId(null);
    }
  }, []);

  const handleSelectRack = useCallback(
    (category: RackCategory) => {
      handleSelectMode(category);
    },
    [handleSelectMode]
  );

  const handleInspectGarment = useCallback((item: GarmentItem) => {
    setEntered(true);
    setViewMode(item.category);
    setActiveGarmentId(item.id);
    setInspectedGarmentId(item.id);
  }, []);

  const handleBack = useCallback(() => {
    if (inspectedGarmentId) {
      setInspectedGarmentId(null);
      return;
    }
    if (viewMode !== 'store') {
      setViewMode('store');
      setActiveGarmentId(null);
      return;
    }
    setEntered(false);
  }, [inspectedGarmentId, viewMode]);

  const handleLogoClick = useCallback(() => {
    if (!entered) {
      setEntered(true);
      return;
    }
    setInspectedGarmentId(null);
    setViewMode('store');
    setActiveGarmentId(null);
  }, [entered]);

  const handleStepGarment = useCallback(
    (dir: -1 | 1) => {
      const list =
        viewMode === 'woman'
          ? WOMAN_GARMENTS
          : viewMode === 'man'
          ? MAN_GARMENTS
          : null;
      if (!list) return;
      const currentId = inspectedGarmentId || activeGarmentId;
      const idx = list.findIndex((g) => g.id === currentId);
      const nextIdx =
        idx === -1 ? 0 : (idx + dir + list.length) % list.length;
      const nextItem = list[nextIdx];
      setActiveGarmentId(nextItem.id);
      if (inspectedGarmentId) {
        setInspectedGarmentId(nextItem.id);
      }
    },
    [viewMode, inspectedGarmentId, activeGarmentId]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (menuOpen || cartOpen) {
        if (e.key === 'Escape') {
          setMenuOpen(false);
          setCartOpen(false);
        }
        return;
      }
      if (!entered) {
        if (e.key === 'Enter' || e.key === ' ') {
          handleEnterStore();
        }
        return;
      }
      if (e.key === 'ArrowLeft') {
        handleStepGarment(-1);
      } else if (e.key === 'ArrowRight') {
        handleStepGarment(1);
      } else if (e.key === 'Escape') {
        handleBack();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    entered,
    menuOpen,
    cartOpen,
    handleEnterStore,
    handleStepGarment,
    handleBack,
  ]);

  const handleAddToCart = useCallback((item: GarmentItem, size: string) => {
    setCart((prev) => {
      const idx = prev.findIndex(
        (e) => e.item.id === item.id && e.size === size
      );
      if (idx !== -1) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: next[idx].quantity + 1 };
        return next;
      }
      return [...prev, { item, size, quantity: 1 }];
    });
  }, []);

  const handleUpdateQty = useCallback(
    (id: string, size: string, delta: number) => {
      setCart((prev) =>
        prev
          .map((e) =>
            e.item.id === id && e.size === size
              ? { ...e, quantity: e.quantity + delta }
              : e
          )
          .filter((e) => e.quantity > 0)
      );
    },
    []
  );

  const handleRemoveCartItem = useCallback((id: string, size: string) => {
    setCart((prev) =>
      prev.filter((e) => !(e.item.id === id && e.size === size))
    );
  }, []);

  const cartCount = useMemo(
    () => cart.reduce((sum, e) => sum + e.quantity, 0),
    [cart]
  );

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#12161b]">
      <ShowroomCanvas
        entered={entered}
        viewMode={viewMode}
        activeGarmentId={activeGarmentId}
        inspectedGarmentId={inspectedGarmentId}
        onSelectRack={handleSelectRack}
        onHoverGarment={setActiveGarmentId}
        onInspectGarment={handleInspectGarment}
      />

      <TopBar
        entered={entered}
        viewMode={viewMode}
        hasInspected={inspectedGarmentId !== null}
        cartCount={cartCount}
        onLogoClick={handleLogoClick}
        onBack={handleBack}
        onOpenMenu={() => setMenuOpen(true)}
        onOpenCart={() => setCartOpen(true)}
      />

      <LandingOverlay visible={!entered} onEnter={handleEnterStore} />

      <BottomDock
        visible={entered}
        viewMode={viewMode}
        onSelectMode={handleSelectMode}
      />

      <ProductPanel
        item={inspectedItem}
        onClose={() => setInspectedGarmentId(null)}
        onStep={handleStepGarment}
        onAddToCart={handleAddToCart}
      />

      <MenuDrawer
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        onNavigate={handleSelectMode}
        onReturnIntro={() => {
          setEntered(false);
          setViewMode('store');
          setActiveGarmentId(null);
          setInspectedGarmentId(null);
        }}
        onQuickInspect={handleInspectGarment}
      />

      <CartDrawer
        open={cartOpen}
        entries={cart}
        onClose={() => setCartOpen(false)}
        onUpdateQty={handleUpdateQty}
        onRemove={handleRemoveCartItem}
        onClear={() => setCart([])}
      />
    </main>
  );
}
