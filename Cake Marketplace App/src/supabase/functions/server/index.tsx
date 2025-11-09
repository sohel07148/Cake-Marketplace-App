import { Hono } from 'npm:hono'
import { cors } from 'npm:hono/cors'
import { logger } from 'npm:hono/logger'
import { createClient } from 'npm:@supabase/supabase-js@2'
import * as kv from './kv_store.tsx'

const app = new Hono()

app.use('*', cors())
app.use('*', logger(console.log))

const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
)

// Initialize storage bucket on startup
const bucketName = 'make-23ea737d-cakes'
try {
  const { data: buckets } = await supabase.storage.listBuckets()
  const bucketExists = buckets?.some(bucket => bucket.name === bucketName)
  if (!bucketExists) {
    await supabase.storage.createBucket(bucketName, { public: false })
    console.log(`Created bucket: ${bucketName}`)
  }
} catch (error) {
  console.log('Bucket initialization error:', error)
}

// Auth Middleware
async function getAuthUser(request: Request) {
  const accessToken = request.headers.get('Authorization')?.split(' ')[1]
  if (!accessToken) return null
  
  const { data: { user }, error } = await supabase.auth.getUser(accessToken)
  if (error || !user) return null
  
  return user
}

// ============= AUTH ROUTES =============

app.post('/make-server-23ea737d/auth/signup', async (c) => {
  try {
    const { email, password, name, role } = await c.req.json()
    
    // Create user with Supabase Auth
    const { data, error } = await supabase.auth.admin.createUser({
      email,
      password,
      user_metadata: { name, role: role || 'user' },
      email_confirm: true // Auto-confirm since email server not configured
    })
    
    if (error) {
      console.log('Signup error:', error)
      return c.json({ error: error.message }, 400)
    }
    
    // Store user profile in KV store
    await kv.set(`user:${data.user.id}`, {
      id: data.user.id,
      email,
      name,
      role: role || 'user',
      created_at: new Date().toISOString()
    })
    
    return c.json({ success: true, user: data.user })
  } catch (error) {
    console.log('Signup error:', error)
    return c.json({ error: String(error) }, 500)
  }
})

app.post('/make-server-23ea737d/auth/login', async (c) => {
  try {
    const { email, password } = await c.req.json()
    
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password
    })
    
    if (error) {
      console.log('Login error:', error)
      return c.json({ error: error.message }, 400)
    }
    
    // Get user profile from KV store
    const userProfile = await kv.get(`user:${data.user.id}`)
    
    return c.json({
      success: true,
      access_token: data.session.access_token,
      user: {
        ...data.user,
        profile: userProfile
      }
    })
  } catch (error) {
    console.log('Login error:', error)
    return c.json({ error: String(error) }, 500)
  }
})

app.get('/make-server-23ea737d/auth/user', async (c) => {
  try {
    const user = await getAuthUser(c.req.raw)
    if (!user) {
      return c.json({ error: 'Unauthorized' }, 401)
    }
    
    // Get user profile from KV store
    const userProfile = await kv.get(`user:${user.id}`)
    
    return c.json({
      success: true,
      user: {
        ...user,
        profile: userProfile
      }
    })
  } catch (error) {
    console.log('Get user error:', error)
    return c.json({ error: String(error) }, 500)
  }
})

app.post('/make-server-23ea737d/auth/logout', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1]
    if (accessToken) {
      await supabase.auth.admin.signOut(accessToken)
    }
    return c.json({ success: true })
  } catch (error) {
    console.log('Logout error:', error)
    return c.json({ error: String(error) }, 500)
  }
})

// ============= CAKE ROUTES =============

