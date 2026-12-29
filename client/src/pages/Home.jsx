import { useEffect, useState } from "react";
import api from "../api";
import { useCart } from "../context/CartContext";

const CATEGORIES = [
  "All",
  "Deals",
  "Pizzas",
  "Momos",
  "Chowmein",
  "Burgers",
  "Manchurian",
  "Cold Drinks",
  "Water Bottles",
];

const FALLBACK_IMG =
  "https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=600&q=80";

const HERO_SLIDES = [
  {
    image:
      "https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=1400&q=80",
    alt: "Hot Cheese-Loaded Pizza",
  },
  {
    image:
      "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=1400&q=80",
    alt: "Juicy Burger",
  },
  {
    image:
      "https://images.unsplash.com/photo-1534422298391-e4f8c172dddb?auto=format&fit=crop&w=1400&q=80",
    alt: "Steaming Momos",
  },
  {
    image:
      "https://images.unsplash.com/photo-1551024709-8f23befc6f87?auto=format&fit=crop&w=1400&q=80",
    alt: "Chilled Cold Drinks",
  },
];

function normalizeCategory(raw) {
  if (!raw) return null;
  const decoded = decodeURIComponent(String(raw)).trim();
  const matched = CATEGORIES.find(
    (c) => c.toLowerCase() === decoded.toLowerCase()
  );
  return matched || null;
}

