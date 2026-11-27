import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";

import logo from "../assets/images/logo.png";
import "./../styles/OTPVerification.css";

function OTPVerification() {
    const navigate = useNavigate();

    // =====================================
    // OTP
    // =====================================

    const [otp, setOtp] = useState([
        "",
        "",
        "",
        "",
        "",
        "",
    ]);

    const inputs = useRef([]);

    // =====================================
    // Loading
    // =====================================

    const [loading, setLoading] = useState(false);

    // =====================================
    // Timer - 5 Minutes
    // =====================================

    const [timeLeft, setTimeLeft] = useState(300);

    // =====================================
    // Get Email
    // =====================================

    const email =
        sessionStorage.getItem("resetEmail");

    // =====================================
    // OTP TIMER
    // =====================================

    useEffect(() => {
        if (timeLeft <= 0) {
            return;
        }

        const timer = setInterval(() => {
            setTimeLeft((previousTime) => {
                if (previousTime <= 1) {
                    clearInterval(timer);
                    return 0;
                }

                return previousTime - 1;
            });
        }, 1000);

        return () => clearInterval(timer);
    }, [timeLeft]);

    // =====================================
    // CHECK EMAIL
    // =====================================

    useEffect(() => {
        if (!email) {
            alert(
                "Email not found. Please enter your email again."
            );

            navigate("/forgot-password");
        }
    }, [email, navigate]);

    // =====================================
    // TIMER FORMAT
    // =====================================

    const minutes = Math.floor(
        timeLeft / 60
    );

    const seconds = timeLeft % 60;

    // =====================================
    // HANDLE OTP CHANGE
    // =====================================

    const handleChange = (event, index) => {
        const value = event.target.value;

        const numberOnly = value.replace(
            /[^0-9]/g,
            ""
        );

        // Clear current input
        if (!numberOnly) {
            const newOtp = [...otp];

            newOtp[index] = "";

            setOtp(newOtp);

            return;
        }

        const newOtp = [...otp];

        newOtp[index] =
            numberOnly.slice(-1);

        setOtp(newOtp);

        // Move to next box
        if (index < 5) {
            inputs.current[
                index + 1
            ]?.focus();
        }
    };

    // =====================================
    // HANDLE BACKSPACE
    // =====================================

    const handleKeyDown = (
        event,
        index
    ) => {

        if (event.key === "Backspace") {

            const newOtp = [...otp];

            if (otp[index] !== "") {

                newOtp[index] = "";

                setOtp(newOtp);

            } else if (index > 0) {

                inputs.current[
                    index - 1
                ]?.focus();

                newOtp[index - 1] = "";

                setOtp(newOtp);
            }
        }

        // Arrow Left
        if (
            event.key === "ArrowLeft" &&
            index > 0
        ) {
            inputs.current[
                index - 1
            ]?.focus();
        }

        // Arrow Right
        if (
            event.key === "ArrowRight" &&
            index < 5
        ) {
            inputs.current[
                index + 1
            ]?.focus();
        }
    };

    // =====================================
    // PASTE OTP
    // =====================================

    const handlePaste = (event) => {
        event.preventDefault();

        const pastedData =
            event.clipboardData
                .getData("text")
                .replace(/[^0-9]/g, "")
                .slice(0, 6);

        if (!pastedData) {
            return;
        }

        const newOtp = [
            "",
            "",
            "",
            "",
            "",
            "",
        ];

        pastedData
            .split("")
            .forEach((digit, index) => {
                newOtp[index] = digit;
            });

        setOtp(newOtp);

        const focusIndex = Math.min(
            pastedData.length - 1,
            5
        );

        inputs.current[
            focusIndex
        ]?.focus();
    };

    // =====================================
    // VERIFY OTP
    // =====================================

    const verifyOTP = async () => {

        const enteredOTP =
            otp.join("");

        // -------------------------------------
        // Check 6 digits
        // -------------------------------------

        if (enteredOTP.length !== 6) {
            alert(
                "Please enter the 6-digit OTP"
            );

            return;
        }

        // -------------------------------------
        // Check expiry
        // -------------------------------------

        if (timeLeft <= 0) {
            alert(
                "OTP has expired. Please resend OTP."
            );

            return;
        }

        // -------------------------------------
        // Check email
        // -------------------------------------

        if (!email) {
            alert(
                "Email not found. Please try again."
            );

            navigate("/forgot-password");

            return;
        }

        try {

            setLoading(true);

            // -------------------------------------
            // BACKEND VERIFY API
            // -------------------------------------

            const response =
                await axios.post(
                    "http://localhost:5000/api/auth/verify-otp",
                    {
                        email: email,
                        otp: enteredOTP,
                    }
                );

            console.log(
                "OTP Verify Response:",
                response.data
            );

            // -------------------------------------
            // SUCCESS
            // -------------------------------------

            if (response.data.success) {

                // Save email
                sessionStorage.setItem(
                    "resetEmail",
                    email
                );

                // Save verified OTP
                sessionStorage.setItem(
                    "resetOTP",
                    enteredOTP
                );

                alert(
                    "OTP verified successfully"
                );

                navigate(
                    "/reset-password"
                );

            } else {

                alert(
                    response.data.message ||
                    "OTP verification failed"
                );
            }

        } catch (error) {

            console.error(
                "OTP Verification Error:",
                error
            );

            if (error.response) {

                alert(
                    error.response.data?.message ||
                    "Invalid OTP"
                );

            } else if (error.request) {

                alert(
                    "Cannot connect to backend. Please make sure the server is running."
                );

            } else {

                alert(
                    "Something went wrong. Please try again."
                );
            }

        } finally {

            setLoading(false);

        }
    };

    // =====================================
    // RESEND OTP
    // =====================================

    const resendOTP = async () => {

        // -------------------------------------
        // Check email
        // -------------------------------------

        if (!email) {

            alert(
                "Email not found. Please try again."
            );

            navigate(
                "/forgot-password"
            );

            return;
        }

        try {

            setLoading(true);

            // -------------------------------------
            // SEND NEW OTP
            // -------------------------------------

            const response =
                await axios.post(
                    "http://localhost:5000/api/auth/forgot-password",
                    {
                        email: email,
                    }
                );

            console.log(
                "Resend OTP Response:",
                response.data
            );

            // -------------------------------------
            // SUCCESS
            // -------------------------------------

            if (response.data.success) {

                // Clear old OTP
                setOtp([
                    "",
                    "",
                    "",
                    "",
                    "",
                    "",
                ]);

                // Restart timer
                setTimeLeft(300);

                // Remove old verified OTP
                sessionStorage.removeItem(
                    "resetOTP"
                );

                alert(
                    "New OTP sent successfully"
                );

                // Focus first box
                setTimeout(() => {
                    inputs.current[0]?.focus();
                }, 100);

            } else {

                alert(
                    response.data.message ||
                    "Unable to resend OTP"
                );
            }

        } catch (error) {

            console.error(
                "Resend OTP Error:",
                error
            );

            if (error.response) {

                alert(
                    error.response.data?.message ||
                    "Unable to resend OTP"
                );

            } else if (error.request) {

                alert(
                    "Cannot connect to backend. Please make sure the server is running."
                );

            } else {

                alert(
                    "Something went wrong. Please try again."
                );
            }

        } finally {

            setLoading(false);

        }
    };

    // =====================================
    // JSX
    // =====================================

    return (
        <div className="otp-container">

            <div className="otp-card">

                {/* LOGO */}

                <img
                    src={logo}
                    className="otp-logo"
                    alt="Smart Care Logo"
                />

                {/* TITLE */}

                <h1>
                    OTP Verification
                </h1>

                <p className="otp-subtitle">
                    Enter the 6-digit verification
                    code sent to your email.
                </p>

                {/* EMAIL */}

                {email && (
                    <p className="otp-email">
                        OTP sent to{" "}
                        <strong>
                            {email}
                        </strong>
                    </p>
                )}

                {/* OTP BOXES */}

                <div className="otp-boxes">

                    {otp.map(
                        (digit, index) => (

                            <input
                                key={index}

                                ref={(element) => {
                                    inputs.current[
                                        index
                                    ] = element;
                                }}

                                type="text"

                                inputMode="numeric"

                                autoComplete="one-time-code"

                                maxLength={1}

                                value={digit}

                                disabled={
                                    loading ||
                                    timeLeft <= 0
                                }

                                onChange={(event) =>
                                    handleChange(
                                        event,
                                        index
                                    )
                                }

                                onKeyDown={(event) =>
                                    handleKeyDown(
                                        event,
                                        index
                                    )
                                }

                                onPaste={
                                    handlePaste
                                }

                                aria-label={`OTP digit ${
                                    index + 1
                                }`}
                            />

                        )
                    )}

                </div>

                {/* TIMER */}

                <p className="timer">

                    {timeLeft > 0 ? (
                        <>
                            OTP expires in{" "}

                            <span>
                                {String(
                                    minutes
                                ).padStart(
                                    2,
                                    "0"
                                )}
                                :
                                {String(
                                    seconds
                                ).padStart(
                                    2,
                                    "0"
                                )}
                            </span>
                        </>
                    ) : (
                        <span>
                            OTP expired
                        </span>
                    )}

                </p>

                {/* VERIFY BUTTON */}

                <button
                    type="button"
                    className="verify-btn"
                    onClick={verifyOTP}
                    disabled={
                        loading ||
                        timeLeft <= 0 ||
                        otp.join("").length !== 6
                    }
                >
                    {loading
                        ? "Verifying..."
                        : "Verify OTP"}
                </button>

                {/* RESEND */}

                <button
                    type="button"
                    className="resend-btn"
                    onClick={resendOTP}
                    disabled={loading}
                >
                    {loading
                        ? "Please wait..."
                        : "Resend OTP"}
                </button>

                {/* BACK TO LOGIN */}

                <Link
                    className="back-login"
                    to="/login"
                >
                    ← Back to Login
                </Link>

            </div>

        </div>
    );
}

export default OTPVerification;