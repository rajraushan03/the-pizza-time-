import { Link, useNavigate } from "react-router-dom";
import { ShoppingCart, LogOut, LayoutDashboard, Package } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";

const assetModules = import.meta.glob(
  "../assets/*.{jpg,jpeg,png,webp,JPG,JPEG,PNG,WEBP}",
  { eager: true, import: "default" }
);

function resolveBrandLogo() {
  const entries = Object.entries(assetModules);
  const preferred = entries.find(([key]) =>
    /logo-pizza-time|pizza.?time|logo|IMG_20261121_165721/i.test(key)
  );
  return preferred ? preferred[1] : entries[0]?.[1] || null;
}

const brandLogo = resolveBrandLogo();

export default function Navbar() {
  const { user, logout } = useAuth();
  const { cart, orderMode, setOrderMode, setIsCartOpen } = useCart();
  const navigate = useNavigate();

  const totalItems = cart.reduce((sum, i) => sum + i.qty, 0);

  return (
    <header className="sticky top-0 z-40 bg-white shadow-sm px-4 md:px-8 py-3">
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
        <Link to="/" className="flex items-center gap-2.5">
          {brandLogo ? (
            <img
              src={brandLogo}
              alt="The Pizza Time Logo"
              className="w-10 h-10 rounded-full object-cover border border-[#e31837] shrink-0"
            />
          ) : (
            <div className="w-10 h-10 rounded-full bg-[#e31837] text-white font-extrabold text-xl grid place-items-center shrink-0">
              P
            </div>
          )}
          <div>
            <h1 className="text-lg font-extrabold text-[#e31837] leading-none">
              The Pizza Time
            </h1>
            <span className="text-[11px] text-gray-500">Basopatti, Madhubani</span>
          </div>
        </Link>

        <div className="flex bg-gray-100 rounded-full p-1">
          {["Delivery", "Takeaway"].map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setOrderMode(mode)}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold transition ${
                orderMode === mode
                  ? "bg-[#e31837] text-white shadow"
                  : "text-gray-600 hover:text-black"
              }`}
            >
              {mode === "Delivery" ? "🛵 Delivery" : "🛍️ Takeaway"}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {user ? (
            <>
              <Link
                to="/my-orders"
                className="flex items-center gap-1 text-xs font-semibold px-3 py-2 rounded-lg border hover:border-[#e31837]"
              >
                <Package size={14} /> Orders
              </Link>
              {user.role === "admin" && (
                <Link
                  to="/admin"
                  className="flex items-center gap-1 text-xs font-semibold px-3 py-2 rounded-lg bg-amber-100 text-amber-800 hover:bg-amber-200"
                >
                  <LayoutDashboard size={14} /> Admin
                </Link>
              )}
              <button
                type="button"
                onClick={() => {
                  logout();
                  navigate("/");
                }}
                className="flex items-center gap-1 text-xs font-semibold px-2.5 py-2 text-[#e31837] hover:bg-red-50 rounded-lg"
              >
                <LogOut size={15} /> {user.name.split(" ")[0]}
              </button>
            </>
          ) : (
            <Link
              to="/login"
              className="text-xs font-semibold px-4 py-2 rounded-lg border border-gray-300 hover:border-[#e31837] hover:text-[#e31837]"
            >
              Login / Sign Up
            </Link>
          )}

          <button
            type="button"
            onClick={() => setIsCartOpen(true)}
            className="flex items-center gap-2 bg-[#1c1c1c] hover:bg-[#e31837] text-white text-xs font-semibold px-4 py-2 rounded-lg transition"
          >
            <ShoppingCart size={15} />
            Cart
            <span className="bg-[#e31837] text-white rounded-full px-2 py-0.5 text-[10px]">
              {totalItems}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}