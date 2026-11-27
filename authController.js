const User = require("../models/User");
const PasswordReset = require("../models/PasswordReset");

const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const transporter = require("../config/email");


// ======================================================
// REGISTER USER
// ======================================================

const registerUser = async (req, res) => {

    try {

        const {
            firstName,
            lastName,
            dob,
            age,
            gender,
            bloodGroup,
            email,
            phone,
            emergencyContact,
            address,
            district,
            state,
            role,
            password
        } = req.body;


        // Required fields

        if (
            !firstName ||
            !lastName ||
            !dob ||
            !age ||
            !gender ||
            !bloodGroup ||
            !email ||
            !phone ||
            !emergencyContact ||
            !address ||
            !district ||
            !state ||
            !role ||
            !password
        ) {

            return res.status(400).json({
                success: false,
                message: "Please fill all required fields"
            });
        }


        // Clean email

        const userEmail =
            email.trim().toLowerCase();


        // Check existing email

        const existingUser =
            await User.findOne({
                email: userEmail
            });


        if (existingUser) {

            return res.status(400).json({
                success: false,
                message: "Email already registered"
            });
        }


        // Validate password

        if (password.length < 6) {

            return res.status(400).json({
                success: false,
                message:
                    "Password must contain at least 6 characters"
            });
        }


        // Validate role

        const validRoles = [
            "Patient",
            "Doctor",
            "Medical Student"
        ];


        if (!validRoles.includes(role)) {

            return res.status(400).json({
                success: false,
                message: "Invalid role selected"
            });
        }


        // Hash password

        const hashedPassword =
            await bcrypt.hash(password, 10);


        // Create user

        const user = await User.create({

            firstName,
            lastName,
            dob,
            age,
            gender,
            bloodGroup,

            email: userEmail,

         
            phone,
            emergencyContact,
            address,
            district,
            state,

            role,

            password: hashedPassword
        });


        return res.status(201).json({

            success: true,

            message:
                "Registration successful",

            user: {

                id: user._id,

                firstName:
                    user.firstName,

                lastName:
                    user.lastName,

                email:
                    user.email,

                role:
                    user.role
            }
        });

    } catch (error) {

        console.error(
            "Register Error:",
            error
        );

        return res.status(500).json({
            success: false,
            message:
                "Registration failed"
        });
    }
};



// ======================================================
// LOGIN USER
// ======================================================

const loginUser = async (req, res) => {

    try {

        const {
            email,
            password
        } = req.body;


        if (!email || !password) {

            return res.status(400).json({
                success: false,
                message:
                    "Email and password are required"
            });
        }


        const userEmail =
            email.trim().toLowerCase();


        console.log(
            "Login Email:",
            userEmail
        );


        const user =
            await User.findOne({
                email: userEmail
            });


        if (!user) {

            return res.status(401).json({
                success: false,
                message:
                    "Invalid email or password"
            });
        }


        const passwordMatch =
            await bcrypt.compare(
                password,
                user.password
            );


        if (!passwordMatch) {

            return res.status(401).json({
                success: false,
                message:
                    "Invalid email or password"
            });
        }


        const token =
            jwt.sign(

                {
                    id: user._id,
                    role: user.role
                },

                process.env.JWT_SECRET,

                {
                    expiresIn: "1d"
                }
            );


        return res.status(200).json({

            success: true,

            message:
                "Login successful",

            token,

            user: {

                id: user._id,

                firstName:
                    user.firstName,

                lastName:
                    user.lastName,

                email:
                    user.email,

                role:
                    user.role
            }
        });

    } catch (error) {

        console.error(
            "Login Error:",
            error
        );

        return res.status(500).json({
            success: false,
            message:
                "Login failed"
        });
    }
};



// ======================================================
// FORGOT PASSWORD - SEND OTP
// ======================================================

