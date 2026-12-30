import { useCallback, useEffect, useRef, useState } from "react";
import api from "../api";

const STEPS = ["Confirmed", "Preparing", "Out for Delivery", "Delivered"];

export default function MyOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [authExpired, setAuthExpired] = useState(false);

  const isMountedRef = useRef(true);
  const controllerRef = useRef(null);

  const loadOrders = useCallback(async ({ isBackground = false } = {}) => {
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;

    if (!isBackground && isMountedRef.current) {
      setLoading(true);
    }

    try {
      const { data } = await api.get("/orders/my-orders", {
        signal: controller.signal,
      });
      if (!isMountedRef.current) return;
      setOrders(Array.isArray(data) ? data : []);
      setError("");
      setAuthExpired(false);
    } catch (err) {
      if (controller.signal.aborted || !isMountedRef.current) return;
      const status = err?.response?.status;
      if (status === 401) {
        setAuthExpired(true);
        setError("Session expired. Please log in again to view orders.");
      } else {
        setError(
          err?.response?.data?.message ||
            err?.message ||
            "Network Error: Unable to reach server."
        );
      }
    } finally {
      if (isMountedRef.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    loadOrders();

    const timer = setInterval(() => {
      if (!authExpired) {
        loadOrders({ isBackground: true });
      }
    }, 15000);

    return () => {
      isMountedRef.current = false;
      controllerRef.current?.abort();
      clearInterval(timer);
    };
  }, [authExpired, loadOrders]);

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-extrabold">My Orders & Live Status</h2>
        <button
          type="button"
          onClick={() => loadOrders()}
          className="text-xs font-semibold px-3 py-1.5 rounded-lg border border-gray-300 hover:bg-gray-50"
        >
          Refresh
        </button>
      </div>

      {loading && orders.length === 0 ? (
        <p className="text-gray-500">Loading orders...</p>
      ) : error ? (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm flex items-center justify-between gap-3">
          <span>{error}</span>
          {!authExpired && (
            <button
              type="button"
              onClick={() => loadOrders()}
              className="shrink-0 bg-red-700 text-white text-xs font-semibold px-3 py-1.5 rounded"
            >
              Retry
            </button>
          )}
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
                    <p key={it?._id || `${it?.name || "item"}-${it?.size || "reg"}-${idx}`}>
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