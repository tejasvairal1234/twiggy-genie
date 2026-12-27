import { motion } from 'framer-motion';
import { Flame, Leaf, Plus, ShieldAlert, Star } from 'lucide-react';

export function DishCard({ dish, onAddToCart, disabled = false }) {
  const isEligible = dish.eligibleForUser !== false;
  const vegBadgeColor =
    dish.vegType === 'veg'
      ? 'border-emerald-600 text-emerald-600'
      : dish.vegType === 'egg'
      ? 'border-amber-500 text-amber-500'
      : 'border-rose-600 text-rose-600';

  return (
    <div className="perspective-3d">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        whileHover={{ y: -4, rotateX: 1.5, rotateY: -1.5 }}
        transition={{ type: 'spring', stiffness: 280, damping: 22 }}
        className={`neu-card group flex flex-col sm:flex-row gap-4 rounded-3xl p-4 transition hover:border-[#FF6B35]/40 hover:shadow-xl ${
          !isEligible ? 'opacity-65' : ''
        }`}
      >
        <div className="relative h-32 sm:h-28 sm:w-28 shrink-0 overflow-hidden rounded-2xl shadow-sm">
          <img
            src={dish.image}
            alt={dish.name}
            loading="lazy"
            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          />
          {dish.isJainFriendly && (
            <span className="absolute left-1.5 top-1.5 inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white shadow">
              <Leaf className="h-2.5 w-2.5" />
              Jain
            </span>
          )}
        </div>

        <div className="flex flex-1 flex-col justify-between min-w-0">
          <div>
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border bg-white ${vegBadgeColor}`}
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-current" />
                </span>
                <h4 className="truncate font-display text-base font-bold text-[#1C1917]">
                  {dish.name}
                </h4>
              </div>
              <span className="shrink-0 font-display text-base font-bold text-[#FF6B35]">
                ₹{dish.price}
              </span>
            </div>

            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-[#57534E]">
              <span className="flex items-center gap-1 font-semibold text-[#1C1917]">
                <Star className="h-3 w-3 fill-[#FF6B35] text-[#FF6B35]" />
                {Number(dish.rating).toFixed(1)}
              </span>
              <span>•</span>
              <span>{dish.prepTime}m prep</span>
              <span>•</span>
              <span className="flex items-center gap-0.5" title={`Spice level ${dish.spiceLevel}/5`}>
                {Array.from({ length: Math.max(1, dish.spiceLevel) }).map((_, idx) => (
                  <Flame
                    key={idx}
                    className={`h-3 w-3 ${
                      idx < dish.spiceLevel ? 'text-[#FF6B35] fill-[#FF6B35]' : 'text-[#E7D8C5]'
                    }`}
                  />
                ))}
              </span>
            </div>

            {dish.allergens?.length > 0 && (
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <ShieldAlert className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                {dish.allergens.map((a) => (
                  <span
                    key={a}
                    className="rounded-lg border border-amber-300 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800"
                  >
                    {a}
                  </span>
                ))}
              </div>
            )}
            {!isEligible && dish.ineligibleReason && (
              <p className="mt-2 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700">
                {dish.ineligibleReason}
              </p>
            )}
          </div>

          <div className="mt-3 flex items-center justify-between">
            <span className="text-[11px] font-medium text-[#78716C]">{dish.category}</span>
            <motion.button
              type="button"
              whileTap={{ scale: 0.94 }}
              disabled={disabled || !isEligible}
              onClick={() => onAddToCart(dish)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF6B35] px-4 py-1.5 text-xs font-bold text-white shadow-md shadow-[#FF6B35]/20 transition hover:bg-[#EA580C] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Plus className="h-3.5 w-3.5" />
              {isEligible ? 'Add' : 'Restricted'}
            </motion.button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