const forgotPassword = async (req, res) => {

    try {

        const { email } = req.body;


        if (!email || !email.trim()) {

            return res.status(400).json({
                success: false,
                message:
                    "Please enter your email"
            });
        }


        const userEmail =
            email.trim().toLowerCase();


        console.log(
            "Forgot Password Email:",
            userEmail
        );


        // Find user

        const user =
            await User.findOne({
                email: userEmail
            });


        console.log(
            "User Found:",
            user ? "YES" : "NO"
        );


        if (!user) {

            return res.status(404).json({
                success: false,
                message:
                    "Email is not registered"
            });
        }


        // Generate OTP

        const otp =
            Math.floor(
                100000 +
                Math.random() * 900000
            ).toString();


        // 5 minutes

        const expiresAt =
            new Date(
                Date.now() +
                5 * 60 * 1000
            );


        // Remove old OTP

        await PasswordReset.deleteMany({
            email: userEmail
        });


        // Save OTP

        await PasswordReset.create({

            email: userEmail,

            otp: otp,

            expiresAt: expiresAt
        });


        // Send email

        await transporter.sendMail({

            from:
                process.env.EMAIL_USER,

            to:
                userEmail,

            subject:
                "Smart Care - Password Reset OTP",

            html: `

                <div
                    style="
                        font-family: Arial;
                        padding: 20px;
                    "
                >

                    <h2>
                        Smart Care
                    </h2>

                    <p>
                        Hello ${user.firstName},
                    </p>

                    <p>
                        Your password reset OTP is:
                    </p>

                    <h1
                        style="
                            letter-spacing: 8px;
                        "
                    >
                        ${otp}
                    </h1>

                    <p>
                        This OTP is valid
                        for 5 minutes.
                    </p>

                    <p>
                        If you did not request
                        this password reset,
                        please ignore this email.
                    </p>

                    <p>
                        Smart Care Team
                    </p>

                </div>

            `
        });


        return res.status(200).json({

            success: true,

            message:
                "OTP sent successfully"
        });

    } catch (error) {

        console.error(
            "Forgot Password Error:",
            error
        );

        return res.status(500).json({

            success: false,

            message:
                "Unable to send OTP"
        });
    }
};



// ======================================================
// VERIFY OTP
// ======================================================

const verifyOTP = async (req, res) => {

    try {

        const {
            email,
            otp
        } = req.body;


        if (!email || !otp) {

            return res.status(400).json({

                success: false,

                message:
                    "Email and OTP are required"
            });
        }


        const userEmail =
            email.trim().toLowerCase();


        const cleanOTP =
            otp.toString().trim();


        if (!/^\d{6}$/.test(cleanOTP)) {

            return res.status(400).json({

                success: false,

                message:
                    "OTP must contain 6 digits"
            });
        }


        const resetData =
            await PasswordReset.findOne({

                email: userEmail,

                otp: cleanOTP
            });


        if (!resetData) {

            return res.status(400).json({

                success: false,

                message:
                    "Invalid OTP"
            });
        }


        if (
            resetData.expiresAt <
            new Date()
        ) {

            await PasswordReset.deleteOne({
                _id: resetData._id
            });


            return res.status(400).json({

                success: false,

                message:
                    "OTP has expired"
            });
        }


        return res.status(200).json({

            success: true,

            message:
                "OTP verified successfully"
        });

    } catch (error) {

        console.error(
            "OTP Verification Error:",
            error
        );

        return res.status(500).json({

            success: false,

            message:
                "OTP verification failed"
        });
    }
};



// ======================================================
// RESET PASSWORD
// ======================================================

const resetPassword = async (req, res) => {

    try {

        const {
            email,
            otp,
            newPassword
        } = req.body;


        if (
            !email ||
            !otp ||
            !newPassword
        ) {

            return res.status(400).json({

                success: false,

                message:
                    "Email, OTP and new password are required"
            });
        }


        if (newPassword.length < 6) {

            return res.status(400).json({

                success: false,

                message:
                    "Password must contain at least 6 characters"
            });
        }


        const userEmail =
            email.trim().toLowerCase();


        const cleanOTP =
            otp.toString().trim();


        const resetData =
            await PasswordReset.findOne({

                email: userEmail,

                otp: cleanOTP
            });


        if (!resetData) {

            return res.status(400).json({

                success: false,

                message:
                    "Invalid OTP"
            });
        }


        if (
            resetData.expiresAt <
            new Date()
        ) {

            await PasswordReset.deleteOne({

                _id:
                    resetData._id
            });


            return res.status(400).json({

                success: false,

                message:
                    "OTP has expired"
            });
        }


        const user =
            await User.findOne({

                email: userEmail
            });


        if (!user) {

            return res.status(404).json({

                success: false,

                message:
                    "User not found"
            });
        }


        // Hash new password

        const hashedPassword =
            await bcrypt.hash(
                newPassword,
                10
            );


        user.password =
            hashedPassword;


        await user.save();


        // Delete used OTP

        await PasswordReset.deleteOne({

            _id:
                resetData._id
        });


        return res.status(200).json({

            success: true,

            message:
                "Password reset successfully"
        });

    } catch (error) {

        console.error(
            "Reset Password Error:",
            error
        );

        return res.status(500).json({

            success: false,

            message:
                "Password reset failed"
        });
    }
};



// ======================================================
// EXPORT
// ======================================================

module.exports = {

    registerUser,

    loginUser,

    forgotPassword,

    verifyOTP,

    resetPassword
};