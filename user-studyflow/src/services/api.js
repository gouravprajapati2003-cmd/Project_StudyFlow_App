import axios from 'axios'

const API = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3000/api',
  withCredentials: true
})

// Automatically attach JWT token to protected API requests
API.interceptors.request.use(
  config => {
    const url = config.url || ''

    // Forgot Password routes are public
    const isPasswordRecoveryRequest = url.includes('/auth/forgot-password/')

    if (isPasswordRecoveryRequest) {
      delete config.headers.Authorization
      delete config.headers.authorization
    } else {
      const token = localStorage.getItem('userToken')

      if (token) {
        config.headers.Authorization = `Bearer ${token}`
      } else {
        delete config.headers.Authorization
        delete config.headers.authorization
      }
    }

    // FormData requests: let Axios/browser set multipart boundary
    if (config.data instanceof FormData) {
      delete config.headers['Content-Type']
    } else if (config.data) {
      config.headers['Content-Type'] = 'application/json'
    }

    return config
  },
  error => Promise.reject(error)
)

export default API
