import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { tursoDb, turso } from '@/integrations/turso/client';
import { getUsersFromSupabase, SupabaseUser } from '@/lib/supabase-admin';
import { toast } from 'sonner';
import { 
  Users, 
  Mail, 
  Calendar,
  Search,
  Eye,
  ShoppingCart,
  Package,
  RefreshCw,
  Phone,
  MapPin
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
  quantity: number;
  unit_price: number;
  total_price: number;
  sale_price?: number;
  original_price?: number;
}

interface User {
  email: string;
  name: string;
  totalOrders: number;
  totalSpent: number;
  lastOrderDate: string;
  orders: Order[];
  phone?: string;
  address?: string;
  city?: string;
  isSupabaseUser?: boolean;
  supabaseData?: SupabaseUser;
}

interface UserStats {
  totalUsers: number;
  totalOrders: number;
  totalRevenue: number;
}

const UsersManagement = () => {
  const navigate = useNavigate();
  const [users, setUsers] = useState<User[]>([]);
  const [filteredUsers, setFilteredUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [stats, setStats] = useState<UserStats>({
    totalUsers: 0,
    totalOrders: 0,
    totalRevenue: 0
  });

  useEffect(() => {
    fetchUsers();
  }, []);

  useEffect(() => {
    // Filter users based on search term
    if (searchTerm.trim() === '') {
      setFilteredUsers(users);
    } else {
      const filtered = users.filter(user =>
        user.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.name?.toLowerCase().includes(searchTerm.toLowerCase())
      );
      setFilteredUsers(filtered);
    }
  }, [searchTerm, users]);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      console.log('Fetching users from both Supabase and orders...');
      
      // Get Supabase users
      const supabaseUsers = await getUsersFromSupabase();
      console.log(`Found ${supabaseUsers.length} Supabase users`);
      
      // Get all orders
      const ordersResult = await turso.execute(`
        SELECT * FROM orders 
        ORDER BY created_at DESC
      `);
      
      const orders = ordersResult.rows as Order[];
      console.log(`Found ${orders.length} orders`);
      
      // Get order items with product details for accurate pricing
      const orderItemsResult = await turso.execute(`
        SELECT oi.*, p.name as product_name, p.sale_price, p.price as original_price
        FROM order_items oi
        LEFT JOIN products p ON oi.product_id = p.id
        ORDER BY oi.order_id
      `);
      
      // Create map of order items by order_id
      const orderItemsMap = new Map();
      orderItemsResult.rows.forEach((item: any) => {
        if (!orderItemsMap.has(item.order_id)) {
          orderItemsMap.set(item.order_id, []);
        }
        orderItemsMap.get(item.order_id).push({
          ...item,
          sale_price: item.sale_price,
          original_price: item.original_price
        });
      });
      
      // Group orders by email
      const userMap = new Map<string, User>();
      let totalRevenue = 0;
      
      // First, add all Supabase users (even if they have no orders yet)
      supabaseUsers.forEach((supabaseUser) => {
        if (supabaseUser.email) {
          const name = supabaseUser.user_metadata?.full_name || 
                      `${supabaseUser.user_metadata?.firstName || ''} ${supabaseUser.user_metadata?.lastName || ''}`.trim() ||
                      'Supabase User';
          
          userMap.set(supabaseUser.email, {
            email: supabaseUser.email,
            name,
            totalOrders: 0,
            totalSpent: 0,
            lastOrderDate: supabaseUser.created_at || new Date().toISOString(),
            orders: [],
            isSupabaseUser: true,
            supabaseData: supabaseUser
          });
        }
      });
      
      // Then process orders and update/add users
      orders.forEach((order) => {
        const email = order.guest_email || order.user_id || 'unknown';
        const name = order.guest_name || 'Unknown User';
        
        // Get order items for this order
        const orderItems = orderItemsMap.get(order.id) || [];
        const orderWithItems = { ...order, items: orderItems };
        
        // Calculate actual order total from items (considering sale prices)
        const actualOrderTotal = orderItems.reduce((sum: number, item: any) => {
          return sum + (Number(item.unit_price) * Number(item.quantity));
        }, 0) || Number(order.total_amount) || 0;
        
        totalRevenue += actualOrderTotal;
        
        // Parse shipping address if it's JSON
        let shippingData: any = {};
        try {
          if (order.shipping_address) {
            shippingData = typeof order.shipping_address === 'string' 
              ? JSON.parse(order.shipping_address) 
              : order.shipping_address;
          }
        } catch (e) {
          console.warn('Could not parse shipping address:', e);
        }
        
        if (!userMap.has(email)) {
          userMap.set(email, {
            email,
            name: name || shippingData.firstName || 'Guest User',
            totalOrders: 0,
            totalSpent: 0,
            lastOrderDate: order.created_at,
            orders: [],
            phone: shippingData.phone,
            address: shippingData.address,
            city: shippingData.city,
            isSupabaseUser: false
          });
        }
        
        const user = userMap.get(email)!;
        user.totalOrders++;
        user.totalSpent += actualOrderTotal;
        user.orders.push(orderWithItems);
        
        // Update name if we have better info
        if (shippingData.firstName || shippingData.lastName) {
          user.name = `${shippingData.firstName || ''} ${shippingData.lastName || ''}`.trim() || user.name;
        }
        
        // Update contact info from latest order
        if (shippingData.phone) user.phone = shippingData.phone;
        if (shippingData.address) user.address = shippingData.address;
        if (shippingData.city) user.city = shippingData.city;
        
        // Update last order date
        if (new Date(order.created_at) > new Date(user.lastOrderDate)) {
          user.lastOrderDate = order.created_at;
        }
      });
      
      const usersArray = Array.from(userMap.values());
      setUsers(usersArray);
      
      // Calculate stats
      setStats({
        totalUsers: usersArray.length,
        totalOrders: orders.length,
        totalRevenue
      });
      
      console.log(`Processed ${usersArray.length} unique users`);
      
    } catch (error) {
      console.error('Error fetching users:', error);
      toast.error('Failed to fetch users: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleViewUser = (user: User) => {
    // Navigate to user detail page with user data
    navigate(`/admin/users/${encodeURIComponent(user.email)}`, { state: { user } });
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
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
          <p className="mt-2 text-gray-600">Loading users...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Users Management</h1>
          <p className="text-gray-600">View all customers and their order history</p>
        </div>
        <Button 
          onClick={() => {
            setUsers([]);
            setFilteredUsers([]);
            setLoading(true);
            fetchUsers();
          }}
          variant="outline"
          className="flex items-center gap-2"
        >
          <RefreshCw className="h-4 w-4" />
          Refresh
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Customers</p>
              <p className="text-2xl font-bold text-gray-900">{stats.totalUsers}</p>
            </div>
            <Users className="h-8 w-8 text-blue-600" />
          </div>
        </div>
        
        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Orders</p>
              <p className="text-2xl font-bold text-gray-900">{stats.totalOrders}</p>
            </div>
            <Package className="h-8 w-8 text-green-600" />
          </div>
        </div>
        
        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Revenue</p>
              <p className="text-2xl font-bold text-gray-900">€{stats.totalRevenue.toFixed(2)}</p>
            </div>
            <ShoppingCart className="h-8 w-8 text-purple-600" />
          </div>
        </div>
      </div>

      {/* Search */}
      <div className="bg-white p-4 rounded-lg shadow-sm border">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
          <input
            type="text"
            placeholder="Search customers by email or name..."
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-white rounded-lg shadow-sm border">
        <div className="px-6 py-4 border-b">
          <h2 className="text-lg font-semibold text-gray-900">
            Customers ({filteredUsers.length})
          </h2>
        </div>
        
        {filteredUsers.length === 0 ? (
          <div className="p-6 text-center">
            <Users className="mx-auto h-12 w-12 text-gray-400" />
            <p className="mt-2 text-gray-600">
              {searchTerm ? 'No customers found matching your search.' : 'No customers found.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Customer
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Contact
                  </th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Orders
                  </th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Total Spent
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Last Order
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredUsers.map((user) => (
                  <tr key={user.email} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div>
                          <div className="flex items-center gap-2">
                            <div className="text-sm font-medium text-gray-900">
                              {user.name}
                            </div>
                            {user.isSupabaseUser ? (
                              <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                                Registered
                              </span>
                            ) : (
                              <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                                Guest
                              </span>
                            )}
                            {user.supabaseData?.user_metadata?.role === 'admin' && (
                              <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-purple-100 text-purple-800">
                                Admin
                              </span>
                            )}
                          </div>
                          <div className="text-sm text-gray-500">
                            {user.email}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">
                        {user.phone && (
                          <div className="flex items-center gap-1">
                            <Phone className="h-3 w-3 text-gray-400" />
                            {user.phone}
                          </div>
                        )}
                        {user.city && (
                          <div className="flex items-center gap-1 text-gray-500">
                            <MapPin className="h-3 w-3 text-gray-400" />
                            {user.city}
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                        {user.totalOrders}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center">
                      <div className="text-sm font-medium text-gray-900">
                        €{user.totalSpent.toFixed(2)}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">
                        {formatDate(user.lastOrderDate)}
                      </div>
                      <div className="text-xs text-gray-500">
                        {user.orders.length > 0 && (
                          <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${getStatusColor(user.orders[0].status)}`}>
                            {user.orders[0].status}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleViewUser(user)}
                      >
                        <Eye className="h-4 w-4 mr-1" />
                        View Details
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default UsersManagement;