import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Package, Calendar, MapPin, Euro, ChevronDown, ChevronUp } from 'lucide-react';
import { useSupabaseAuth } from '@/context/SupabaseAuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { translateProductContent } from '@/utils/productTranslation';
import { tursoDb } from '@/integrations/turso/client';

interface Order {
  id: string;
  total_amount: number;
  status: string;
  shipping_address: string;
  created_at: string;
  guest_name: string;
  guest_email: string;
}

interface OrderItem {
  id: string;
  product_id: string;
  product_name: string;
  product_image: string;
  quantity: number;
  price: number;
  unit_price: number;
  sale_price?: number;
  original_price?: number;
}

interface UserOrdersSectionProps {
  isVisible: boolean;
  onClose: () => void;
}

const UserOrdersSection: React.FC<UserOrdersSectionProps> = ({ isVisible, onClose }) => {
  const { user } = useSupabaseAuth();
  const { t, currentLanguage } = useLanguage();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedOrders, setExpandedOrders] = useState<Set<string>>(new Set());
  const [orderItems, setOrderItems] = useState<{[key: string]: OrderItem[]}>({});

  useEffect(() => {
    if (!isVisible) return;

    const fetchOrders = async () => {
      if (!user?.email) {
        setLoading(false);
        return;
      }
      
      try {
        setLoading(true);
        const userOrders = await tursoDb.getOrders();
        
        // Filter orders by user email
        const filteredOrders = userOrders.filter(order => 
          order.guest_email === user.email
        );
        
        setOrders(filteredOrders);
      } catch (error) {
        console.error('Error fetching orders:', error);
        setOrders([]);
      } finally {
        setLoading(false);
      }
    };

    fetchOrders();
  }, [user, isVisible]);

  const getStatusBadge = (status: string) => {
    const variants = {
      pending: 'bg-yellow-100 text-yellow-800',
      processing: 'bg-blue-100 text-blue-800', 
      shipped: 'bg-purple-100 text-purple-800',
      delivered: 'bg-green-100 text-green-800',
      cancelled: 'bg-red-100 text-red-800'
    };
    
    return (
      <Badge className={`${variants[status as keyof typeof variants] || 'bg-gray-100 text-gray-800'}`}>
        {t(status as any) || status}
      </Badge>
    );
  };

  const toggleOrderExpansion = async (orderId: string) => {
    const newExpanded = new Set(expandedOrders);
    
    if (newExpanded.has(orderId)) {
      newExpanded.delete(orderId);
    } else {
      newExpanded.add(orderId);
      
      // Fetch order items if not already fetched
      if (!orderItems[orderId]) {
        try {
          console.log('Fetching order items for order:', orderId);
          const rawItems = await tursoDb.getOrderItems(orderId);
          console.log('Raw order items from DB:', rawItems);
          
          // Convert raw DB data to proper format
          const items: OrderItem[] = rawItems.map((rawItem: any) => ({
            id: rawItem.id,
            product_id: rawItem.product_id,
            product_name: rawItem.product_name || 'Unknown Product',
            product_image: rawItem.product_image || rawItem.image_url || '',
            quantity: Number(rawItem.quantity),
            price: Number(rawItem.price || rawItem.unit_price),
            unit_price: Number(rawItem.unit_price),
            sale_price: rawItem.sale_price ? Number(rawItem.sale_price) : undefined,
            original_price: rawItem.original_price ? Number(rawItem.original_price) : undefined,
          }));
          
          console.log('Formatted order items:', items);
          setOrderItems(prev => ({ ...prev, [orderId]: items }));
        } catch (error) {
          console.error('Error fetching order items:', error);
        }
      }
    }
    
    setExpandedOrders(newExpanded);
  };

  const getProductImage = (imageUrl: string) => {
    console.log('Getting product image for:', imageUrl);
    
    if (!imageUrl) {
      console.log('No image URL, using default');
      return 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=150&h=150&fit=crop';
    }
    
    // If it's already a direct URL
    if (imageUrl.startsWith('http')) {
      console.log('Direct URL:', imageUrl);
      return imageUrl;
    }
    
    // Try to parse as JSON (for array of images)
    try {
      const images = JSON.parse(imageUrl);
      if (Array.isArray(images) && images.length > 0) {
        console.log('Parsed JSON array, using first image:', images[0]);
        return images[0];
      }
      console.log('Parsed JSON but not valid array, using as is:', imageUrl);
      return imageUrl;
    } catch {
      console.log('Not JSON, using direct:', imageUrl);
      return imageUrl;
    }
  };

  if (!isVisible) return null;

  return (
    <div 
      className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div 
        className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        style={{ fontFamily: "'NectoMono', monospace" }}
      >
        <div className="flex justify-between items-center p-6 border-b">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">{t('myOrdersTitle')}</h2>
          </div>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700 text-xl font-bold"
          >
            ×
          </button>
        </div>

        <div className="overflow-y-auto p-6" style={{ maxHeight: 'calc(90vh - 120px)' }}>
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full"></div>
            </div>
          ) : orders.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12">
              <Package className="h-16 w-16 text-gray-300 mb-4" />
              <h3 className="text-xl font-semibold text-gray-900 mb-2">{t('noOrders')}</h3>
              <p className="text-gray-600 text-center max-w-md mb-6">
                {t('noOrders')}
              </p>
              <button
                onClick={onClose}
                className="bg-[rgba(226,226,226,1)] flex items-center justify-center gap-2 text-base text-black font-normal px-6 py-3 border-[rgba(209,209,209,1)] border hover:bg-[rgba(216,216,216,1)] transition-colors"
              >
                {t('continueToCheckout')}
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {orders.map((order) => {
                let shippingAddress = {};
                try {
                  shippingAddress = JSON.parse(order.shipping_address);
                } catch (e) {
                  console.error('Error parsing shipping address:', e);
                }

                const isExpanded = expandedOrders.has(order.id);

                return (
                  <Card key={order.id}>
                    <CardHeader>
                      <div className="flex justify-between items-start">
                        <div>
                          <CardTitle className="text-lg font-light">
                            {t('orderNumber')}{order.id.slice(-8)}
                          </CardTitle>
                          <div className="flex items-center gap-2 mt-1">
                            <Calendar className="w-4 h-4 text-gray-500" />
                            <span className="text-sm text-gray-600">
                              {new Date(order.created_at).toLocaleDateString()}
                            </span>
                          </div>
                        </div>
                        <div className="flex flex-col items-end gap-2">
                          {getStatusBadge(order.status)}
                          <div className="flex items-center gap-1">
                            <Euro className="w-4 h-4 text-[rgba(173,29,24,1)]" />
                            <span className="text-lg font-light text-[rgba(173,29,24,1)]">
                              {order.total_amount.toFixed(2)}
                            </span>
                          </div>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        <div className="flex items-start gap-2">
                          <MapPin className="w-4 h-4 text-gray-500 mt-0.5" />
                          <div className="text-sm text-gray-600">
                            <p className="font-medium">{shippingAddress.firstName} {shippingAddress.lastName}</p>
                            <p>{shippingAddress.address}</p>
                            <p>{shippingAddress.city}, {shippingAddress.postalCode}</p>
                            <p>{shippingAddress.country}</p>
                            {shippingAddress.phone && (
                              <p className="mt-1">📞 {shippingAddress.phone}</p>
                            )}
                          </div>
                        </div>
                        
                        {/* Show Items Button */}
                        <button
                          onClick={() => toggleOrderExpansion(order.id)}
                          className="flex items-center gap-2 text-sm text-blue-600 hover:text-blue-700 transition-colors"
                        >
                          {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                          {isExpanded ? t('close') : t('viewOrder')}
                        </button>
                        
                        {/* Order Items */}
                        {isExpanded && (
                          <div className="mt-4 pt-4 border-t border-gray-200">
                            <h4 className="font-medium text-sm text-gray-900 mb-3">{t('orderSummary')}:</h4>
                            {orderItems[order.id] && orderItems[order.id].length > 0 ? (
                              <div className="space-y-3">
                                {orderItems[order.id].map((item) => (
                                <div key={item.id} className="flex items-start gap-3">
                                  <img
                                    src={getProductImage(item.product_image)}
                                    alt={item.product_name}
                                    className="w-12 h-12 object-cover rounded"
                                    onError={(e) => {
                                      const target = e.target as HTMLImageElement;
                                      target.src = 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=150&h=150&fit=crop';
                                    }}
                                  />
                                  <div className="flex-1 min-w-0">
                                    <p className="font-light text-sm text-gray-900">
                                      {item.product_name}
                                    </p>
                                    <div className="flex items-center justify-between mt-1">
                                      <div className="text-xs text-gray-500">
                                        {/* Show sale price info if current product has sale price and order was made with sale price */}
                                        {item.sale_price && item.sale_price > 0 && item.original_price && 
                                         item.price == item.sale_price && item.sale_price < item.original_price ? (
                                          <>
                                            <span className="line-through">{t('quantity')}: {item.quantity} × {item.original_price.toFixed(2)} EUR</span>
                                            <br />
                                            <span>{t('quantity')}: {item.quantity} × {item.price.toFixed(2)} EUR ({t('salePrice')})</span>
                                          </>
                                        ) : (
                                          <span>{t('quantity')}: {item.quantity} × {item.price.toFixed(2)} EUR</span>
                                        )}
                                      </div>
                                      <div className="text-sm font-light text-[rgba(173,29,24,1)] text-right">
                                        {/* Show sale price total if order was made with sale price */}
                                        {item.sale_price && item.sale_price > 0 && item.original_price && 
                                         item.price == item.sale_price && item.sale_price < item.original_price ? (
                                          <>
                                            <span className="text-gray-500 line-through text-xs block">
                                              {(item.original_price * item.quantity).toFixed(2)} EUR
                                            </span>
                                            <span>
                                              {(item.price * item.quantity).toFixed(2)} EUR
                                            </span>
                                          </>
                                        ) : (
                                          <span>
                                            {(item.price * item.quantity).toFixed(2)} EUR
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              ))}
                              </div>
                            ) : (
                              <div className="text-center py-4 text-gray-500">
                                <p className="text-sm">{t('noResults')}</p>
                                <p className="text-xs mt-1">{t('orderNumber')} {order.id}</p>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default UserOrdersSection;