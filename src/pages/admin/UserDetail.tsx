import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { turso } from '@/integrations/turso/client';
import { toast } from 'sonner';
import { 
  ArrowLeft,
  User,
  Mail,
  Phone,
  MapPin,
  Calendar,
  Package,
  ShoppingCart,
  CreditCard,
  CheckCircle,
  XCircle,
  Clock,
  Truck
} from 'lucide-react';
import { Button } from '@/components/ui/button';

interface Order {
  id: string;
  user_id?: string;
  guest_email?: string;
  guest_name?: string;
  total_amount: number;
  status: string;
  shipping_address: string;
  created_at: string;
  updated_at: string;
  items?: OrderItem[];
}

interface OrderItem {
  id: string;
  order_id: string;
  product_id: string;
  product_name?: string;
  product_image?: string;
  quantity: number;
  unit_price: number;
  total_price: number;
  sale_price?: number;
  original_price?: number;
}

interface UserData {
  email: string;
  name: string;
  totalOrders: number;
  totalSpent: number;
  lastOrderDate: string;
  orders: Order[];
  phone?: string;
  address?: string;
  city?: string;
  country?: string;
}

const UserDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState<UserData | null>(null);
  const [loading, setLoading] = useState(true);
  const [expandedOrders, setExpandedOrders] = useState<Set<string>>(new Set());

  useEffect(() => {
    fetchUserData();
  }, [id]);

  const fetchUserData = async () => {
    try {
      setLoading(true);
      
      // Check if user data was passed via navigation state
      if (location.state?.user) {
        const userData = location.state.user as UserData;
        
        // Fetch order items for each order
        const ordersWithItems = await Promise.all(
          userData.orders.map(async (order) => {
            try {
              const itemsResult = await turso.execute({
                sql: `
                  SELECT oi.*, p.name as product_name, p.image_url as product_image, p.sale_price, p.price as original_price
                  FROM order_items oi
                  LEFT JOIN products p ON oi.product_id = p.id
                  WHERE oi.order_id = ?
                `,
                args: [order.id]
              });
              
              const items = itemsResult.rows.map(row => {
                // Parse image URL if it's JSON
                let imageUrl = row.product_image;
                try {
                  if (imageUrl && imageUrl.startsWith('[')) {
                    const images = JSON.parse(imageUrl);
                    imageUrl = images[0] || '';
                  }
                } catch (e) {
                  // Keep as is if not JSON
                }
                
                return {
                  ...row,
                  product_image: imageUrl
                } as OrderItem;
              });
              
              return { ...order, items };
            } catch (error) {
              console.error(`Error fetching items for order ${order.id}:`, error);
              return { ...order, items: [] };
            }
          })
        );
        
        setUser({ ...userData, orders: ordersWithItems });
      } else {
        // Fetch user data from database based on email
        const userEmail = decodeURIComponent(id || '');
        
        const ordersResult = await turso.execute({
          sql: `
            SELECT * FROM orders 
            WHERE guest_email = ? OR user_id = ?
            ORDER BY created_at DESC
          `,
          args: [userEmail, userEmail]
        });
        
        if (ordersResult.rows.length === 0) {
          toast.error('No orders found for this user');
          navigate('/admin/users');
          return;
        }
        
        const orders = ordersResult.rows as Order[];
        
        // Parse first order's shipping address for user info
        let userInfo = {
          name: orders[0].guest_name || 'Unknown User',
          phone: '',
          address: '',
          city: '',
          country: ''
        };
        
        try {
          if (orders[0].shipping_address) {
            const shippingData = typeof orders[0].shipping_address === 'string'
              ? JSON.parse(orders[0].shipping_address)
              : orders[0].shipping_address;
            
            userInfo = {
              name: `${shippingData.firstName || ''} ${shippingData.lastName || ''}`.trim() || userInfo.name,
              phone: shippingData.phone || '',
              address: shippingData.address || '',
              city: shippingData.city || '',
              country: shippingData.country || ''
            };
          }
        } catch (e) {
          console.warn('Could not parse shipping address:', e);
        }
        
        // Fetch order items for each order
        const ordersWithItems = await Promise.all(
          orders.map(async (order) => {
            try {
              const itemsResult = await turso.execute({
                sql: `
                  SELECT oi.*, p.name as product_name, p.image_url as product_image, p.sale_price, p.price as original_price
                  FROM order_items oi
                  LEFT JOIN products p ON oi.product_id = p.id
                  WHERE oi.order_id = ?
                `,
                args: [order.id]
              });
              
              const items = itemsResult.rows.map(row => {
                // Parse image URL if it's JSON
                let imageUrl = row.product_image;
                try {
                  if (imageUrl && imageUrl.startsWith('[')) {
                    const images = JSON.parse(imageUrl);
                    imageUrl = images[0] || '';
                  }
                } catch (e) {
                  // Keep as is if not JSON
                }
                
                return {
                  ...row,
                  product_image: imageUrl
                } as OrderItem;
              });
              
              return { ...order, items };
            } catch (error) {
              console.error(`Error fetching items for order ${order.id}:`, error);
              return { ...order, items: [] };
            }
          })
        );
        
        // Calculate totals
        const totalSpent = orders.reduce((sum, order) => sum + Number(order.total_amount || 0), 0);
        
        setUser({
          email: userEmail,
          name: userInfo.name,
          totalOrders: orders.length,
          totalSpent,
          lastOrderDate: orders[0].created_at,
          orders: ordersWithItems,
          phone: userInfo.phone,
          address: userInfo.address,
          city: userInfo.city,
          country: userInfo.country
        });
      }
      
    } catch (error) {
      console.error('Error fetching user data:', error);
      toast.error('Failed to fetch user data');
      navigate('/admin/users');
    } finally {
      setLoading(false);
    }
  };

  const toggleOrderExpansion = (orderId: string) => {
    setExpandedOrders(prev => {
      const newSet = new Set(prev);
      if (newSet.has(orderId)) {
        newSet.delete(orderId);
      } else {
        newSet.add(orderId);
      }
      return newSet;
    });
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending':
        return <Clock className="h-4 w-4" />;
      case 'paid':
        return <CreditCard className="h-4 w-4" />;
      case 'processing':
        return <Package className="h-4 w-4" />;
      case 'shipped':
        return <Truck className="h-4 w-4" />;
      case 'delivered':
        return <CheckCircle className="h-4 w-4" />;
      case 'cancelled':
        return <XCircle className="h-4 w-4" />;
      default:
        return <Clock className="h-4 w-4" />;
    }
  };

  const getStatusColor = (status: string) => {
    const statusColors = {
      pending: 'bg-yellow-100 text-yellow-800',
      paid: 'bg-green-100 text-green-800',
      processing: 'bg-blue-100 text-blue-800',
      shipped: 'bg-purple-100 text-purple-800',
      delivered: 'bg-green-100 text-green-800',
      cancelled: 'bg-red-100 text-red-800'
    };
    return statusColors[status] || 'bg-gray-100 text-gray-800';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <div className="text-center">
          <div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full mx-auto"></div>
          <p className="mt-2 text-gray-600">Loading user details...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-600">User not found</p>
        <Button
          onClick={() => navigate('/admin/users')}
          className="mt-4"
        >
          Back to Users
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate('/admin/users')}
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Users
        </Button>
      </div>

      {/* User Info Card */}
      <div className="bg-white rounded-lg shadow-sm border p-6">
        <div className="flex items-start justify-between">
          <div className="flex items-start gap-4">
            <div className="h-16 w-16 rounded-full bg-gray-200 flex items-center justify-center">
              <User className="h-8 w-8 text-gray-600" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-gray-900">{user.name}</h2>
              <div className="mt-2 space-y-1">
                <div className="flex items-center gap-2 text-gray-600">
                  <Mail className="h-4 w-4" />
                  <span>{user.email}</span>
                </div>
                {user.phone && (
                  <div className="flex items-center gap-2 text-gray-600">
                    <Phone className="h-4 w-4" />
                    <span>{user.phone}</span>
                  </div>
                )}
                {(user.address || user.city) && (
                  <div className="flex items-center gap-2 text-gray-600">
                    <MapPin className="h-4 w-4" />
                    <span>
                      {[user.address, user.city, user.country]
                        .filter(Boolean)
                        .join(', ')}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
          <div className="text-right">
            <div className="space-y-2">
              <div>
                <p className="text-sm text-gray-500">Total Orders</p>
                <p className="text-2xl font-bold text-gray-900">{user.totalOrders}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Total Spent</p>
                <p className="text-2xl font-bold text-gray-900">€{user.totalSpent.toFixed(2)}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Orders Section */}
      <div className="bg-white rounded-lg shadow-sm border">
        <div className="px-6 py-4 border-b">
          <h3 className="text-lg font-semibold text-gray-900">
            Order History ({user.orders.length})
          </h3>
        </div>
        
        <div className="divide-y divide-gray-200">
          {user.orders.map((order) => (
            <div key={order.id} className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-gray-900">
                        Order #{order.id.slice(0, 8)}
                      </span>
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(order.status)}`}>
                        {getStatusIcon(order.status)}
                        <span className="ml-1">{order.status}</span>
                      </span>
                    </div>
                    <p className="text-sm text-gray-500 mt-1">
                      {formatDate(order.created_at)}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <p className="text-sm text-gray-500">Total</p>
                    <p className="text-lg font-semibold text-gray-900">
                      €{Number(order.total_amount).toFixed(2)}
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => toggleOrderExpansion(order.id)}
                  >
                    {expandedOrders.has(order.id) ? 'Hide' : 'Show'} Items
                  </Button>
                </div>
              </div>
              
              {/* Order Items */}
              {expandedOrders.has(order.id) && order.items && order.items.length > 0 && (
                <div className="mt-4 border-t pt-4">
                  <div className="space-y-3">
                    {order.items.map((item) => (
                      <div key={item.id} className="flex items-center gap-4">
                        {item.product_image && (
                          <img
                            src={item.product_image}
                            alt={item.product_name}
                            className="h-12 w-12 rounded object-cover"
                          />
                        )}
                        <div className="flex-1">
                          <p className="text-sm font-medium text-gray-900">
                            {item.product_name || 'Unknown Product'}
                          </p>
                          <div className="text-sm text-gray-500">
                            {/* Show sale price if order was made with sale price */}
                            {item.sale_price && item.sale_price > 0 && item.original_price && 
                             item.unit_price == item.sale_price && item.sale_price < item.original_price ? (
                              <>
                                <p className="line-through">Quantity: {item.quantity} × €{Number(item.original_price).toFixed(2)}</p>
                                <p>Quantity: {item.quantity} × €{Number(item.unit_price).toFixed(2)} (Sale Price)</p>
                              </>
                            ) : (
                              <p>Quantity: {item.quantity} × €{Number(item.unit_price).toFixed(2)}</p>
                            )}
                          </div>
                        </div>
                        <div className="text-right">
                          {/* Show sale total if order was made with sale price */}
                          {item.sale_price && item.sale_price > 0 && item.original_price && 
                           item.unit_price == item.sale_price && item.sale_price < item.original_price ? (
                            <>
                              <p className="text-xs text-gray-400 line-through">
                                €{Number(item.original_price * item.quantity).toFixed(2)}
                              </p>
                              <p className="text-sm font-medium text-green-600">
                                €{Number(item.unit_price * item.quantity).toFixed(2)}
                              </p>
                            </>
                          ) : (
                            <p className="text-sm font-medium text-gray-900">
                              €{Number(item.total_price).toFixed(2)}
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                  
                  {/* Shipping Address for this order */}
                  <div className="mt-4 pt-4 border-t bg-gray-50 rounded p-3">
                    <p className="text-sm font-medium text-gray-700 mb-2">Shipping Address:</p>
                    {(() => {
                      try {
                        const shipping = typeof order.shipping_address === 'string' 
                          ? JSON.parse(order.shipping_address) 
                          : order.shipping_address;
                        
                        return (
                          <div className="text-sm text-gray-600 space-y-1">
                            <p>{shipping.firstName} {shipping.lastName}</p>
                            <p>{shipping.address}</p>
                            <p>{shipping.city}, {shipping.postalCode}</p>
                            <p>{shipping.country}</p>
                            <div className="pt-2 border-t mt-2">
                              <p>📧 {shipping.email}</p>
                              <p>📞 {shipping.phone}</p>
                            </div>
                          </div>
                        );
                      } catch (e) {
                        return <p className="text-sm text-gray-500">Shipping address not available</p>;
                      }
                    })()}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default UserDetail;