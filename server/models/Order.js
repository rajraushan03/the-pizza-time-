const mongoose = require("mongoose");

const orderSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    items: [
      {
        menuItem: { type: mongoose.Schema.Types.ObjectId, ref: "MenuItem" },
        name: { type: String, required: true },
        size: { type: String, required: true },
        price: { type: Number, required: true },
        qty: { type: Number, required: true, min: 1 },
      },
    ],
    orderMode: { type: String, enum: ["Delivery", "Takeaway"], default: "Delivery" },
    location: {
      area: { type: String, default: "Basopatti Main Market" },
      address: { type: String, default: "" },
      landmark: { type: String, default: "" },
      lat: { type: Number, default: null },
      lng: { type: Number, default: null },
      mapUrl: { type: String, default: "" },
    },
    couponCode: { type: String, default: null },
    discountAmount: { type: Number, default: 0 },
    subtotal: { type: Number, required: true },
    gst: { type: Number, required: true },
    deliveryFee: { type: Number, default: 0 },
    totalAmount: { type: Number, required: true },
    paymentMethod: { type: String, enum: ["RAZORPAY", "COD"], required: true },
    paymentStatus: { type: String, enum: ["PENDING", "PAID", "FAILED"], default: "PENDING" },
    razorpayOrderId: String,
    razorpayPaymentId: String,
    orderStatus: {
      type: String,
      enum: ["Confirmed", "Preparing", "Out for Delivery", "Delivered", "Cancelled"],
      default: "Confirmed",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Order", orderSchema);