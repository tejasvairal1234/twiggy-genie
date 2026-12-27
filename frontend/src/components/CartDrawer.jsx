import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Minus,
  Plus,
  ShoppingBag,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCartStore } from '../store/useCartStore.js';
import { useToastStore } from '../store/useToastStore.js';

export function CartDrawer() {
  const {
    cart,
    isOpen,
    preview,
    closeCart,
    updateQuantity,
    removeItem,
    clearCart,
    previewOrder,
    confirmOrder,
  } = useCartStore();
  const { addToast } = useToastStore();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [highValueChecked, setHighValueChecked] = useState(false);

  const handleQty = async (item, delta) => {
    try {
      await updateQuantity(item.id, item.quantity + delta);
    } catch (err) {
      addToast({ title: 'Cart update failed', message: err.message, type: 'error' });
    }
  };

  const handleClear = async () => {
    try {
      await clearCart();
      addToast({ title: 'Cart cleared', message: 'Your cart is now empty.', type: 'info' });
    } catch (err) {
      addToast({ title: 'Clear failed', message: err.message, type: 'error' });
    }
  };

  const handlePreview = async () => {
    setBusy(true);
    setHighValueChecked(false);
    try {
      await previewOrder();
      addToast({
        title: 'Order preview ready',
        message: 'Review your itemized bill and confirm when ready.',
        type: 'info',
      });
    } catch (err) {
      addToast({ title: 'Preview failed', message: err.message, type: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const handleConfirm = async () => {
    if (!preview?.confirmationId) return;
    setBusy(true);
    try {
      const order = await confirmOrder(preview.confirmationId, highValueChecked);
      addToast({
        title: 'Order placed!',
        message: `Order from ${order.restaurant?.name || 'restaurant'} is now live.`,
        type: 'success',
      });
      navigate(`/orders/${order.id}`);
    } catch (err) {
      addToast({ title: 'Order failed', message: err.message, type: 'error' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeCart}
            className="fixed inset-0 z-50 bg-[#1C1917]/40 backdrop-blur-sm"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 280 }}
            className="fixed right-0 top-0 z-50 flex h-full w-full max-w-md flex-col border-l border-[#EFE3D3] bg-[#FFFBF5] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#EFE3D3] bg-white px-6 py-4">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="h-5 w-5 text-[#FF6B35]" />
                <div>
                  <h2 className="font-display text-lg font-bold text-[#1C1917]">Live Cart</h2>
                  {cart?.restaurant && (
                    <p className="text-xs font-medium text-[#EA580C]">{cart.restaurant.name}</p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2">
                {cart?.items?.length > 0 && (
                  <button
                    type="button"
                    onClick={handleClear}
                    className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#78716C] hover:bg-rose-50 hover:text-rose-600 transition"
                  >
                    Clear
                  </button>
                )}
                <button
                  type="button"
                  onClick={closeCart}
                  className="rounded-xl border border-[#EFE3D3] p-2 text-[#57534E] hover:text-[#1C1917]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
              {!cart?.items?.length ? (
                <div className="flex h-full flex-col items-center justify-center text-center py-12">
                  <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-3xl bg-white border border-[#F2E4D3] shadow-md">
                    <ShoppingBag className="h-7 w-7 text-[#FF6B35]" />
                  </div>
                  <h3 className="font-display text-base font-bold text-[#1C1917]">
                    Your cart is empty
                  </h3>
                  <p className="mt-1.5 max-w-xs text-xs text-[#57534E]">
                    Ask Twiggy Genie for recommendations or browse restaurants to start building your meal.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      closeCart();
                      navigate('/genie');
                    }}
                    className="mt-5 inline-flex items-center gap-2 rounded-2xl bg-[#FF6B35] px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-[#FF6B35]/25 hover:bg-[#EA580C] transition"
                  >
                    <Sparkles className="h-4 w-4" />
                    Ask Genie AI
                  </button>
                </div>
              ) : (
                <>
                  {cart.items.map((item) => (
                    <div
                      key={item.id}
                      className="neu-card flex items-center justify-between gap-3 rounded-2xl p-3.5"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span
                            className={`h-2.5 w-2.5 rounded-full shrink-0 ${
                              item.isVeg ? 'bg-emerald-500' : 'bg-rose-500'
                            }`}
                          />
                          <p className="truncate text-sm font-semibold text-[#1C1917]">{item.name}</p>
                        </div>
                        <p className="mt-1 text-xs text-[#57534E]">
                          ₹{item.price} × {item.quantity} ={' '}
                          <span className="font-bold text-[#1C1917]">₹{item.subtotal}</span>
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleQty(item, -1)}
                          className="rounded-lg border border-[#EFE3D3] bg-white p-1.5 text-[#57534E] hover:text-[#1C1917]"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-6 text-center text-xs font-bold text-[#1C1917]">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleQty(item, 1)}
                          className="rounded-lg border border-[#EFE3D3] bg-white p-1.5 text-[#57534E] hover:text-[#1C1917]"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeItem(item.id)}
                          className="ml-1 rounded-lg p-1.5 text-[#78716C] hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}

                  {preview && (
                    <div className="rounded-2xl border border-[#FF6B35]/35 bg-[#FF6B35]/8 p-4 space-y-2.5">
                      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#EA580C]">
                        <CheckCircle2 className="h-4 w-4" />
                        Secure Preview Active
                      </div>
                      <p className="text-xs text-[#57534E]">
                        Confirmation ID:{' '}
                        <code className="font-semibold text-[#1C1917]">
                          {preview.confirmationId.slice(0, 16)}...
                        </code>
                      </p>

                      {preview.requiresHighValueConfirmation && (
                        <label className="flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={highValueChecked}
                            onChange={(e) => setHighValueChecked(e.target.checked)}
                            className="mt-0.5 accent-[#FF6B35]"
                          />
                          <span>
                            <AlertTriangle className="inline h-3.5 w-3.5 mr-1 text-amber-600" />
                            Order exceeds ₹2,000 (₹{preview.totalAmount}). Check to confirm this high-value purchase.
                          </span>
                        </label>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>

            {cart?.items?.length > 0 && (
              <div className="border-t border-[#EFE3D3] bg-white px-6 py-5 space-y-3">
                <div className="space-y-1.5 text-xs text-[#57534E]">
                  <div className="flex justify-between">
                    <span>Item Subtotal</span>
                    <span className="font-medium text-[#1C1917]">₹{cart.subtotal}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Delivery Fee</span>
                    <span className="font-medium text-[#1C1917]">
                      {cart.deliveryFee === 0 ? 'FREE' : `₹${cart.deliveryFee}`}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Taxes (5% GST)</span>
                    <span className="font-medium text-[#1C1917]">₹{cart.taxes}</span>
                  </div>
                  <div className="flex justify-between border-t border-[#F2E4D3] pt-2 text-sm font-bold text-[#1C1917]">
                    <span>Total Amount</span>
                    <span className="text-[#FF6B35]">₹{cart.totalAmount}</span>
                  </div>
                </div>

                {!preview ? (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handlePreview}
                    className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#FF6B35] py-3 text-sm font-bold text-white shadow-lg shadow-[#FF6B35]/25 transition hover:bg-[#EA580C] disabled:opacity-50"
                  >
                    Preview Order
                    <ArrowRight className="h-4 w-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={
                      busy || (preview.requiresHighValueConfirmation && !highValueChecked)
                    }
                    onClick={handleConfirm}
                    className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 py-3 text-sm font-bold text-white shadow-lg shadow-emerald-600/20 transition hover:bg-emerald-700 disabled:opacity-50"
                  >
                    Confirm & Place Order (₹{preview.totalAmount})
                  </button>
                )}
              </div>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