app.post('/make-server-23ea737d/cakes', async (c) => {
  try {
    const user = await getAuthUser(c.req.raw)
    if (!user) {
      return c.json({ error: 'Unauthorized' }, 401)
    }
    
    const userProfile = await kv.get(`user:${user.id}`)
    if (!userProfile || (userProfile.role !== 'seller' && userProfile.role !== 'admin')) {
      return c.json({ error: 'Only sellers can create cakes' }, 403)
    }
    
    const { name, price, description, image } = await c.req.json()
    const cakeId = crypto.randomUUID()
    
    let imageUrl = null
    
    // Upload image to Supabase Storage if provided
    if (image) {
      const base64Data = image.split(',')[1]
      const buffer = Uint8Array.from(atob(base64Data), c => c.charCodeAt(0))
      const fileExt = image.split(';')[0].split('/')[1]
      const fileName = `${cakeId}.${fileExt}`
      
      const { error: uploadError } = await supabase.storage
        .from(bucketName)
        .upload(fileName, buffer, {
          contentType: `image/${fileExt}`,
          upsert: true
        })
      
      if (uploadError) {
        console.log('Image upload error:', uploadError)
        return c.json({ error: 'Failed to upload image' }, 500)
      }
      
      // Get signed URL
      const { data: signedUrlData } = await supabase.storage
        .from(bucketName)
        .createSignedUrl(fileName, 60 * 60 * 24 * 365) // 1 year
      
      imageUrl = signedUrlData?.signedUrl || null
    }
    
    const cake = {
      id: cakeId,
      seller_id: user.id,
      seller_name: userProfile.name,
      name,
      price: parseFloat(price),
      description,
      image_url: imageUrl,
      available: true,
      created_at: new Date().toISOString()
    }
    
    await kv.set(`cake:${cakeId}`, cake)
    
    return c.json({ success: true, cake })
  } catch (error) {
    console.log('Create cake error:', error)
    return c.json({ error: String(error) }, 500)
  }
})

app.get('/make-server-23ea737d/cakes', async (c) => {
  try {
    const cakes = await kv.getByPrefix('cake:')
    
    // Refresh signed URLs for all cakes
    const cakesWithFreshUrls = await Promise.all(
      cakes.map(async (cake: any) => {
        if (cake.image_url) {
          const fileName = cake.id + cake.image_url.split(cake.id)[1]?.split('?')[0] || `${cake.id}.jpg`
          const { data: signedUrlData } = await supabase.storage
            .from(bucketName)
            .createSignedUrl(fileName, 60 * 60 * 24 * 365)
          
          if (signedUrlData?.signedUrl) {
            return { ...cake, image_url: signedUrlData.signedUrl }
          }
        }
        return cake
      })
    )
    
    return c.json({ success: true, cakes: cakesWithFreshUrls })
  } catch (error) {
    console.log('Get cakes error:', error)
    return c.json({ error: String(error) }, 500)
  }
})

app.get('/make-server-23ea737d/cakes/:id', async (c) => {
  try {
    const cakeId = c.req.param('id')
    const cake = await kv.get(`cake:${cakeId}`)
    
    if (!cake) {
      return c.json({ error: 'Cake not found' }, 404)
    }
    
    // Refresh signed URL
    if (cake.image_url) {
      const fileName = cake.id + cake.image_url.split(cake.id)[1]?.split('?')[0] || `${cake.id}.jpg`
      const { data: signedUrlData } = await supabase.storage
        .from(bucketName)
        .createSignedUrl(fileName, 60 * 60 * 24 * 365)
      
      if (signedUrlData?.signedUrl) {
        cake.image_url = signedUrlData.signedUrl
      }
    }
    
    return c.json({ success: true, cake })
  } catch (error) {
    console.log('Get cake error:', error)
    return c.json({ error: String(error) }, 500)
  }
})

