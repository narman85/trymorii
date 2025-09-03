import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { CartProvider } from "@/context/CartContext";
import { SupabaseAuthProvider } from "@/context/SupabaseAuthContext";
import { ProtectedAdminRoute } from "@/components/ProtectedAdminRoute";
import { HelmetProvider } from 'react-helmet-async';
import Index from "./pages/Index";
import SupabaseAuth from "./pages/SupabaseAuth";
import AuthCallback from "./pages/AuthCallback";
import About from "./pages/About";
import ProductDetail from "./pages/ProductDetail";
import { Checkout } from "./pages/Checkout";
import { OrderConfirmation } from "./pages/OrderConfirmation";
import NotFound from "./pages/NotFound";
// Admin imports
import AdminLayout from "./pages/admin/AdminLayout";
import Dashboard from "./pages/admin/Dashboard";
import ProductsManagement from "./pages/admin/ProductsManagement";
import AddProduct from "./pages/admin/AddProduct";
import EditProduct from "./pages/admin/EditProduct";
import OrdersManagement from "./pages/admin/OrdersManagement";
import UsersManagement from "./pages/admin/UsersManagement";
import UserDetail from "./pages/admin/UserDetail";
import UserLayout from "./pages/user/UserLayout";
import UserOrders from "./pages/user/UserOrders";
// OAuth removed
import { TestConnection } from "./components/TestConnection";
import { CartPriceUpdater } from "./components/CartPriceUpdater";

const queryClient = new QueryClient();


const App = () => (
  <HelmetProvider>
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <SupabaseAuthProvider>
            <CartProvider>
              <CartPriceUpdater />
              <Toaster />
              <Sonner />
                <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
              <Routes>
              <Route path="/" element={<Index />} />
              <Route path="/test" element={<TestConnection />} />
              <Route path="/auth" element={<SupabaseAuth />} />
              <Route path="/auth/callback" element={<AuthCallback />} />
              <Route path="/about" element={<About />} />
              <Route path="/product/:id" element={<ProductDetail />} />
              <Route path="/checkout" element={<Checkout />} />
              <Route path="/order-confirmation" element={<OrderConfirmation />} />
              
              {/* Admin Routes - Protected */}
              <Route path="/admin" element={
                <ProtectedAdminRoute>
                  <AdminLayout />
                </ProtectedAdminRoute>
              }>
                <Route index element={<Dashboard />} />
                <Route path="products" element={<ProductsManagement />} />
                <Route path="products/new" element={<AddProduct />} />
                <Route path="products/edit/:id" element={<EditProduct />} />
                <Route path="orders" element={<OrdersManagement />} />
                <Route path="users" element={<UsersManagement />} />
                <Route path="users/:id" element={<UserDetail />} />
              </Route>
              
              {/* User Account Routes */}
              <Route path="/account" element={<UserLayout />}>
                <Route index element={<UserOrders />} />
                <Route path="orders" element={<UserOrders />} />
              </Route>
              
              {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
              <Route path="*" element={<NotFound />} />
            </Routes>
            </BrowserRouter>
        </CartProvider>
      </SupabaseAuthProvider>
    </TooltipProvider>
  </QueryClientProvider>
  </HelmetProvider>
);

export default App;
