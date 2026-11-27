import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";

import logo from "../assets/images/logo.png";
import "./../styles/ForgotPassword.css";

function ForgotPassword() {

    const navigate = useNavigate();

    const [email, setEmail] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");


    // =====================================
    // SEND OTP
    // =====================================

    const handleOTP = async (e) => {

        e.preventDefault();

        setError("");


        // -----------------------------------
        // Validate Email
        // -----------------------------------

        if (!email.trim()) {

            setError(
                "Please enter your email address."
            );

            return;
        }


        // -----------------------------------
        // Clean Email
        // -----------------------------------

        const userEmail =
            email.trim().toLowerCase();


        try {

            setLoading(true);


            // -----------------------------------
            // Send Request
            // -----------------------------------

            const response = await axios.post(
                "http://localhost:5000/api/auth/forgot-password",
                {
                    email: userEmail
                }
            );


            console.log(
                "Forgot Password Response:",
                response.data
            );


            // -----------------------------------
            // Success
            // -----------------------------------

            if (response.data.success) {

                // IMPORTANT
                // Save email before OTP page

                sessionStorage.setItem(
                    "resetEmail",
                    userEmail
                );


                sessionStorage.removeItem(
                    "resetOTP"
                );


                alert(
                    "OTP sent successfully to your email"
                );


                navigate(
                    "/otp-verification"
                );

            }

            else {

                setError(
                    response.data.message ||
                    "Unable to send OTP"
                );

            }


        }

        catch (error) {

            console.error(
                "Forgot Password Error:",
                error
            );


            if (error.response) {

                setError(
                    error.response.data?.message ||
                    "Unable to send OTP"
                );

            }

            else if (error.request) {

                setError(
                    "Cannot connect to backend. Please make sure backend is running on port 5000."
                );

            }

            else {

                setError(
                    "Something went wrong. Please try again."
                );

            }

        }

        finally {

            setLoading(false);

        }

    };


    return (

        <div className="forget-container">

            <div className="forgot-card">


                {/* LOGO */}

                <img
                    src={logo}
                    alt="Smart Care"
                    className="forgot-logo"
                />


                <h1>
                    Forgot Password
                </h1>


                <p className="subtitle">

                    Enter your registered email address.
                    We will send you an OTP.

                </p>


                <form onSubmit={handleOTP}>


                    {/* EMAIL */}

                    <div className="input-box">

                        <span>
                            📧
                        </span>

                        <input
                            type="email"
                            placeholder="Email Address"
                            value={email}
                            onChange={(e) =>
                                setEmail(e.target.value)
                            }
                            required
                            disabled={loading}
                        />

                    </div>


                    {/* ERROR */}

                    {error && (

                        <p className="error-message">
                            {error}
                        </p>

                    )}


                    {/* SEND OTP */}

                    <button
                        type="submit"
                        className="otp-btn"
                        disabled={loading}
                    >

                        {loading
                            ? "Sending OTP..."
                            : "Send OTP"}

                    </button>


                </form>


                {/* BACK */}

                <Link
                    to="/login"
                    className="back-link"
                >
                    ← Back to Login
                </Link>


            </div>

        </div>

    );

}

export default ForgotPassword;