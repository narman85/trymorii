import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Package, ShoppingCart, Users, DollarSign, TrendingUp, Clock } from 'lucide-react';
import { turso } from '@/integrations/turso/client';
import { Badge } from '@/components/ui/badge';

interface DashboardStats {
  totalProducts: number;
  totalOrders: number;
  totalSales: number;
  totalUsers: number;
  totalRevenue: number;
}

interface RecentOrder {
  id: string;
  user?: string;
  total_price: number;
  status: string;
  created: string;
  shipping_address?: any;
  items_count: number;
}

interface TopProduct {
  id: string;
  name: string;
  totalSold: number;
  image?: string[];
  price: number;
}

const Dashboard = () => {
  const [stats, setStats] = useState<DashboardStats>({
    totalProducts: 0,
    totalOrders: 0,
    totalSales: 0,
    totalUsers: 0,
    totalRevenue: 0
  });
  const [recentOrders, setRecentOrders] = useState<RecentOrder[]>([]);
  const [topProducts, setTopProducts] = useState<TopProduct[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const getTopSellingProducts = async (): Promise<TopProduct[]> => {
    try {
      // Get all order items with product info using Turso
      const orderItemsResult = await turso.execute(`
        SELECT 
          oi.product_id,
          oi.quantity,
          p.name,
          p.price,
          p.sale_price,
          p.image_url
        FROM order_items oi
        JOIN products p ON oi.product_id = p.id
      `);

      // Group all order items by product
      const productSales: { [key: string]: { product: any; totalSold: number } } = {};
      
      orderItemsResult.rows.forEach((item: any) => {
        const productId = item.product_id;
        const quantity = Number(item.quantity) || 0;
        
        if (productSales[productId]) {
          productSales[productId].totalSold += quantity;
        } else {
          productSales[productId] = {
            product: {
              id: productId,
              name: item.name,
              price: Number(item.price),
              sale_price: Number(item.sale_price),
              image_url: item.image_url
            },
            totalSold: quantity
          };
        }
      });

      // Convert to array and sort by total sold
      const topProducts = Object.values(productSales)
        .map(item => ({
          id: item.product.id,
          name: item.product.name,
          totalSold: item.totalSold,
          image: item.product.image_url ? [item.product.image_url] : [],
          // Use sale_price if available and valid, otherwise use regular price
          price: (item.product.sale_price && item.product.sale_price > 0 && item.product.sale_price < item.product.price) 
            ? item.product.sale_price 
            : item.product.price || 0
        }))
        .sort((a, b) => b.totalSold - a.totalSold)
        .slice(0, 5); // Top 5 products

      return topProducts;
    } catch (error) {
      console.error('Error getting top selling products:', error);
      return [];
    }
  };

  const fetchDashboardData = async () => {
    try {
      setLoading(true);

      // Fetch products count and stock info
      const productsResult = await turso.execute(`
        SELECT COUNT(*) as count FROM products WHERE is_active = 1
      `);
      const productsCount = Number(productsResult.rows[0]?.count) || 0;

      // Fetch orders data
      const ordersResult = await turso.execute(`
        SELECT * FROM orders ORDER BY created_at DESC LIMIT 10
      `);
      const orders = ordersResult.rows;

      // Fetch total orders count and revenue
      const ordersStatsResult = await turso.execute(`
        SELECT 
          COUNT(*) as total_orders,
          SUM(total_amount) as total_revenue
        FROM orders
      `);
      const totalOrders = Number(ordersStatsResult.rows[0]?.total_orders) || 0;
      const totalRevenue = Number(ordersStatsResult.rows[0]?.total_revenue) || 0;

      // For users count - we don't have a users table in current setup
      // Using distinct email addresses from orders as approximation
      const usersResult = await turso.execute(`
        SELECT COUNT(DISTINCT guest_email) as unique_users FROM orders WHERE guest_email IS NOT NULL
      `);
      const usersCount = Number(usersResult.rows[0]?.unique_users) || 0;

      // Calculate total products sold
      const salesResult = await turso.execute(`
        SELECT SUM(quantity) as total_sales FROM order_items
      `);
      const totalSales = Number(salesResult.rows[0]?.total_sales) || 0;

      // Set stats
      setStats({
        totalProducts: productsCount,
        totalOrders: totalOrders,
        totalSales: totalSales,
        totalUsers: usersCount,
        totalRevenue: totalRevenue
      });

      // Map orders for recent orders display and get item counts
      const recentOrdersList = await Promise.all(orders.map(async (order: any) => {
        // Get item count for this order
        const itemsResult = await turso.execute(`
          SELECT SUM(quantity) as total_items 
          FROM order_items 
          WHERE order_id = ?
        `, [order.id]);
        
        const totalItems = Number(itemsResult.rows[0]?.total_items) || 0;

        return {
          id: order.id,
          user: order.guest_name || 'Guest User',
          total_price: Number(order.total_amount),
          status: order.status,
          created: order.created_at,
          shipping_address: order.shipping_address,
          items_count: totalItems
        };
      }));

      setRecentOrders(recentOrdersList);
      
      // Get top selling products
      const topSellingProducts = await getTopSellingProducts();
      setTopProducts(topSellingProducts);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'EUR'
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'completed': return 'bg-green-100 text-green-800';
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'processing': return 'bg-blue-100 text-blue-800';
      case 'cancelled': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getCustomerEmail = (order: RecentOrder) => {
    // Try to get email from shipping address
    try {
      const shipping = typeof order.shipping_address === 'string' 
        ? JSON.parse(order.shipping_address) 
        : order.shipping_address;
      return shipping?.email || 'No email provided';
    } catch (e) {
      return 'No email provided';
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Admin Dashboard</h1>
        <p className="text-gray-600">Manage your e-commerce store</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Products</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{loading ? '...' : stats.totalProducts}</div>
            <p className="text-xs text-muted-foreground">Products in store</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Orders</CardTitle>
            <ShoppingCart className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{loading ? '...' : stats.totalOrders}</div>
            <p className="text-xs text-muted-foreground">Orders placed</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Sales</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{loading ? '...' : stats.totalSales}</div>
            <p className="text-xs text-muted-foreground">Products sold</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Users</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{loading ? '...' : stats.totalUsers}</div>
            <p className="text-xs text-muted-foreground">Registered users</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{loading ? '...' : formatCurrency(stats.totalRevenue)}</div>
            <p className="text-xs text-muted-foreground">Total earnings</p>
          </CardContent>
        </Card>
      </div>

      {/* Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Recent Orders</CardTitle>
            <CardDescription>Latest orders from customers</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="text-center py-6 text-gray-500">Loading orders...</div>
            ) : recentOrders.length === 0 ? (
              <div className="text-center py-6 text-gray-500">No orders yet</div>
            ) : (
              <div className="space-y-4">
                {recentOrders.map((order) => (
                  <div key={order.id} className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex flex-col space-y-1">
                      <div className="flex items-center space-x-2">
                        <Badge className={`text-xs ${getStatusColor(order.status)}`}>
                          {order.status}
                        </Badge>
                        <span className="text-sm text-gray-500">
                          <Clock className="w-3 h-3 inline mr-1" />
                          {formatDate(order.created)}
                        </span>
                      </div>
                      <div className="text-sm text-gray-600">
                        {getCustomerEmail(order)}
                      </div>
                      <div className="text-xs text-gray-500">
                        {order.items_count} items
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-semibold text-green-600">
                        {formatCurrency(order.total_price || 0)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Top Selling Products</CardTitle>
            <CardDescription>Best performing products by sales</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="text-center py-6 text-gray-500">Loading products...</div>
            ) : topProducts.length === 0 ? (
              <div className="text-center py-6 text-gray-500">No sales data yet</div>
            ) : (
              <div className="space-y-4">
                {topProducts.map((product, index) => (
                  <div key={product.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center text-white font-bold">
                        #{index + 1}
                      </div>
                      <div>
                        <p className="font-medium text-gray-900">{product.name}</p>
                        <p className="text-sm text-gray-500">{formatCurrency(product.price)}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-green-600">{product.totalSold} sold</p>
                      <p className="text-sm text-gray-500">units</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Dashboard;