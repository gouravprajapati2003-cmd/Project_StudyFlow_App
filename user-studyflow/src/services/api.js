import axios from 'axios'

const API = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3000/api',
  withCredentials: true
})

// Automatically attach JWT token
API.interceptors.request.use(
  config => {
    const token = localStorage.getItem('userToken')

    if (token) {
      config.headers.Authorization = `Bearer ${token}`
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
