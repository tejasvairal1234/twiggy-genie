import { useQuery } from '@tanstack/react-query';
import { Clock, Package } from 'lucide-react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../lib/api.js';

const STATUS_BADGE = {
  PLACED: 'bg-blue-50 text-blue-700 border-blue-200',
  ACCEPTED: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  PREPARING: 'bg-amber-50 text-amber-800 border-amber-200',
  OUT_FOR_DELIVERY: 'bg-[#FF6B35]/12 text-[#EA580C] border-[#FF6B35]/30',
  DELIVERED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  CANCELLED: 'bg-rose-50 text-rose-700 border-rose-200',
};

export function OrdersPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['orders'],
    queryFn: () => apiRequest('/orders'),
    refetchInterval: 5000,
  });

  const orders = data?.orders || [];

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-3xl font-extrabold text-[#1C1917]">Your Orders</h1>
          <p className="text-sm text-[#57534E]">Track active deliveries or review past meals</p>
        </div>
        <Link
          to="/genie"
          className="rounded-2xl bg-[#FF6B35] px-4 py-2.5 text-xs font-bold text-white shadow-md shadow-[#FF6B35]/20 hover:bg-[#EA580C]"
        >
          New AI Order
        </Link>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-28 rounded-3xl bg-[#F5EAE0] animate-pulse" />
          ))}
        </div>
      ) : orders.length === 0 ? (
        <div className="neu-card rounded-3xl p-12 text-center space-y-3">
          <Package className="mx-auto h-8 w-8 text-[#78716C]" />
          <h2 className="font-display text-lg font-bold text-[#1C1917]">No orders yet</h2>
          <p className="text-sm text-[#57534E]">
            Explore restaurants or ask Genie AI to place your first order.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <Link
              key={order.id}
              to={`/orders/${order.id}`}
              className="neu-card block rounded-3xl p-5 hover:border-[#FF6B35]/40 hover:-translate-y-0.5 transition"
            >
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2.5">
                    <h3 className="font-display text-lg font-bold text-[#1C1917]">
                      {order.restaurant?.name || order.restaurantId}
                    </h3>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                        STATUS_BADGE[order.status] || 'bg-[#FFF8F0] text-[#1C1917]'
                      }`}
                    >
                      {order.status}
                    </span>
                  </div>
                  <p className="text-xs text-[#57534E] mt-1 font-mono">
                    Order #{order.id} • {order.items?.length || 0} item(s)
                  </p>
                </div>

                <div className="text-right">
                  <p className="font-display text-lg font-bold text-[#FF6B35]">
                    ₹{order.totalAmount}
                  </p>
                  <p className="flex items-center justify-end gap-1 text-xs text-[#57534E] mt-0.5">
                    <Clock className="h-3.5 w-3.5 text-[#FF6B35]" />
                    {order.status === 'DELIVERED'
                      ? 'Delivered'
                      : order.status === 'CANCELLED'
                      ? 'Cancelled'
                      : `ETA ${order.estimatedMinutes} mins`}
                  </p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
