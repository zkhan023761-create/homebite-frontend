import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import { MapPin, Trash2 } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { EmptyState, Modal, Toast } from "@/components/common/Feedback";
import { formatRupees } from "@/utils/cost";
import type { PGListing } from "@/types";

interface WishlistContextValue {
  items: PGListing[];
  isSaved: (id: string) => boolean;
  toggleSave: (pg: PGListing) => void;
  removeItem: (id: string) => void;
  drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
}

const WishlistContext = createContext<WishlistContextValue | null>(null);

export function WishlistProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [items, setItems] = useState<PGListing[]>([]);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [toast, setToast] = useState("");

  useEffect(() => {
    if (!user?.id) {
      setItems([]);
      setDrawerOpen(false);
      return;
    }
    try {
      const raw = window.localStorage.getItem(`homebite_wishlist_${user.id}`);
      setItems(raw ? (JSON.parse(raw) as PGListing[]) : []);
    } catch {
      setItems([]);
    }
  }, [user?.id]);

  const persist = useCallback(
    (next: PGListing[]) => {
      setItems(next);
      if (!user?.id) return;
      try {
        window.localStorage.setItem(`homebite_wishlist_${user.id}`, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
    },
    [user?.id]
  );

  const isSaved = useCallback(
    (id: string) => {
      if (!user?.id || !id) return false;
      return items.some((p) => (p.id || p._id) === id);
    },
    [items, user?.id]
  );

  const toggleSave = useCallback(
    (pg: PGListing) => {
      if (!user?.id) {
        setToast("Please sign in to save rooms to your wishlist.");
        navigate("/login");
        return;
      }
      const id = pg.id || pg._id || "";
      if (!id) return;
      const exists = items.some((p) => (p.id || p._id) === id);
      if (exists) {
        persist(items.filter((p) => (p.id || p._id) !== id));
        setToast("Removed from wishlist.");
      } else {
        persist([pg, ...items]);
        setToast("Saved to wishlist.");
      }
    },
    [items, navigate, persist, user?.id]
  );

  const removeItem = useCallback(
    (id: string) => {
      if (!user?.id) return;
      persist(items.filter((p) => (p.id || p._id) !== id));
    },
    [items, persist, user?.id]
  );

  return (
    <WishlistContext.Provider
      value={{ items, isSaved, toggleSave, removeItem, drawerOpen, setDrawerOpen }}
    >
      {children}

      <Modal
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={`Saved Rooms (${items.length})`}
        maxWidth="max-w-xl"
      >
        {items.length === 0 ? (
          <EmptyState
            title="Your wishlist is empty"
            description="Tap the heart icon on any PG or room card to save it here."
          />
        ) : (
          <div className="space-y-3">
            {items.map((pg) => {
              const id = pg.id || pg._id || "";
              return (
                <div
                  key={id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[#EAE3D5] bg-[#FFFDF8]/60 p-3"
                >
                  <Link
                    to={`/pg/${id}`}
                    onClick={() => setDrawerOpen(false)}
                    className="flex min-w-0 flex-1 items-center gap-3"
                  >
                    <img
                      src={pg.photos?.[0] || "/images/rooms-standard.jpg"}
                      alt={pg.title}
                      className="h-14 w-16 shrink-0 rounded-lg object-cover"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#1B263B] hover:text-[#1B263B]">
                        {pg.title}
                      </p>
                      <p className="flex items-center gap-1 truncate text-xs text-[#647084]">
                        <MapPin className="h-3 w-3 shrink-0" />
                        {pg.area}, {pg.city}
                      </p>
                      <p className="text-xs font-bold text-[#1B263B]">
                        {formatRupees(pg.rent)}/mo
                      </p>
                    </div>
                  </Link>
                  <button
                    type="button"
                    onClick={() => removeItem(id)}
                    aria-label="Remove from wishlist"
                    className="rounded-lg p-2 text-[#647084] transition-colors hover:bg-[#FDECEC] hover:text-[#D32F2F] cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </Modal>

      <Toast message={toast} onDone={() => setToast("")} />
    </WishlistContext.Provider>
  );
}

export function useWishlist() {
  const ctx = useContext(WishlistContext);
  if (!ctx) throw new Error("useWishlist must be used inside WishlistProvider");
  return ctx;
}
