const jwt = require('jsonwebtoken')

const generateToken = user => {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is not configured')
  }

  if (!user?._id) {
    throw new Error('Valid user is required to generate token')
  }

  return jwt.sign(
    {
      id: user._id.toString(),
      tokenVersion: user.tokenVersion ?? 0
    },
    process.env.JWT_SECRET,
    {
      expiresIn: process.env.JWT_EXPIRE || '7d',
      algorithm: 'HS256'
    }
  )
}

module.exports = generateToken
