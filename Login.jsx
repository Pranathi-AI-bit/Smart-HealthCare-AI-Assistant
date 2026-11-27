import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";

import logo from "../assets/images/logo.png";
import "./../styles/Login.css";

function Login() {

    const navigate = useNavigate();

    const [showPassword, setShowPassword] = useState(false);

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");


    // =====================================
    // LOGIN
    // =====================================

    const handleLogin = async (e) => {

        e.preventDefault();

        setError("");

        // -----------------------------------
        // Validation
        // -----------------------------------

        if (!email.trim() || !password) {

            setError(
                "Please enter email and password"
            );

            return;
        }


        try {

            setLoading(true);


            // -----------------------------------
            // Backend Login API
            // -----------------------------------

            const response = await fetch(
                "http://localhost:5000/api/auth/login",
                {
                    method: "POST",

                    headers: {
                        "Content-Type": "application/json"
                    },

                    body: JSON.stringify({
                        email: email.trim().toLowerCase(),
                        password: password
                    })
                }
            );


            const data = await response.json();


            console.log(
                "Login Response:",
                data
            );


            // -----------------------------------
            // Login Failed
            // -----------------------------------

            if (!response.ok) {

                setError(
                    data.message ||
                    "Login failed"
                );

                return;
            }


            // -----------------------------------
            // Save Token
            // -----------------------------------

            localStorage.setItem(
                "token",
                data.token
            );


            // -----------------------------------
            // Save User
            // -----------------------------------

            localStorage.setItem(
                "user",
                JSON.stringify(data.user)
            );


            console.log(
                "Logged User:",
                data.user
            );


            // -----------------------------------
            // Get Role
            // -----------------------------------

            const role = data.user.role;


            // -----------------------------------
            // Dashboard Navigation
            // -----------------------------------

            if (role === "Patient") {

                // Patient
                navigate("/patient-dashboard");

            }

            else if (
                role === "Doctor" ||
                role === "Medical Student"
            ) {

                // Doctor + Medical Student
                // Both use Doctor Dashboard

                navigate("/doctor-dashboard");

            }

            else {

                setError(
                    "Invalid user role"
                );

                return;
            }


        } catch (error) {

            console.error(
                "Login Error:",
                error
            );


            setError(
                "Cannot connect to server. Please start the backend."
            );


        } finally {

            setLoading(false);

        }

    };


    return (

        <div className="login-page">

            <div className="glass-card">

                {/* LOGO */}

                <img
                    src={logo}
                    alt="Smart Care"
                    className="login-logo"
                />


                <h1>
                    Welcome Back
                </h1>


                <p className="subtitle">
                    Sign in to continue with Smart-Care AI
                </p>


                <form onSubmit={handleLogin}>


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
                        />

                    </div>


                    {/* PASSWORD */}

                    <div className="input-box">

                        <span>
                            🔒
                        </span>

                        <input
                            type={
                                showPassword
                                    ? "text"
                                    : "password"
                            }
                            placeholder="Password"
                            value={password}
                            onChange={(e) =>
                                setPassword(e.target.value)
                            }
                            required
                        />


                        <button
                            type="button"
                            className="eye-btn"
                            onClick={() =>
                                setShowPassword(
                                    !showPassword
                                )
                            }
                        >

                            {showPassword
                                ? "👁️"
                                : "🙈"}

                        </button>

                    </div>


                    {/* ERROR */}

                    {error && (

                        <p className="error-message">
                            {error}
                        </p>

                    )}


                    {/* REMEMBER / FORGOT */}

                    <div className="row">

                        <label>

                            <input
                                type="checkbox"
                            />

                            Remember Me!

                        </label>


                        <Link
                            to="/forgot-password"
                            className="forgot-link"
                        >
                            Forgot Password?
                        </Link>

                    </div>


                    {/* LOGIN BUTTON */}

                    <button
                        type="submit"
                        className="login-btn"
                        disabled={loading}
                    >

                        {loading
                            ? "Logging in..."
                            : "Login"}

                    </button>

                </form>


                {/* REGISTER */}

                <p className="register-text">

                    Don't have an account?

                    {" "}

                    <Link to="/register">
                        Register here
                    </Link>

                </p>

            </div>

        </div>

    );
}

export default Login;