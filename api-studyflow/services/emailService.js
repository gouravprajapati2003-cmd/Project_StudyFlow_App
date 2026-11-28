const transporter = require('../config/email')

const sendEmail = async ({ to, subject, text, html }) => {
  try {
    const info = await transporter.sendMail({
      from: `"StudyFlow" <${process.env.EMAIL_USER}>`,
      to,
      subject,
      text,
      html
    })

    return {
      success: true,
      messageId: info.messageId
    }
  } catch (error) {
    console.error('Email sending failed:', error.message)
    throw new Error('Unable to send email')
  }
}

module.exports = sendEmail
