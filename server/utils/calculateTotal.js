const MenuItem = require("../models/MenuItem");
const Coupon = require("../models/Coupon");

async function calculateOrderTotals({ items, orderMode, couponCode }) {
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error("Order items are required");
  }

  let subtotal = 0;
  const verifiedItems = [];

  for (const raw of items) {
    const qty = Math.max(1, Math.floor(Number(raw?.qty) || 1));
    const menuItemId =
      typeof raw?.menuItem === "object" ? raw?.menuItem?._id : raw?.menuItem || raw?._id;
    const menuDoc = await MenuItem.findById(menuItemId);
    if (!menuDoc) {
      throw new Error(`Menu item not found: ${raw?.name || menuItemId}`);
    }
    if (!menuDoc.isAvailable) {
      throw new Error(`${menuDoc.name} is currently out of stock`);
    }

    const sizeEntry = menuDoc.sizes.find((s) => s.label === raw?.size);
    if (!sizeEntry) {
      throw new Error(`Invalid size "${raw?.size}" for ${menuDoc.name}`);
    }

    const unitPrice = Number(sizeEntry.price);
    if (!Number.isFinite(unitPrice) || unitPrice < 0) {
      throw new Error(`Invalid price for ${menuDoc.name}`);
    }
    subtotal += unitPrice * qty;

    verifiedItems.push({
      menuItem: menuDoc._id,
      name: menuDoc.name,
      size: sizeEntry.label,
      price: unitPrice,
      qty,
    });
  }

  let discountAmount = 0;
  let appliedCode = null;

  if (couponCode) {
    const normalized = String(couponCode).trim().toUpperCase();
    const coupon = await Coupon.findOne({ code: normalized, isActive: true });
    if (!coupon) {
      throw new Error("Invalid coupon code");
    }
    if (coupon.expiryDate && new Date(coupon.expiryDate) < new Date()) {
      throw new Error("Coupon expired");
    }
    const minOrder = Number(coupon.minOrderAmount) || 0;
    if (subtotal < minOrder) {
      throw new Error(`Minimum order ₹${minOrder} required for ${coupon.code}`);
    }

    const discountValue = Number(coupon.discountValue) || 0;
    const rawDiscount =
      coupon.discountType === "PERCENT"
        ? Math.round((subtotal * discountValue) / 100)
        : discountValue;

    const cap =
      typeof coupon.maxDiscount === "number" && Number.isFinite(coupon.maxDiscount)
        ? coupon.maxDiscount
        : rawDiscount;

    discountAmount = Math.max(0, Math.min(rawDiscount, cap, subtotal));
    appliedCode = coupon.code;
  }

  const taxable = Math.max(subtotal - discountAmount, 0);
  const gst = Math.round(taxable * 0.05);
  const deliveryFee = orderMode === "Delivery" ? (taxable >= 400 ? 0 : 30) : 0;
  const totalAmount = taxable + gst + deliveryFee;

  return {
    verifiedItems,
    subtotal,
    couponCode: appliedCode,
    discountAmount,
    gst,
    deliveryFee,
    totalAmount,
  };
}

module.exports = { calculateOrderTotals };