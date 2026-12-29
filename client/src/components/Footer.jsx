import { useEffect, useMemo, useState } from "react";
import { Instagram, Facebook, Youtube, MessageCircle, Pencil } from "lucide-react";

const DEFAULT_SOCIALS = {
  insta: "https://instagram.com",
  fb: "https://facebook.com",
  yt: "https://youtube.com",
  wa: "919876543210",
};

const ORDER_NOW_LINKS = [
  { label: "Deals", category: "Deals", href: "/#deals" },
  { label: "Pizzas", category: "Pizzas", href: "/?category=Pizzas#menu" },
  { label: "Momos", category: "Momos", href: "/?category=Momos#menu" },
  { label: "Burgers", category: "Burgers", href: "/?category=Burgers#menu" },
  { label: "Chowmein", category: "Chowmein", href: "/?category=Chowmein#menu" },
  { label: "Manchurian", category: "Manchurian", href: "/?category=Manchurian#menu" },
  { label: "Cold Drinks", category: "Cold Drinks", href: "/?category=Cold%20Drinks#menu" },
];

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000";

function getRoleFromStorage() {
  try {
    const rawUser = localStorage.getItem("tpt_user");
    if (rawUser) {
      const parsedUser = JSON.parse(rawUser);
      if (parsedUser?.role) return String(parsedUser.role).toLowerCase();
    }
  } catch {
    // ignore malformed JSON
  }

  try {
    const token = localStorage.getItem("tpt_token");
    if (!token) return null;
    const payloadPart = token.split(".")[1];
    if (!payloadPart) return null;
    const normalized = payloadPart.replace(/-/g, "+").replace(/_/g, "/");
    const decoded = JSON.parse(atob(normalized));
    return decoded?.role ? String(decoded.role).toLowerCase() : null;
  } catch {
    return null;
  }
}

