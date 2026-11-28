const client = require('../config/twilio')

const sendOtp = async mobileNumber => {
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
