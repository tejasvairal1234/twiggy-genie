import { create } from 'zustand';
import { apiRequest } from '../lib/api.js';

const emptyCart = {
  id: null,
  restaurantId: null,
  restaurant: null,
  version: 1,
  items: [],
  subtotal: 0,
  taxes: 0,
  deliveryFee: 0,
  totalAmount: 0,
  requiresHighValueConfirmation: false,
};

export const useCartStore = create((set) => ({
  cart: emptyCart,
  isOpen: false,
  isSyncing: false,
  preview: null,

  openCart: () => set({ isOpen: true }),
  closeCart: () => set({ isOpen: false }),
  toggleCart: () => set((s) => ({ isOpen: !s.isOpen })),
  setPreview: (preview) => set({ preview }),
  resetCartState: () => set({ cart: emptyCart, preview: null, isOpen: false }),

  fetchCart: async () => {
    set({ isSyncing: true });
    try {
      const { cart } = await apiRequest('/cart');
      set({ cart, isSyncing: false });
      return cart;
    } catch {
      set({ isSyncing: false });
      return null;
    }
  },

  addItem: async (dishId, quantity = 1, replaceRestaurant = false) => {
    set({ isSyncing: true });
    try {
      const { cart } = await apiRequest('/cart/items', {
        method: 'POST',
        body: { dishId, quantity, replaceRestaurant },
      });
      set({ cart, preview: null, isSyncing: false });
      return cart;
    } catch (err) {
      set({ isSyncing: false });
      throw err;
    }
  },

  updateQuantity: async (itemId, quantity) => {
    set({ isSyncing: true });
    try {
      const { cart } = await apiRequest(`/cart/items/${itemId}`, {
        method: 'PATCH',
        body: { quantity },
      });
      set({ cart, preview: null, isSyncing: false });
      return cart;
    } catch (err) {
      set({ isSyncing: false });
      throw err;
    }
  },

  removeItem: async (itemId) => {
    set({ isSyncing: true });
    try {
      const { cart } = await apiRequest(`/cart/items/${itemId}`, {
        method: 'DELETE',
      });
      set({ cart, preview: null, isSyncing: false });
      return cart;
    } catch (err) {
      set({ isSyncing: false });
      throw err;
    }
  },

  clearCart: async () => {
    set({ isSyncing: true });
    try {
      const { cart } = await apiRequest('/cart', { method: 'DELETE' });
      set({ cart, preview: null, isSyncing: false });
      return cart;
    } catch (err) {
      set({ isSyncing: false });
      throw err;
    }
  },

  previewOrder: async () => {
    const { preview } = await apiRequest('/orders/preview', {
      method: 'POST',
      body: {},
    });
    set({ preview });
    return preview;
  },

  confirmOrder: async (confirmationId, highValueConfirmed = false) => {
    const { order } = await apiRequest('/orders/confirm', {
      method: 'POST',
      body: { confirmationId, highValueConfirmed },
    });
    set({ cart: emptyCart, preview: null, isOpen: false });
    return order;
  },
}));
