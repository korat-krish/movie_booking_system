const nodeMailer = require('nodemailer');

const sendEmail = async (to, subject, html) => {
    const transporter = nodeMailer.createTransport({
        service: 'gmail',
        auth: {
            user: process.env.EMAIL_USER || 'koratkrish1@gmail.com',
            pass: process.env.EMAIL_PASS || 'hrdardfdwebgwagw'
        }
    });

    await transporter.sendMail({
        from: 'CineNova <koratkrish1@gmail.com>',
        to,
        subject,
        html
    });
};
module.exports = sendEmail;
