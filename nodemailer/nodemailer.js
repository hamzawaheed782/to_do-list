import nodemailer from "nodemailer";

async function sendTestEmail() {
  // Generate a test account
  const testAccount = await nodemailer.createTestAccount();

  console.log("Test account created:");
  console.log("  User: %s", testAccount.user);
  console.log("  Pass: %s", testAccount.pass);
  // Create a transporter
    const transporter = nodemailer.createTransport({
        // host: testAccount.smtp.host,
        // port: testAccount.smtp.port,
        // secure: testAccount.smtp.secure,
        // auth: {
        //     user: testAccount.user,
        //     pass: testAccount.pass,
        // },
        service: 'gmail',

        auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASS
        }
    });

    // Send a test message
    const info = await transporter.sendMail({
        from: `"My Application" <${process.env.EMAIL_USER}>`,
        to: 'hw354193@gmail.com',
        subject: 'Testing Nodemailer',
        text: 'Hello! This is my first email using Nodemailer.',
        html: '<h1>Hello!</h1><p>This is my first email using Nodemailer.</p>'
    });

  console.log("Message sent: %s", info.messageId);
  console.log("Preview: %s", nodemailer.getTestMessageUrl(info));
}
sendTestEmail().catch(console.error);