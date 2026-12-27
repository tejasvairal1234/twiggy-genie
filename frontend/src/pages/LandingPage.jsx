import { useQuery } from '@tanstack/react-query';
import { motion, useScroll, useTransform } from 'framer-motion';
import {
  ArrowRight,
  CheckCircle2,
  Cpu,
  Lock,
  ShieldCheck,
  Sparkles,
  Star,
  Truck,
  Zap,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Logo } from '../components/Logo.jsx';
import { RestaurantCard } from '../components/RestaurantCard.jsx';
import { apiRequest } from '../lib/api.js';

const DEMO_CONVERSATION = [
  {
    role: 'user',
    text: 'Order something spicy under ₹300 that arrives in 30 minutes, no peanuts, I am vegetarian.',
  },
  {
    role: 'tool',
    text: 'MCP: search_restaurants(veg=true, max_price=300, max_delivery_eta=30) → 8 matches',
  },
  {
    role: 'ai',
    text: 'Found Mysore Masala Dosa (₹240, 22 min ETA, spice 4/5, peanut-free) at Chaat Hub 1. Shall I add it and preview your bill?',
  },
];

const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'Speak Naturally',
    desc: 'Tell Genie your cravings, spice level, budget, ETA, and dietary needs in plain English.',
    icon: Sparkles,
  },
  {
    step: '02',
    title: 'MCP Tool Execution',
    desc: 'Genie queries live restaurant menus, filters allergens, and validates guardrails via MCP.',
    icon: Cpu,
  },
  {
    step: '03',
    title: 'Preview & Confirm',
    desc: 'Inspect an itemized bill with a cryptographic confirmation ID. Nothing orders without your yes.',
    icon: Lock,
  },
  {
    step: '04',
    title: 'Live Tracking',
    desc: 'Follow every kitchen and rider milestone in real time over Server-Sent Events.',
    icon: Truck,
  },
];

const FEATURES = [
  {
    title: 'Fail-Closed Allergen & Diet Guardrails',
    desc: 'Backend-enforced rules block peanut, shellfish, dairy, gluten, soy, egg, and non-Jain items before cart or checkout.',
    icon: ShieldCheck,
  },
  {
    title: 'Prompt-Injection Immune',
    desc: 'Merchant descriptions are isolated as untrusted data. Malicious text can never override your address or confirmation.',
    icon: Zap,
  },
  {
    title: 'Remote Streamable HTTP MCP Server',
    desc: 'Built on the official Model Context Protocol SDK at /mcp with per-user JWT isolation and Zod output schemas.',
    icon: Cpu,
  },
];

const TESTIMONIALS = [
  {
    name: 'Ananya Rao',
    city: 'Bengaluru',
    quote:
      'Finally an AI food app that respects my peanut allergy at the API layer, not just in chat text.',
  },
  {
    name: 'Rohan Deshmukh',
    city: 'Pune',
    quote:
      'Saying "make it two" or "find me Jain lunch under ₹250" works in seconds with full bill transparency.',
  },
  {
    name: 'Meera Iyer',
    city: 'Chennai',
    quote:
      'Watching the live MCP tool trace and real-time delivery timeline feels like ordering from the future.',
  },
];

