import React, { useEffect, useState } from 'react'
import { api } from '../utils/api'
import { CakeCard } from '../components/CakeCard'
import { Input } from '../components/ui/input'
import { Search } from 'lucide-react'

export function Home() {
  const [cakes, setCakes] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  
  useEffect(() => {
    loadCakes()
  }, [])
  
  const loadCakes = async () => {
    try {
      const data = await api.getCakes()
      setCakes(data.cakes)
    } catch (error) {
      console.error('Error loading cakes:', error)
    } finally {
      setLoading(false)
    }
  }
  
  const filteredCakes = cakes.filter(cake => 
    cake.available && (
      cake.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      cake.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      cake.seller_name?.toLowerCase().includes(searchQuery.toLowerCase())
    )
  )
  
  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-50 via-white to-orange-50">
      {/* Hero Section */}
      <section className="py-20 px-4">
        <div className="container mx-auto max-w-6xl text-center">
          <h1 className="text-5xl md:text-6xl mb-6 text-gray-900">
            Homemade Cakes,<br />Made with Love ❤️
          </h1>
          <p className="text-xl text-gray-600 mb-8 max-w-2xl mx-auto">
            Discover delicious handcrafted cakes from local bakers in your area.
            Fresh, authentic, and made just for you.
          </p>
          
          {/* Search Bar */}
          <div className="max-w-md mx-auto relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
            <Input
              type="text"
              placeholder="Search for cakes..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 h-12"
            />
          </div>
        </div>
      </section>
      
      {/* Cakes Grid */}
      <section className="py-12 px-4">
        <div className="container mx-auto max-w-6xl">
          {loading ? (
            <div className="text-center py-20">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-pink-600 mx-auto"></div>
              <p className="mt-4 text-gray-600">Loading delicious cakes...</p>
            </div>
          ) : filteredCakes.length === 0 ? (
            <div className="text-center py-20">
              <p className="text-gray-600">
                {searchQuery ? 'No cakes found matching your search.' : 'No cakes available yet. Check back soon!'}
              </p>
            </div>
          ) : (
            <>
              <h2 className="text-3xl mb-8 text-gray-900">
                Available Cakes ({filteredCakes.length})
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredCakes.map((cake) => (
                  <CakeCard key={cake.id} cake={cake} />
                ))}
              </div>
            </>
          )}
        </div>
      </section>
      
      {/* Footer */}
      <footer className="bg-pink-50 border-t mt-20 py-8">
        <div className="container mx-auto px-4 text-center text-gray-600">
          <p>© 2025 HomeBite Cakes. Made with ❤️ for cake lovers.</p>
          <p className="mt-2 text-sm">Supporting local bakers, one cake at a time.</p>
        </div>
      </footer>
    </div>
  )
}
