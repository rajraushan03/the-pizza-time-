import { createContext, useContext, useEffect, useState } from "react";

const CartContext = createContext(null);

const DEFAULT_AREA = "Basopatti Main Market";

export const CartProvider = ({ children }) => {
  const [cart, setCart] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("tpt_cart") || "[]");
    } catch {
      return [];
    }
  });
  const [orderMode, setOrderMode] = useState("Delivery");
  const [area, setArea] = useState(DEFAULT_AREA);
  const [pincode, setPincode] = useState(() => localStorage.getItem("tpt_pincode") || "");
  const [coupon, setCoupon] = useState(null);
  const [isCartOpen, setIsCartOpen] = useState(false);

  useEffect(() => {
    localStorage.setItem("tpt_cart", JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    localStorage.setItem("tpt_pincode", pincode);
  }, [pincode]);

  const addToCart = (item, sizeObj) => {
    const key = `${item._id}-${sizeObj.label}`;
    setCart((prev) => {
      const exists = prev.find((c) => c.key === key);
      if (exists) {
        return prev.map((c) => (c.key === key ? { ...c, qty: c.qty + 1 } : c));
      }
      return [
        ...prev,
        {
          key,
          menuItem: item._id,
          name: item.name,
          size: sizeObj.label,
          price: sizeObj.price,
          qty: 1,
        },
      ];
    });
  };

  const updateQty = (key, delta) => {
    setCart((prev) =>
      prev
        .map((c) => (c.key === key ? { ...c, qty: c.qty + delta } : c))
        .filter((c) => c.qty > 0)
    );
  };

  const clearCart = () => {
    setCart([]);
    setCoupon(null);
    setPincode("");
    setArea(DEFAULT_AREA);
    localStorage.removeItem("tpt_cart");
    localStorage.removeItem("tpt_pincode");
  };

  const subtotal = cart.reduce((sum, i) => sum + i.price * i.qty, 0);
  const discountAmount = coupon ? Math.min(coupon.discount, subtotal) : 0;
  const taxable = Math.max(subtotal - discountAmount, 0);
  const gst = Math.round(taxable * 0.05);
  const deliveryFee =
    orderMode === "Delivery" && cart.length > 0 ? (taxable >= 400 ? 0 : 30) : 0;
  const totalAmount = taxable + gst + deliveryFee;

  return (
    <CartContext.Provider
      value={{
        cart,
        orderMode,
        setOrderMode,
        area,
        setArea,
        pincode,
        setPincode,
        coupon,
        setCoupon,
        isCartOpen,
        setIsCartOpen,
        addToCart,
        updateQty,
        clearCart,
        subtotal,
        discountAmount,
        gst,
        deliveryFee,
        totalAmount,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => useContext(CartContext);