app.put('/make-server-23ea737d/cakes/:id', async (c) => {
  try {
    const user = await getAuthUser(c.req.raw)
    if (!user) {
      return c.json({ error: 'Unauthorized' }, 401)
    }
    
    const cakeId = c.req.param('id')
    const cake = await kv.get(`cake:${cakeId}`)
    
    if (!cake) {
      return c.json({ error: 'Cake not found' }, 404)
    }
    
    const userProfile = await kv.get(`user:${user.id}`)
    
    // Only seller who created it or admin can update
    if (cake.seller_id !== user.id && userProfile.role !== 'admin') {
      return c.json({ error: 'Unauthorized to update this cake' }, 403)
    }
    
    const { name, price, description, available, image } = await c.req.json()
    
    let imageUrl = cake.image_url
    
    // Upload new image if provided
    if (image && image.startsWith('data:')) {
      const base64Data = image.split(',')[1]
      const buffer = Uint8Array.from(atob(base64Data), c => c.charCodeAt(0))
      const fileExt = image.split(';')[0].split('/')[1]
      const fileName = `${cakeId}.${fileExt}`
      
      const { error: uploadError } = await supabase.storage
        .from(bucketName)
        .upload(fileName, buffer, {
          contentType: `image/${fileExt}`,
          upsert: true
        })
      
      if (!uploadError) {
        const { data: signedUrlData } = await supabase.storage
          .from(bucketName)
          .createSignedUrl(fileName, 60 * 60 * 24 * 365)
        
        imageUrl = signedUrlData?.signedUrl || imageUrl
      }
    }
    
    const updatedCake = {
      ...cake,
      name: name !== undefined ? name : cake.name,
      price: price !== undefined ? parseFloat(price) : cake.price,
      description: description !== undefined ? description : cake.description,
      available: available !== undefined ? available : cake.available,
      image_url: imageUrl,
      updated_at: new Date().toISOString()
    }
    
    await kv.set(`cake:${cakeId}`, updatedCake)
    
    return c.json({ success: true, cake: updatedCake })
  } catch (error) {
    console.log('Update cake error:', error)
    return c.json({ error: String(error) }, 500)
  }
})

app.delete('/make-server-23ea737d/cakes/:id', async (c) => {
  try {
    const user = await getAuthUser(c.req.raw)
    if (!user) {
      return c.json({ error: 'Unauthorized' }, 401)
    }
    
    const cakeId = c.req.param('id')
    const cake = await kv.get(`cake:${cakeId}`)
    
    if (!cake) {
      return c.json({ error: 'Cake not found' }, 404)
    }
    
    const userProfile = await kv.get(`user:${user.id}`)
    
    // Only seller who created it or admin can delete
    if (cake.seller_id !== user.id && userProfile.role !== 'admin') {
      return c.json({ error: 'Unauthorized to delete this cake' }, 403)
    }
    
    // Delete image from storage
    if (cake.image_url) {
      const fileName = cake.id + cake.image_url.split(cake.id)[1]?.split('?')[0] || `${cake.id}.jpg`
      await supabase.storage.from(bucketName).remove([fileName])
    }
    
    await kv.del(`cake:${cakeId}`)
    
    return c.json({ success: true })
  } catch (error) {
    console.log('Delete cake error:', error)
    return c.json({ error: String(error) }, 500)
  }
})

app.get('/make-server-23ea737d/seller/cakes', async (c) => {
  try {
    const user = await getAuthUser(c.req.raw)
    if (!user) {
      return c.json({ error: 'Unauthorized' }, 401)
    }
    
    const allCakes = await kv.getByPrefix('cake:')
    const sellerCakes = allCakes.filter((cake: any) => cake.seller_id === user.id)
    
    // Refresh signed URLs
    const cakesWithFreshUrls = await Promise.all(
      sellerCakes.map(async (cake: any) => {
        if (cake.image_url) {
          const fileName = cake.id + cake.image_url.split(cake.id)[1]?.split('?')[0] || `${cake.id}.jpg`
          const { data: signedUrlData } = await supabase.storage
            .from(bucketName)
            .createSignedUrl(fileName, 60 * 60 * 24 * 365)
          
          if (signedUrlData?.signedUrl) {
            return { ...cake, image_url: signedUrlData.signedUrl }
          }
        }
        return cake
      })
    )
    
    return c.json({ success: true, cakes: cakesWithFreshUrls })
  } catch (error) {
    console.log('Get seller cakes error:', error)
    return c.json({ error: String(error) }, 500)
  }
})

// ============= ORDER ROUTES =============

app.post('/make-server-23ea737d/orders', async (c) => {
  try {
    const user = await getAuthUser(c.req.raw)
    if (!user) {
      return c.json({ error: 'Unauthorized' }, 401)
    }
    
    const { cake_id, quantity, customer_name, customer_phone, delivery_address } = await c.req.json()
    
    const cake = await kv.get(`cake:${cake_id}`)
    if (!cake) {
      return c.json({ error: 'Cake not found' }, 404)
    }
    
    if (!cake.available) {
      return c.json({ error: 'Cake not available' }, 400)
    }
    
    const orderId = crypto.randomUUID()
    const totalPrice = cake.price * quantity
    
    const order = {
      id: orderId,
      user_id: user.id,
      cake_id,
      cake_name: cake.name,
      seller_id: cake.seller_id,
      quantity,
      total_price: totalPrice,
      customer_name,
      customer_phone,
      delivery_address,
      status: 'pending',
      created_at: new Date().toISOString()
    }
    
    await kv.set(`order:${orderId}`, order)
    
    return c.json({ success: true, order })
  } catch (error) {
    console.log('Create order error:', error)
    return c.json({ error: String(error) }, 500)
  }
})

