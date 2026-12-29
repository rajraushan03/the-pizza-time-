import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { X, Plus, Minus, Tag, MapPin } from "lucide-react";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";
import api from "../api";

export default function CartDrawer() {
  const {
    cart,
    orderMode,
    area,
    coupon,
    setCoupon,
    isCartOpen,
    setIsCartOpen,
    updateQty,
    clearCart,
    subtotal,
    discountAmount,
    gst,
    deliveryFee,
    totalAmount,
  } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [codeInput, setCodeInput] = useState("");
  const [couponMsg, setCouponMsg] = useState("");
  const [address, setAddress] = useState("");
  const [landmark, setLandmark] = useState("");
  const [gpsInfo, setGpsInfo] = useState({ lat: null, lng: null, mapUrl: "", status: "" });
  const [gpsLoading, setGpsLoading] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState("COD");
  const [loading, setLoading] = useState(false);

  if (!isCartOpen) return null;

  const handleApplyCoupon = async () => {
    setCouponMsg("");
    try {
      const { data } = await api.post("/coupons/apply", { code: codeInput, subtotal });
      setCoupon({ code: data.code, discount: data.discount });
      setCouponMsg(`Applied! ₹${data.discount} saved.`);
    } catch (err) {
      setCoupon(null);
      setCouponMsg(err.response?.data?.message || "Invalid coupon");
    }
  };

  const handleDetectLocation = () => {
    if (!navigator.geolocation) {
      setGpsInfo((prev) => ({ ...prev, status: "GPS not supported on this browser." }));
      return;
    }
    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        const mapUrl = `https://www.google.com/maps?q=${lat},${lng}`;
        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`
          );
          const geo = await res.json();
          if (geo?.display_name) setAddress(geo.display_name);
        } catch {
          // Keep manual address or map pin
        }
        setGpsInfo({ lat, lng, mapUrl, status: `Location locked (${lat}, ${lng})` });
        setGpsLoading(false);
      },
      () => {
        setGpsInfo((prev) => ({
          ...prev,
          status: "Permission denied. Enter address manually.",
        }));
        setGpsLoading(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handlePlaceOrder = async () => {
    if (!user) {
      setIsCartOpen(false);
      navigate("/login");
      return;
    }
    if (orderMode === "Delivery" && !address.trim()) {
      alert("Please enter your delivery address.");
      return;
    }

    const orderData = {
      items: cart.map(({ menuItem, name, size, price, qty }) => ({
        menuItem,
        name,
        size,
        price,
        qty,
      })),
      orderMode,
      location: {
        area,
        address,
        landmark,
        lat: gpsInfo.lat,
        lng: gpsInfo.lng,
        mapUrl: gpsInfo.mapUrl,
      },
      couponCode: coupon?.code || null,
    };

    setLoading(true);
    try {
      if (paymentMethod === "COD") {
        await api.post("/orders/cod", orderData);
        clearCart();
        setIsCartOpen(false);
        navigate("/my-orders");
      } else {
        const { data: rpOrder } = await api.post("/orders/create-razorpay", orderData);
        const options = {
          key: import.meta.env.VITE_RAZORPAY_KEY_ID || "rzp_test_xxxxxxxx",
          amount: rpOrder.amount,
          currency: "INR",
          name: "The Pizza Time",
          description: "Fresh Order - Basopatti",
          order_id: rpOrder.id,
          prefill: { name: user.name, contact: user.phone },
          theme: { color: "#e31837" },
          handler: async (response) => {
            await api.post("/orders/verify-and-save", {
              orderData,
              ...response,
            });
            clearCart();
            setIsCartOpen(false);
            navigate("/my-orders");
          },
        };
        const rzp = new window.Razorpay(options);
        rzp.open();
      }
    } catch (err) {
      alert(err.response?.data?.message || "Order failed!");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-black/50" onClick={() => setIsCartOpen(false)} />
      <aside className="relative w-full max-w-md bg-white h-full flex flex-col shadow-2xl">
        <div className="p-4 border-b flex items-center justify-between">
          <h3 className="font-bold text-lg">Your Basket ({orderMode})</h3>
          <button type="button" onClick={() => setIsCartOpen(false)}>
            <X size={22} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {cart.length === 0 ? (
            <p className="text-center text-gray-500 mt-20 text-sm">
              Your cart is empty. Add some delicious food!
            </p>
          ) : (
            <>
              {cart.map((item) => (
                <div
                  key={item.key}
                  className="flex justify-between items-center border-b pb-3"
                >
                  <div>
                    <p className="font-semibold text-sm">{item.name}</p>
                    <p className="text-xs text-gray-500">
                      {item.size} • ₹{item.price}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 border rounded-lg px-2 py-1">
                    <button type="button" onClick={() => updateQty(item.key, -1)}>
                      <Minus size={14} className="text-[#e31837]" />
                    </button>
                    <span className="text-sm font-semibold">{item.qty}</span>
                    <button type="button" onClick={() => updateQty(item.key, 1)}>
                      <Plus size={14} className="text-[#e31837]" />
                    </button>
                  </div>
                </div>
              ))}

              <div className="pt-2">
                <div className="flex gap-2">
                  <input
                    value={codeInput}
                    onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                    placeholder="Coupon (BASOPATTI50 / FIRST20)"
                    className="flex-1 border rounded-lg px-3 py-2 text-xs uppercase outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleApplyCoupon}
                    className="bg-[#1c1c1c] text-white px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-1"
                  >
                    <Tag size={13} /> Apply
                  </button>
                </div>
                {couponMsg && (
                  <p className="text-xs mt-1 text-[#e31837] font-medium">{couponMsg}</p>
                )}
              </div>

              {orderMode === "Delivery" && (
                <div className="space-y-2 pt-2">
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-semibold">Delivery Address</span>
                    <button
                      type="button"
                      disabled={gpsLoading}
                      onClick={handleDetectLocation}
                      className="flex items-center gap-1 text-[11px] font-semibold text-[#e31837] border border-[#e31837] px-2 py-1 rounded"
                    >
                      <MapPin size={12} />
                      {gpsLoading ? "Locating..." : "Use Current Location"}
                    </button>
                  </div>
                  {gpsInfo.status && (
                    <p className="text-[11px] text-green-700">{gpsInfo.status}</p>
                  )}
                  <textarea
                    rows="2"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Full delivery address in Basopatti..."
                    className="w-full border rounded-lg p-2.5 text-xs outline-none"
                  />
                  <input
                    value={landmark}
                    onChange={(e) => setLandmark(e.target.value)}
                    placeholder="Nearby landmark (optional)"
                    className="w-full border rounded-lg px-3 py-2 text-xs outline-none"
                  />
                </div>
              )}

              <div className="pt-2">
                <p className="text-xs font-semibold mb-1.5">Payment Method</p>
                <div className="grid grid-cols-2 gap-2">
                  {["COD", "RAZORPAY"].map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setPaymentMethod(m)}
                      className={`py-2 rounded-lg text-xs font-semibold border ${
                        paymentMethod === m
                          ? "border-[#e31837] bg-red-50 text-[#e31837]"
                          : "border-gray-300"
                      }`}
                    >
                      {m === "COD" ? "Cash on Delivery" : "Pay Online (Razorpay)"}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>

        {cart.length > 0 && (
          <div className="p-4 border-t bg-gray-50 space-y-1.5 text-sm">
            <div className="flex justify-between text-gray-600">
              <span>Subtotal</span>
              <span>₹{subtotal}</span>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between text-green-600 font-medium">
                <span>Discount ({coupon?.code})</span>
                <span>−₹{discountAmount}</span>
              </div>
            )}
            <div className="flex justify-between text-gray-600">
              <span>GST (5%)</span>
              <span>₹{gst}</span>
            </div>
            {orderMode === "Delivery" && (
              <div className="flex justify-between text-gray-600">
                <span>Delivery Fee</span>
                <span>{deliveryFee === 0 ? "FREE" : `₹${deliveryFee}`}</span>
              </div>
            )}
            <div className="flex justify-between font-bold text-base border-t border-dashed pt-2">
              <span>Total Payable</span>
              <span>₹{totalAmount}</span>
            </div>
            <button
              type="button"
              disabled={loading}
              onClick={handlePlaceOrder}
              className="w-full mt-3 bg-[#e31837] hover:bg-[#b9122b] text-white font-bold py-3 rounded-lg transition disabled:opacity-60"
            >
              {loading
                ? "Processing..."
                : user
                ? `Place Order • ₹${totalAmount}`
                : "Login to Order"}
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}