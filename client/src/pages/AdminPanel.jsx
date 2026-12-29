import { useEffect, useState } from "react";
import api from "../api";

const CATEGORIES = [
  "Deals",
  "Pizzas",
  "Momos",
  "Chowmein",
  "Burgers",
  "Manchurian",
  "Cold Drinks",
  "Water Bottles",
];

const SIZE_PRESETS = {
  Pizzas: [
    { label: "Regular", price: 149 },
    { label: "Medium", price: 249 },
    { label: "Large", price: 399 },
  ],
  Momos: [
    { label: "Small (6 pcs)", price: 99 },
    { label: "Large (12 pcs)", price: 179 },
  ],
  Burgers: [
    { label: "Regular", price: 99 },
    { label: "Large", price: 149 },
  ],
  Chowmein: [
    { label: "Small", price: 89 },
    { label: "Regular", price: 129 },
    { label: "Large", price: 189 },
  ],
  Manchurian: [
    { label: "Small", price: 119 },
    { label: "Large", price: 199 },
  ],
  "Cold Drinks": [
    { label: "Small", price: 40 },
    { label: "Medium", price: 60 },
    { label: "Large", price: 90 },
  ],
  "Water Bottles": [{ label: "1L", price: 20 }],
  Deals: [
    { label: "Regular", price: 199 },
    { label: "Medium", price: 299 },
    { label: "Large", price: 449 },
  ],
};

function getPresetSizes(category) {
  const preset = SIZE_PRESETS[category] || SIZE_PRESETS.Pizzas;
  return preset.map((s) => ({ label: s.label, price: String(s.price) }));
}

