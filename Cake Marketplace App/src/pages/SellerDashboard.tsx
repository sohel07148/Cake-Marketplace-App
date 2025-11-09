import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { api } from '../utils/api'
import { Button } from '../components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card'
import { Input } from '../components/ui/input'
import { Label } from '../components/ui/label'
import { Textarea } from '../components/ui/textarea'
import { Alert, AlertDescription } from '../components/ui/alert'
import { Badge } from '../components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '../components/ui/dialog'
import { ImageWithFallback } from '../components/figma/ImageWithFallback'
import { Plus, Edit, Trash2, Package, Cake as CakeIcon } from 'lucide-react'
import { Switch } from '../components/ui/switch'

export function SellerDashboard() {
  const { user, token } = useAuth()
  const navigate = useNavigate()
  
  const [cakes, setCakes] = useState<any[]>([])
  const [orders, setOrders] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  
  const [addDialogOpen, setAddDialogOpen] = useState(false)
  const [editDialogOpen, setEditDialogOpen] = useState(false)
  const [editingCake, setEditingCake] = useState<any>(null)
  
  const [name, setName] = useState('')
  const [price, setPrice] = useState('')
  const [description, setDescription] = useState('')
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [imagePreview, setImagePreview] = useState('')
  const [available, setAvailable] = useState(true)
  
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  
  useEffect(() => {
    if (!user || !token) {
      navigate('/login')
      return
    }
    
    if (user.profile?.role !== 'seller') {
      navigate('/')
      return
    }
    
    loadData()
  }, [user, token, navigate])
  
  const loadData = async () => {
    try {
      const [cakesData, ordersData] = await Promise.all([
        api.getSellerCakes(token!),
        api.getOrders(token!)
      ])
      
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
  
  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setImageFile(file)
      const reader = new FileReader()
      reader.onloadend = () => {
        setImagePreview(reader.result as string)
      }
      reader.readAsDataURL(file)
    }
  }
  
  const resetForm = () => {
    setName('')
    setPrice('')
    setDescription('')
    setImageFile(null)
    setImagePreview('')
    setAvailable(true)
    setError('')
    setSuccess('')
  }
  
  const handleAddCake = async () => {
    setError('')
    setSuccess('')
    
    try {
      await api.createCake(token!, {
        name,
        price,
        description,
        image: imagePreview
      })
      
      setSuccess('Cake added successfully!')
      resetForm()
      setTimeout(() => {
        setAddDialogOpen(false)
        loadData()
      }, 1500)
    } catch (error: any) {
      setError(error.message || 'Failed to add cake')
    }
  }
  
  const handleEditCake = async () => {
    setError('')
    setSuccess('')
    
    try {
      await api.updateCake(token!, editingCake.id, {
        name,
        price,
        description,
        available,
        image: imagePreview || editingCake.image_url
      })
      
      setSuccess('Cake updated successfully!')
      setTimeout(() => {
        setEditDialogOpen(false)
        setEditingCake(null)
        resetForm()
        loadData()
      }, 1500)
    } catch (error: any) {
      setError(error.message || 'Failed to update cake')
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
  
  const openEditDialog = (cake: any) => {
    setEditingCake(cake)
    setName(cake.name)
    setPrice(cake.price.toString())
    setDescription(cake.description)
    setAvailable(cake.available)
    setImagePreview('')
    setEditDialogOpen(true)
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
  
  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-pink-50 via-white to-orange-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-pink-600"></div>
      </div>
    )
  }
  
  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-50 via-white to-orange-50">
      <div className="container mx-auto max-w-6xl px-4 py-8">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-3xl text-gray-900">Seller Dashboard</h1>
          <Button onClick={() => navigate('/')} variant="outline">
            View Storefront
          </Button>
        </div>
        
        <Tabs defaultValue="cakes" className="space-y-6">
          <TabsList>
            <TabsTrigger value="cakes">
              <CakeIcon className="mr-2 h-4 w-4" />
              My Cakes
            </TabsTrigger>
            <TabsTrigger value="orders">
              <Package className="mr-2 h-4 w-4" />
              Orders ({orders.filter(o => o.status !== 'delivered' && o.status !== 'cancelled').length})
            </TabsTrigger>
          </TabsList>
          
          <TabsContent value="cakes" className="space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="text-xl text-gray-900">My Cakes ({cakes.length})</h2>
              <Button onClick={() => setAddDialogOpen(true)} className="bg-pink-600 hover:bg-pink-700">
                <Plus className="mr-2 h-4 w-4" />
                Add New Cake
              </Button>
            </div>
            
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
                    <p className="text-sm text-gray-600 line-clamp-2 mb-3">{cake.description}</p>
                    <div className="text-xl text-pink-700 mb-4">₹{cake.price}</div>
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline" onClick={() => openEditDialog(cake)} className="flex-1">
                        <Edit className="mr-1 h-3 w-3" />
                        Edit
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => handleDeleteCake(cake.id)} className="text-red-600 hover:text-red-700">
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
                  <p className="text-gray-600 mb-4">You haven't added any cakes yet.</p>
                  <Button onClick={() => setAddDialogOpen(true)} className="bg-pink-600 hover:bg-pink-700">
                    <Plus className="mr-2 h-4 w-4" />
                    Add Your First Cake
                  </Button>
                </CardContent>
              </Card>
            )}
          </TabsContent>
          
          <TabsContent value="orders" className="space-y-4">
            <h2 className="text-xl text-gray-900">Orders for My Cakes</h2>
            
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
                        <Button size="sm" onClick={() => handleUpdateOrderStatus(order.id, 'confirmed')} disabled={order.status !== 'pending'}>
                          Confirm
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => handleUpdateOrderStatus(order.id, 'preparing')} disabled={order.status !== 'confirmed'}>
                          Preparing
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => handleUpdateOrderStatus(order.id, 'ready')} disabled={order.status !== 'preparing'}>
                          Ready
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => handleUpdateOrderStatus(order.id, 'delivered')} disabled={order.status !== 'ready'}>
                          Delivered
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => handleUpdateOrderStatus(order.id, 'cancelled')} disabled={['delivered', 'cancelled'].includes(order.status)} className="text-red-600">
                          Cancel
                        </Button>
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
      
      {/* Add Cake Dialog */}
      <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
        <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Add New Cake</DialogTitle>
            <DialogDescription>
              Add a new cake to your collection
            </DialogDescription>
          </DialogHeader>
          
          {success ? (
            <Alert className="bg-green-50 border-green-200">
              <AlertDescription className="text-green-800">{success}</AlertDescription>
            </Alert>
          ) : (
            <div className="space-y-4">
              {error && (
                <Alert variant="destructive">
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}
              
              <div className="space-y-2">
                <Label htmlFor="name">Cake Name</Label>
                <Input
                  id="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Chocolate Truffle Cake"
                  required
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="price">Price (₹)</Label>
                <Input
                  id="price"
                  type="number"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="500"
                  required
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe your cake..."
                  rows={3}
                  required
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="image">Cake Image</Label>
                <Input
                  id="image"
                  type="file"
                  accept="image/*"
                  onChange={handleImageChange}
                />
                {imagePreview && (
                  <div className="mt-2 aspect-video rounded-lg overflow-hidden bg-pink-50">
                    <img src={imagePreview} alt="Preview" className="w-full h-full object-cover" />
                  </div>
                )}
              </div>
              
              <Button 
                className="w-full bg-pink-600 hover:bg-pink-700"
                onClick={handleAddCake}
                disabled={!name || !price || !description}
              >
                Add Cake
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
      
      {/* Edit Cake Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Cake</DialogTitle>
            <DialogDescription>
              Update your cake details
            </DialogDescription>
          </DialogHeader>
          
          {success ? (
            <Alert className="bg-green-50 border-green-200">
              <AlertDescription className="text-green-800">{success}</AlertDescription>
            </Alert>
          ) : (
            <div className="space-y-4">
              {error && (
                <Alert variant="destructive">
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}
              
              <div className="space-y-2">
                <Label htmlFor="edit-name">Cake Name</Label>
                <Input
                  id="edit-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="edit-price">Price (₹)</Label>
                <Input
                  id="edit-price"
                  type="number"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  required
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="edit-description">Description</Label>
                <Textarea
                  id="edit-description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={3}
                  required
                />
              </div>
              
              <div className="flex items-center justify-between">
                <Label htmlFor="edit-available">Available for Purchase</Label>
                <Switch
                  id="edit-available"
                  checked={available}
                  onCheckedChange={setAvailable}
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="edit-image">Update Image (optional)</Label>
                <Input
                  id="edit-image"
                  type="file"
                  accept="image/*"
                  onChange={handleImageChange}
                />
                {imagePreview ? (
                  <div className="mt-2 aspect-video rounded-lg overflow-hidden bg-pink-50">
                    <img src={imagePreview} alt="Preview" className="w-full h-full object-cover" />
                  </div>
                ) : editingCake?.image_url && (
                  <div className="mt-2 aspect-video rounded-lg overflow-hidden bg-pink-50">
                    <img src={editingCake.image_url} alt="Current" className="w-full h-full object-cover" />
                  </div>
                )}
              </div>
              
              <Button 
                className="w-full bg-pink-600 hover:bg-pink-700"
                onClick={handleEditCake}
                disabled={!name || !price || !description}
              >
                Update Cake
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