export function LandingPage() {
  const [stepIdx, setStepIdx] = useState(1);
  const { scrollY } = useScroll();
  const heroOrbY = useTransform(scrollY, [0, 500], [0, 80]);
  const chatParallaxY = useTransform(scrollY, [0, 500], [0, -24]);

  useEffect(() => {
    const id = setInterval(() => {
      setStepIdx((prev) => (prev >= DEMO_CONVERSATION.length ? 1 : prev + 1));
    }, 2600);
    return () => clearInterval(id);
  }, []);

  const { data } = useQuery({
    queryKey: ['landing-restaurants'],
    queryFn: () => apiRequest('/restaurants?limit=6&onlyOpen=true'),
    retry: false,
  });

  const { data: trendingData } = useQuery({
    queryKey: ['landing-trending-dishes'],
    queryFn: () => apiRequest('/restaurants/trending/dishes'),
    retry: false,
  });

  const restaurants = data?.restaurants || [];
  const trendingDishes = trendingData?.dishes || [];

  return (
    <div className="min-h-screen text-[#1C1917]">
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-[#EFE3D3]">
        <motion.div
          style={{ y: heroOrbY }}
          className="pointer-events-none absolute -top-36 left-1/2 h-96 w-[44rem] -translate-x-1/2 rounded-full bg-[#FF6B35]/15 blur-[130px]"
        />

        <div className="mx-auto grid max-w-7xl gap-12 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:items-center lg:py-24 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="lg:col-span-6 space-y-6"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-[#FF6B35]/25 bg-white px-4 py-1.5 text-xs font-semibold text-[#EA580C] shadow-sm">
              <Sparkles className="h-3.5 w-3.5 text-[#FF6B35]" />
              Powered by Official MCP + Multi-Provider AI
            </div>

            <h1 className="font-display text-4xl font-extrabold tracking-tight text-[#1C1917] sm:text-5xl lg:text-6xl leading-[1.08]">
              Food ordering,{' '}
              <span className="animated-gradient-text">reimagined by AI.</span>
            </h1>

            <p className="max-w-xl text-base sm:text-lg text-[#57534E] leading-relaxed">
              Your cravings. Your AI. Your rules. Tell Twiggy Genie what you want in natural
              language—dietary preferences, allergies, spice level, and budget are enforced by
              hard-coded commerce guardrails before every bite.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                to="/signup"
                className="inline-flex items-center gap-2 rounded-2xl bg-[#FF6B35] px-6 py-3.5 text-sm font-bold text-white shadow-xl shadow-[#FF6B35]/30 transition hover:bg-[#EA580C]"
              >
                Start Ordering
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/restaurants"
                className="inline-flex items-center gap-2 rounded-2xl border border-[#E7D8C5] bg-white px-6 py-3.5 text-sm font-semibold text-[#1C1917] shadow-sm transition hover:border-[#FF6B35]/50 hover:shadow-md"
              >
                Explore 120 Restaurants
              </Link>
            </div>

            <div className="grid grid-cols-3 gap-4 pt-4 border-t border-[#EFE3D3] max-w-md">
              <div>
                <p className="font-display text-2xl font-extrabold text-[#1C1917]">120</p>
                <p className="text-xs text-[#78716C]">Verified Kitchens</p>
              </div>
              <div>
                <p className="font-display text-2xl font-extrabold text-[#FF6B35]">3,000</p>
                <p className="text-xs text-[#78716C]">Curated Dishes</p>
              </div>
              <div>
                <p className="font-display text-2xl font-extrabold text-emerald-600">8 Tools</p>
                <p className="text-xs text-[#78716C]">Live Remote MCP</p>
              </div>
            </div>
          </motion.div>

          {/* 3D Floating AI Chat Preview */}
          <motion.div
            style={{ y: chatParallaxY }}
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="lg:col-span-6 perspective-3d relative"
          >
            <motion.div
              animate={{ y: [0, -8, 0] }}
              transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut' }}
              className="glass-surface rounded-3xl p-5 sm:p-6 shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-[#EFE3D3] pb-4">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#FF6B35] to-[#FF9F43] text-white shadow-md shadow-[#FF6B35]/25">
                    <Sparkles className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="font-display text-sm font-bold text-[#1C1917]">Genie Concierge</p>
                    <p className="text-[11px] font-medium text-emerald-600 flex items-center gap-1">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                      Connected to /mcp
                    </p>
                  </div>
                </div>
                <span className="rounded-lg bg-[#FFF4E8] border border-[#F2E4D3] px-2.5 py-1 font-mono text-[11px] font-medium text-[#EA580C]">
                  veg • no peanut
                </span>
              </div>

              <div className="mt-5 space-y-3 min-h-[240px]">
                {DEMO_CONVERSATION.slice(0, stepIdx).map((item, idx) => (
                  <motion.div
                    key={idx}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={
                      item.role === 'user'
                        ? 'ml-auto max-w-[85%] rounded-2xl rounded-br-sm bg-[#FF6B35] px-4 py-3 text-sm font-medium text-white shadow-md shadow-[#FF6B35]/20'
                        : item.role === 'tool'
                        ? 'rounded-xl border border-[#FF6B35]/25 bg-[#FFF7EE] px-3.5 py-2 font-mono text-xs text-[#C2410C]'
                        : 'mr-auto max-w-[90%] rounded-2xl rounded-bl-sm border border-[#F2E4D3] bg-white px-4 py-3 text-sm text-[#1C1917] shadow-sm'
                    }
                  >
                    {item.text}
                  </motion.div>
                ))}
              </div>

              <div className="mt-5 flex items-center justify-between rounded-2xl border border-[#EFE3D3] bg-[#FFF8F0] px-4 py-3 text-xs text-[#57534E]">
                <span>Ask Genie: &ldquo;Find me Jain food under ₹250&rdquo;</span>
                <Link
                  to="/genie"
                  className="rounded-xl bg-[#FF6B35] px-3.5 py-1.5 font-semibold text-white shadow-sm hover:bg-[#EA580C] transition"
                >
                  Try Live
                </Link>
              </div>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Popular Restaurants */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-[#FF6B35]">
              Curated Kitchens
            </p>
            <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#1C1917]">
              Popular Restaurants
            </h2>
          </div>
          <Link
            to="/restaurants"
            className="text-sm font-semibold text-[#FF6B35] hover:text-[#EA580C] transition"
          >
            Browse all 120 →
          </Link>
        </div>

        {restaurants.length > 0 ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {restaurants.map((r) => (
              <RestaurantCard key={r.id} restaurant={r} />
            ))}
          </div>
        ) : (
          <div className="neu-card rounded-3xl p-8 text-center text-sm text-[#57534E]">
            Start the backend API & seed MongoDB to display live restaurants from the 120-kitchen
            dataset.
          </div>
        )}

        {trendingDishes.length > 0 && (
          <div className="mt-14 space-y-6">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-[#FF6B35]">
                Top Rated Bites
              </p>
              <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#1C1917]">
                Trending Dishes
              </h2>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {trendingDishes.map((dish) => (
                <Link
                  key={dish.id}
                  to={`/restaurants/${dish.restaurantId}`}
                  className="neu-card flex items-center gap-4 rounded-3xl p-3.5 hover:border-[#FF6B35]/40 hover:-translate-y-1 transition"
                >
                  <img
                    src={dish.image}
                    alt={dish.name}
                    className="h-20 w-20 rounded-2xl object-cover shrink-0 shadow-sm"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-display text-sm font-bold text-[#1C1917]">
                      {dish.name}
                    </p>
                    <p className="truncate text-xs text-[#57534E]">
                      {dish.restaurant?.name} • {dish.restaurant?.city}
                    </p>
                    <div className="mt-1.5 flex items-center justify-between text-xs">
                      <span className="font-bold text-[#FF6B35]">₹{dish.price}</span>
                      <span className="font-semibold text-[#1C1917]">★ {dish.rating}</span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* How It Works */}
      <section className="border-y border-[#EFE3D3] bg-[#FFF5E9]/70">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <p className="text-xs font-bold uppercase tracking-widest text-[#FF6B35]">
              End-to-End Architecture
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold text-[#1C1917]">
              How Twiggy Genie Works
            </h2>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {HOW_IT_WORKS.map(({ step, title, desc, icon: Icon }, idx) => (
              <motion.div
                key={step}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.35, delay: idx * 0.08 }}
                whileHover={{ y: -5, rotateX: 2, rotateY: -2 }}
                className="neu-card rounded-3xl p-6 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FF6B35]/12 text-[#FF6B35]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="font-mono text-xs font-bold text-[#78716C]">{step}</span>
                </div>
                <h3 className="font-display text-lg font-bold text-[#1C1917]">{title}</h3>
                <p className="text-sm text-[#57534E] leading-relaxed">{desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-6 lg:grid-cols-3">
          {FEATURES.map(({ title, desc, icon: Icon }, idx) => (
            <motion.div
              key={title}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.35, delay: idx * 0.08 }}
              whileHover={{ y: -5, rotateX: 2, rotateY: -2 }}
              className="neu-card rounded-3xl p-6 space-y-3"
            >
              <Icon className="h-6 w-6 text-[#FF6B35]" />
              <h3 className="font-display text-lg font-bold text-[#1C1917]">{title}</h3>
              <p className="text-sm text-[#57534E] leading-relaxed">{desc}</p>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-600 pt-1">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Enforced at runtime
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Testimonials */}
      <section className="border-t border-[#EFE3D3] bg-[#FFF5E9]/60">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#1C1917] text-center mb-10">
            Loved by Foodies & Engineers
          </h2>
          <div className="grid gap-6 md:grid-cols-3">
            {TESTIMONIALS.map((t, idx) => (
              <motion.div
                key={t.name}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.35, delay: idx * 0.08 }}
                whileHover={{ y: -4 }}
                className="neu-card rounded-3xl p-6 space-y-4"
              >
                <div className="flex gap-1 text-[#FF6B35]">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} className="h-4 w-4 fill-[#FF6B35]" />
                  ))}
                </div>
                <p className="text-sm text-[#1C1917] leading-relaxed">&ldquo;{t.quote}&rdquo;</p>
                <div className="text-xs text-[#78716C]">
                  <span className="font-semibold text-[#1C1917]">{t.name}</span> • {t.city}
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#EFE3D3] bg-white/80 py-10 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-col sm:flex-row items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Logo size="sm" />
          <p className="text-xs text-[#57534E]">
            Twiggy Genie — Your cravings. Your AI. Your rules. Built with React, Express, MongoDB
            Native Driver & Official MCP SDK.
          </p>
        </div>
      </footer>
    </div>
  );
}
