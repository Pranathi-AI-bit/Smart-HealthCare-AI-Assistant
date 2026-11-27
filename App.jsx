import { Routes, Route } from "react-router-dom";

import Splash from "./pages/Splash";
import Welcome from "./pages/Welcome";
import Login from "./pages/Login";
import Register from "./pages/Register";
import ForgotPassword from "./pages/ForgotPassword";
import OTPVerification from "./pages/OTPVerification";
import ResetPassword from "./pages/ResetPassword";

import PatientDashboard from "./pages/PatientDashboard";
import DoctorDashboard from "./pages/DoctorDashboard";


function App() {

    return (

        <Routes>

            <Route
                path="/"
                element={<Splash />}
            />

            <Route
                path="/welcome"
                element={<Welcome />}
            />

            <Route
                path="/login"
                element={<Login />}
            />

            <Route
                path="/register"
                element={<Register />}
            />

            <Route
                path="/forgot-password"
                element={<ForgotPassword />}
            />

            <Route
                path="/otp-verification"
                element={<OTPVerification />}
            />

            <Route
                path="/reset-password"
                element={<ResetPassword />}
            />

            <Route
                path="/patient-dashboard"
                element={<PatientDashboard />}
            />

            <Route
                path="/doctor-dashboard"
                element={<DoctorDashboard />}
            />

        </Routes>
    );
}

export default App;