import { AnimatePresence, motion } from 'framer-motion';
import { useEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { AmbientBackground } from './components/AmbientBackground.jsx';
import { CartDrawer } from './components/CartDrawer.jsx';
import { Navbar } from './components/Navbar.jsx';
import { ProtectedRoute } from './components/ProtectedRoute.jsx';
import { ToastContainer } from './components/ToastContainer.jsx';
import { DashboardPage } from './pages/DashboardPage.jsx';
import { GenieChatPage } from './pages/GenieChatPage.jsx';
import { LandingPage } from './pages/LandingPage.jsx';
import { LoginPage } from './pages/LoginPage.jsx';
import { OrdersPage } from './pages/OrdersPage.jsx';
import { OrderTrackingPage } from './pages/OrderTrackingPage.jsx';
import { ProfilePage } from './pages/ProfilePage.jsx';
import { RestaurantDetailPage } from './pages/RestaurantDetailPage.jsx';
import { RestaurantsPage } from './pages/RestaurantsPage.jsx';
import { SignupPage } from './pages/SignupPage.jsx';
import { useAuthStore } from './store/useAuthStore.js';
import { useCartStore } from './store/useCartStore.js';

export function App() {
  const { token, fetchMe } = useAuthStore();
  const fetchCart = useCartStore((s) => s.fetchCart);
  const location = useLocation();

  useEffect(() => {
    if (token) {
      fetchMe();
      fetchCart();
    }
  }, [token, fetchMe, fetchCart]);

  return (
    <div className="relative min-h-screen bg-[#FFFBF5] text-[#1C1917]">
      <AmbientBackground />
      <Navbar />
      <CartDrawer />
      <ToastContainer />

      <main className="relative z-10">
        <AnimatePresence mode="wait">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
          >
            <Routes location={location}>
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/signup" element={<SignupPage />} />
              <Route path="/restaurants" element={<RestaurantsPage />} />
              <Route path="/restaurants/:id" element={<RestaurantDetailPage />} />

              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute>
                    <DashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/genie"
                element={
                  <ProtectedRoute>
                    <GenieChatPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/orders"
                element={
                  <ProtectedRoute>
                    <OrdersPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/orders/:id"
                element={
                  <ProtectedRoute>
                    <OrderTrackingPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/profile"
                element={
                  <ProtectedRoute>
                    <ProfilePage />
                  </ProtectedRoute>
                }
              />
            </Routes>
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
}

export default App;
