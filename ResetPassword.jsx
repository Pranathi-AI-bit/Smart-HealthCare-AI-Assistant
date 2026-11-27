import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";

import "./../styles/ResetPassword.css";
import logo from "../assets/images/logo.png";


function ResetPassword() {

    const navigate = useNavigate();


    const [newPassword, setNewPassword] =
        useState("");

    const [confirmPassword, setConfirmPassword] =
        useState("");


    const [showNew, setShowNew] =
        useState(false);

    const [showConfirm, setShowConfirm] =
        useState(false);


    const [loading, setLoading] =
        useState(false);


    // =====================================
    // RESET PASSWORD
    // =====================================

    const handleSubmit = async (e) => {

        e.preventDefault();


        // -----------------------------------
        // Get Email + OTP
        // -----------------------------------

        const email =
            sessionStorage.getItem(
                "resetEmail"
            );

        const otp =
            sessionStorage.getItem(
                "resetOTP"
            );


        // -----------------------------------
        // Check Email
        // -----------------------------------

        if (!email) {

            alert(
                "Reset email not found. Please try again."
            );

            navigate(
                "/forgot-password"
            );

            return;
        }


        // -----------------------------------
        // Check OTP
        // -----------------------------------

        if (!otp) {

            alert(
                "OTP verification required."
            );

            navigate(
                "/otp-verification"
            );

            return;
        }


        // -----------------------------------
        // Check Password
        // -----------------------------------

        if (
            !newPassword ||
            !confirmPassword
        ) {

            alert(
                "Please fill all fields"
            );

            return;
        }


        // -----------------------------------
        // Password Length
        // -----------------------------------

        if (
            newPassword.length < 6
        ) {

            alert(
                "Password must contain at least 6 characters"
            );

            return;
        }


        // -----------------------------------
        // Password Match
        // -----------------------------------

        if (
            newPassword !==
            confirmPassword
        ) {

            alert(
                "Passwords do not match"
            );

            return;
        }


        try {

            setLoading(true);


            // -----------------------------------
            // Backend Reset Password
            // -----------------------------------

            const response = await axios.post(

                "http://localhost:5000/api/auth/reset-password",

                {
                    email: email,
                    otp: otp,
                    newPassword: newPassword
                }

            );


            console.log(
                "Reset Password Response:",
                response.data
            );


            // -----------------------------------
            // Success
            // -----------------------------------

            if (
                response.data.success
            ) {

                alert(
                    "Password Updated Successfully"
                );


                // Remove reset data

                sessionStorage.removeItem(
                    "resetEmail"
                );

                sessionStorage.removeItem(
                    "resetOTP"
                );


                // Go Login

                navigate(
                    "/login"
                );

            }

            else {

                alert(
                    response.data.message ||
                    "Password reset failed"
                );

            }


        }

        catch (error) {

            console.error(
                "Reset Password Error:",
                error
            );


            alert(
                error.response?.data?.message ||
                "Password reset failed"
            );

        }

        finally {

            setLoading(false);

        }

    };


    return (

        <div className="reset-container">

            <div className="reset-card">


                {/* LOGO */}

                <img
                    src={logo}
                    alt="Smart Care"
                    className="reset-logo"
                />


                <h1>
                    Create New Password
                </h1>


                <p className="reset-subtitle">

                    Your new password must be different
                    from your previous password.

                </p>


                <form
                    onSubmit={handleSubmit}
                >


                    {/* NEW PASSWORD */}

                    <div className="input-box">

                        <span>
                            🔒
                        </span>


                        <input
                            type={
                                showNew
                                    ? "text"
                                    : "password"
                            }
                            placeholder="New Password"
                            value={newPassword}
                            onChange={(e) =>
                                setNewPassword(
                                    e.target.value
                                )
                            }
                            disabled={loading}
                            required
                        />


                        <button
                            type="button"
                            className="eye-btn"
                            onClick={() =>
                                setShowNew(
                                    !showNew
                                )
                            }
                        >

                            {showNew
                                ? "🙈"
                                : "👁"}

                        </button>

                    </div>


                    {/* CONFIRM PASSWORD */}

                    <div className="input-box">

                        <span>
                            🔐
                        </span>


                        <input
                            type={
                                showConfirm
                                    ? "text"
                                    : "password"
                            }
                            placeholder="Confirm Password"
                            value={confirmPassword}
                            onChange={(e) =>
                                setConfirmPassword(
                                    e.target.value
                                )
                            }
                            disabled={loading}
                            required
                        />


                        <button
                            type="button"
                            className="eye-btn"
                            onClick={() =>
                                setShowConfirm(
                                    !showConfirm
                                )
                            }
                        >

                            {showConfirm
                                ? "🙈"
                                : "👁"}

                        </button>

                    </div>


                    {/* UPDATE */}

                    <button
                        type="submit"
                        className="update-btn"
                        disabled={loading}
                    >

                        {loading
                            ? "Updating Password..."
                            : "Update Password"}

                    </button>


                </form>


                {/* BACK */}

                <Link
                    to="/login"
                    className="back-login"
                >
                    ← Back to Login
                </Link>


            </div>

        </div>

    );

}

export default ResetPassword;