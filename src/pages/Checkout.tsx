import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '@/context/CartContext';
import { useSupabaseAuth } from '@/context/SupabaseAuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { toast } from 'sonner';
import { tursoDb } from '@/integrations/turso/client';
import { sendOrderConfirmationEmail, sendVendorNotificationEmail } from '@/utils/emailService';
import { ArrowLeft, MapPin, CreditCard } from 'lucide-react';
import { SimpleStripePayment } from '@/components/SimpleStripePayment';
import { useLanguage } from '@/context/LanguageContext';
import { translations } from '@/i18n/translations';

interface ShippingInfo {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  postalCode: string;
  country: string;
}

export const Checkout: React.FC = () => {
  const { cart, getTotalPrice, clearCart } = useCart();
  const { user } = useSupabaseAuth();
  const navigate = useNavigate();
  const { currentLanguage } = useLanguage();
  const t = translations[currentLanguage] || translations.EN;
  
  // Debug translation
  console.log('🔍 DEBUG - Language:', currentLanguage);
  console.log('🔍 DEBUG - Translations available:', Object.keys(translations));
  console.log('🔍 DEBUG - Translation object:', t);
  
  // Debug user object
  console.log('🔍 DEBUG - Full user object:', user);
  console.log('🔍 DEBUG - User email field:', user?.email);
  console.log('🔍 DEBUG - User user_metadata:', user?.user_metadata);
  const [loading, setLoading] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<'stripe' | 'cash'>('stripe');

  const [shippingInfo, setShippingInfo] = useState<ShippingInfo>({
    firstName: '',
    lastName: '',
    email: user?.email || '',
    phone: '',
    address: '',
    city: '',
    postalCode: '',
    country: 'Azerbaijan'
  });

  // Update email when user changes
  useEffect(() => {
    if (user?.email) {
      setShippingInfo(prev => ({
        ...prev,
        email: user.email
      }));
    }
  }, [user]);

  // Redirect if cart is empty
  if (cart.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">{t.yourCartEmpty}</h1>
          <Button onClick={() => navigate('/')}>{t.continueShopping}</Button>
        </div>
      </div>
    );
  }

  const handleInputChange = (field: keyof ShippingInfo, value: string) => {
    setShippingInfo(prev => ({
      ...prev,
      [field]: value
    }));
  };

  // Create order with Turso database
  const handleOrderCreation = async () => {
    try {
      setLoading(true);
      
      const subtotal = getTotalPrice();
      const shipping = 0; // Always free shipping
      const total = subtotal + shipping;

      // Run migrations first
      await tursoDb.migrateOrderItems();
      await tursoDb.migratePaymentIntents();

      const orderId = await tursoDb.createOrder({
        user_id: null, // Always null - we use Supabase auth, not Turso users table (prevents FK constraint)
        guest_email: user?.email || shippingInfo.email, // Logged user email OR guest custom email
        guest_name: `${shippingInfo.firstName} ${shippingInfo.lastName}`,
        total_amount: total,
        status: 'pending',
        shipping_address: JSON.stringify(shippingInfo)
      });

      // Create order items
      console.log('Creating order items for cart:', cart);
      console.log('Order ID:', orderId);
      
      for (const item of cart) {
        try {
          const orderItemData = {
            order_id: orderId,
            product_id: item.id,
            quantity: item.quantity,
            price: item.sale_price && item.sale_price > 0 ? item.sale_price : item.price,
            unit_price: item.sale_price && item.sale_price > 0 ? item.sale_price : item.price,
            original_price: item.price,
            sale_price: item.sale_price
          };
          console.log('Creating order item:', orderItemData);
          
          const result = await tursoDb.createOrderItem(orderItemData);
          console.log('Order item created:', result);
        } catch (error) {
          console.error(`Failed to create order item for ${item.name}:`, error);
        }
      }

      // Update stock for each item
      for (const item of cart) {
        try {
          // Get current stock
          const product = await tursoDb.getProduct(item.id);
          if (product && typeof product.stock === 'number') {
            const newStock = Math.max(0, product.stock - item.quantity);
            console.log(`Updating stock for ${item.name}: ${product.stock} → ${newStock}`);
            await tursoDb.updateProductStock(item.id, newStock);
          }
        } catch (error) {
          console.error(`Failed to update stock for ${item.name}:`, error);
          // Continue with other items even if one fails
        }
      }

      // Send order confirmation email
      try {
        console.log('🔍 DEBUG - User email:', user?.email);
        console.log('🔍 DEBUG - Shipping email:', shippingInfo.email);
        const finalEmail = user?.email || shippingInfo.email;
        console.log('🔍 DEBUG - Final email used:', finalEmail);
        
        console.log('Sending order confirmation email...');
        const emailData = {
          orderNumber: orderId.slice(0, 8),
          customerEmail: finalEmail, // Always use shipping form email
          customerName: `${shippingInfo.firstName} ${shippingInfo.lastName}`,
          totalAmount: total,
          orderDate: new Date().toISOString(),
          status: 'pending',
          shippingAddress: shippingInfo,
          items: cart.map(item => ({
            product_name: item.name,
            quantity: item.quantity,
            unit_price: item.sale_price && item.sale_price > 0 ? item.sale_price : item.price,
            total_price: (item.sale_price && item.sale_price > 0 ? item.sale_price : item.price) * item.quantity,
            product_image: (item.image && item.image[0]) || ''
          }))
        };
        
        const emailResult = await sendOrderConfirmationEmail(emailData);
        if (emailResult.success) {
          console.log('Order confirmation email sent successfully');
        } else {
          console.warn('Failed to send confirmation email:', emailResult.error);
        }
        
        // Send vendor notification email
        const vendorResult = await sendVendorNotificationEmail(emailData);
        if (vendorResult.success) {
          console.log('Vendor notification email sent successfully');
        } else {
          console.warn('Failed to send vendor notification:', vendorResult.error);
        }
      } catch (emailError) {
        console.error('Email sending error:', emailError);
        // Don't block order creation if email fails
      }

      toast.success('Order placed successfully!', {
        position: "bottom-left",
        duration: 1500,
        style: {
          background: 'white',
          border: '1px solid #e5e7eb',
          borderRadius: '8px',
          padding: '12px 16px',
          fontSize: '14px',
          fontWeight: '300',
          color: '#000'
        },
        className: 'custom-toast-success'
      });

      // Clear cart and redirect
      clearCart();
      navigate('/order-confirmation', { 
        state: { 
          orderId: orderId,
          orderDetails: {
            ...shippingInfo,
            total: total,
            items: cart
          }
        } 
      });
    } catch (error) {
      console.error('Error creating order:', error);
      toast.error('Failed to create order: ' + (error?.message || 'Unknown error'), {
        position: "bottom-left",
        duration: 1500,
        style: {
          background: 'white',
          border: '1px solid #e5e7eb',
          borderRadius: '8px',
          padding: '12px 16px',
          fontSize: '14px',
          fontWeight: '300',
          color: '#000'
        },
        className: 'custom-toast-error'
      });
    } finally {
      setLoading(false);
    }
  };


  const validateForm = (showToast = false) => {
    const required = ['firstName', 'lastName', 'email', 'phone', 'address', 'city', 'postalCode'];
    for (const field of required) {
      if (!shippingInfo[field as keyof ShippingInfo]) {
        if (showToast) {
          toast.error(`${field.charAt(0).toUpperCase() + field.slice(1)} is required`);
        }
        return false;
      }
    }
    return true;
  };

  const handleStripePaymentSuccess = async (paymentIntentId: string) => {
    try {
      setLoading(true);
      console.log('🎉 Payment successful! Payment Intent ID:', paymentIntentId);
      
      // Create order in database
      const orderData = {
        user_id: null, // Always null - we use Supabase auth
        guest_email: user?.email || shippingInfo.email,
        guest_name: `${shippingInfo.firstName} ${shippingInfo.lastName}`,
        total_amount: total,
        status: 'pending',
        shipping_address: JSON.stringify(shippingInfo),
        payment_intent_id: paymentIntentId
      };
      
      console.log('Creating order with data:', orderData);
      const orderId = await tursoDb.createOrder(orderData);
      console.log('Order created with ID:', orderId);

      // Create order items
      for (const item of cart) {
        try {
          const orderItemData = {
            order_id: orderId,
            product_id: item.id,
            quantity: item.quantity,
            price: item.sale_price && item.sale_price > 0 ? item.sale_price : item.price,
          };
          
          await tursoDb.createOrderItem(orderItemData);
        } catch (error) {
          console.error(`Failed to create order item for ${item.name}:`, error);
        }
      }

      // Update stock
      for (const item of cart) {
        try {
          const product = await tursoDb.getProduct(item.id);
          if (product && typeof product.stock === 'number') {
            const newStock = Math.max(0, product.stock - item.quantity);
            await tursoDb.updateProductStock(item.id, newStock);
          }
        } catch (error) {
          console.error(`Failed to update stock for ${item.name}:`, error);
        }
      }

      // Send confirmation email
      try {
        const emailData = {
          orderNumber: orderId.slice(0, 8),
          customerEmail: user?.email || shippingInfo.email,
          customerName: `${shippingInfo.firstName} ${shippingInfo.lastName}`,
          totalAmount: total,
          orderDate: new Date().toISOString(),
          status: 'pending',
          shippingAddress: shippingInfo,
          items: cart.map(item => ({
            product_name: item.name,
            quantity: item.quantity,
            unit_price: item.sale_price && item.sale_price > 0 ? item.sale_price : item.price,
            total_price: (item.sale_price && item.sale_price > 0 ? item.sale_price : item.price) * item.quantity,
            product_image: (item.image && item.image[0]) || ''
          }))
        };
        
        await sendOrderConfirmationEmail(emailData);
        
        // Send vendor notification email
        await sendVendorNotificationEmail(emailData);
      } catch (emailError) {
        console.error('Email sending error:', emailError);
      }

      toast.success('Payment successful! Order placed.', {
        position: "bottom-left",
        duration: 2000,
      });

      // Clear cart and redirect
      clearCart();
      navigate('/order-confirmation', { 
        state: { 
          orderId: orderId,
          orderDetails: {
            ...shippingInfo,
            total: total,
            items: cart
          }
        } 
      });
    } catch (error) {
      console.error('Error creating order:', error);
      toast.error('Failed to create order', {
        position: "bottom-left",
        duration: 3000,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleStripeCheckout = async () => {
    if (!validateForm(true)) return;
    
    setLoading(true);
    
    try {
      console.log('🔍 STRIPE CHECKOUT DEBUG - Starting checkout process...');
      console.log('🔍 Cart items:', cart);
      console.log('🔍 User:', user);
      console.log('🔍 Shipping info:', shippingInfo);
      
      // Run migrations first
      await tursoDb.migrateOrderItems();
      await tursoDb.migratePaymentIntents();

      // Create order in database first
      const orderData = {
        user_id: null, // Always null - we use Supabase auth, not Turso users table (prevents FK constraint)
        guest_email: user?.email || shippingInfo.email, // Logged user email OR guest custom email
        guest_name: `${shippingInfo.firstName} ${shippingInfo.lastName}`,
        total_amount: total,
        status: 'pending',
        shipping_address: JSON.stringify(shippingInfo)
      };
      
      console.log('🔍 Creating order with data:', orderData);
      const orderId = await tursoDb.createOrder(orderData);
      console.log('🔍 Order created with ID:', orderId);

      // Create order items
      for (const item of cart) {
        try {
          console.log('🔍 Processing cart item:', item);
          
          // Check if product exists before creating order item
          const productExists = await tursoDb.getProduct(item.id);
          if (!productExists) {
            console.error(`Product ${item.id} not found in database!`);
            throw new Error(`Product ${item.id} not found`);
          }
          
          const orderItemData = {
            order_id: orderId,
            product_id: item.id,
            quantity: item.quantity,
            price: item.sale_price && item.sale_price > 0 ? item.sale_price : item.price,
            unit_price: item.sale_price && item.sale_price > 0 ? item.sale_price : item.price,
            original_price: item.price,
            sale_price: item.sale_price
          };
          
          console.log('🔍 Creating order item:', orderItemData);
          await tursoDb.createOrderItem(orderItemData);
          console.log('🔍 Order item created successfully');
        } catch (error) {
          console.error(`❌ Failed to create order item for ${item.name}:`, error);
          throw error; // Rethrow to stop the process
        }
      }

      // Create Stripe checkout session
      const stripeEmail = user?.email || shippingInfo.email;
      console.log('🔍 DEBUG - Stripe checkout email:', stripeEmail);
      
      const response = await fetch('/api/create-checkout-session', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          items: cart.map(item => ({
            name: item.name,
            price: Math.round((item.sale_price && item.sale_price > 0 ? item.sale_price : item.price) * 100), // Convert to cents
            quantity: item.quantity,
            image: (item.image && item.image[0]) || ''
          })),
          orderId: orderId,
          customerEmail: stripeEmail,
          shippingAddress: shippingInfo
        }),
      });

      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error || 'Failed to create checkout session');
      }

      // Redirect to Stripe Checkout - use LIVE key for production
      const stripe = (await import('@stripe/stripe-js')).loadStripe('pk_live_51Q3Ly1H2ZZidYodhRWBt1DFErMsX1zbc7j6g7BQi9vzxkQqBOvNoTWrB4updPKPo2jAY3BNbpWFeHmLSdIYsnhPt00Siy5n4J3');
      const stripeInstance = await stripe;
      
      if (stripeInstance) {
        const { error } = await stripeInstance.redirectToCheckout({
          sessionId: data.sessionId,
        });
        
        if (error) {
          throw new Error(error.message);
        }
      } else {
        throw new Error('Failed to load Stripe');
      }
      
    } catch (error) {
      console.error('Error creating checkout session:', error);
      toast.error('Failed to redirect to payment: ' + (error?.message || 'Unknown error'));
    } finally {
      setLoading(false);
    }
  };

  const handleShippingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Only handle cash payments here, Stripe handled by handleStripeCheckout
    if (paymentMethod === 'cash') {
      if (!validateForm(true)) return;
      await handleOrderCreation();
    }
  };


  // Force recalculation of prices to get latest values
  const subtotal = getTotalPrice();
  const shipping = 0; // Always free shipping
  const total = subtotal + shipping;

  return (
    <div className="min-h-screen bg-gray-50" style={{ fontFamily: "'NectoMono', monospace" }}>
      {/* Header */}
      <div className="bg-white border-b">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <Button 
            variant="ghost" 
            onClick={() => navigate(-1)}
            className="mb-4"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            <span style={{ fontFamily: "'Inter', sans-serif" }}>{t.backToCart}</span>
          </Button>
        </div>
      </div>

      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid lg:grid-cols-2 gap-8">
          {/* Left Column - Forms */}
          <div className="space-y-6">
            {/* Shipping Information Form */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2" style={{ fontFamily: "'Inter', sans-serif" }}>
                    <MapPin className="w-5 h-5" />
                    {t.shippingAddress}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleShippingSubmit} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="firstName" style={{ fontFamily: "'Inter', sans-serif" }}>{t.firstName} *</Label>
                      <Input
                        id="firstName"
                        value={shippingInfo.firstName}
                        onChange={(e) => handleInputChange('firstName', e.target.value)}
                        required
                        style={{ fontFamily: "'Inter', sans-serif" }}
                      />
                    </div>
                    <div>
                      <Label htmlFor="lastName" style={{ fontFamily: "'Inter', sans-serif" }}>{t.lastName} *</Label>
                      <Input
                        id="lastName"
                        value={shippingInfo.lastName}
                        onChange={(e) => handleInputChange('lastName', e.target.value)}
                        required
                        style={{ fontFamily: "'Inter', sans-serif" }}
                      />
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="email" style={{ fontFamily: "'Inter', sans-serif" }}>{t.email} *</Label>
                    <Input
                      id="email"
                      type="email"
                      value={shippingInfo.email}
                      onChange={(e) => handleInputChange('email', e.target.value)}
                      placeholder={user ? user.email : t.email}
                      readOnly={!!user}
                      disabled={!!user}
                      className={user ? "bg-gray-100 cursor-not-allowed" : ""}
                      required
                      style={{ fontFamily: "'Inter', sans-serif" }}
                    />
                    {user && (
                      <p className="text-xs text-gray-500 mt-1" style={{ fontFamily: "'Inter', sans-serif" }}>
                        {t.usingLoggedEmail}
                      </p>
                    )}
                  </div>

                  <div>
                    <Label htmlFor="phone" style={{ fontFamily: "'Inter', sans-serif" }}>{t.phone || 'Phone'} *</Label>
                    <Input
                      id="phone"
                      type="tel"
                      value={shippingInfo.phone}
                      onChange={(e) => handleInputChange('phone', e.target.value)}
                      required
                      style={{ fontFamily: "'Inter', sans-serif" }}
                    />
                  </div>

                  <div>
                    <Label htmlFor="address" style={{ fontFamily: "'Inter', sans-serif" }}>{t.address} *</Label>
                    <Input
                      id="address"
                      value={shippingInfo.address}
                      onChange={(e) => handleInputChange('address', e.target.value)}
                      placeholder={t.address}
                      required
                      style={{ fontFamily: "'Inter', sans-serif" }}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="city" style={{ fontFamily: "'Inter', sans-serif" }}>{t.city} *</Label>
                      <Input
                        id="city"
                        value={shippingInfo.city}
                        onChange={(e) => handleInputChange('city', e.target.value)}
                        required
                        style={{ fontFamily: "'Inter', sans-serif" }}
                      />
                    </div>
                    <div>
                      <Label htmlFor="postalCode" style={{ fontFamily: "'Inter', sans-serif" }}>{t.postalCode} *</Label>
                      <Input
                        id="postalCode"
                        value={shippingInfo.postalCode}
                        onChange={(e) => handleInputChange('postalCode', e.target.value)}
                        required
                        style={{ fontFamily: "'Inter', sans-serif" }}
                      />
                    </div>
                  </div>

                  {/* Payment Method Selection */}
                  <div className="pt-6 border-t">
                    <Label className="text-base font-medium" style={{ fontFamily: "'Inter', sans-serif" }}>{t.paymentMethod}</Label>
                    <div className="mt-3 space-y-3">
                      <label className="flex items-center space-x-3 cursor-pointer p-3 border rounded-lg hover:bg-gray-50">
                        <input
                          type="radio"
                          name="paymentMethod"
                          value="stripe"
                          checked={paymentMethod === 'stripe'}
                          onChange={(e) => setPaymentMethod(e.target.value as 'stripe' | 'cash')}
                          className="text-blue-600"
                        />
                        <CreditCard className="w-5 h-5 text-gray-400" />
                        <div>
                          <div className="font-medium" style={{ fontFamily: "'Inter', sans-serif" }}>{t.creditCard}</div>
                          <div className="text-sm text-gray-500" style={{ fontFamily: "'Inter', sans-serif" }}>{t.securePayment}</div>
                        </div>
                      </label>
                      
                      <label className="flex items-center space-x-3 cursor-pointer p-3 border rounded-lg hover:bg-gray-50">
                        <input
                          type="radio"
                          name="paymentMethod"
                          value="cash"
                          checked={paymentMethod === 'cash'}
                          onChange={(e) => setPaymentMethod(e.target.value as 'stripe' | 'cash')}
                          className="text-blue-600"
                        />
                        <MapPin className="w-5 h-5 text-gray-400" />
                        <div>
                          <div className="font-medium" style={{ fontFamily: "'Inter', sans-serif" }}>{t.cashOnDelivery}</div>
                          <div className="text-sm text-gray-500" style={{ fontFamily: "'Inter', sans-serif" }}>{t.payOnReceive}</div>
                        </div>
                      </label>
                    </div>
                  </div>

                  {/* Stripe Card Payment */}
                  {paymentMethod === 'stripe' && (
                    <div className="pt-6 border-t">
                      <Label className="text-base font-medium mb-4 block" style={{ fontFamily: "'Inter', sans-serif" }}>{t.paymentDetails}</Label>
                      {!validateForm(false) ? (
                        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 mb-4">
                          <p className="text-sm text-yellow-800" style={{ fontFamily: "'Inter', sans-serif" }}>
                            💡 {t.fillShippingFirst}
                          </p>
                        </div>
                      ) : (
                        <div className="space-y-4">
                          <div className="bg-gray-50 p-4 rounded-lg">
                            <p className="text-sm text-gray-600 mb-3" style={{ fontFamily: "'Inter', sans-serif" }}>{t.enterCardDetails}</p>
                            <p className="text-xs text-gray-500 mb-4" style={{ fontFamily: "'Inter', sans-serif" }}>{t.testCard}</p>
                            <SimpleStripePayment
                              amount={total}
                              customerEmail={user?.email || shippingInfo.email}
                              customerName={`${shippingInfo.firstName} ${shippingInfo.lastName}`}
                              onSuccess={async (paymentIntentId) => {
                                console.log('✅ Payment successful:', paymentIntentId);
                                await handleStripePaymentSuccess(paymentIntentId);
                              }}
                              onError={(error) => {
                                console.error('❌ Payment error:', error);
                                toast.error(error || 'Payment failed', {
                                  position: "bottom-left",
                                  duration: 3000,
                                });
                              }}
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Cash Payment Button */}
                  {paymentMethod === 'cash' && (
                    <div className="pt-4">
                      <Button 
                        type="submit" 
                        disabled={loading}
                        className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3"
                        style={{ fontFamily: "'Inter', sans-serif" }}
                      >
                        {loading ? t.processingOrder : t.placeOrder}
                      </Button>
                    </div>
                  )}
                </form>
              </CardContent>
            </Card>
          </div>

          {/* Right Column - Order Summary */}
          <div>
            <Card className="sticky top-8">
              <CardHeader>
                <CardTitle style={{ fontFamily: "'Inter', sans-serif" }}>{t.orderSummary}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Cart Items */}
                <div className="space-y-3">
                  {cart.map((item) => {
                    const imageUrl = (item.image && item.image[0]) || (item.images && item.images[0]) || 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=150';
                    const displayPrice = item.sale_price && item.sale_price > 0 ? item.sale_price : item.price;
                    
                    return (
                      <div key={item.id} className="flex gap-3">
                        <img
                          src={imageUrl}
                          alt={item.name}
                          className="w-12 h-12 object-cover rounded"
                          onError={(e) => {
                            const target = e.target as HTMLImageElement;
                            target.src = 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=150';
                          }}
                        />
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-sm leading-tight" style={{ fontFamily: "'Inter', sans-serif" }}>
                            {item.name}
                          </p>
                          <p className="text-xs text-gray-500" style={{ fontFamily: "'Inter', sans-serif" }}>
                            {t.qty}: {item.quantity} × {displayPrice.toFixed(2)} EUR
                          </p>
                        </div>
                        <div className="text-sm font-medium" style={{ fontFamily: "'Inter', sans-serif" }}>
                          {(displayPrice * item.quantity).toFixed(2)} EUR
                        </div>
                      </div>
                    );
                  })}
                </div>

                <Separator />

                {/* Totals */}
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span style={{ fontFamily: "'Inter', sans-serif" }}>{t.subtotal}</span>
                    <span style={{ fontFamily: "'Inter', sans-serif" }}>{subtotal.toFixed(2)} EUR</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span style={{ fontFamily: "'Inter', sans-serif" }}>{t.shipping}</span>
                    <span style={{ fontFamily: "'Inter', sans-serif" }}>
                      {shipping === 0 ? t.free : `${shipping.toFixed(2)} EUR`}
                    </span>
                  </div>
                  <Separator />
                  <div className="flex justify-between font-bold">
                    <span style={{ fontFamily: "'Inter', sans-serif" }}>{t.total}</span>
                    <span style={{ fontFamily: "'Inter', sans-serif" }}>{total.toFixed(2)} EUR</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};