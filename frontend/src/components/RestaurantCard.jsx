import { motion } from 'framer-motion';
import { Clock, Heart, MapPin, Star } from 'lucide-react';
import { Link } from 'react-router-dom';

export function RestaurantCard({ restaurant, isFavorite = false, onToggleFavorite }) {
  return (
    <div className="perspective-3d">
      <motion.div
        whileHover={{ y: -6, rotateX: 2, rotateY: -2, scale: 1.01 }}
        transition={{ type: 'spring', stiffness: 280, damping: 22 }}
        className="neu-card group relative overflow-hidden rounded-3xl transition hover:border-[#FF6B35]/40 hover:shadow-2xl hover:shadow-orange-900/10"
      >
        <Link to={`/restaurants/${restaurant.id}`} className="block">
          <div className="relative h-44 w-full overflow-hidden">
            <img
              src={restaurant.image}
              alt={restaurant.name}
              loading="lazy"
              className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#1C1917]/85 via-[#1C1917]/25 to-transparent" />

            <div className="absolute left-3 top-3 flex items-center gap-2">
              <span
                className={`rounded-full px-2.5 py-1 text-[11px] font-semibold backdrop-blur-md ${
                  restaurant.isOpen
                    ? 'bg-emerald-500/90 text-white shadow-sm'
                    : 'bg-rose-500/90 text-white shadow-sm'
                }`}
              >
                {restaurant.isOpen ? 'Open Now' : 'Closed'}
              </span>
            </div>

            <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between">
              <div>
                <span className="inline-block rounded-lg bg-white/90 px-2.5 py-0.5 text-[11px] font-semibold text-[#EA580C] shadow-sm backdrop-blur">
                  {restaurant.cuisine}
                </span>
                <h3 className="mt-1 font-display text-lg font-bold text-white leading-snug drop-shadow">
                  {restaurant.name}
                </h3>
              </div>
              <div className="flex items-center gap-1 rounded-xl bg-white/95 px-2.5 py-1 text-xs font-bold text-[#1C1917] shadow-md backdrop-blur">
                <Star className="h-3.5 w-3.5 fill-[#FF6B35] text-[#FF6B35]" />
                {Number(restaurant.rating).toFixed(1)}
              </div>
            </div>
          </div>

          <div className="p-4 space-y-3">
            <div className="flex items-center justify-between text-xs text-[#57534E]">
              <span className="flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-[#FF6B35]" />
                {restaurant.city}
              </span>
              <span className="flex items-center gap-1">
                <Clock className="h-3.5 w-3.5 text-[#EA580C]" />
                {restaurant.deliveryEtaMinutes || 25} mins
              </span>
              <span className="font-mono font-semibold text-[#1C1917]">
                {'₹'.repeat(restaurant.priceBand || 2)}
              </span>
            </div>

            <div className="flex items-center justify-between border-t border-[#F2E4D3] pt-2.5 text-xs">
              <span className="text-[#78716C]">
                {restaurant.minDishPrice ? `From ₹${restaurant.minDishPrice}` : restaurant.openingHours}
              </span>
              <span className="font-semibold text-[#FF6B35] group-hover:text-[#EA580C] transition">
                View Menu →
              </span>
            </div>
          </div>
        </Link>

        {onToggleFavorite && (
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onToggleFavorite(restaurant.id);
            }}
            aria-label="Toggle favorite"
            className="absolute right-3 top-3 rounded-full bg-white/90 p-2 shadow-md backdrop-blur transition hover:scale-110"
          >
            <Heart
              className={`h-4 w-4 ${
                isFavorite ? 'fill-[#FF6B35] text-[#FF6B35]' : 'text-[#57534E]'
              }`}
            />
          </button>
        )}
      </motion.div>
    </div>
  );
}