export default function Home() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [category, setCategory] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return normalizeCategory(params.get("category")) || "All";
  });
  const [diet, setDiet] = useState("all"); // all | veg | nonveg
  const [selectedSizes, setSelectedSizes] = useState({});
  const [activeSlide, setActiveSlide] = useState(0);
  const { addToCart, orderMode, area } = useCart();

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 5000);

    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const syncFromLocation = () => {
      const params = new URLSearchParams(window.location.search);
      const nextCat = normalizeCategory(params.get("category"));
      if (nextCat) {
        setCategory(nextCat);
      } else if (window.location.hash === "#deals") {
        setCategory("Deals");
      }
    };

    const handleCategoryEvent = (event) => {
      const nextCat = normalizeCategory(event?.detail?.category);
      if (nextCat) {
        setCategory(nextCat);
      }
    };

    window.addEventListener("popstate", syncFromLocation);
    window.addEventListener("hashchange", syncFromLocation);
    window.addEventListener("tpt:category-select", handleCategoryEvent);

    return () => {
      window.removeEventListener("popstate", syncFromLocation);
      window.removeEventListener("hashchange", syncFromLocation);
      window.removeEventListener("tpt:category-select", handleCategoryEvent);
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    const fetchMenu = async () => {
      setLoading(true);
      setError("");
      try {
        const params = {};
        if (category !== "All") params.category = category;
        if (diet !== "all") params.diet = diet;

        const { data } = await api.get("/menu", {
          params,
          signal: controller.signal,
        });

        const list = Array.isArray(data)
          ? data
          : Array.isArray(data?.items)
          ? data.items
          : Array.isArray(data?.menu)
          ? data.menu
          : [];

        setItems(list);
      } catch (err) {
        if (controller.signal.aborted) return;
        setError(
          err?.response?.data?.message ||
            err?.message ||
            "Failed to load menu."
        );
        setItems([]);
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchMenu();
    return () => controller.abort();
  }, [category, diet]);

  const sections =
    category === "All" ? CATEGORIES.filter((c) => c !== "All") : [category];

  const hasAnyVisibleItem = items.length > 0;

  return (
    <div>
      <section
        id="deals"
        className="relative overflow-hidden text-white py-16 px-6 bg-[#141414]"
      >
        {HERO_SLIDES.map((slide, idx) => (
          <img
            key={slide.image}
            src={slide.image}
            alt={slide.alt}
            className={`absolute inset-0 w-full h-full object-cover transition-all duration-[1400ms] ease-in-out ${
              idx === activeSlide
                ? "opacity-100 scale-100"
                : "opacity-0 scale-105"
            }`}
          />
        ))}

        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(100deg, rgba(20, 20, 20, 0.88) 40%, rgba(227, 24, 55, 0.45) 100%)",
          }}
        />

        <div className="relative z-10 max-w-7xl mx-auto space-y-4">
          <span className="inline-block bg-[#e31837] text-xs font-bold px-3 py-1 rounded-full">
            HOT &amp; FRESH IN BASOPATTI
          </span>
          <h2 className="text-3xl md:text-5xl font-extrabold max-w-2xl leading-tight">
            Hot Cheese-Loaded Pizzas Delivered Fast in Basopatti.
          </h2>
          <p className="text-gray-200 max-w-xl text-sm md:text-base">
            Use code <strong className="text-yellow-300">BASOPATTI50</strong> for ₹50 OFF
            on orders above ₹299.
          </p>
          <a
            href="#menu"
            className="inline-block bg-[#e31837] hover:bg-[#b9122b] text-white font-semibold px-6 py-3 rounded-lg text-sm"
          >
            Order Now
          </a>
        </div>

        <div className="relative z-10 max-w-7xl mx-auto mt-6 flex items-center gap-2">
          {HERO_SLIDES.map((slide, idx) => (
            <button
              key={slide.alt}
              type="button"
              aria-label={`Show ${slide.alt}`}
              onClick={() => setActiveSlide(idx)}
              className={`h-1.5 rounded-full transition-all duration-500 ${
                idx === activeSlide
                  ? "w-7 bg-[#e31837]"
                  : "w-2 bg-white/50 hover:bg-white"
              }`}
            />
          ))}
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 mt-5">
        <div className="bg-[#fff3f4] border-l-4 border-[#e31837] px-4 py-2.5 rounded text-sm">
          <strong>{orderMode} Mode:</strong>{" "}
          {orderMode === "Delivery"
            ? `Delivering hot food to ${area} in ~30 mins.`
            : "Pickup from The Pizza Time, Basopatti in ~15 mins (Free)."}
        </div>
      </div>

      <div
        id="menu"
        className="max-w-7xl mx-auto px-4 mt-6 flex flex-wrap justify-between items-center gap-3"
      >
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-4 py-1.5 rounded-full text-sm font-semibold border transition ${
                category === cat
                  ? "bg-[#1c1c1c] text-white border-[#1c1c1c]"
                  : "bg-white text-gray-700 border-gray-300"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex bg-white border rounded-full p-1 gap-1">
          {[
            { id: "all", label: "All" },
            { id: "veg", label: "Veg" },
            { id: "nonveg", label: "Non-Veg" },
          ].map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() => setDiet(d.id)}
              className={`px-3 py-1 rounded-full text-xs font-semibold ${
                diet === d.id ? "bg-[#1c1c1c] text-white" : "text-gray-600"
              }`}
            >
              {d.label}
            </button>
          ))}
        </div>
      </div>

      <main className="max-w-7xl mx-auto px-4 py-6 space-y-8">
        {loading && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={idx}
                className="bg-white rounded-xl h-72 animate-pulse shadow"
              />
            ))}
          </div>
        )}

        {!loading && error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
            {error}
          </div>
        )}

        {!loading && !error && !hasAnyVisibleItem && (
          <div className="bg-white rounded-xl p-8 text-center shadow space-y-3">
            <p className="font-semibold text-gray-700">
              No menu items match the selected filter.
            </p>
            <button
              type="button"
              onClick={() => {
                setCategory("All");
                setDiet("all");
              }}
              className="bg-[#1c1c1c] text-white text-xs font-semibold px-4 py-2 rounded-lg"
            >
              Reset Filters
            </button>
          </div>
        )}

        {!loading &&
          !error &&
          sections.map((sec) => {
            const catItems = items.filter((i) => i.category === sec);
            if (catItems.length === 0) return null;

            return (
              <section key={sec}>
                <h2 className="text-xl font-extrabold mb-3 border-l-4 border-[#e31837] pl-3">
                  {sec}
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                  {catItems.map((item) => {
                    const sizes = Array.isArray(item.sizes) ? item.sizes : [];
                    const activeIdx = selectedSizes[item._id] || 0;
                    const activeSize = sizes[activeIdx] || sizes[0];
                    const isAvailable = item.isAvailable !== false;

                    return (
                      <div
                        key={item._id}
                        className="bg-white rounded-xl overflow-hidden shadow hover:-translate-y-1 transition flex flex-col"
                      >
                        <div className="relative h-44">
                          <img
                            src={item.imageUrl || FALLBACK_IMG}
                            alt={item.name}
                            onError={(e) => {
                              if (e.currentTarget.src !== FALLBACK_IMG) {
                                e.currentTarget.src = FALLBACK_IMG;
                              }
                            }}
                            className="w-full h-full object-cover"
                          />
                          <span
                            className={`absolute top-2.5 left-2.5 w-5 h-5 bg-white border-2 grid place-items-center rounded-sm ${
                              item.isVeg ? "border-green-600" : "border-red-600"
                            }`}
                          >
                            <span
                              className={`w-2.5 h-2.5 rounded-full ${
                                item.isVeg ? "bg-green-600" : "bg-red-600"
                              }`}
                            />
                          </span>
                          {!isAvailable && (
                            <div className="absolute inset-0 bg-black/60 text-white font-bold grid place-items-center text-sm">
                              OUT OF STOCK
                            </div>
                          )}
                        </div>

                        <div className="p-4 flex flex-col flex-1 gap-2">
                          <h3 className="font-bold text-base">{item.name}</h3>
                          <p className="text-xs text-gray-500 flex-1">
                            {item.description}
                          </p>
                          <select
                            value={activeIdx}
                            onChange={(e) => {
                              const nextIdx = Number(e.target.value);
                              setSelectedSizes((prev) => ({
                                ...prev,
                                [item._id]: nextIdx,
                              }));
                            }}
                            className="w-full border rounded-md px-2 py-1.5 text-xs font-medium"
                          >
                            {sizes.map((s, i) => (
                              <option key={s._id || `${s.label}-${i}`} value={i}>
                                {s.label} - ₹{s.price}
                              </option>
                            ))}
                          </select>
                          <div className="flex justify-between items-center pt-2">
                            <span className="font-bold text-lg">
                              ₹{activeSize?.price ?? 0}
                            </span>
                            <button
                              type="button"
                              disabled={!isAvailable || !activeSize}
                              onClick={() => addToCart(item, activeSize)}
                              className="bg-[#e31837] hover:bg-[#b9122b] disabled:bg-gray-300 text-white text-xs font-bold px-4 py-2 rounded-lg"
                            >
                              Add +
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
      </main>
    </div>
  );
}