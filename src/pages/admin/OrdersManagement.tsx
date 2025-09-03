import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ShoppingCart, Eye, Package, Truck, CheckCircle, XCircle, RefreshCw, Clock, CreditCard } from 'lucide-react';
import { turso } from '@/integrations/turso/client';
import { sendOrderStatusEmail } from '@/utils/emailService';
import { toast } from 'sonner';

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

const OrdersManagement = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [showOrderDetails, setShowOrderDetails] = useState(false);

  // Status colors and icons
  const getStatusConfig = (status: string) => {
    switch (status) {
      case 'pending':
        return { color: 'bg-yellow-100 text-yellow-800', icon: Clock };
      case 'processing':
        return { color: 'bg-blue-100 text-blue-800', icon: Package };
      case 'shipped':
        return { color: 'bg-purple-100 text-purple-800', icon: Truck };
      case 'delivered':
        return { color: 'bg-green-100 text-green-800', icon: CheckCircle };
      case 'cancelled':
        return { color: 'bg-red-100 text-red-800', icon: XCircle };
      default:
        return { color: 'bg-gray-100 text-gray-800', icon: Package };
    }
  };

  // Fetch orders from Turso
  const fetchOrders = async () => {
    try {
      setLoading(true);
      console.log('Fetching orders from Turso...');
      
      const result = await turso.execute(`
        SELECT * FROM orders 
        ORDER BY created_at DESC
      `);
      
      const ordersData = result.rows as Order[];
      
      // Fetch order items for each order
      const ordersWithItems = await Promise.all(
        ordersData.map(async (order) => {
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
      
      console.log(`Fetched ${ordersWithItems.length} orders`);
      setOrders(ordersWithItems);
      
    } catch (error) {
      console.error('Error fetching orders:', error);
      toast.error('Failed to load orders');
    } finally {
      setLoading(false);
    }
  };

  // Update order status
  const updateOrderStatus = async (orderId: string, newStatus: string) => {
    try {
      console.log(`Updating order ${orderId} to status ${newStatus}`);
      
      await turso.execute({
        sql: `UPDATE orders SET status = ?, updated_at = ? WHERE id = ?`,
        args: [newStatus, new Date().toISOString(), orderId]
      });
      
      // Update local state
      setOrders(prevOrders =>
        prevOrders.map(order =>
          order.id === orderId 
            ? { ...order, status: newStatus, updated_at: new Date().toISOString() } 
            : order
        )
      );

      // Send status update email
      try {
        console.log('Sending status update email...');
        const orderToUpdate = orders.find(order => order.id === orderId);
        if (orderToUpdate) {
          const customerInfo = getCustomerInfo(orderToUpdate);
          
          console.log('DEBUG - Customer Info:', {
            name: customerInfo.name,
            email: customerInfo.email,
            shippingData: customerInfo.shippingData,
            shippingEmail: customerInfo.shippingData?.email,
            guest_email: orderToUpdate.guest_email
          });
          
          const emailData = {
            orderNumber: orderId.slice(0, 8),
            customerEmail: customerInfo.shippingData?.email || customerInfo.email || orderToUpdate.guest_email,
            customerName: customerInfo.name,
            totalAmount: Number(orderToUpdate.total_amount),
            orderDate: orderToUpdate.created_at,
            status: newStatus,
            shippingAddress: customerInfo.shippingData || {
              firstName: customerInfo.name.split(' ')[0] || '',
              lastName: customerInfo.name.split(' ').slice(1).join(' ') || '',
              address: '',
              city: '',
              postalCode: '',
              country: '',
              phone: ''
            },
            items: orderToUpdate.items?.map(item => ({
              product_name: item.product_name || 'Unknown Product',
              quantity: item.quantity,
              unit_price: item.unit_price,
              total_price: item.total_price,
              product_image: item.product_image
            })) || []
          };
          
          const emailResult = await sendOrderStatusEmail(emailData);
          if (emailResult.success) {
            console.log('Status update email sent successfully');
            toast.success(`Order status updated and customer notified via email`);
          } else {
            console.warn('Failed to send status update email:', emailResult.error);
            toast.success(`Order status updated to ${newStatus}`);
          }
        }
      } catch (emailError) {
        console.error('Email sending error:', emailError);
        toast.success(`Order status updated to ${newStatus}`);
      }
      
    } catch (error) {
      console.error('Error updating order status:', error);
      toast.error('Failed to update order status');
    }
  };

  const handleViewOrderDetails = (order: Order) => {
    setSelectedOrder(order);
    setShowOrderDetails(true);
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

  // Get customer info
  const getCustomerInfo = (order: Order) => {
    try {
      if (order.shipping_address) {
        const shippingData = typeof order.shipping_address === 'string'
          ? JSON.parse(order.shipping_address)
          : order.shipping_address;
        
        const name = order.guest_name || 
          `${shippingData.firstName || ''} ${shippingData.lastName || ''}`.trim() || 
          'Unknown Customer';
        
        const email = order.guest_email || shippingData.email || order.user_id || 'No email';
        
        return { name, email, shippingData };
      }
    } catch (e) {
      console.warn('Could not parse shipping address:', e);
    }
    
    return {
      name: order.guest_name || 'Unknown Customer',
      email: order.guest_email || order.user_id || 'No email',
      shippingData: null
    };
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h1 className="text-3xl font-bold text-gray-900">Orders Management</h1>
        </div>
        <div className="text-center py-12">
          <div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full mx-auto"></div>
          <p className="mt-2 text-gray-600">Loading orders...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Orders Management</h1>
          <p className="text-gray-600">View and manage all customer orders</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-sm text-gray-500">
            Total Orders: <span className="font-medium">{orders.length}</span>
          </div>
          <Button 
            onClick={fetchOrders} 
            variant="outline"
            disabled={loading}
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      </div>

      {orders.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <ShoppingCart className="h-16 w-16 text-gray-300 mb-4" />
            <h3 className="text-xl font-semibold text-gray-900 mb-2">No orders yet</h3>
            <p className="text-gray-600 text-center max-w-md">
              When customers place orders, they will appear here for you to manage.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6">
          {orders.map((order) => {
            const statusConfig = getStatusConfig(order.status);
            const StatusIcon = statusConfig.icon;
            const customerInfo = getCustomerInfo(order);

            return (
              <Card key={order.id} className="overflow-hidden">
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <CardTitle className="text-lg flex items-center gap-2">
                        Order #{order.id.slice(0, 8)}
                        <Badge className={statusConfig.color}>
                          <StatusIcon className="w-3 h-3 mr-1" />
                          {order.status}
                        </Badge>
                      </CardTitle>
                      <CardDescription>
                        {customerInfo.name} • {customerInfo.email} • {formatDate(order.created_at)}
                      </CardDescription>
                    </div>
                    <div className="text-right">
                      {(() => {
                        // Calculate actual total from order items (considering sale prices)
                        const actualTotal = order.items?.reduce((sum, item) => {
                          return sum + (Number(item.unit_price) * Number(item.quantity));
                        }, 0) || Number(order.total_amount);
                        
                        // Check if any items have sale prices
                        const hasSaleItems = order.items?.some(item => 
                          item.sale_price && item.sale_price > 0 && item.original_price && 
                          item.unit_price == item.sale_price && item.sale_price < item.original_price
                        );
                        
                        // Calculate original total if there are sale items
                        const originalTotal = order.items?.reduce((sum, item) => {
                          const price = (item.sale_price && item.sale_price > 0 && item.original_price && 
                                        item.unit_price == item.sale_price && item.sale_price < item.original_price) 
                                        ? item.original_price : item.unit_price;
                          return sum + (Number(price) * Number(item.quantity));
                        }, 0) || actualTotal;
                        
                        return (
                          <>
                            {hasSaleItems && originalTotal > actualTotal ? (
                              <>
                                <div className="text-lg text-gray-500 line-through">
                                  €{originalTotal.toFixed(2)}
                                </div>
                                <div className="text-2xl font-bold text-green-600">
                                  €{actualTotal.toFixed(2)}
                                </div>
                              </>
                            ) : (
                              <div className="text-2xl font-bold text-green-600">
                                €{actualTotal.toFixed(2)}
                              </div>
                            )}
                            <div className="text-sm text-gray-500">
                              {order.items?.length || 0} items
                            </div>
                          </>
                        );
                      })()}
                    </div>
                  </div>
                </CardHeader>

                <CardContent>
                  <div className="space-y-4">
                    {/* Shipping Address */}
                    {customerInfo.shippingData && (
                      <div className="bg-gray-50 rounded-lg p-4">
                        <h4 className="font-medium mb-2">Shipping Address</h4>
                        <div className="text-sm text-gray-600">
                          <p>{customerInfo.shippingData.firstName} {customerInfo.shippingData.lastName}</p>
                          <p>{customerInfo.shippingData.address}</p>
                          <p>{customerInfo.shippingData.city}, {customerInfo.shippingData.postalCode}</p>
                          <p>{customerInfo.shippingData.country}</p>
                          <p className="mt-1">📧 {customerInfo.shippingData.email}</p>
                          <p>📞 {customerInfo.shippingData.phone}</p>
                        </div>
                      </div>
                    )}

                    {/* Actions */}
                    <div className="flex items-center gap-4 pt-2">
                      <div className="flex items-center gap-2">
                        <label className="text-sm font-medium">Status:</label>
                        <Select
                          value={order.status}
                          onValueChange={(value) => updateOrderStatus(order.id, value)}
                        >
                          <SelectTrigger className="w-32">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="pending">Pending</SelectItem>
                            <SelectItem value="processing">Processing</SelectItem>
                            <SelectItem value="shipped">Shipped</SelectItem>
                            <SelectItem value="delivered">Delivered</SelectItem>
                            <SelectItem value="cancelled">Cancelled</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => handleViewOrderDetails(order)}
                      >
                        <Eye className="w-4 h-4 mr-2" />
                        View Details
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Order Details Modal */}
      {showOrderDetails && selectedOrder && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50"
          onClick={() => setShowOrderDetails(false)}
        >
          <div 
            className="bg-white rounded-lg p-6 w-full max-w-4xl mx-4 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-semibold">Order Details - #{selectedOrder.id.slice(0, 8)}</h3>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowOrderDetails(false)}
              >
                ×
              </Button>
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Order Information */}
              <div className="space-y-4">
                <h4 className="font-medium text-lg border-b pb-2">Order Information</h4>
                
                {(() => {
                  const customerInfo = getCustomerInfo(selectedOrder);
                  const statusConfig = getStatusConfig(selectedOrder.status);
                  const StatusIcon = statusConfig.icon;
                  
                  return (
                    <>
                      <div>
                        <label className="block text-sm font-medium text-gray-700">Order ID</label>
                        <p className="text-sm text-gray-900 font-mono">{selectedOrder.id}</p>
                      </div>
                      
                      <div>
                        <label className="block text-sm font-medium text-gray-700">Customer</label>
                        <p className="text-sm text-gray-900">{customerInfo.name}</p>
                        <p className="text-sm text-gray-500">{customerInfo.email}</p>
                      </div>
                      
                      <div>
                        <label className="block text-sm font-medium text-gray-700">Status</label>
                        <div className="flex items-center gap-2">
                          <Badge className={statusConfig.color}>
                            <StatusIcon className="w-3 h-3 mr-1" />
                            {selectedOrder.status}
                          </Badge>
                        </div>
                      </div>
                      
                      <div>
                        <label className="block text-sm font-medium text-gray-700">Total Amount</label>
                        <p className="text-lg font-bold text-green-600">€{Number(selectedOrder.total_amount).toFixed(2)}</p>
                      </div>
                      
                      <div>
                        <label className="block text-sm font-medium text-gray-700">Order Date</label>
                        <p className="text-sm text-gray-900">{formatDate(selectedOrder.created_at)}</p>
                      </div>
                      
                      <div>
                        <label className="block text-sm font-medium text-gray-700">Last Updated</label>
                        <p className="text-sm text-gray-900">{formatDate(selectedOrder.updated_at)}</p>
                      </div>

                      {/* Shipping Address */}
                      {customerInfo.shippingData && (
                        <div className="mt-6">
                          <h4 className="font-medium text-lg border-b pb-2 mb-4">Shipping Address</h4>
                          <div className="bg-gray-50 rounded-lg p-4 space-y-2">
                            <p className="font-medium">
                              {customerInfo.shippingData.firstName} {customerInfo.shippingData.lastName}
                            </p>
                            <p className="text-sm text-gray-600">{customerInfo.shippingData.address}</p>
                            <p className="text-sm text-gray-600">
                              {customerInfo.shippingData.city}, {customerInfo.shippingData.postalCode}
                            </p>
                            <p className="text-sm text-gray-600">{customerInfo.shippingData.country}</p>
                            <div className="pt-2 border-t mt-3">
                              <p className="text-sm text-gray-600">📧 {customerInfo.shippingData.email}</p>
                              <p className="text-sm text-gray-600">📞 {customerInfo.shippingData.phone}</p>
                            </div>
                          </div>
                        </div>
                      )}
                    </>
                  );
                })()}
              </div>

              {/* Order Items */}
              <div className="space-y-4">
                <h4 className="font-medium text-lg border-b pb-2">Order Items</h4>
                
                {selectedOrder.items && selectedOrder.items.length > 0 ? (
                  <div className="space-y-3 max-h-96 overflow-y-auto">
                    {selectedOrder.items.map((item) => (
                      <div key={item.id} className="border rounded-lg p-4 bg-gray-50">
                        <div className="flex items-start gap-4">
                          {item.product_image && (
                            <img
                              src={item.product_image}
                              alt={item.product_name}
                              className="w-16 h-16 object-cover rounded"
                            />
                          )}
                          <div className="flex-1">
                            <p className="font-medium text-sm">
                              {item.product_name || 'Unknown Product'}
                            </p>
                            <div className="flex flex-col gap-2 mt-2">
                              <div className="flex items-center gap-4 text-xs text-gray-600">
                                <span>Quantity: {item.quantity}</span>
                                {/* Show sale price if order was made with sale price */}
                                {item.sale_price && item.sale_price > 0 && item.original_price && 
                                 item.unit_price == item.sale_price && item.sale_price < item.original_price ? (
                                  <>
                                    <span className="line-through text-gray-400">
                                      Unit Price: €{Number(item.original_price).toFixed(2)}
                                    </span>
                                    <span className="text-green-600 font-medium">
                                      Sale Price: €{Number(item.unit_price).toFixed(2)}
                                    </span>
                                  </>
                                ) : (
                                  <span>Unit Price: €{Number(item.unit_price).toFixed(2)}</span>
                                )}
                              </div>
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
                                <p className="font-medium text-green-600">
                                  €{Number(item.unit_price * item.quantity).toFixed(2)}
                                </p>
                              </>
                            ) : (
                              <p className="font-medium">€{Number(item.total_price).toFixed(2)}</p>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <Package className="mx-auto h-12 w-12 text-gray-400" />
                    <p className="mt-2 text-gray-600">No order items found</p>
                  </div>
                )}
              </div>
            </div>

            <div className="flex justify-end space-x-2 mt-6 pt-4 border-t">
              <Button
                variant="outline"
                onClick={() => setShowOrderDetails(false)}
              >
                Close
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default OrdersManagement;