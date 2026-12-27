import { useQuery, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  CheckCircle2,
  ChefHat,
  Clock,
  MapPin,
  PackageCheck,
  Receipt,
  Truck,
  XCircle,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { apiRequest, getApiBase } from '../lib/api.js';
import { useAuthStore } from '../store/useAuthStore.js';
import { useToastStore } from '../store/useToastStore.js';

const STEPS = [
  { key: 'PLACED', label: 'Order Placed', icon: Receipt },
  { key: 'ACCEPTED', label: 'Kitchen Accepted', icon: CheckCircle2 },
  { key: 'PREPARING', label: 'Preparing Fresh', icon: ChefHat },
  { key: 'OUT_FOR_DELIVERY', label: 'Out for Delivery', icon: Truck },
  { key: 'DELIVERED', label: 'Delivered', icon: PackageCheck },
];

export function OrderTrackingPage() {
  const { id } = useParams();
  const token = useAuthStore((s) => s.token);
  const addToast = useToastStore((s) => s.addToast);
  const queryClient = useQueryClient();
  const [livePatch, setLivePatch] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['order', id],
    queryFn: () => apiRequest(`/orders/${id}`),
  });

  useEffect(() => {
    if (!id || !token) return;
    const url = `${getApiBase()}/orders/${id}/stream?token=${encodeURIComponent(token)}`;
    const es = new EventSource(url);

    es.addEventListener('order_status', (event) => {
      try {
        const parsed = JSON.parse(event.data);
        if (parsed?.order) {
          setLivePatch(parsed.order);
          queryClient.invalidateQueries({ queryKey: ['orders'] });
          if (parsed.order.status === 'DELIVERED' || parsed.order.status === 'CANCELLED') {
            es.close();
          }
        }
      } catch {
        // Ignore malformed SSE event
      }
    });

    return () => {
      es.close();
    };
  }, [id, token, queryClient]);

  const baseOrder = data?.order;
  const order = baseOrder
    ? {
        ...baseOrder,
        ...(livePatch || {}),
      }
    : null;

  const handleCancel = async () => {
    setCancelling(true);
    try {
      const res = await apiRequest(`/orders/${id}/cancel`, { method: 'POST' });
      setLivePatch(res.order);
      addToast({ title: 'Order cancelled', message: 'Your order has been cancelled.', type: 'info' });
    } catch (err) {
      addToast({ title: 'Cancellation failed', message: err.message, type: 'error' });
    } finally {
      setCancelling(false);
    }
  };

  if (isLoading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10 space-y-6">
        <div className="h-44 rounded-3xl bg-[#F5EAE0] animate-pulse" />
        <div className="h-64 rounded-3xl bg-[#F5EAE0] animate-pulse" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center">
        <h2 className="font-display text-2xl font-bold text-[#1C1917]">Order not found</h2>
        <Link to="/orders" className="text-sm font-semibold text-[#FF6B35] mt-2 inline-block">
          ← Back to Orders
        </Link>
      </div>
    );
  }

  const activeIdx = STEPS.findIndex((s) => s.key === order.status);
  const isCancelled = order.status === 'CANCELLED';
  const canCancel = order.status === 'PLACED' || order.status === 'ACCEPTED';

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <Link
        to="/orders"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#57534E] hover:text-[#1C1917]"
      >
        <ArrowLeft className="h-4 w-4" />
        All Orders
      </Link>

      {/* Live Status Card */}
      <div className="glass-surface rounded-3xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="font-mono text-xs font-semibold text-[#EA580C]">ORDER #{order.id}</p>
            <h1 className="mt-1 font-display text-2xl sm:text-3xl font-extrabold text-[#1C1917]">
              {order.restaurant?.name || order.restaurantId}
            </h1>
            <p className="mt-1 flex items-center gap-1.5 text-xs text-[#57534E]">
              <MapPin className="h-3.5 w-3.5 text-[#FF6B35]" />
              {order.deliveryAddress}
            </p>
          </div>

          <div className="text-right space-y-1">
            <span
              className={`inline-block rounded-full px-3.5 py-1 text-xs font-bold border ${
                isCancelled
                  ? 'bg-rose-50 text-rose-700 border-rose-200'
                  : order.status === 'DELIVERED'
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-[#FF6B35]/12 text-[#EA580C] border-[#FF6B35]/30'
              }`}
            >
              {order.status}
            </span>
            <p className="flex items-center justify-end gap-1.5 text-xs text-[#57534E]">
              <Clock className="h-3.5 w-3.5 text-[#FF6B35]" />
              {isCancelled
                ? 'Cancelled'
                : order.status === 'DELIVERED'
                ? 'Arrived!'
                : `Estimated ${order.estimatedMinutes} mins`}
            </p>
          </div>
        </div>

        {/* Visual Timeline */}
        {isCancelled ? (
          <div className="flex items-center gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
            <XCircle className="h-5 w-5 text-rose-600 shrink-0" />
            This order was cancelled.
          </div>
        ) : (
          <div className="space-y-4 pt-2">
            <div className="h-2 w-full overflow-hidden rounded-full bg-[#F2E4D3]">
              <motion.div
                initial={{ width: '0%' }}
                animate={{
                  width: `${Math.max(10, ((Math.max(0, activeIdx) + 1) / STEPS.length) * 100)}%`,
                }}
                transition={{ duration: 0.5, ease: 'easeOut' }}
                className="h-full rounded-full bg-gradient-to-r from-[#FF6B35] to-[#FF9F43]"
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-5">
              {STEPS.map((step, idx) => {
                const Icon = step.icon;
                const completed = idx <= activeIdx;
                const isCurrent = idx === activeIdx;
                const historyEntry = (order.statusHistory || []).find((h) => h.status === step.key);

                return (
                  <motion.div
                    key={step.key}
                    animate={{
                      opacity: completed ? 1 : 0.5,
                      scale: isCurrent ? [1, 1.02, 1] : 1,
                    }}
                    transition={
                      isCurrent
                        ? { scale: { repeat: Infinity, duration: 2.4, ease: 'easeInOut' } }
                        : { duration: 0.25 }
                    }
                    className={`rounded-2xl border p-3.5 transition ${
                      isCurrent
                        ? 'border-[#FF6B35] bg-[#FF6B35]/10 shadow-md shadow-[#FF6B35]/10'
                        : completed
                        ? 'border-emerald-200 bg-emerald-50'
                        : 'border-[#EFE3D3] bg-white'
                    }`}
                  >
                    <Icon
                      className={`h-5 w-5 ${
                        isCurrent
                          ? 'text-[#FF6B35]'
                          : completed
                          ? 'text-emerald-600'
                          : 'text-[#78716C]'
                      }`}
                    />
                    <p className="mt-2 text-xs font-bold text-[#1C1917]">{step.label}</p>
                    <p className="mt-0.5 text-[10px] font-mono text-[#78716C]">
                      {historyEntry
                        ? new Date(historyEntry.timestamp).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                            second: '2-digit',
                          })
                        : 'Pending'}
                    </p>
                  </motion.div>
                );
              })}
            </div>
          </div>
        )}

        {canCancel && (
          <div className="flex justify-end">
            <button
              type="button"
              disabled={cancelling}
              onClick={handleCancel}
              className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100 disabled:opacity-50 transition"
            >
              {cancelling ? 'Cancelling...' : 'Cancel Order'}
            </button>
          </div>
        )}
      </div>

      {/* Itemized Bill */}
      <div className="neu-card rounded-3xl p-6 space-y-4">
        <h2 className="font-display text-lg font-bold text-[#1C1917]">Order Items & Receipt</h2>
        <div className="space-y-2.5">
          {(order.items || []).map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between border-b border-[#F2E4D3] pb-2.5 text-sm text-[#1C1917]"
            >
              <span>
                {item.name} <span className="text-[#78716C]">× {item.quantity}</span>
              </span>
              <span className="font-semibold">₹{item.price * item.quantity}</span>
            </div>
          ))}
        </div>

        <div className="space-y-1.5 text-xs text-[#57534E] pt-2">
          <div className="flex justify-between">
            <span>Subtotal</span>
            <span>₹{order.subtotal}</span>
          </div>
          <div className="flex justify-between">
            <span>Delivery Fee</span>
            <span>{order.deliveryFee === 0 ? 'FREE' : `₹${order.deliveryFee}`}</span>
          </div>
          <div className="flex justify-between">
            <span>Taxes</span>
            <span>₹{order.taxes}</span>
          </div>
          <div className="flex justify-between border-t border-[#F2E4D3] pt-2 text-base font-bold text-[#1C1917]">
            <span>Total Paid</span>
            <span className="text-[#FF6B35]">₹{order.totalAmount}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
