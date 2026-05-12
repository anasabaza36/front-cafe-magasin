/**
 * Production Environment Configuration
 */
export const environment = {
  production: true,
  apiUrl: 'https://api.brewwave.production.com',
  auth: {
    tokenKey: 'auth_token',
    refreshTokenKey: 'refresh_token',
    tokenExpiryKey: 'token_expiry'
  },
  api: {
    auth: '/api/auth',
    products: '/api/products',
    orders: '/api/orders',
    cart: '/api/cart',
    websocket: '/ws'
  },
  features: {
    darkMode: true,
    pwa: true,
    offlineMode: true,
    analytics: true
  }
};
