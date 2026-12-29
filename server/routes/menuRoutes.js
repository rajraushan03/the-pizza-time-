const express = require("express");
const mongoose = require("mongoose");
const MenuItem = require("../models/MenuItem");
const { protect, adminOnly } = require("../middleware/authMiddleware");
const { upload, hasRealCloudinaryConfig } = require("../config/cloudinary");

const router = express.Router();

const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

router.get("/", async (req, res, next) => {
  try {
    const { category, diet, veg, availableOnly } = req.query;
    const filter = {};

    if (category && category !== "All") {
      filter.category = String(category).trim();
    }

    if (diet === "veg" || veg === "true") {
      filter.isVeg = true;
    } else if (diet === "nonveg" || veg === "false") {
      filter.isVeg = false;
    }

    if (availableOnly === "true") {
      filter.isAvailable = true;
    }

    const items = await MenuItem.find(filter).sort({ createdAt: -1 });
    return res.json(items);
  } catch (err) {
    return next(err);
  }
});

router.post("/", protect, adminOnly, upload.single("image"), async (req, res, next) => {
  try {
    const { name, description, category, isVeg, sizes, imageUrl } = req.body;
    let resolvedImage = imageUrl?.trim();

    if (req.file) {
      resolvedImage = hasRealCloudinaryConfig()
        ? req.file.path
        : `${req.protocol}://${req.get("host")}/uploads/menu/${req.file.filename}`;
    }

    if (!name?.trim() || !description?.trim() || !category?.trim()) {
      return res.status(400).json({ message: "Name, description, and category are required" });
    }

    if (!resolvedImage) {
      return res.status(400).json({ message: "Product image is required" });
    }

    let parsedSizes = sizes;
    if (typeof sizes === "string") {
      try {
        parsedSizes = JSON.parse(sizes);
      } catch {
        return res.status(400).json({ message: "Invalid sizes JSON format" });
      }
    }

    if (!Array.isArray(parsedSizes) || parsedSizes.length === 0) {
      return res.status(400).json({ message: "At least one size/price is required" });
    }

    const normalizedSizes = parsedSizes.map((s) => ({
      label: String(s?.label || "").trim(),
      price: Number(s?.price),
    }));

    if (normalizedSizes.some((s) => !s.label || Number.isNaN(s.price) || s.price < 0)) {
      return res.status(400).json({ message: "Each size must have a valid label and non-negative price" });
    }

    const item = await MenuItem.create({
      name: name.trim(),
      description: description.trim(),
      category: category.trim(),
      isVeg: isVeg === true || isVeg === "true",
      imageUrl: resolvedImage,
      sizes: normalizedSizes,
    });

    return res.status(201).json(item);
  } catch (err) {
    return next(err);
  }
});

router.patch("/:id/toggle", protect, adminOnly, async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid menu item ID" });
    }

    const item = await MenuItem.findById(req.params.id);
    if (!item) {
      return res.status(404).json({ message: "Item not found" });
    }

    item.isAvailable = !item.isAvailable;
    await item.save();
    return res.json(item);
  } catch (err) {
    return next(err);
  }
});

router.delete("/:id", protect, adminOnly, async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid menu item ID" });
    }

    const deleted = await MenuItem.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: "Item not found" });
    }

    return res.json({ message: "Item deleted successfully" });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;