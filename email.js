const nodemailer = require("nodemailer");

// ========================================
// EMAIL CONFIGURATION START
// ========================================

console.log("=================================");
console.log("📧 SMART CARE EMAIL CONFIGURATION");
console.log("=================================");

// Check whether environment variables exist
console.log(
    "📧 EMAIL_USER:",
    process.env.EMAIL_USER ? "Loaded" : "Missing"
);

console.log(
    "📧 EMAIL_PASS:",
    process.env.EMAIL_PASS ? "Loaded" : "Missing"
);


// ========================================
// CREATE GMAIL TRANSPORTER
// ========================================

const transporter = nodemailer.createTransport({

    host: "smtp.gmail.com",

    port: 465,

    secure: true,

    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
    },

    connectionTimeout: 10000,

    greetingTimeout: 10000,

    socketTimeout: 10000,

});


// ========================================
// CHECK EMAIL SERVER CONNECTION
// ========================================

console.log("📧 Checking Gmail SMTP connection...");

transporter.verify((error, success) => {

    if (error) {

        console.error(
            "❌ Email Connection Failed:"
        );

        console.error(
            error.message
        );

    } else {

        console.log(
            "✅ Email Server Ready"
        );

    }

    console.log("=================================");

});


// ========================================
// EXPORT TRANSPORTER
// ========================================

module.exports = transporter;