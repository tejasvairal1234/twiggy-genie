import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowRight,
  Bot,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Cpu,
  Plus,
  Send,
  ShoppingBag,
  Sparkles,
  Star,
  Store,
  User as UserIcon,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { streamGenieChat } from '../lib/api.js';
import { useAuthStore } from '../store/useAuthStore.js';
import { useCartStore } from '../store/useCartStore.js';
import { useToastStore } from '../store/useToastStore.js';

const SUGGESTED_PROMPTS = [
  "Order something spicy under ₹300 that arrives in 30 minutes, no peanuts, I'm vegetarian.",
  'Find me Jain food.',
  'Show my usual order.',
  'Track my order.',
];

function ToolTracePanel({ traces }) {
  const [open, setOpen] = useState(false);
  if (!traces?.length) return null;

  return (
    <div className="mt-2 rounded-2xl border border-[#F2E4D3] bg-[#FFF8F0] overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between px-3 py-2 text-xs font-mono font-semibold text-[#C2410C] hover:bg-[#FFF0E0]"
      >
        <span className="flex items-center gap-2">
          <Cpu className="h-3.5 w-3.5 text-[#FF6B35]" />
          MCP Tool Execution Trace ({traces.length} call{traces.length > 1 ? 's' : ''})
        </span>
        {open ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
      </button>

      {open && (
        <div className="border-t border-[#F2E4D3] p-3 space-y-2.5 max-h-64 overflow-y-auto">
          {traces.map((t, idx) => (
            <div
              key={idx}
              className="rounded-xl border border-[#EFE3D3] bg-white p-2.5 font-mono text-[11px]"
            >
              <div className="flex items-center justify-between">
                <span className={t.isError ? 'text-rose-600 font-bold' : 'text-emerald-600 font-bold'}>
                  {t.tool}
                </span>
                <span className="text-[#78716C]">{t.durationMs ?? 0}ms</span>
              </div>
              <pre className="mt-1 overflow-x-auto text-[10px] text-[#57534E]">
                args: {JSON.stringify(t.args)}
              </pre>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function GenieChatPage() {
  const { user, token } = useAuthStore();
  const { cart, fetchCart, addItem, openCart, confirmOrder } = useCartStore();
  const addToast = useToastStore((s) => s.addToast);
  const location = useLocation();
  const navigate = useNavigate();

  const [conversationId, setConversationId] = useState(null);
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: `Hey ${user?.name?.split(' ')[0] || 'there'}! I'm Twiggy Genie. I respect your ${
        user?.diet || 'veg'
      } preference${
        user?.allergens?.length ? ` and ${user.allergens.join(', ')} allergy guardrails` : ''
      }. What are you craving today?`,
      toolTraces: [],
      restaurants: [],
      recommendations: [],
    },
  ]);
  const [input, setInput] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [activeToolName, setActiveToolName] = useState(null);
  const [highValueConfirmed, setHighValueConfirmed] = useState(false);

  const bottomRef = useRef(null);
  const initialTriggeredRef = useRef(false);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isStreaming]);

  useEffect(() => {
    const initialPrompt = location.state?.initialPrompt;
    if (initialPrompt && !initialTriggeredRef.current) {
      initialTriggeredRef.current = true;
      sendMessage(initialPrompt);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.state]);

  const sendMessage = async (textOverride) => {
    const text = (textOverride ?? input).trim();
    if (!text || isStreaming) return;

    if (!textOverride) setInput('');
    setIsStreaming(true);
    setActiveToolName(null);
    setHighValueConfirmed(false);

    setMessages((prev) => [
      ...prev,
      { role: 'user', content: text },
      {
        role: 'assistant',
        content: '',
        toolTraces: [],
        restaurants: [],
        recommendations: [],
        preview: null,
        order: null,
      },
    ]);

    try {
      await streamGenieChat({
        message: text,
        conversationId,
        token,
        onEvent: (eventName, data) => {
          if (eventName === 'status' && data.conversationId) {
            setConversationId(data.conversationId);
          }

          if (eventName === 'tool_start') {
            setActiveToolName(data.tool);
          }

          if (eventName === 'tool_result') {
            setActiveToolName(null);
            setMessages((prev) => {
              const copy = [...prev];
              const last = { ...copy[copy.length - 1] };
              last.toolTraces = [...(last.toolTraces || []), data];
              if (
                data.tool === 'search_restaurants' &&
                !data.isError &&
                Array.isArray(data.result?.restaurants) &&
                data.result.restaurants.length > 0
              ) {
                last.restaurants = data.result.restaurants.slice(0, 6);
              }
              copy[copy.length - 1] = last;
              return copy;
            });
          }

          if (eventName === 'restaurants') {
            setMessages((prev) => {
              const copy = [...prev];
              const last = { ...copy[copy.length - 1] };
              last.restaurants = data.items || [];
              copy[copy.length - 1] = last;
              return copy;
            });
          }

          if (eventName === 'recommendations') {
            setMessages((prev) => {
              const copy = [...prev];
              const last = { ...copy[copy.length - 1] };
              last.recommendations = data.items || [];
              copy[copy.length - 1] = last;
              return copy;
            });
          }

          if (eventName === 'cart_updated') {
            fetchCart();
          }

          if (eventName === 'cart_preview') {
            fetchCart();
            setMessages((prev) => {
              const copy = [...prev];
              const last = { ...copy[copy.length - 1] };
              last.preview = data.preview;
              copy[copy.length - 1] = last;
              return copy;
            });
          }

          if (eventName === 'order_placed') {
            fetchCart();
            setMessages((prev) => {
              const copy = [...prev];
              const last = { ...copy[copy.length - 1] };
              last.order = data.order;
              copy[copy.length - 1] = last;
              return copy;
            });
          }

          if (eventName === 'token') {
            setMessages((prev) => {
              const copy = [...prev];
              const last = { ...copy[copy.length - 1] };
              last.content = `${last.content || ''}${data.text || ''}`;
              copy[copy.length - 1] = last;
              return copy;
            });
          }

          if (eventName === 'done') {
            if (data.conversationId) setConversationId(data.conversationId);
            setMessages((prev) => {
              const copy = [...prev];
              const last = { ...copy[copy.length - 1] };
              last.content = data.reply || last.content;
              if (data.restaurants?.length) last.restaurants = data.restaurants;
              if (data.preview) last.preview = data.preview;
              if (data.order) last.order = data.order;
              copy[copy.length - 1] = last;
              return copy;
            });
          }

          if (eventName === 'error') {
            setMessages((prev) => {
              const copy = [...prev];
              const last = { ...copy[copy.length - 1] };
              last.content = data.message || 'Genie encountered an error.';
              last.isError = true;
              copy[copy.length - 1] = last;
              return copy;
            });
          }
        },
      });
    } catch (err) {
      addToast({ title: 'Chat failed', message: err.message, type: 'error' });
      setMessages((prev) => {
        const copy = [...prev];
        const last = { ...copy[copy.length - 1] };
        last.content = err.message;
        last.isError = true;
        copy[copy.length - 1] = last;
        return copy;
      });
    } finally {
      setIsStreaming(false);
      setActiveToolName(null);
    }
  };

  const handleQuickAddDish = async (dish) => {
    try {
      await addItem(dish.id, 1, false);
      addToast({ title: 'Added to cart', message: `${dish.name} added!`, type: 'success' });
      openCart();
    } catch (err) {
      addToast({ title: 'Blocked', message: err.message, type: 'error' });
    }
  };

  const handleDirectConfirmPreview = async (preview) => {
    try {
      const order = await confirmOrder(preview.confirmation_id, highValueConfirmed);
      addToast({ title: 'Order confirmed!', message: `Order ${order.id} is live.`, type: 'success' });
      navigate(`/orders/${order.id}`);
    } catch (err) {
      addToast({ title: 'Confirmation error', message: err.message, type: 'error' });
    }
  };

  return (
    <div className="mx-auto grid max-w-7xl gap-6 px-4 py-6 sm:px-6 lg:grid-cols-12 lg:px-8 h-[calc(100vh-4.5rem)]">
      {/* Main Chat Column */}
      <div className="lg:col-span-8 flex flex-col glass-surface rounded-3xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#EFE3D3] bg-white/80 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-[#FF6B35] to-[#FF9F43] text-white shadow-md shadow-[#FF6B35]/25">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-display text-base font-bold text-[#1C1917]">Genie AI Concierge</h1>
              <p className="text-xs text-[#57534E]">
                {user?.city} • {user?.diet} • Budget ₹{user?.defaultBudget}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={openCart}
            className="inline-flex items-center gap-2 rounded-xl border border-[#E7D8C5] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#1C1917] shadow-sm hover:border-[#FF6B35]/50"
          >
            <ShoppingBag className="h-3.5 w-3.5 text-[#FF6B35]" />
            ₹{cart?.totalAmount || 0}
          </button>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 space-y-5">
          {messages.map((msg, idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.22 }}
              className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {msg.role !== 'user' && (
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#FF6B35]/15 text-[#FF6B35] mt-1">
                  <Bot className="h-4 w-4" />
                </div>
              )}

              <div className={`max-w-[85%] space-y-2 ${msg.role === 'user' ? 'items-end' : ''}`}>
                <div
                  className={`rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                    msg.role === 'user'
                      ? 'bg-[#FF6B35] text-white font-medium rounded-br-sm shadow-md shadow-[#FF6B35]/20'
                      : msg.isError
                      ? 'border border-rose-200 bg-rose-50 text-rose-800 rounded-bl-sm'
                      : 'border border-[#F2E4D3] bg-white text-[#1C1917] rounded-bl-sm shadow-sm'
                  }`}
                >
                  {msg.content || (isStreaming && idx === messages.length - 1 ? 'Thinking...' : '')}
                </div>

                {msg.toolTraces?.length > 0 && <ToolTracePanel traces={msg.toolTraces} />}

                {/* Clickable Restaurant Bars */}
                {msg.restaurants?.length > 0 && (
                  <div className="space-y-2 pt-1">
                    {msg.restaurants.map((r) => (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => navigate(`/restaurants/${r.id}`)}
                        className="neu-card w-full rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-3 text-left transition hover:border-[#FF6B35]/60 hover:shadow-md cursor-pointer group"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FF6B35]/12 text-[#FF6B35]">
                            <Store className="h-4 w-4" />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <p className="truncate text-xs font-bold text-[#1C1917] group-hover:text-[#FF6B35] transition">
                                {r.name}
                              </p>
                              <span
                                className={`shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                                  r.is_open !== false
                                    ? 'bg-emerald-500/15 text-emerald-700'
                                    : 'bg-rose-500/15 text-rose-600'
                                }`}
                              >
                                {r.is_open !== false ? 'Open' : 'Closed'}
                              </span>
                            </div>
                            <p className="truncate text-[11px] text-[#57534E] flex items-center gap-1.5 mt-0.5">
                              <span>{r.cuisine}</span>
                              <span>•</span>
                              <span>{r.city}</span>
                              <span>•</span>
                              <span className="inline-flex items-center gap-0.5 font-semibold text-[#1C1917]">
                                <Star className="h-3 w-3 fill-[#FF6B35] text-[#FF6B35]" />
                                {Number(r.rating || 4).toFixed(1)}
                              </span>
                              {r.delivery_eta_minutes ? (
                                <>
                                  <span>•</span>
                                  <span>{r.delivery_eta_minutes}m</span>
                                </>
                              ) : null}
                            </p>
                          </div>
                        </div>

                        <span className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-[#FF6B35]/12 px-2.5 py-1.5 text-[11px] font-bold text-[#EA580C] group-hover:bg-[#FF6B35] group-hover:text-white transition">
                          Open
                          <ArrowRight className="h-3 w-3" />
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                {/* Food Recommendation Cards */}
                {msg.recommendations?.length > 0 && (
                  <div className="grid gap-2.5 sm:grid-cols-2 pt-1">
                    {msg.recommendations.slice(0, 4).map((dish) => (
                      <div
                        key={dish.id}
                        className="neu-card rounded-2xl p-3 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-[#1C1917]">{dish.name}</p>
                          <p className="text-[11px] text-[#57534E]">
                            {dish.restaurant_name} • ₹{dish.price} • ★ {dish.rating}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleQuickAddDish(dish)}
                          className="shrink-0 rounded-xl bg-[#FF6B35] p-1.5 text-white shadow-sm hover:bg-[#EA580C]"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {/* Inline Cart Preview Card */}
                {msg.preview && !msg.order && (
                  <div className="rounded-2xl border border-[#FF6B35]/35 bg-[#FFF7EE] p-4 space-y-3 shadow-sm">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-[#EA580C]">
                        Order Preview — {msg.preview.restaurant_name}
                      </span>
                      <span className="font-display text-sm font-extrabold text-[#1C1917]">
                        ₹{msg.preview.total}
                      </span>
                    </div>

                    <div className="space-y-1 text-xs text-[#57534E]">
                      {(msg.preview.itemized_bill || []).map((item) => (
                        <div key={item.dish_id} className="flex justify-between">
                          <span>
                            {item.name} × {item.quantity}
                          </span>
                          <span className="font-semibold text-[#1C1917]">₹{item.subtotal}</span>
                        </div>
                      ))}
                    </div>

                    {msg.preview.requires_high_value_confirmation && (
                      <label className="flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 p-2.5 text-xs text-amber-900">
                        <input
                          type="checkbox"
                          checked={highValueConfirmed}
                          onChange={(e) => setHighValueConfirmed(e.target.checked)}
                          className="mt-0.5 accent-[#FF6B35]"
                        />
                        <span>
                          <AlertTriangle className="inline h-3.5 w-3.5 mr-1 text-amber-600" />
                          Order exceeds ₹2,000. Explicitly confirm high-value purchase.
                        </span>
                      </label>
                    )}

                    <button
                      type="button"
                      disabled={msg.preview.requires_high_value_confirmation && !highValueConfirmed}
                      onClick={() => handleDirectConfirmPreview(msg.preview)}
                      className="w-full rounded-xl bg-emerald-600 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-50"
                    >
                      Confirm & Place Order (₹{msg.preview.total})
                    </button>
                  </div>
                )}

                {msg.order && (
                  <button
                    type="button"
                    onClick={() => navigate(`/orders/${msg.order.order_id}`)}
                    className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-700"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Order Placed ({msg.order.status}) — Track Live →
                  </button>
                )}
              </div>

              {msg.role === 'user' && (
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#FF6B35]/15 text-[#EA580C] mt-1">
                  <UserIcon className="h-4 w-4" />
                </div>
              )}
            </motion.div>
          ))}

          <AnimatePresence>
            {isStreaming && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex items-center gap-2 text-xs font-medium text-[#EA580C] pl-11"
              >
                <span className="h-2 w-2 rounded-full bg-[#FF6B35] animate-ping" />
                {activeToolName
                  ? `Running MCP tool: ${activeToolName}...`
                  : 'Genie is composing response...'}
              </motion.div>
            )}
          </AnimatePresence>
          <div ref={bottomRef} />
        </div>

        {/* Input */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage();
          }}
          className="border-t border-[#EFE3D3] bg-white/90 p-4 flex gap-2.5"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type your craving, e.g. 'Order spicy veg under ₹300 in 30 mins'..."
            className="flex-1 rounded-2xl border border-[#E7D8C5] bg-[#FFFBF5] px-4 py-3 text-sm text-[#1C1917] outline-none focus:border-[#FF6B35]"
          />
          <button
            type="submit"
            disabled={isStreaming || !input.trim()}
            className="inline-flex items-center gap-2 rounded-2xl bg-[#FF6B35] px-5 py-3 text-sm font-bold text-white shadow-lg shadow-[#FF6B35]/25 hover:bg-[#EA580C] disabled:opacity-40 transition"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
      </div>

      {/* Right Sidebar: Quick Prompts + Live Cart Summary */}
      <div className="hidden lg:flex lg:col-span-4 flex-col gap-5">
        <div className="neu-card rounded-3xl p-5 space-y-3">
          <h2 className="font-display text-sm font-bold text-[#EA580C] uppercase tracking-wider">
            Try These Prompts
          </h2>
          <div className="space-y-2">
            {SUGGESTED_PROMPTS.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => sendMessage(p)}
                className="w-full text-left rounded-2xl border border-[#F2E4D3] bg-white p-3 text-xs text-[#57534E] hover:border-[#FF6B35]/50 hover:text-[#1C1917] transition"
              >
                &ldquo;{p}&rdquo;
              </button>
            ))}
          </div>
        </div>

        <div className="neu-card flex-1 rounded-3xl p-5 flex flex-col justify-between">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-sm font-bold text-[#1C1917]">Live Cart</h2>
              {cart?.restaurant && (
                <span className="text-xs font-semibold text-[#EA580C]">{cart.restaurant.name}</span>
              )}
            </div>
            {!cart?.items?.length ? (
              <p className="text-xs text-[#57534E] py-6">
                Cart is empty. Genie will add items here once you select dishes.
              </p>
            ) : (
              <div className="space-y-2 max-h-52 overflow-y-auto">
                {cart.items.map((i) => (
                  <div
                    key={i.id}
                    className="flex justify-between rounded-xl border border-[#F2E4D3] bg-white px-3 py-2 text-xs"
                  >
                    <span className="truncate text-[#1C1917]">
                      {i.name} × {i.quantity}
                    </span>
                    <span className="font-bold text-[#FF6B35]">₹{i.subtotal}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={openCart}
            className="mt-4 w-full rounded-2xl border border-[#FF6B35]/35 bg-[#FF6B35]/10 py-2.5 text-xs font-bold text-[#EA580C] hover:bg-[#FF6B35] hover:text-white transition"
          >
            Open Cart Panel (₹{cart?.totalAmount || 0})
          </button>
        </div>
      </div>
    </div>
  );
}
