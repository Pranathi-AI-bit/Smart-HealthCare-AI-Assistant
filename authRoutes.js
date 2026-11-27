const express = require("express");

const {
    registerUser,
    loginUser,
    forgotPassword,
    verifyOTP,
    resetPassword
} = require("../controllers/authController");

const router = express.Router();


// Register
router.post(
    "/register",
    registerUser
);


// Login
router.post(
    "/login",
    loginUser
);


// Forgot Password
router.post(
    "/forgot-password",
    forgotPassword
);


// Verify OTP
router.post(
    "/verify-otp",
    verifyOTP
);


// Reset Password
router.post(
    "/reset-password",
    resetPassword
);


module.exports = router;