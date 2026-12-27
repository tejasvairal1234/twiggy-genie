import { motion } from 'framer-motion';
import { Sparkles } from 'lucide-react';

export function Logo({ size = 'md' }) {
  const iconBox = size === 'sm' ? 'h-8 w-8 rounded-xl' : 'h-10 w-10 rounded-xl';
  const titleSize = size === 'sm' ? 'text-base' : 'text-lg';

  return (
    <motion.div
      whileHover={{ scale: 1.03 }}
      transition={{ type: 'spring', stiffness: 400, damping: 25 }}
      className="flex items-center gap-2.5 select-none"
    >
      <motion.div
        whileHover={{ rotate: 10 }}
        transition={{ type: 'spring', stiffness: 320, damping: 18 }}
        className={`${iconBox} relative flex items-center justify-center bg-gradient-to-br from-[#FF6B35] to-[#FF9F43] text-white shadow-lg shadow-[#FF6B35]/30`}
      >
        <Sparkles className="h-5 w-5 stroke-[2.2]" />
      </motion.div>
      <div className="leading-tight">
        <span className={`font-display font-extrabold tracking-tight text-[#1C1917] ${titleSize}`}>
          TWIGGY <span className="text-[#FF6B35]">GENIE</span>
        </span>
      </div>
    </motion.div>
  );
}