export default function AdminPanel() {
  const [tab, setTab] = useState("orders");
  const [orders, setOrders] = useState([]);
  const [items, setItems] = useState([]);

  const [form, setForm] = useState({
    name: "",
    description: "",
    category: "Pizzas",
    isVeg: "true",
  });
  const [sizes, setSizes] = useState(() => getPresetSizes("Pizzas"));
  const [image, setImage] = useState(null);
  const [fileInputKey, setFileInputKey] = useState(0);
  const [saving, setSaving] = useState(false);

  const loadData = async () => {
    const [ordRes, menuRes] = await Promise.all([api.get("/orders"), api.get("/menu")]);
    setOrders(ordRes.data);
    setItems(menuRes.data);
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCategoryChange = (nextCategory) => {
    setForm((prev) => ({ ...prev, category: nextCategory }));
    setSizes(getPresetSizes(nextCategory));
  };

  const handleSizeChange = (idx, field, value) => {
    setSizes((prev) =>
      prev.map((s, i) => (i === idx ? { ...s, [field]: value } : s))
    );
  };

  const addSizeRow = () => {
    setSizes((prev) => [...prev, { label: "", price: "" }]);
  };

  const removeSizeRow = (idx) => {
    setSizes((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== idx) : prev));
  };

  const handleAddItem = async (e) => {
    e.preventDefault();
    if (!image) return alert("Please select a product image");

    const cleanSizes = sizes
      .map((s) => ({
        label: String(s.label || "").trim(),
        price: Number(s.price),
      }))
      .filter((s) => s.label && !Number.isNaN(s.price) && s.price > 0);

    if (cleanSizes.length === 0) {
      return alert("Please add at least one size with a valid price greater than 0");
    }

    setSaving(true);
    try {
      const fd = new FormData();
      fd.append("name", form.name.trim());
      fd.append("description", form.description.trim());
      fd.append("category", form.category);
      fd.append("isVeg", form.isVeg);
      fd.append("image", image);
      fd.append("sizes", JSON.stringify(cleanSizes));

      await api.post("/menu", fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      alert("Item added successfully!");
      setForm((prev) => ({ ...prev, name: "", description: "" }));
      setSizes(getPresetSizes(form.category));
      setImage(null);
      setFileInputKey((k) => k + 1);
      loadData();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to add item");
    } finally {
      setSaving(false);
    }
  };

  const updateOrderStatus = async (id, orderStatus) => {
    await api.patch(`/orders/${id}/status`, { orderStatus });
    loadData();
  };

  const toggleItemStock = async (id) => {
    await api.patch(`/menu/${id}/toggle`);
    loadData();
  };

  const deleteItem = async (id) => {
    if (!window.confirm("Delete this item?")) return;
    await api.delete(`/menu/${id}`);
    loadData();
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="flex flex-wrap justify-between items-center gap-3 mb-6">
        <h2 className="text-2xl font-extrabold">Admin Panel — The Pizza Time</h2>
        <div className="flex gap-2">
          {["orders", "menu", "add"].map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`px-4 py-2 rounded-lg text-sm font-semibold capitalize ${
                tab === t ? "bg-[#e31837] text-white" : "bg-white border"
              }`}
            >
              {t === "add" ? "+ Add New Item" : t}
            </button>
          ))}
        </div>
      </div>

      {tab === "orders" && (
        <div className="space-y-4">
          {orders.map((order) => (
            <div
              key={order._id}
              className="bg-white rounded-xl shadow p-4 flex flex-wrap justify-between gap-4 items-center"
            >
              <div>
                <p className="font-bold text-sm">
                  #{order._id.slice(-6).toUpperCase()} — {order.user?.name} ({order.user?.phone})
                </p>
                <p className="text-xs text-gray-500">
                  {order.orderMode} • {order.location?.area} • ₹{order.totalAmount} ({order.paymentMethod})
                </p>
                {order.location?.mapUrl && (
                  <a
                    href={order.location.mapUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs text-[#e31837] underline"
                  >
                    Open Google Maps Pin
                  </a>
                )}
              </div>
              <select
                value={order.orderStatus}
                onChange={(e) => updateOrderStatus(order._id, e.target.value)}
                className="border rounded-lg px-3 py-2 text-xs font-semibold bg-gray-50"
              >
                {["Confirmed", "Preparing", "Out for Delivery", "Delivered", "Cancelled"].map(
                  (s) => (
                    <option key={s}>{s}</option>
                  )
                )}
              </select>
            </div>
          ))}
        </div>
      )}

      {tab === "menu" && (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map((it) => (
            <div key={it._id} className="bg-white rounded-xl shadow p-3 flex gap-3 items-center">
              <img
                src={it.imageUrl}
                alt={it.name}
                className="w-16 h-16 rounded-lg object-cover"
              />
              <div className="flex-1">
                <p className="font-bold text-sm">{it.name}</p>
                <p className="text-xs text-gray-500">{it.category}</p>
                {Array.isArray(it.sizes) && it.sizes.length > 0 && (
                  <p className="text-[11px] text-gray-600 mt-0.5">
                    {it.sizes.map((s) => `${s.label}: ₹${s.price}`).join(" • ")}
                  </p>
                )}
                <div className="flex gap-2 mt-2">
                  <button
                    type="button"
                    onClick={() => toggleItemStock(it._id)}
                    className={`text-[11px] font-semibold px-2 py-1 rounded ${
                      it.isAvailable
                        ? "bg-green-100 text-green-700"
                        : "bg-gray-200 text-gray-700"
                    }`}
                  >
                    {it.isAvailable ? "In Stock" : "Out of Stock"}
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteItem(it._id)}
                    className="text-[11px] font-semibold px-2 py-1 rounded bg-red-100 text-red-700"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === "add" && (
        <form
          onSubmit={handleAddItem}
          className="bg-white rounded-xl shadow p-6 max-w-xl space-y-4"
        >
          <h3 className="font-bold text-lg">Add Custom Menu Item</h3>
          <input
            required
            placeholder="Item Name (e.g. Kurkure Momos)"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="w-full border rounded-lg px-3 py-2 text-sm"
          />
          <textarea
            required
            rows="2"
            placeholder="Description"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="w-full border rounded-lg px-3 py-2 text-sm"
          />
          <div className="grid grid-cols-2 gap-3">
            <select
              value={form.category}
              onChange={(e) => handleCategoryChange(e.target.value)}
              className="border rounded-lg px-3 py-2 text-sm"
            >
              {CATEGORIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
            <select
              value={form.isVeg}
              onChange={(e) => setForm({ ...form, isVeg: e.target.value })}
              className="border rounded-lg px-3 py-2 text-sm"
            >
              <option value="true">🟢 Veg</option>
              <option value="false">🔴 Non-Veg</option>
            </select>
          </div>

          <div className="space-y-2 border rounded-lg p-3 bg-gray-50">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-gray-700">
                Sizes &amp; Prices (₹)
              </span>
              <button
                type="button"
                onClick={addSizeRow}
                className="text-xs font-bold text-[#e31837] hover:underline"
              >
                + Add Size
              </button>
            </div>

            {sizes.map((s, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                <input
                  required
                  placeholder="Small / Regular / Medium / Large"
                  value={s.label}
                  onChange={(e) => handleSizeChange(idx, "label", e.target.value)}
                  className="col-span-6 border bg-white rounded-lg px-3 py-2 text-sm"
                />
                <input
                  type="number"
                  required
                  min="1"
                  placeholder="Price ₹"
                  value={s.price}
                  onChange={(e) => handleSizeChange(idx, "price", e.target.value)}
                  className="col-span-4 border bg-white rounded-lg px-3 py-2 text-sm"
                />
                <button
                  type="button"
                  onClick={() => removeSizeRow(idx)}
                  disabled={sizes.length === 1}
                  className="col-span-2 border bg-white rounded-lg py-2 text-xs font-semibold text-gray-600 hover:bg-gray-100 disabled:opacity-40"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>

          <input
            key={fileInputKey}
            type="file"
            accept="image/*"
            required
            onChange={(e) => setImage(e.target.files?.[0] || null)}
            className="w-full text-sm"
          />
          <button
            disabled={saving}
            type="submit"
            className="w-full bg-[#e31837] hover:bg-[#b9122b] text-white font-bold py-2.5 rounded-lg disabled:opacity-60"
          >
            {saving ? "Uploading..." : "Add Item to Menu"}
          </button>
        </form>
      )}
    </div>
  );
}