import axios from 'axios'
import * as SecureStore from 'expo-secure-store'

const API = axios.create({
  baseURL: 'https://studyflow-api-oyr2.onrender.com/api',
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json'
  }
})

// Automatically attach saved authentication token.
API.interceptors.request.use(async config => {
  const token = await SecureStore.getItemAsync('studyflow_token')

  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }

  return config
})

export default API
