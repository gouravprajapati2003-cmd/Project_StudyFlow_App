const User = require('../models/User')

// REGISTER PUSH TOKEN
const registerPushToken = async (req, res) => {
  try {
    const { token, platform, deviceName } = req.body

    if (!token || typeof token !== 'string' || !token.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Valid push token is required'
      })
    }

    if (platform && !['android', 'ios'].includes(platform)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid platform'
      })
    }

    const user = await User.findById(req.user.id)

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      })
    }

    const cleanToken = token.trim()

    user.pushTokens = user.pushTokens.filter(item => item.token !== cleanToken)

    user.pushTokens.push({
      token: cleanToken,
      platform: platform || 'android',
      deviceName: deviceName || '',
      createdAt: new Date()
    })

    await user.save()

    return res.status(200).json({
      success: true,
      message: 'Push token registered successfully'
    })
  } catch (error) {
    console.error('Register push token error:', error)

    return res.status(500).json({
      success: false,
      message: 'Failed to register push token'
    })
  }
}

// REMOVE PUSH TOKEN
const removePushToken = async (req, res) => {
  try {
    const { token } = req.body

    if (!token || typeof token !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'Push token is required'
      })
    }

    const user = await User.findById(req.user.id)

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      })
    }

    user.pushTokens = user.pushTokens.filter(
      item => item.token !== token.trim()
    )

    await user.save()

    return res.status(200).json({
      success: true,
      message: 'Push token removed successfully'
    })
  } catch (error) {
    console.error('Remove push token error:', error)

    return res.status(500).json({
      success: false,
      message: 'Failed to remove push token'
    })
  }
}

module.exports = {
  registerPushToken,
  removePushToken
}
