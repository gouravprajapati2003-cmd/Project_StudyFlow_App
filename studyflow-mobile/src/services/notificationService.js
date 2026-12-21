import { Platform } from 'react-native'
import API from './api'
import { getExpoPushToken } from './notificationService'
import * as SecureStore from 'expo-secure-store'

// Register device token with backend
export const registerDeviceForPushNotifications = async () => {
  try {
    const pushToken = await getExpoPushToken()

    const response = await API.post('/auth/push-token', {
      token: pushToken,
      platform: Platform.OS
    })

    await SecureStore.setItemAsync('studyflow_push_token', pushToken)

    return {
      success: true,
      token: pushToken,
      data: response.data
    }
  } catch (error) {
    console.error(
      'Push notification registration failed:',
      error.response?.data || error.message
    )

    throw error
  }
}

// Remove device token from backend
export const unregisterDeviceForPushNotifications = async pushToken => {
  try {
    if (!pushToken) return

    await API.delete('/auth/push-token', {
      data: {
        token: pushToken
      }
    })

    await SecureStore.deleteItemAsync('studyflow_push_token')

    return true
  } catch (error) {
    console.error(
      'Push notification removal failed:',
      error.response?.data || error.message
    )

    throw error
  }
}