app.get('/make-server-23ea737d/orders', async (c) => {
  try {
    const user = await getAuthUser(c.req.raw)
    if (!user) {
      return c.json({ error: 'Unauthorized' }, 401)
    }
    
    const userProfile = await kv.get(`user:${user.id}`)
    const allOrders = await kv.getByPrefix('order:')
    
    let orders = []
    
    if (userProfile.role === 'admin') {
      // Admin sees all orders
      orders = allOrders
    } else if (userProfile.role === 'seller') {
      // Seller sees orders for their cakes
      orders = allOrders.filter((order: any) => order.seller_id === user.id)
    } else {
      // User sees their own orders
      orders = allOrders.filter((order: any) => order.user_id === user.id)
    }
    
    return c.json({ success: true, orders })
  } catch (error) {
    console.log('Get orders error:', error)
    return c.json({ error: String(error) }, 500)
  }
})

app.put('/make-server-23ea737d/orders/:id/status', async (c) => {
  try {
    const user = await getAuthUser(c.req.raw)
    if (!user) {
      return c.json({ error: 'Unauthorized' }, 401)
    }
    
    const orderId = c.req.param('id')
    const { status } = await c.req.json()
    
    const order = await kv.get(`order:${orderId}`)
    if (!order) {
      return c.json({ error: 'Order not found' }, 404)
    }
    
    const userProfile = await kv.get(`user:${user.id}`)
    
    // Only seller of the cake or admin can update status
    if (order.seller_id !== user.id && userProfile.role !== 'admin') {
      return c.json({ error: 'Unauthorized to update this order' }, 403)
    }
    
    const updatedOrder = {
      ...order,
      status,
      updated_at: new Date().toISOString()
    }
    
    await kv.set(`order:${orderId}`, updatedOrder)
    
    return c.json({ success: true, order: updatedOrder })
  } catch (error) {
    console.log('Update order status error:', error)
    return c.json({ error: String(error) }, 500)
  }
})

// ============= ADMIN ROUTES =============

app.get('/make-server-23ea737d/admin/users', async (c) => {
  try {
    const user = await getAuthUser(c.req.raw)
    if (!user) {
      return c.json({ error: 'Unauthorized' }, 401)
    }
    
    const userProfile = await kv.get(`user:${user.id}`)
    if (userProfile.role !== 'admin') {
      return c.json({ error: 'Admin access required' }, 403)
    }
    
    const users = await kv.getByPrefix('user:')
    
    return c.json({ success: true, users })
  } catch (error) {
    console.log('Get users error:', error)
    return c.json({ error: String(error) }, 500)
  }
})

app.put('/make-server-23ea737d/admin/users/:id/role', async (c) => {
  try {
    const user = await getAuthUser(c.req.raw)
    if (!user) {
      return c.json({ error: 'Unauthorized' }, 401)
    }
    
    const userProfile = await kv.get(`user:${user.id}`)
    if (userProfile.role !== 'admin') {
      return c.json({ error: 'Admin access required' }, 403)
    }
    
    const userId = c.req.param('id')
    const { role } = await c.req.json()
    
    const targetUser = await kv.get(`user:${userId}`)
    if (!targetUser) {
      return c.json({ error: 'User not found' }, 404)
    }
    
    const updatedUser = {
      ...targetUser,
      role,
      updated_at: new Date().toISOString()
    }
    
    await kv.set(`user:${userId}`, updatedUser)
    
    return c.json({ success: true, user: updatedUser })
  } catch (error) {
    console.log('Update user role error:', error)
    return c.json({ error: String(error) }, 500)
  }
})

app.get('/make-server-23ea737d/health', (c) => {
  return c.json({ status: 'ok', timestamp: new Date().toISOString() })
})

Deno.serve(app.fetch)
