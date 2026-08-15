// const nodemailer = require("nodemailer");

// const transporter = nodemailer.createTransport({
//   service: "gmail",

//   auth: {
//     user: process.env.EMAIL_USER,
//     pass: process.env.EMAIL_PASSWORD
//   }
// });

// async function sendRegistrationOTP(email, name, otp) {
//   await transporter.sendMail({
//     from: `"JobTracker" <${process.env.EMAIL_USER}>`,

//     to: email,

//     subject: "JobTracker - Verify Your Email",

//     html: `
//       <div style="
//         font-family: Arial, sans-serif;
//         max-width: 600px;
//         margin: auto;
//         padding: 30px;
//         color: #111827;
//       ">

//         <h1>
//           Job<span style="color:#6366f1;">Tracker</span>
//         </h1>

//         <h2>Verify your email</h2>

//         <p>Hello ${name},</p>

//         <p>
//           Thank you for registering with JobTracker.
//           Please use the OTP below to verify your email address.
//         </p>

//         <div style="
//           margin: 30px 0;
//           padding: 20px;
//           background: #f3f4f6;
//           border-radius: 12px;
//           text-align: center;
//           font-size: 32px;
//           font-weight: bold;
//           letter-spacing: 8px;
//         ">
//           ${otp}
//         </div>

//         <p>
//           This OTP is valid for <strong>10 minutes</strong>.
//         </p>

//         <p>
//           If you did not create this account, you can ignore this email.
//         </p>

//         <p>
//           Regards,<br>
//           JobTracker Team
//         </p>

//       </div>
//     `
//   });
// }

// module.exports = {
//   sendRegistrationOTP
// };



const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASSWORD
  }
});

transporter.verify()
  .then(() => {
    console.log("OTP mailer ready");
  })
  .catch(err => {
    console.error("OTP mailer error:", err.message);
  });

async function sendRegistrationOTP(email, name, otp) {
  await transporter.sendMail({
    from: `"JobTracker" <${process.env.EMAIL_USER}>`,
    to: email,
    subject: "JobTracker - Verify Your Email",

    html: `
      <div style="
        font-family: Arial, sans-serif;
        max-width: 600px;
        margin: auto;
        padding: 30px;
        color: #111827;
      ">

        <h1>
          Job<span style="color:#6366f1;">Tracker</span>
        </h1>

        <h2>Verify your email</h2>

        <p>Hello ${name},</p>

        <p>
          Thank you for registering with JobTracker.
          Please use the OTP below to verify your email address.
        </p>

        <div style="
          margin: 30px 0;
          padding: 20px;
          background: #f3f4f6;
          border-radius: 12px;
          text-align: center;
          font-size: 32px;
          font-weight: bold;
          letter-spacing: 8px;
        ">
          ${otp}
        </div>

        <p>
          This OTP is valid for <strong>10 minutes</strong>.
        </p>

        <p>
          If you did not create this account, you can ignore this email.
        </p>

        <p>
          Regards,<br>
          JobTracker Team
        </p>

      </div>
    `
  });
}

module.exports = {
  sendRegistrationOTP
};