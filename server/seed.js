require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("./models/User");
const MenuItem = require("./models/MenuItem");
const Coupon = require("./models/Coupon");

const seed = async () => {
  await mongoose.connect(process.env.MONGO_URI);
  await MenuItem.deleteMany();
  await Coupon.deleteMany();

  if (!(await User.findOne({ phone: "9876543210" }))) {
    await User.create({
      name: "The Pizza Time Admin",
      phone: "9876543210",
      password: await bcrypt.hash("admin123", 10),
      role: "admin",
    });
  }

  await MenuItem.insertMany([
    {
      name: "Basopatti Family Combo",
      description: "2 Medium Veg Pizzas + 1 Momos + 1 Cold Drink.",
      category: "Deals",
      isVeg: true,
      imageUrl: "https://images.unsplash.com/photo-1541745537411-b8046dc6d66c?auto=format&fit=crop&w=600&q=80",
      sizes: [{ label: "Combo", price: 599 }],
    },
    {
      name: "Margherita Classic",
      description: "Classic tomato sauce loaded with 100% mozzarella cheese.",
      category: "Pizzas",
      isVeg: true,
      imageUrl: "https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=600&q=80",
      sizes: [
        { label: "Personal", price: 129 },
        { label: "Medium", price: 239 },
        { label: "Large", price: 399 },
      ],
    },
    {
      name: "Steamed Veg Momos",
      description: "Soft steamed dumplings served with spicy red chutney.",
      category: "Momos",
      isVeg: true,
      imageUrl: "https://images.unsplash.com/photo-1534422298391-e4f8c172dddb?auto=format&fit=crop&w=600&q=80",
      sizes: [
        { label: "6 pcs", price: 79 },
        { label: "10 pcs", price: 129 },
      ],
    },
    {
      name: "Fried Chicken Momos",
      description: "Crispy golden fried chicken momos with garlic dip.",
      category: "Momos",
      isVeg: false,
      imageUrl: "https://images.unsplash.com/photo-1625220194771-7ebdea0b70b9?auto=format&fit=crop&w=600&q=80",
      sizes: [
        { label: "6 pcs", price: 109 },
        { label: "10 pcs", price: 169 },
      ],
    },
    {
      name: "Veg Hakka Chowmein",
      description: "Wok-tossed noodles with cabbage, capsicum, carrot & soy sauce.",
      category: "Chowmein",
      isVeg: true,
      imageUrl: "https://images.unsplash.com/photo-1585032226651-759b368d7246?auto=format&fit=crop&w=600&q=80",
      sizes: [
        { label: "Half", price: 89 },
        { label: "Full", price: 149 },
      ],
    },
    {
      name: "Crispy Aloo Tikki Burger",
      description: "Golden potato patty, onion, lettuce & creamy mayo in toasted bun.",
      category: "Burgers",
      isVeg: true,
      imageUrl: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=600&q=80",
      sizes: [
        { label: "Regular", price: 79 },
        { label: "Cheese", price: 99 },
      ],
    },
    {
      name: "Veg Manchurian Dry",
      description: "Crispy veggie balls tossed in spicy Indo-Chinese garlic sauce.",
      category: "Manchurian",
      isVeg: true,
      imageUrl: "https://images.unsplash.com/photo-1606491956689-2ea866880c84?auto=format&fit=crop&w=600&q=80",
      sizes: [
        { label: "Half", price: 119 },
        { label: "Full", price: 199 },
      ],
    },
    {
      name: "Chilled Cold Drink",
      description: "Ice-cold aerated soft drink served chilled.",
      category: "Cold Drinks",
      isVeg: true,
      imageUrl: "https://images.unsplash.com/photo-1622483767028-3f66f32aef97?auto=format&fit=crop&w=600&q=80",
      sizes: [
        { label: "250ml", price: 25 },
        { label: "500ml", price: 40 },
        { label: "1.25L", price: 85 },
      ],
    },
    {
      name: "Packaged Water Bottle",
      description: "Sealed mineral drinking water bottle.",
      category: "Water Bottles",
      isVeg: true,
      imageUrl: "https://images.unsplash.com/photo-1548839140-29a749e1cf4d?auto=format&fit=crop&w=600&q=80",
      sizes: [
        { label: "1L", price: 20 },
        { label: "2L", price: 35 },
      ],
    },
  ]);

  const nextYear = new Date();
  nextYear.setFullYear(nextYear.getFullYear() + 1);
  await Coupon.insertMany([
    {
      code: "BASOPATTI50",
      discountType: "FLAT",
      discountValue: 50,
      minOrderAmount: 299,
      maxDiscount: 50,
      expiryDate: nextYear,
    },
    {
      code: "FIRST20",
      discountType: "PERCENT",
      discountValue: 20,
      minOrderAmount: 199,
      maxDiscount: 150,
      expiryDate: nextYear,
    },
  ]);

  console.log("Seed complete! Admin: 9876543210 / admin123");
  process.exit(0);
};

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});SVGFEDropShadowElement.js
