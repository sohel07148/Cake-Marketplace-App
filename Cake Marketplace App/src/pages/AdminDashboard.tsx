import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { api } from '../utils/api'
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card'
import { Badge } from '../components/ui/badge'
import { Button } from '../components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs'
import { ImageWithFallback } from '../components/figma/ImageWithFallback'
import { Users, Cake as CakeIcon, Package, ShieldCheck, Trash2 } from 'lucide-react'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select'

export function AdminDashboard() {
  const { user, token } = useAuth()
  const navigate = useNavigate()
  
  const [users, setUsers] = useState<any[]>([])
  const [cakes, setCakes] = useState<any[]>([])
  const [orders, setOrders] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  
  useEffect(() => {
    if (!user || !token) {
      navigate('/login')
      return
    }
    
    if (user.profile?.role !== 'admin') {
      navigate('/')
      return
    }
    
    loadData()
  }, [user, token, navigate])
  
  const loadData = async () => {
    try {
      const [usersData, cakesData, ordersData] = await Promise.all([
        api.getUsers(token!),
        api.getCakes(),
        api.getOrders(token!)
      ])
      
      setUsers(usersData.users)
      setCakes(cakesData.cakes)
      setOrders(ordersData.orders.sort((a: any, b: any) => 
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      ))
    } catch (error) {
      console.error('Error loading data:', error)
    } finally {
      setLoading(false)
    }
  }
  
  const handleUpdateUserRole = async (userId: string, newRole: string) => {
    try {
      await api.updateUserRole(token!, userId, newRole)
      loadData()
    } catch (error: any) {
      alert(error.message || 'Failed to update user role')
    }
  }
  
  const handleDeleteCake = async (cakeId: string) => {
    if (!confirm('Are you sure you want to delete this cake?')) return
    
    try {
      await api.deleteCake(token!, cakeId)
      loadData()
    } catch (error: any) {
      alert(error.message || 'Failed to delete cake')
    }
  }
  
  const handleUpdateOrderStatus = async (orderId: string, status: string) => {
    try {
      await api.updateOrderStatus(token!, orderId, status)
      loadData()
    } catch (error: any) {
      alert(error.message || 'Failed to update order status')
    }
  }
  
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-yellow-600'
      case 'confirmed': return 'bg-blue-600'
      case 'preparing': return 'bg-purple-600'
      case 'ready': return 'bg-green-600'
      case 'delivered': return 'bg-gray-600'
      case 'cancelled': return 'bg-red-600'
      default: return 'bg-gray-600'
    }
  }
  
  const getRoleBadgeColor = (role: string) => {
    switch (role) {
      case 'admin': return 'bg-red-600'
      case 'seller': return 'bg-blue-600'
      case 'user': return 'bg-green-600'
      default: return 'bg-gray-600'
    }
  }
  
  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-pink-50 via-white to-orange-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-pink-600"></div>
      </div>
    )
  }
  
  const stats = {
    totalUsers: users.length,
    totalSellers: users.filter(u => u.role === 'seller').length,
    totalCakes: cakes.length,
    totalOrders: orders.length,
    activeOrders: orders.filter(o => !['delivered', 'cancelled'].includes(o.status)).length
  }
  
  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-50 via-white to-orange-50">
      <div className="container mx-auto max-w-7xl px-4 py-8">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3">
            <ShieldCheck className="h-8 w-8 text-pink-600" />
            <h1 className="text-3xl text-gray-900">Admin Dashboard</h1>
          </div>
          <Button onClick={() => navigate('/')} variant="outline">
            View Storefront
          </Button>
        </div>
        
        {/* Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm">Total Users</CardTitle>
              <Users className="h-4 w-4 text-gray-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl text-gray-900">{stats.totalUsers}</div>
              <p className="text-xs text-gray-600">{stats.totalSellers} sellers</p>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm">Total Cakes</CardTitle>
              <CakeIcon className="h-4 w-4 text-gray-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl text-gray-900">{stats.totalCakes}</div>
              <p className="text-xs text-gray-600">{cakes.filter(c => c.available).length} available</p>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm">Total Orders</CardTitle>
              <Package className="h-4 w-4 text-gray-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl text-gray-900">{stats.totalOrders}</div>
              <p className="text-xs text-gray-600">{stats.activeOrders} active</p>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm">Revenue</CardTitle>
              <Package className="h-4 w-4 text-gray-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl text-pink-700">
                ₹{orders.filter(o => o.status === 'delivered').reduce((sum, o) => sum + o.total_price, 0)}
              </div>
              <p className="text-xs text-gray-600">From delivered orders</p>
            </CardContent>
          </Card>
        </div>
        
        <Tabs defaultValue="users" className="space-y-6">
          <TabsList>
            <TabsTrigger value="users">
              <Users className="mr-2 h-4 w-4" />
              Users ({users.length})
            </TabsTrigger>
            <TabsTrigger value="cakes">
              <CakeIcon className="mr-2 h-4 w-4" />
              All Cakes ({cakes.length})
            </TabsTrigger>
            <TabsTrigger value="orders">
              <Package className="mr-2 h-4 w-4" />
              All Orders ({orders.length})
            </TabsTrigger>
          </TabsList>
          
          {/* Users Tab */}
          <TabsContent value="users" className="space-y-4">
            <h2 className="text-xl text-gray-900">User Management</h2>
            
            <div className="space-y-3">
              {users.map((user) => (
                <Card key={user.id}>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-1">
                          <h3 className="text-gray-900">{user.name}</h3>
                          <Badge className={getRoleBadgeColor(user.role)}>
                            {user.role}
                          </Badge>
                        </div>
                        <p className="text-sm text-gray-600">{user.email}</p>
                        <p className="text-xs text-gray-500 mt-1">
                          Joined {new Date(user.created_at).toLocaleDateString('en-IN')}
                        </p>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        <Select value={user.role} onValueChange={(value) => handleUpdateUserRole(user.id, value)}>
                          <SelectTrigger className="w-[130px]">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="user">User</SelectItem>
                            <SelectItem value="seller">Seller</SelectItem>
                            <SelectItem value="admin">Admin</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>
          
          {/* Cakes Tab */}
          <TabsContent value="cakes" className="space-y-4">
            <h2 className="text-xl text-gray-900">All Cakes</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {cakes.map((cake) => (
                <Card key={cake.id}>
                  <CardHeader className="p-0">
                    <div className="aspect-[4/3] overflow-hidden rounded-t-lg bg-pink-50">
                      <ImageWithFallback
                        src={cake.image_url || 'https://images.unsplash.com/photo-1578985545062-69928b1d9587'}
                        alt={cake.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  </CardHeader>
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <h3 className="text-lg text-gray-900">{cake.name}</h3>
                      <Badge variant={cake.available ? 'default' : 'secondary'} className={cake.available ? 'bg-green-600' : ''}>
                        {cake.available ? 'Available' : 'Hidden'}
                      </Badge>
                    </div>
                    <p className="text-sm text-gray-600 line-clamp-2 mb-2">{cake.description}</p>
                    <p className="text-xs text-gray-500 mb-3">By {cake.seller_name}</p>
                    <div className="flex items-center justify-between">
                      <div className="text-xl text-pink-700">₹{cake.price}</div>
                      <Button 
                        size="sm" 
                        variant="outline" 
                        onClick={() => handleDeleteCake(cake.id)}
                        className="text-red-600 hover:text-red-700"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
            
            {cakes.length === 0 && (
              <Card>
                <CardContent className="p-12 text-center">
                  <CakeIcon className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-600">No cakes in the system yet.</p>
                </CardContent>
              </Card>
            )}
          </TabsContent>
          
          {/* Orders Tab */}
          <TabsContent value="orders" className="space-y-4">
            <h2 className="text-xl text-gray-900">All Orders</h2>
            
            {orders.length === 0 ? (
              <Card>
                <CardContent className="p-12 text-center">
                  <Package className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-600">No orders yet.</p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {orders.map((order) => (
                  <Card key={order.id}>
                    <CardHeader>
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <CardTitle>{order.cake_name}</CardTitle>
                          <p className="text-sm text-gray-600 mt-1">
                            Order #{order.id.slice(0, 8)}
                          </p>
                        </div>
                        <Badge className={getStatusColor(order.status)}>
                          {order.status}
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                        <div>
                          <p className="text-sm text-gray-600">Quantity</p>
                          <p className="text-gray-900">{order.quantity}</p>
                        </div>
                        <div>
                          <p className="text-sm text-gray-600">Total</p>
                          <p className="text-pink-700">₹{order.total_price}</p>
                        </div>
                        <div>
                          <p className="text-sm text-gray-600">Customer</p>
                          <p className="text-gray-900">{order.customer_name}</p>
                        </div>
                        <div>
                          <p className="text-sm text-gray-600">Phone</p>
                          <p className="text-gray-900">{order.customer_phone}</p>
                        </div>
                      </div>
                      <div className="mb-4">
                        <p className="text-sm text-gray-600">Delivery Address</p>
                        <p className="text-gray-900">{order.delivery_address}</p>
                      </div>
                      
                      <div className="flex flex-wrap gap-2 pt-4 border-t">
                        <Select value={order.status} onValueChange={(value) => handleUpdateOrderStatus(order.id, value)}>
                          <SelectTrigger className="w-[140px]">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="pending">Pending</SelectItem>
                            <SelectItem value="confirmed">Confirmed</SelectItem>
                            <SelectItem value="preparing">Preparing</SelectItem>
                            <SelectItem value="ready">Ready</SelectItem>
                            <SelectItem value="delivered">Delivered</SelectItem>
                            <SelectItem value="cancelled">Cancelled</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      
                      <p className="text-xs text-gray-500 mt-4">
                        Ordered on {new Date(order.created_at).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'long',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
