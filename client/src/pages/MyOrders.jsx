import { useEffect, useState } from "react";
import api from "../api";

const STEPS = ["Confirmed", "Preparing", "Out for Delivery", "Delivered"];

export default function MyOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let isMounted = true;
    let activeController = null;

    const loadOrders = async () => {
      activeController?.abort();
      const controller = new AbortController();
      activeController = controller;

      try {
        const { data } = await api.get("/orders/my-orders", {
          signal: controller.signal,
        });
        if (!isMounted) return;
        setOrders(Array.isArray(data) ? data : []);
        setError("");
      } catch (err) {
        if (controller.signal.aborted || !isMounted) return;
        const status = err?.response?.status;
        if (status === 401) {
          setError("Session expired. Please log in again to view orders.");
        } else {
          setError(
            err?.response?.data?.message ||
              err?.message ||
              "Network Error: Unable to reach server."
          );
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    loadOrders();
    const timer = setInterval(loadOrders, 15000);

    return () => {
      isMounted = false;
      activeController?.abort();
      clearInterval(timer);
    };
  }, []);

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <h2 className="text-2xl font-extrabold mb-6">My Orders & Live Status</h2>

      {loading && orders.length === 0 ? (
        <p className="text-gray-500">Loading orders...</p>
      ) : error ? (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
          {error}
        </div>
      ) : orders.length === 0 ? (
        <p className="text-gray-500">No orders yet.</p>
      ) : (
        <div className="space-y-5">
          {orders.map((order, orderIdx) => {
            const isCancelled = order?.orderStatus === "Cancelled";
            const currentStep = STEPS.indexOf(order?.orderStatus);
            const shortId = order?._id ? order._id.slice(-6).toUpperCase() : "ORDER";
            const formattedDate = order?.createdAt
              ? new Date(order.createdAt).toLocaleString()
              : "Date unavailable";

            return (
              <div
                key={order?._id || orderIdx}
                className="bg-white rounded-xl shadow p-5 space-y-4"
              >
                <div className="flex flex-wrap justify-between gap-2 border-b pb-3">
                  <div>
                    <p className="font-bold text-sm">Order #{shortId}</p>
                    <p className="text-xs text-gray-500">
                      {formattedDate} • {order?.orderMode || "Delivery"}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-extrabold text-[#e31837]">
                      ₹{order?.totalAmount ?? 0}
                    </p>
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-gray-100">
                      {order?.paymentMethod || "COD"} • {order?.paymentStatus || "PENDING"}
                    </span>
                  </div>
                </div>

                {isCancelled ? (
                  <div className="bg-red-50 border border-red-200 text-red-700 text-xs font-bold px-3 py-2 rounded-lg text-center">
                    Order Cancelled
                  </div>
                ) : (
                  <div className="grid grid-cols-4 gap-2 text-center">
                    {STEPS.map((step, i) => (
                      <div key={step}>
                        <div
                          className={`h-2 rounded-full mb-1.5 ${
                            i <= currentStep ? "bg-[#e31837]" : "bg-gray-200"
                          }`}
                        />
                        <span
                          className={`text-[11px] font-semibold ${
                            i <= currentStep ? "text-[#e31837]" : "text-gray-400"
                          }`}
                        >
                          {step}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                <div className="text-xs text-gray-600 space-y-1">
                  {(order?.items || []).map((it, idx) => (
                    <p key={idx}>
                      {it?.qty ?? 1}x {it?.name || "Item"} ({it?.size || "Regular"}) — ₹
                      {(Number(it?.price) || 0) * (Number(it?.qty) || 1)}
                    </p>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}