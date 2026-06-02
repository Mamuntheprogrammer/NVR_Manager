import nodemailer from 'nodemailer'

interface SmtpConfig {
  smtpServer: string
  smtpPort: number
  username: string
  password: string
  senderName: string
}

export async function sendEmailAlert(
  config: SmtpConfig,
  recipients: string[],
  subject: string,
  body: string
): Promise<void> {
  const transporter = nodemailer.createTransport({
    host: config.smtpServer,
    port: config.smtpPort,
    secure: config.smtpPort === 465,
    auth: {
      user: config.username,
      pass: config.password
    }
  })

  await transporter.sendMail({
    from: `"${config.senderName}" <${config.username}>`,
    to: recipients.join(', '),
    subject,
    text: body
  })
}

export async function testEmailConfig(config: SmtpConfig, recipient: string): Promise<void> {
  const transporter = nodemailer.createTransport({
    host: config.smtpServer,
    port: config.smtpPort,
    secure: config.smtpPort === 465,
    auth: {
      user: config.username,
      pass: config.password
    }
  })

  await transporter.sendMail({
    from: `"${config.senderName}" <${config.username}>`,
    to: recipient,
    subject: 'NVR Manager Pro - Test Email',
    text: 'This is a test email from NVR Manager Pro. If you received this, your email configuration is working correctly.'
  })
}
