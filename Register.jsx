import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";

import {
  FaUser,
  FaEnvelope,
  FaPhone,
  FaMapMarkerAlt,
  FaLock,
  FaEye,
  FaEyeSlash,
  FaBirthdayCake,
  FaTint,
  FaCamera,
} from "react-icons/fa";

import "../styles/Register.css";
import logo from "../assets/images/logo.png";

function Register() {
  const navigate = useNavigate();

  // =====================================
  // PROFILE IMAGE
  // =====================================

  const [profileImage, setProfileImage] = useState(null);

  // =====================================
  // PASSWORD VISIBILITY
  // =====================================

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] =
    useState(false);

  // =====================================
  // LOADING
  // =====================================

  const [loading, setLoading] = useState(false);

  // =====================================
  // FORM DATA
  // =====================================

  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    dob: "",
    age: "",
    gender: "",
    bloodGroup: "",
    email: "",
    phone: "",
    emergencyContact: "",
    address: "",
    district: "",
    state: "",
    role: "Patient",
    password: "",
    confirmPassword: "",
  });

  // =====================================
  // CALCULATE AGE
  // =====================================

  const calculateAge = (dob) => {
    if (!dob) return "";

    const birthDate = new Date(dob);
    const today = new Date();

    let calculatedAge =
      today.getFullYear() -
      birthDate.getFullYear();

    const monthDifference =
      today.getMonth() -
      birthDate.getMonth();

    if (
      monthDifference < 0 ||
      (monthDifference === 0 &&
        today.getDate() < birthDate.getDate())
    ) {
      calculatedAge--;
    }

    return calculatedAge;
  };

  // =====================================
  // HANDLE INPUT CHANGE
  // =====================================

  const handleChange = (e) => {
    const { name, value } = e.target;

    if (name === "dob") {
      setFormData((previousData) => ({
        ...previousData,
        dob: value,
        age: calculateAge(value),
      }));

      return;
    }

    setFormData((previousData) => ({
      ...previousData,
      [name]: value,
    }));
  };

  // =====================================
  // HANDLE PROFILE IMAGE
  // =====================================

  const handleImage = (e) => {
    const file = e.target.files[0];

    if (!file) return;

    const imageURL = URL.createObjectURL(file);

    setProfileImage(imageURL);
  };

  // =====================================
  // REGISTER USER
  // =====================================

  const handleSubmit = async (e) => {
    e.preventDefault();

    // -------------------------------------
    // CHECK AGE
    // -------------------------------------

    if (!formData.age || Number(formData.age) < 1) {
      alert("Please select a valid date of birth.");
      return;
    }

    // -------------------------------------
    // CHECK PASSWORD
    // -------------------------------------

    if (formData.password.length < 6) {
      alert(
        "Password must contain at least 6 characters."
      );
      return;
    }

    // -------------------------------------
    // CHECK CONFIRM PASSWORD
    // -------------------------------------

    if (
      formData.password !==
      formData.confirmPassword
    ) {
      alert("Passwords do not match.");
      return;
    }

    // -------------------------------------
    // EMAIL CLEAN
    // -------------------------------------

    const email = formData.email
      .trim()
      .toLowerCase();

    if (!email) {
      alert("Please enter your email.");
      return;
    }

    // -------------------------------------
    // START LOADING
    // -------------------------------------

    setLoading(true);

    try {
      // -------------------------------------
      // DATA SENT TO BACKEND
      // -------------------------------------

      const registrationData = {
        firstName: formData.firstName.trim(),

        lastName: formData.lastName.trim(),

        dob: formData.dob,

        age: Number(formData.age),

        gender: formData.gender,

        bloodGroup: formData.bloodGroup,

        email: email,

        phone: formData.phone.trim(),

        emergencyContact:
          formData.emergencyContact.trim(),

        address: formData.address.trim(),

        district: formData.district.trim(),

        state: formData.state.trim(),

        // Keep frontend role names
        // Backend will convert them
        role: formData.role,

        password: formData.password,
      };

      console.log(
        "Registration Data:",
        registrationData
      );

      // -------------------------------------
      // SEND TO BACKEND
      // -------------------------------------

      const response = await axios.post(
        "http://localhost:5000/api/auth/register",
        registrationData
      );

      console.log(
        "Registration Response:",
        response.data
      );

      // -------------------------------------
      // SUCCESS
      // -------------------------------------

      if (response.data.success) {
        alert(
          response.data.message ||
            "Registration successful!"
        );

        // Clear reset-related session data
        sessionStorage.removeItem("resetEmail");
        sessionStorage.removeItem("resetOTP");

        // Go to login
        navigate("/login");
      } else {
        alert(
          response.data.message ||
            "Registration failed."
        );
      }
    } catch (error) {
      console.error(
        "Registration Error:",
        error
      );

      // -------------------------------------
      // BACKEND RESPONSE ERROR
      // -------------------------------------

      if (error.response) {
        alert(
          error.response.data?.message ||
            "Registration failed."
        );
      }

      // -------------------------------------
      // BACKEND NOT CONNECTED
      // -------------------------------------

      else if (error.request) {
        alert(
          "Cannot connect to backend. Please make sure the backend server is running on port 5000."
        );
      }

      // -------------------------------------
      // OTHER ERROR
      // -------------------------------------

      else {
        alert(
          "Something went wrong during registration."
        );
      }
    } finally {
      setLoading(false);
    }
  };

  // =====================================
  // RETURN UI
  // =====================================

  return (
    <div className="register-container">

      <div className="register-card">

        {/* =================================
            LOGO
        ================================= */}

        <img
          src={logo}
          alt="Smart Care"
          className="register-logo"
        />

        <h1>Smart Care</h1>

        <p className="register-subtitle">
          Create Your Healthcare Account
        </p>

        <form onSubmit={handleSubmit}>

          {/* =================================
              PROFILE IMAGE
          ================================= */}

          <div className="profile-section">

            <label>

              <input
                type="file"
                accept="image/*"
                hidden
                onChange={handleImage}
              />

              <div className="profile-circle">

                {profileImage ? (
                  <img
                    src={profileImage}
                    alt="Profile"
                    className="profile-image"
                  />
                ) : (
                  <FaCamera size={35} />
                )}

              </div>

            </label>

            <p>Upload Profile Photo</p>

          </div>


          {/* =================================
              FIRST NAME / LAST NAME
          ================================= */}

          <div className="input-row">

            <div className="input-group">

              <label>First Name</label>

              <div className="input-box">

                <FaUser className="icon" />

                <input
                  type="text"
                  name="firstName"
                  placeholder="Enter First Name"
                  value={formData.firstName}
                  onChange={handleChange}
                  required
                />

              </div>

            </div>


            <div className="input-group">

              <label>Last Name</label>

              <div className="input-box">

                <FaUser className="icon" />

                <input
                  type="text"
                  name="lastName"
                  placeholder="Enter Last Name"
                  value={formData.lastName}
                  onChange={handleChange}
                  required
                />

              </div>

            </div>

          </div>


          {/* =================================
              DOB / AGE
          ================================= */}

          <div className="input-row">

            <div className="input-group">

              <label>Date of Birth</label>

              <div className="input-box">

                <FaBirthdayCake className="icon" />

                <input
                  type="date"
                  name="dob"
                  value={formData.dob}
                  onChange={handleChange}
                  required
                />

              </div>

            </div>


            <div className="input-group">

              <label>Age</label>

              <div className="input-box">

                <input
                  type="number"
                  name="age"
                  value={formData.age}
                  readOnly
                />

              </div>

            </div>

          </div>


          {/* =================================
              GENDER / BLOOD GROUP
          ================================= */}

          <div className="input-row">

            <div className="input-group">

              <label>Gender</label>

              <div className="input-box">

                <select
                  name="gender"
                  value={formData.gender}
                  onChange={handleChange}
                  required
                >

                  <option value="">
                    Select Gender
                  </option>

                  <option value="Male">
                    Male
                  </option>

                  <option value="Female">
                    Female
                  </option>

                  <option value="Other">
                    Other
                  </option>

                </select>

              </div>

            </div>


            <div className="input-group">

              <label>Blood Group</label>

              <div className="input-box">

                <FaTint className="icon" />

                <select
                  name="bloodGroup"
                  value={formData.bloodGroup}
                  onChange={handleChange}
                  required
                >

                  <option value="">
                    Select Blood Group
                  </option>

                  <option value="A+">
                    A+
                  </option>

                  <option value="A-">
                    A-
                  </option>

                  <option value="B+">
                    B+
                  </option>

                  <option value="B-">
                    B-
                  </option>

                  <option value="AB+">
                    AB+
                  </option>

                  <option value="AB-">
                    AB-
                  </option>

                  <option value="O+">
                    O+
                  </option>

                  <option value="O-">
                    O-
                  </option>

                </select>

              </div>

            </div>

          </div>


          {/* =================================
              EMAIL
          ================================= */}

          <div className="input-group">

            <label>Email Address</label>

            <div className="input-box">

              <FaEnvelope className="icon" />

              <input
                type="email"
                name="email"
                placeholder="Enter Email Address"
                value={formData.email}
                onChange={handleChange}
                required
              />

            </div>

          </div>


          {/* =================================
              PHONE / EMERGENCY CONTACT
          ================================= */}

          <div className="input-row">

            <div className="input-group">

              <label>Phone Number</label>

              <div className="input-box">

                <FaPhone className="icon" />

                <input
                  type="tel"
                  name="phone"
                  placeholder="Enter Phone Number"
                  value={formData.phone}
                  onChange={handleChange}
                  required
                />

              </div>

            </div>


            <div className="input-group">

              <label>
                Emergency Contact
              </label>

              <div className="input-box">

                <FaPhone className="icon" />

                <input
                  type="tel"
                  name="emergencyContact"
                  placeholder="Emergency Contact"
                  value={
                    formData.emergencyContact
                  }
                  onChange={handleChange}
                  required
                />

              </div>

            </div>

          </div>


          {/* =================================
              ADDRESS
          ================================= */}

          <div className="input-group">

            <label>Address</label>

            <div className="input-box">

              <FaMapMarkerAlt className="icon" />

              <textarea
                name="address"
                rows="3"
                placeholder="Enter Full Address"
                value={formData.address}
                onChange={handleChange}
                required
              />

            </div>

          </div>


          {/* =================================
              DISTRICT / STATE
          ================================= */}

          <div className="input-row">

            <div className="input-group">

              <label>District</label>

              <div className="input-box">

                <input
                  type="text"
                  name="district"
                  placeholder="District"
                  value={formData.district}
                  onChange={handleChange}
                  required
                />

              </div>

            </div>


            <div className="input-group">

              <label>State</label>

              <div className="input-box">

                <input
                  type="text"
                  name="state"
                  placeholder="State"
                  value={formData.state}
                  onChange={handleChange}
                  required
                />

              </div>

            </div>

          </div>


          {/* =================================
              ROLE
          ================================= */}

          <div className="input-group">

            <label>Role</label>

            <div className="input-box">

              <select
                name="role"
                value={formData.role}
                onChange={handleChange}
                required
              >

                <option value="Patient">
                  Patient
                </option>

                <option value="Doctor">
                  Doctor
                </option>

                <option value="Medical Student">
                  Medical Student
                </option>

              </select>

            </div>

          </div>


          {/* =================================
              PASSWORD
          ================================= */}

          <div className="input-group">

            <label>Password</label>

            <div className="input-box">

              <FaLock className="icon" />

              <input
                type={
                  showPassword
                    ? "text"
                    : "password"
                }
                name="password"
                placeholder="Create Password"
                value={formData.password}
                onChange={handleChange}
                required
              />

              <span
                className="password-toggle"
                onClick={() =>
                  setShowPassword(
                    (previous) =>
                      !previous
                  )
                }
              >

                {showPassword ? (
                  <FaEyeSlash />
                ) : (
                  <FaEye />
                )}

              </span>

            </div>

          </div>


          {/* =================================
              CONFIRM PASSWORD
          ================================= */}

          <div className="input-group">

            <label>
              Confirm Password
            </label>

            <div className="input-box">

              <FaLock className="icon" />

              <input
                type={
                  showConfirmPassword
                    ? "text"
                    : "password"
                }
                name="confirmPassword"
                placeholder="Confirm Password"
                value={
                  formData.confirmPassword
                }
                onChange={handleChange}
                required
              />

              <span
                className="password-toggle"
                onClick={() =>
                  setShowConfirmPassword(
                    (previous) =>
                      !previous
                  )
                }
              >

                {showConfirmPassword ? (
                  <FaEyeSlash />
                ) : (
                  <FaEye />
                )}

              </span>

            </div>

          </div>


          {/* =================================
              REGISTER BUTTON
          ================================= */}

          <button
            type="submit"
            className="register-btn"
            disabled={loading}
          >

            {loading
              ? "Creating Account..."
              : "Create Account"}

          </button>


          {/* =================================
              LOGIN LINK
          ================================= */}

          <p className="login-link">

            Already have an account?

            <Link to="/login">
              {" "}Login
            </Link>

          </p>

        </form>

      </div>

    </div>
  );
}

export default Register;