const CART_KEY = "sowmya_cart";
const CUSTOMER_KEY = "sowmya_customer";

const defaultCustomer = {
  name: "",
  phone: "",
  whatsapp: "",
  address: ""
};

export const getStoredCart = () => {
  try {
    return JSON.parse(localStorage.getItem(CART_KEY) || "[]");
  } catch {
    return [];
  }
};

export const setStoredCart = (cart) => {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
};

export const addItemToStoredCart = (product) => {
  const cart = getStoredCart();
  const productId = product._id || product.id;
  const selectedSize = product.selectedSize || "";
  const existing = cart.find((item) => item.productId === productId && item.selectedSize === selectedSize);
  const updated = existing
    ? cart.map((item) =>
        item.productId === productId && item.selectedSize === selectedSize
          ? { ...item, quantity: item.quantity + 1 }
          : item
      )
    : [...cart, { productId, name: product.name, price: product.price, selectedSize, quantity: 1 }];
  setStoredCart(updated);
  return updated;
};

export const getStoredCustomer = () => {
  try {
    return { ...defaultCustomer, ...JSON.parse(localStorage.getItem(CUSTOMER_KEY) || "{}") };
  } catch {
    return defaultCustomer;
  }
};

export const setStoredCustomer = (customer) => {
  localStorage.setItem(CUSTOMER_KEY, JSON.stringify(customer));
};

export const hasCustomerProfile = (customer) =>
  Boolean(
    customer?.name?.trim() &&
      customer?.phone?.trim() &&
      customer?.whatsapp?.trim() &&
      customer?.address?.trim()
  );
