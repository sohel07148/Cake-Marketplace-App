import React from 'react'
import { useNavigate } from 'react-router-dom'
import { Card, CardContent, CardFooter, CardHeader } from './ui/card'
import { Button } from './ui/button'
import { Badge } from './ui/badge'
import { ImageWithFallback } from './figma/ImageWithFallback'

interface CakeCardProps {
  cake: {
    id: string
    name: string
    price: number
    description: string
    image_url?: string
    available: boolean
    seller_name?: string
  }
}

export function CakeCard({ cake }: CakeCardProps) {
  const navigate = useNavigate()
  
  return (
    <Card className="overflow-hidden hover:shadow-lg transition-shadow cursor-pointer group" onClick={() => navigate(`/cakes/${cake.id}`)}>
      <CardHeader className="p-0">
        <div className="aspect-[4/3] overflow-hidden bg-pink-50">
          <ImageWithFallback
            src={cake.image_url || 'https://images.unsplash.com/photo-1578985545062-69928b1d9587'}
            alt={cake.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        </div>
      </CardHeader>
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-2 mb-2">
          <h3 className="text-lg text-gray-900">{cake.name}</h3>
          <Badge variant={cake.available ? 'default' : 'secondary'} className={cake.available ? 'bg-green-600' : ''}>
            {cake.available ? 'Available' : 'Sold Out'}
          </Badge>
        </div>
        <p className="text-sm text-gray-600 line-clamp-2 mb-2">{cake.description}</p>
        {cake.seller_name && (
          <p className="text-xs text-gray-500">By {cake.seller_name}</p>
        )}
      </CardContent>
      <CardFooter className="p-4 pt-0 flex items-center justify-between">
        <div className="text-2xl text-pink-700">₹{cake.price}</div>
        <Button 
          size="sm" 
          className="bg-pink-600 hover:bg-pink-700"
          onClick={(e) => {
            e.stopPropagation()
            navigate(`/cakes/${cake.id}`)
          }}
        >
          Order Now
        </Button>
      </CardFooter>
    </Card>
  )
}
