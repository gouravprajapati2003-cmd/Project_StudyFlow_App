const mongoose = require('mongoose')

const connectDB = async () => {
  try {
    const mongoURI = process.env.MONGO_URI

    if (!mongoURI) {
      throw new Error('MONGO_URI is missing in environment variables')
    }

    const connection = await mongoose.connect(mongoURI)

    console.log(`MongoDB Connected: ${connection.connection.host}`)

    return connection
  } catch (error) {
    console.error('MongoDB Connection Error:', error.message)
    throw error
  }
}

module.exports = connectDB
