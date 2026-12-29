const mongoose = require("mongoose");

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

const DEFAULT_IMAGE_URL =
  "https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=600&q=80";

const sizeOptionSchema = new mongoose.Schema(
  {
    label: { type: String, required: true, trim: true },
    price: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const menuItemSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    category: { type: String, enum: CATEGORIES, required: true, index: true },
    isVeg: { type: Boolean, default: true, index: true },
    imageUrl: {
      type: String,
      required: true,
      trim: true,
      default: DEFAULT_IMAGE_URL,
    },
    sizes: {
      type: [sizeOptionSchema],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: "At least one size option is required",
      },
    },
    isAvailable: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

menuItemSchema.index({ category: 1, isVeg: 1, isAvailable: 1 });

module.exports = mongoose.model("MenuItem", menuItemSchema);
module.exports.CATEGORIES = CATEGORIES;
module.exports.DEFAULT_IMAGE_URL = DEFAULT_IMAGE_URL;