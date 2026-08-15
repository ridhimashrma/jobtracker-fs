// const router = require("express").Router();
// const bcrypt = require("bcryptjs");
// const jwt = require("jsonwebtoken");
// const User = require("../models/User");

// function publicUser(user) {
//   return { id: user._id, name: user.name, email: user.email, role: user.role };
// }

// function tokenFor(user) {
//   return jwt.sign(
//     { userId: user._id, role: user.role },
//     process.env.JWT_SECRET,
//     { expiresIn: "7d" }
//   );
// }

// router.post("/register", async (req, res) => {
//   try {
//     const { name, email, password } = req.body;
//     if (!name || !email || !password) {
//       return res.status(400).json({ message: "All fields are required" });
//     }
//     if (password.length < 6) {
//       return res.status(400).json({ message: "Password must be at least 6 characters" });
//     }

//     const exists = await User.findOne({ email: email.toLowerCase().trim() });
//     if (exists) return res.status(409).json({ message: "Email already registered" });

//     const hashed = await bcrypt.hash(password, 10);
//     const user = await User.create({
//       name: name.trim(),
//       email: email.toLowerCase().trim(),
//       password: hashed,
//       role: "user"
//     });

//     res.status(201).json({ token: tokenFor(user), user: publicUser(user) });
//   } catch (err) {
//     res.status(500).json({ message: err.message });
//   }
// });

// router.post("/login", async (req, res) => {
//   try {
//     const { email, password } = req.body;
//     const user = await User.findOne({ email: (email || "").toLowerCase().trim() });

//     if (!user || !(await bcrypt.compare(password || "", user.password))) {
//       return res.status(401).json({ message: "Invalid email or password" });
//     }

//     res.json({ token: tokenFor(user), user: publicUser(user) });
//   } catch (err) {
//     res.status(500).json({ message: err.message });
//   }
// });

// module.exports = router;

const router = require("express").Router();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");

const User = require("../models/User");
const { sendRegistrationOTP } = require("../utils/otpMailer");

function publicUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    isVerified: user.isVerified
  };
}

function tokenFor(user) {
  return jwt.sign(
    {
      userId: user._id,
      role: user.role
    },
    process.env.JWT_SECRET,
    {
      expiresIn: "7d"
    }
  );
}

function generateOTP() {
  return crypto
    .randomInt(100000, 1000000)
    .toString();
}

function hashOTP(otp) {
  return crypto
    .createHash("sha256")
    .update(otp)
    .digest("hex");
}

async function generateAndSendOTP(user) {
  const otp = generateOTP();

  user.otpHash = hashOTP(otp);

  user.otpExpiresAt = new Date(
    Date.now() + 10 * 60 * 1000
  );

  await user.save();

  await sendRegistrationOTP(
    user.email,
    user.name,
    otp
  );
}


/* =========================
   USER REGISTRATION
========================= */

router.post("/register", async (req, res) => {
  try {
    const {
      name,
      email,
      password
    } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        message: "All fields are required"
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        message: "Password must be at least 6 characters"
      });
    }

    const cleanEmail = email
      .toLowerCase()
      .trim();

    let user = await User.findOne({
      email: cleanEmail
    });

    /* Existing but unverified user */

    if (user && !user.isVerified) {
      user.name = name.trim();
      user.password = await bcrypt.hash(password, 10);

      await user.save();

      await generateAndSendOTP(user);

      return res.status(200).json({
        message: "OTP sent to your email",
        requiresOTP: true,
        email: user.email
      });
    }

    /* Existing verified user */

    if (user) {
      return res.status(409).json({
        message: "Email already registered"
      });
    }

    /* Create new user */

    const hashedPassword = await bcrypt.hash(
      password,
      10
    );

    user = await User.create({
      name: name.trim(),
      email: cleanEmail,
      password: hashedPassword,
      role: "user",
      isVerified: false
    });

    /* Send OTP */

    try {
      await generateAndSendOTP(user);
    } catch (mailError) {

      await User.findByIdAndDelete(user._id);

      console.error(
        "OTP email failed:",
        mailError.message
      );

      return res.status(500).json({
        message: "Could not send OTP. Please check email configuration."
      });
    }

    return res.status(201).json({
      message: "Registration successful. OTP sent to your email.",
      requiresOTP: true,
      email: user.email
    });

  } catch (err) {

    console.error(err);

    res.status(500).json({
      message: "Registration failed"
    });
  }
});


/* =========================
   VERIFY REGISTRATION OTP
========================= */

router.post("/verify-registration", async (req, res) => {
  try {

    const {
      email,
      otp
    } = req.body;

    if (!email || !otp) {
      return res.status(400).json({
        message: "Email and OTP are required"
      });
    }

    const user = await User.findOne({
      email: email.toLowerCase().trim(),
      role: "user"
    });

    if (!user) {
      return res.status(404).json({
        message: "User not found"
      });
    }

    if (user.isVerified) {
      return res.status(400).json({
        message: "Email is already verified"
      });
    }

    if (
      !user.otpHash ||
      !user.otpExpiresAt
    ) {
      return res.status(400).json({
        message: "OTP not found. Please request a new OTP."
      });
    }

    if (
      new Date() > user.otpExpiresAt
    ) {
      return res.status(400).json({
        message: "OTP has expired. Please request a new OTP."
      });
    }

    const hashedOTP = hashOTP(otp);

    if (hashedOTP !== user.otpHash) {
      return res.status(400).json({
        message: "Invalid OTP"
      });
    }

    user.isVerified = true;

    user.otpHash = null;
    user.otpExpiresAt = null;

    await user.save();

    return res.json({
      message: "Email verified successfully",

      token: tokenFor(user),

      user: publicUser(user)
    });

  } catch (err) {

    console.error(err);

    res.status(500).json({
      message: "OTP verification failed"
    });
  }
});


/* =========================
   RESEND REGISTRATION OTP
========================= */

router.post("/resend-registration-otp", async (req, res) => {
  try {

    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        message: "Email is required"
      });
    }

    const user = await User.findOne({
      email: email.toLowerCase().trim(),
      role: "user"
    });

    if (!user) {
      return res.status(404).json({
        message: "User not found"
      });
    }

    if (user.isVerified) {
      return res.status(400).json({
        message: "Email is already verified"
      });
    }

    await generateAndSendOTP(user);

    res.json({
      message: "New OTP sent to your email"
    });

  } catch (err) {

    console.error(err);

    res.status(500).json({
      message: "Could not resend OTP"
    });
  }
});


/* =========================
   LOGIN
========================= */

router.post("/login", async (req, res) => {
  try {

    const {
      email,
      password
    } = req.body;

    const user = await User.findOne({
      email: (email || "")
        .toLowerCase()
        .trim()
    });

    if (
      !user ||
      !(await bcrypt.compare(
        password || "",
        user.password
      ))
    ) {
      return res.status(401).json({
        message: "Invalid email or password"
      });
    }

    /* OTP restriction applies ONLY to users */

    if (
      user.role === "user" &&
      !user.isVerified
    ) {
      return res.status(403).json({
        message: "Please verify your email before logging in",
        requiresOTP: true,
        email: user.email
      });
    }

    /* Admin does NOT require OTP */

    return res.json({
      token: tokenFor(user),
      user: publicUser(user)
    });

  } catch (err) {

    console.error(err);

    res.status(500).json({
      message: "Login failed"
    });
  }
});


module.exports = router;