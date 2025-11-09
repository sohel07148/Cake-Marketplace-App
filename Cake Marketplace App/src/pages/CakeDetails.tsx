import React, { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { api } from '../utils/api'
import { useAuth } from '../contexts/AuthContext'
import { Button } from '../components/ui/button'
import { Input } from '../components/ui/input'
import { Label } from '../components/ui/label'
import { Textarea } from '../components/ui/textarea'
import { Card, CardContent } from '../components/ui/card'
import { Badge } from '../components/ui/badge'
import { Alert, AlertDescription } from '../components/ui/alert'
import { ImageWithFallback } from '../components/figma/ImageWithFallback'
import { ArrowLeft, ShoppingCart, MessageCircle } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '../components/ui/dialog'

export function CakeDetails() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user, token } = useAuth()
  
  const [cake, setCake] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [orderDialogOpen, setOrderDialogOpen] = useState(false)
  const [quantity, setQuantity] = useState(1)
  const [customerName, setCustomerName] = useState('')
  const [customerPhone, setCustomerPhone] = useState('')
  const [deliveryAddress, setDeliveryAddress] = useState('')
  const [orderError, setOrderError] = useState('')
  const [orderSuccess, setOrderSuccess] = useState(false)
  
  useEffect(() => {
    loadCake()
  }, [id])
  
  const loadCake = async () => {
    try {
      const data = await api.getCake(id!)
      setCake(data.cake)
    } catch (error) {
      console.error('Error loading cake:', error)
    } finally {
      setLoading(false)
    }
  }
  
  const handleWhatsAppOrder = () => {
    const message = `Hi, I want to order ${quantity} ${cake.name}(s) for ₹${cake.price * quantity}`
    const whatsappUrl = `https://wa.me/918624899967?text=${encodeURIComponent(message)}`
    window.open(whatsappUrl, '_blank')
  }
  
  const handleFormOrder = async () => {
    if (!user || !token) {
      navigate('/login')
      return
    }
    
    setOrderError('')
    
    try {
      await api.createOrder(token, {
        cake_id: cake.id,
        quantity,
        customer_name: customerName,
        customer_phone: customerPhone,
        delivery_address: deliveryAddress
      })
      
      setOrderSuccess(true)
      setTimeout(() => {
        setOrderDialogOpen(false)
        setOrderSuccess(false)
        navigate('/my-orders')
      }, 2000)
    } catch (error: any) {
      setOrderError(error.message || 'Failed to place order')
    }
  }
  
  const openOrderDialog = () => {
    if (!user) {
      navigate('/login')
      return
    }
    setCustomerName(user.profile?.name || '')
    setOrderDialogOpen(true)
  }
  
  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-pink-50 via-white to-orange-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-pink-600"></div>
      </div>
    )
  }
  
  if (!cake) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-pink-50 via-white to-orange-50 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl text-gray-900 mb-4">Cake not found</h2>
          <Button onClick={() => navigate('/')}>Back to Home</Button>
        </div>
      </div>
    )
  }
  
  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-50 via-white to-orange-50">
      <div className="container mx-auto max-w-6xl px-4 py-8">
        <Button variant="ghost" onClick={() => navigate('/')} className="mb-6">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Cakes
        </Button>
        
        <div className="grid md:grid-cols-2 gap-8">
          {/* Image */}
          <div className="aspect-square rounded-lg overflow-hidden bg-white shadow-lg">
            <ImageWithFallback
              src={cake.image_url || 'https://images.unsplash.com/photo-1578985545062-69928b1d9587'}
              alt={cake.name}
              className="w-full h-full object-cover"
            />
          </div>
          
          {/* Details */}
          <div className="space-y-6">
            <div>
              <div className="flex items-start justify-between gap-4 mb-2">
                <h1 className="text-4xl text-gray-900">{cake.name}</h1>
                <Badge variant={cake.available ? 'default' : 'secondary'} className={cake.available ? 'bg-green-600' : ''}>
                  {cake.available ? 'Available' : 'Sold Out'}
                </Badge>
              </div>
              {cake.seller_name && (
                <p className="text-gray-600">By {cake.seller_name}</p>
              )}
            </div>
            
            <div className="text-4xl text-pink-700">₹{cake.price}</div>
            
            <Card>
              <CardContent className="p-6">
                <h3 className="mb-2 text-gray-900">Description</h3>
                <p className="text-gray-600">{cake.description}</p>
              </CardContent>
            </Card>
            
            <div className="space-y-2">
              <Label htmlFor="quantity">Quantity</Label>
              <Input
                id="quantity"
                type="number"
                min="1"
                value={quantity}
                onChange={(e) => setQuantity(parseInt(e.target.value) || 1)}
                className="max-w-[120px]"
              />
            </div>
            
            <div className="text-xl text-gray-900">
              Total: ₹{cake.price * quantity}
            </div>
            
            <div className="flex flex-col sm:flex-row gap-3">
              <Button 
                className="flex-1 bg-pink-600 hover:bg-pink-700"
                onClick={openOrderDialog}
                disabled={!cake.available}
              >
                <ShoppingCart className="mr-2 h-4 w-4" />
                Place Order
              </Button>
              
              <Button 
                variant="outline"
                onClick={handleWhatsAppOrder}
                disabled={!cake.available}
                className="flex-1"
              >
                <MessageCircle className="mr-2 h-4 w-4" />
                Order via WhatsApp
              </Button>
            </div>
            
            {!cake.available && (
              <Alert>
                <AlertDescription>
                  This cake is currently not available. Please check other options.
                </AlertDescription>
              </Alert>
            )}
          </div>
        </div>
      </div>
      
      {/* Order Dialog */}
      <Dialog open={orderDialogOpen} onOpenChange={setOrderDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Place Your Order</DialogTitle>
            <DialogDescription>
              Fill in your details to complete the order
            </DialogDescription>
          </DialogHeader>
          
          {orderSuccess ? (
            <Alert className="bg-green-50 border-green-200">
              <AlertDescription className="text-green-800">
                Order placed successfully! Redirecting...
              </AlertDescription>
            </Alert>
          ) : (
            <div className="space-y-4">
              {orderError && (
                <Alert variant="destructive">
                  <AlertDescription>{orderError}</AlertDescription>
                </Alert>
              )}
              
              <div className="space-y-2">
                <Label htmlFor="customerName">Your Name</Label>
                <Input
                  id="customerName"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  required
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="customerPhone">Phone Number</Label>
                <Input
                  id="customerPhone"
                  type="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="9876543210"
                  required
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="deliveryAddress">Delivery Address</Label>
                <Textarea
                  id="deliveryAddress"
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                  placeholder="Enter your full address"
                  rows={3}
                  required
                />
              </div>
              
              <div className="bg-pink-50 p-4 rounded-lg">
                <div className="flex justify-between mb-1">
                  <span className="text-gray-600">Cake:</span>
                  <span className="text-gray-900">{cake.name}</span>
                </div>
                <div className="flex justify-between mb-1">
                  <span className="text-gray-600">Quantity:</span>
                  <span className="text-gray-900">{quantity}</span>
                </div>
                <div className="flex justify-between pt-2 border-t border-pink-200">
                  <span className="text-gray-900">Total:</span>
                  <span className="text-pink-700">₹{cake.price * quantity}</span>
                </div>
              </div>
              
              <Button 
                className="w-full bg-pink-600 hover:bg-pink-700"
                onClick={handleFormOrder}
                disabled={!customerName || !customerPhone || !deliveryAddress}
              >
                Confirm Order
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