export default function Footer({ user = null, onSelectCategory = null }) {
  const [socials, setSocials] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("tpt_socials") || "null") || DEFAULT_SOCIALS;
    } catch {
      return DEFAULT_SOCIALS;
    }
  });
  const [isOpen, setIsOpen] = useState(false);
  const [isFeedbackOpen, setIsFeedbackOpen] = useState(false);
  const [feedback, setFeedback] = useState({ name: "", phone: "", message: "" });
  const [feedbackSent, setFeedbackSent] = useState(false);
  const [feedbackError, setFeedbackError] = useState("");
  const [feedbackSaving, setFeedbackSaving] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const isAdmin = useMemo(() => {
    const role = user?.role ? String(user.role).toLowerCase() : getRoleFromStorage();
    return role === "admin";
  }, [user]);

  useEffect(() => {
    fetch(`${API_BASE}/api/auth/social`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && (data.insta || data.fb || data.yt || data.wa)) {
          setSocials((prev) => ({ ...prev, ...data }));
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    localStorage.setItem("tpt_socials", JSON.stringify(socials));
  }, [socials]);

  useEffect(() => {
    if (!isAdmin && isOpen) {
      setIsOpen(false);
    }
  }, [isAdmin, isOpen]);

  const handleOrderLinkClick = (e, item) => {
    if (typeof onSelectCategory === "function") {
      onSelectCategory(item.category);
    }
    window.dispatchEvent(
      new CustomEvent("tpt:category-select", { detail: { category: item.category } })
    );

    const hashId = item.href.split("#")[1];
    const targetEl = hashId ? document.getElementById(hashId) : null;
    if (targetEl && window.location.pathname === "/") {
      e.preventDefault();
      const nextUrl = item.href.startsWith("/?")
        ? item.href.slice(1)
        : `#${hashId}`;
      window.history.replaceState(null, "", nextUrl);
      targetEl.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const handleSaveSocials = async (e) => {
    e.preventDefault();
    setErrorMsg("");

    if (!isAdmin) {
      setIsOpen(false);
      return;
    }

    const token = localStorage.getItem("tpt_token");
    if (!token) {
      setErrorMsg("Admin token missing. Please log in again.");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch(`${API_BASE}/api/auth/social`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(socials),
      });

      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.message || "Failed to update social links");
      }

      if (data && typeof data === "object") {
        setSocials((prev) => ({ ...prev, ...data }));
      }
      setIsOpen(false);
    } catch (err) {
      setErrorMsg(err.message || "Error saving social links");
    } finally {
      setSaving(false);
    }
  };

  const handleFeedbackSubmit = async (e) => {
    e.preventDefault();
    setFeedbackError("");

    const trimmedMsg = feedback.message.trim();
    if (!trimmedMsg) return;

    setFeedbackSaving(true);
    try {
      const res = await fetch(`${API_BASE}/api/auth/feedback`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: feedback.name.trim(),
          phone: feedback.phone.trim(),
          message: trimmedMsg,
        }),
      });

      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.message || "Failed to submit feedback");
      }

      setFeedbackSent(true);
      setTimeout(() => {
        setFeedback({ name: "", phone: "", message: "" });
        setFeedbackSent(false);
        setIsFeedbackOpen(false);
      }, 1200);
    } catch (err) {
      setFeedbackError(err.message || "Error submitting feedback");
    } finally {
      setFeedbackSaving(false);
    }
  };

  const socialItems = [
    socials.insta && {
      key: "insta",
      label: "Instagram",
      href: socials.insta,
      Icon: Instagram,
    },
    socials.fb && {
      key: "fb",
      label: "Facebook",
      href: socials.fb,
      Icon: Facebook,
    },
    socials.yt && {
      key: "yt",
      label: "YouTube",
      href: socials.yt,
      Icon: Youtube,
    },
    socials.wa && {
      key: "wa",
      label: "WhatsApp",
      href: `https://wa.me/${String(socials.wa).replace(/\D/g, "")}`,
      Icon: MessageCircle,
    },
  ].filter(Boolean);

  return (
    <footer className="bg-black text-gray-300 mt-12 px-6 md:px-12 pt-12 pb-8 text-xs">
      <div className="max-w-6xl mx-auto">
        {/* Top 4-Column Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 pb-6 text-left">
          <div>
            <h4 className="text-white font-bold text-sm mb-3">Order Now</h4>
            <ul className="space-y-1.5 text-gray-400">
              {ORDER_NOW_LINKS.map((item) => (
                <li key={item.label}>
                  <a
                    href={item.href}
                    onClick={(e) => handleOrderLinkClick(e, item)}
                    className="hover:text-white transition"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="text-white font-bold text-sm mb-3">About Us</h4>
            <ul className="space-y-1.5 text-gray-400">
              <li className="text-white font-bold text-sm">The Pizza Time</li>
              <li>Freshly baked, served hot</li>
              <li>Open Daily: 11:00 AM – 10:30 PM</li>
              <li>Contactless Delivery</li>
            </ul>
          </div>

          <div>
            <h4 className="text-white font-bold text-sm mb-3">Our Policies</h4>
            <ul className="space-y-1.5 text-gray-400">
              <li><a href="#terms" className="hover:text-white transition">Terms &amp; Conditions</a></li>
              <li><a href="#privacy" className="hover:text-white transition">Privacy Policy</a></li>
              <li><a href="#faq" className="hover:text-white transition">FAQs &amp; Help</a></li>
            </ul>
          </div>

          <div>
            <h4 className="text-white font-bold text-sm mb-3">Visit The Pizza Time</h4>
            <ul className="space-y-1.5 text-gray-400">
              <li>📍 Basopatti Main Market,</li>
              <li>Madhubani, Bihar</li>
              <li>
                <a
                  href="https://maps.google.com/?q=Basopatti+Madhubani+Bihar"
                  target="_blank"
                  rel="noreferrer"
                  className="text-white underline hover:text-[#e31837] transition"
                >
                  Locate on Google Maps
                </a>
              </li>
              <li className="pt-1 text-gray-300">📞 +91 98765 43210</li>
            </ul>
          </div>
        </div>

        {/* Middle Row: Feedback + Follow Us (Closer & No Divider Lines) */}
        <div className="flex flex-col md:flex-row items-center justify-center gap-6 md:gap-14 py-6">
          <div className="flex flex-col sm:flex-row items-center gap-3">
            <span className="text-white font-semibold text-sm">
              Help us in serving you better
            </span>
            <button
              type="button"
              onClick={() => setIsFeedbackOpen(true)}
              className="bg-white text-black font-semibold px-5 py-2 rounded text-xs hover:bg-gray-200 transition"
            >
              Give Feedback
            </button>
          </div>

          <div className="flex flex-col items-center gap-3">
            <div className="flex items-center justify-center gap-2">
              <span className="text-white font-semibold text-sm">Follow us</span>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => {
                    setErrorMsg("");
                    setIsOpen(true);
                  }}
                  title="Edit Social Media Links"
                  className="inline-flex items-center gap-1 text-[11px] text-gray-300 hover:text-white border border-gray-700 hover:border-gray-500 px-2 py-0.5 rounded-full transition"
                >
                  <Pencil size={11} /> Edit
                </button>
              )}
            </div>

            <div className="flex items-center justify-center gap-5">
              {socialItems.map(({ key, label, href, Icon }) => (
                <a
                  key={key}
                  href={href}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={label}
                  title={label}
                  className="text-white hover:text-[#e31837] transition"
                >
                  <Icon size={20} strokeWidth={1.8} />
                </a>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom Legal & Copyright */}
        <div className="pt-4 text-center text-[11px] text-gray-500 space-y-1">
          <p>
            Order delicious pizzas, momos, burgers, and more in Basopatti. Fresh food prepared with quality ingredients.
          </p>
          <p>© 2026 The Pizza Time. All rights reserved.</p>
        </div>
      </div>

      {/* Feedback Modal */}
      {isFeedbackOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="bg-white text-[#1c1c1c] w-full max-w-md rounded-xl overflow-hidden text-left">
            <div className="bg-[#e31837] text-white px-5 py-3 flex justify-between items-center font-bold">
              <span>Share Your Feedback</span>
              <button type="button" onClick={() => setIsFeedbackOpen(false)}>&times;</button>
            </div>
            <form onSubmit={handleFeedbackSubmit} className="p-5 space-y-3 text-xs">
              {feedbackError && (
                <p className="text-red-600 font-semibold">{feedbackError}</p>
              )}
              {feedbackSent ? (
                <p className="text-green-700 font-semibold text-center py-4">
                  Thank you for your feedback!
                </p>
              ) : (
                <>
                  <div>
                    <label className="font-semibold block mb-1">Your Name</label>
                    <input
                      value={feedback.name}
                      onChange={(e) => setFeedback({ ...feedback, name: e.target.value })}
                      className="w-full border rounded-lg p-2"
                      placeholder="Enter your name"
                    />
                  </div>
                  <div>
                    <label className="font-semibold block mb-1">Phone Number</label>
                    <input
                      value={feedback.phone}
                      onChange={(e) => setFeedback({ ...feedback, phone: e.target.value })}
                      className="w-full border rounded-lg p-2"
                      placeholder="10-digit mobile number"
                    />
                  </div>
                  <div>
                    <label className="font-semibold block mb-1">Message *</label>
                    <textarea
                      required
                      rows={3}
                      value={feedback.message}
                      onChange={(e) => setFeedback({ ...feedback, message: e.target.value })}
                      className="w-full border rounded-lg p-2"
                      placeholder="How was your food and delivery?"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={feedbackSaving}
                    className="w-full bg-[#e31837] text-white font-bold py-2.5 rounded-lg disabled:opacity-60"
                  >
                    {feedbackSaving ? "Submitting..." : "Submit Feedback"}
                  </button>
                </>
              )}
            </form>
          </div>
        </div>
      )}

      {/* Admin-Only Social Links Modal */}
      {isAdmin && isOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white text-[#1c1c1c] w-full max-w-md rounded-xl overflow-hidden text-left">
            <div className="bg-[#e31837] text-white px-5 py-3 flex justify-between items-center font-bold">
              <span>Update Social Media Links</span>
              <button type="button" onClick={() => setIsOpen(false)}>&times;</button>
            </div>
            <form onSubmit={handleSaveSocials} className="p-5 space-y-3 text-xs">
              {errorMsg && <p className="text-red-600 font-semibold">{errorMsg}</p>}
              <div>
                <label className="font-semibold block mb-1">Instagram URL</label>
                <input
                  value={socials.insta}
                  onChange={(e) => setSocials({ ...socials, insta: e.target.value })}
                  className="w-full border rounded-lg p-2"
                />
              </div>
              <div>
                <label className="font-semibold block mb-1">Facebook URL</label>
                <input
                  value={socials.fb}
                  onChange={(e) => setSocials({ ...socials, fb: e.target.value })}
                  className="w-full border rounded-lg p-2"
                />
              </div>
              <div>
                <label className="font-semibold block mb-1">YouTube URL</label>
                <input
                  value={socials.yt}
                  onChange={(e) => setSocials({ ...socials, yt: e.target.value })}
                  className="w-full border rounded-lg p-2"
                />
              </div>
              <div>
                <label className="font-semibold block mb-1">WhatsApp Number</label>
                <input
                  value={socials.wa}
                  onChange={(e) => setSocials({ ...socials, wa: e.target.value })}
                  className="w-full border rounded-lg p-2"
                />
              </div>
              <button
                type="submit"
                disabled={saving}
                className="w-full bg-[#e31837] text-white font-bold py-2.5 rounded-lg disabled:opacity-60"
              >
                {saving ? "Saving..." : "Save Social Links"}
              </button>
            </form>
          </div>
        </div>
      )}
    </footer>
  );
}