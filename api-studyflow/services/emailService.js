const sendEmail = async ({ to, subject, text, html }) => {
  try {
    const apiKey = process.env.BREVO_API_KEY
    const senderEmail = process.env.BREVO_SENDER_EMAIL

    if (!apiKey || !senderEmail) {
      throw new Error('Brevo API configuration is missing')
    }

    const response = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        accept: 'application/json',
        'api-key': apiKey,
        'content-type': 'application/json'
      },
      body: JSON.stringify({
        sender: {
          name: 'StudyFlow',
          email: senderEmail
        },
        to: [
          {
            email: to
          }
        ],
        subject,
        textContent: text,
        htmlContent: html
      })
    })

    const result = await response.json()

    if (!response.ok) {
      console.error('Brevo email failed:', {
        status: response.status,
        message: result.message || 'Email sending failed',
        code: result.code
      })

      throw new Error(result.message || 'Unable to send email')
    }

    return {
      success: true,
      messageId: result.messageId
    }
  } catch (error) {
    console.error('Email sending failed:', error.message)
    throw error
  }
}

module.exports = sendEmail
