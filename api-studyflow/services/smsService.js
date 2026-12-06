const client = require('../config/twilio')

const sendOtp = async mobileNumber => {
  if (!client || !process.env.TWILIO_VERIFY_SERVICE_SID) {
    throw new Error(
      'SMS service is currently unavailable. Please try another verification method.'
    )
  }

  const verification = await client.verify.v2
    .services(process.env.TWILIO_VERIFY_SERVICE_SID)
    .verifications.create({
      channel: 'sms',
      to: mobileNumber
    })

  return {
    sid: verification.sid,
    status: verification.status
  }
}

const verifyOtp = async (mobileNumber, otp) => {
  if (!client || !process.env.TWILIO_VERIFY_SERVICE_SID) {
    throw new Error(
      'SMS service is currently unavailable. Please try another verification method.'
    )
  }

  const verificationCheck = await client.verify.v2
    .services(process.env.TWILIO_VERIFY_SERVICE_SID)
    .verificationChecks.create({
      to: mobileNumber,
      code: otp
    })

  return verificationCheck.status === 'approved'
}

module.exports = {
  sendOtp,
  verifyOtp
}
