
import React, { useState, useEffect, useRef } from "react";
import logo from "../assets/images/logo.png";
import "./../styles/PatientDashboard.css";

import {
  FaBars,
  FaTimes,
  FaRobot,
  FaUserCircle,
  FaHistory,
  FaCog,
  FaInfoCircle,
  FaSignOutAlt,
} from "react-icons/fa";

const API_URL = "http://localhost:5000";

const PatientDashboard = () => {

  // =====================================
  // LOGGED-IN USER
  // =====================================

  const user = JSON.parse(
    localStorage.getItem("user") || "null"
  );

  // Login response uses id, but support _id too
  const userId = user?.id || user?._id;

  const token = localStorage.getItem("token");

  // =====================================
  // DRAWER
  // =====================================

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  // =====================================
  // POPUPS
  // =====================================

  const [showEmergency, setShowEmergency] = useState(false);
  const [showHospital, setShowHospital] = useState(false);
  const [showDonation, setShowDonation] = useState(false);
  const [showCamps, setShowCamps] = useState(false);
  const [showNutrition, setShowNutrition] = useState(false);

  // =====================================
  // DAILY NUTRITION
  // =====================================

  const [nutritionResult, setNutritionResult] = useState("");
  const [nutritionLoading, setNutritionLoading] = useState(false);

  // =====================================
  // LOCATION
  // =====================================

  const [location, setLocation] = useState(null);

  // =====================================
  // MEDICAL CAMPS
  // =====================================

  const [medicalCamps, setMedicalCamps] = useState([]);

  // =====================================
  // MEDICAL DOCUMENT
  // =====================================

  const fileInputRef = useRef(null);

  const [selectedFile, setSelectedFile] = useState(null);
  const [uploadingDocument, setUploadingDocument] = useState(false);
  const [documentAnalysis, setDocumentAnalysis] = useState("");

  // =====================================
  // SMART CARE AI AGENT
  // =====================================

  const [chatMessage, setChatMessage] = useState("");
  const [chatMessages, setChatMessages] = useState([]);
  const [chatLoading, setChatLoading] = useState(false);
  const [chatHistoryLoading, setChatHistoryLoading] = useState(false);
  const [showChatAnswer, setShowChatAnswer] = useState(false);

  // =====================================
  // AUTH HEADERS
  // =====================================

  const getAuthHeaders = () => ({
    Authorization: `Bearer ${localStorage.getItem("token")}`,
  });

  // =====================================
  // DRAWER TOGGLE
  // =====================================

  const toggleDrawer = () => {
    setIsDrawerOpen((previous) => !previous);
  };

  // =====================================
  // LOGOUT
  // =====================================

  const navigateToLogin = () => {
    window.location.href = "/login";
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigateToLogin();
  };

  // =====================================
  // LOAD CHAT HISTORY FROM MONGODB
  // =====================================

  useEffect(() => {

    let isActive = true;

    const loadChatHistory = async () => {

      if (!userId || !token) {
        setChatMessages([]);
        setShowChatAnswer(false);
        return;
      }

      setChatHistoryLoading(true);

      try {

        const response = await fetch(
          `${API_URL}/api/agent/history`,
          {
            method: "GET",
            headers: getAuthHeaders(),
          }
        );

        const data = await response.json();

        if (response.status === 401) {
          throw new Error("Session expired. Please login again.");
        }

        if (!response.ok || !data.success) {
          throw new Error(
            data.message || "Unable to load chat history."
          );
        }

        if (isActive) {

          const formattedMessages = (
            Array.isArray(data.messages) ? data.messages : []
          ).map((chat, index) => ({
            id: chat._id || `${chat.createdAt || "chat"}-${index}`,
            sender:
              chat.sender === "user"
                ? "user"
                : "agent",
            message: chat.message,
          }));

          setChatMessages(formattedMessages);
          setShowChatAnswer(formattedMessages.length > 0);
        }

      } catch (error) {

        console.error("Chat history loading error:", error);

        if (isActive) {
          setChatMessages([]);
          setShowChatAnswer(false);
        }

        if (error.message.includes("Session expired")) {
          alert(error.message);
          handleLogout();
        }

      } finally {

        if (isActive) {
          setChatHistoryLoading(false);
        }
      }
    };

    loadChatHistory();

    return () => {
      isActive = false;
    };

  }, [userId, token]);

  // =====================================
  // GET LOCATION
  // =====================================

  const getCurrentLocation = () => {

    if (navigator.geolocation) {

      navigator.geolocation.getCurrentPosition(
        (position) => {

          setLocation({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          });

        },
        () => {
          alert("Unable to access your location.");
        }
      );
    }
  };

  // =====================================
  // LOAD LOCATION
  // =====================================

  useEffect(() => {
    getCurrentLocation();
  }, []);

  // =====================================
  // LOAD MEDICAL CAMPS
  // =====================================

  useEffect(() => {

    const loadCamps = () => {

      const savedCamps = localStorage.getItem("medicalCamps");

      if (savedCamps) {

        try {

          const camps = JSON.parse(savedCamps);

          setMedicalCamps(
            Array.isArray(camps) ? camps : []
          );

        } catch (error) {

          console.error("Camp data error:", error);
          setMedicalCamps([]);
        }

      } else {

        setMedicalCamps([]);
      }
    };

    loadCamps();

    window.addEventListener("storage", loadCamps);

    return () => {
      window.removeEventListener("storage", loadCamps);
    };

  }, []);

  // =====================================
  // CHAT ENTER KEY
  // =====================================

  const handleChatKeyDown = (e) => {

    if (e.key === "Enter") {
      e.preventDefault();
      sendAgentMessage();
    }
  };

  // =====================================
  // MEDICAL DOCUMENT SELECT
  // =====================================

  const handleDocumentSelect = (event) => {

    const file = event.target.files?.[0];

    if (!file) return;

    const allowedTypes = [
      "application/pdf",
      "text/plain",
      "image/jpeg",
      "image/png",
      "image/jpg",
    ];

    if (!allowedTypes.includes(file.type)) {

      alert(
        "Please select a PDF, TXT, JPG, or PNG medical document."
      );

      event.target.value = "";
      return;
    }

    if (file.size > 10 * 1024 * 1024) {

      alert("File size must be less than 10 MB.");

      event.target.value = "";
      return;
    }

    setSelectedFile(file);
    setDocumentAnalysis("");

    console.log("Medical document selected:", file.name);
  };

  // =====================================
  // MEDICAL DOCUMENT UPLOAD
  // =====================================

  const handleDocumentUpload = async () => {

    if (!selectedFile || uploadingDocument) return;

    setUploadingDocument(true);
    setDocumentAnalysis("");
    setShowChatAnswer(false);

    try {

      const formData = new FormData();

      formData.append("document", selectedFile);

      const response = await fetch(
        `${API_URL}/api/documents/upload`,
        {
          method: "POST",
          headers: getAuthHeaders(),
          body: formData,
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Document upload failed."
        );
      }

      setDocumentAnalysis(
        result.document?.analysis ||
        "Document uploaded successfully, but no analysis was returned."
      );

      setSelectedFile(null);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

    } catch (error) {

      console.error("Medical document upload error:", error);

      setDocumentAnalysis(
        error.message ||
        "Unable to upload the medical document."
      );

    } finally {

      setUploadingDocument(false);
    }
  };

  // =====================================
  // SMART CARE AI AGENT
  // =====================================

  const sendAgentMessage = async () => {

    if (
  !chatMessage.trim() ||
  chatLoading ||
  chatHistoryLoading
) return;

    if (!userId || !localStorage.getItem("token")) {

      alert("Please login again to continue.");
      return;
    }

    const message = chatMessage.trim();

    const userChat = {
      id: `temp-${Date.now()}`,
      sender: "user",
      message,
    };

    setChatMessages((previousMessages) => [
      ...previousMessages,
      userChat,
    ]);

    setChatMessage("");
    setChatLoading(true);
    setShowChatAnswer(true);

    try {

      const response = await fetch(
        `${API_URL}/api/agent/chat`,
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json",
            ...getAuthHeaders(),
          },

          // Backend gets role from verified JWT token
          body: JSON.stringify({
            message,
          }),
        }
      );

      const data = await response.json();

      if (response.status === 401) {
        throw new Error(
          "Session expired. Please login again."
        );
      }

      if (!response.ok || !data.success) {
        throw new Error(
          data.message ||
          "Smart Care Agent could not answer your question."
        );
      }

      const agentChat = {
        id: `agent-${Date.now()}`,
        sender: "agent",
        message:
          data.answer ||
          "Smart Care Agent did not return an answer.",
      };

      setChatMessages((previousMessages) => [
        ...previousMessages,
        agentChat,
      ]);

      if (data.historySaved === false) {
        console.warn(
          "AI answer received, but MongoDB history was not saved."
        );
      }

    } catch (error) {

      console.error("Smart Care Agent Error:", error);

      if (error.message.includes("Session expired")) {
        alert(error.message);
        handleLogout();
        return;
      }

      const errorChat = {
        id: `error-${Date.now()}`,
        sender: "agent",
        message:
          error.message ||
          "Unable to connect to Smart Care Agent.",
      };

      setChatMessages((previousMessages) => [
        ...previousMessages,
        errorChat,
      ]);

    } finally {

      setChatLoading(false);
    }
  };

  // =====================================
  // CLEAR CHAT HISTORY FROM MONGODB
  // =====================================

  const clearChatHistory = async () => {

    if (!userId || !token || chatLoading) return;

    const confirmed = window.confirm(
      "Are you sure you want to clear your chat history?"
    );

    if (!confirmed) return;

    try {

      const response = await fetch(
        `${API_URL}/api/agent/history`,
        {
          method: "DELETE",
          headers: getAuthHeaders(),
        }
      );

      const data = await response.json();

      if (response.status === 401) {
        throw new Error(
          "Session expired. Please login again."
        );
      }

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to clear chat history."
        );
      }

      setChatMessages([]);
      setShowChatAnswer(false);

      alert("Chat history cleared successfully.");

    } catch (error) {

      console.error("Clear chat history error:", error);

      alert(error.message);
    }
  };

  // =====================================
  // DAILY NUTRITION
  // =====================================

  const generateNutrition = async () => {

    const ageInput = document.getElementById("nutritionAge");
    const foodTypeInput = document.getElementById("nutritionFoodType");
    const goalInput = document.getElementById("nutritionGoal");

    const age = ageInput?.value;
    const foodType = foodTypeInput?.value;
    const goal = goalInput?.value;

    if (!age) {
      alert("Please enter your age.");
      return;
    }

    setNutritionLoading(true);
    setNutritionResult("");

    try {

      const response = await fetch(
        `${API_URL}/api/nutrition/recommendation`,
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json",
            ...getAuthHeaders(),
          },

          body: JSON.stringify({
            age,
            foodType,
            goal,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message ||
          "Unable to generate nutrition recommendation."
        );
      }

      setNutritionResult(
        data.recommendation ||
        data.result ||
        data.answer ||
        "No nutrition recommendation was returned."
      );

    } catch (error) {

      console.error("Nutrition recommendation error:", error);

      setNutritionResult(
        error.message ||
        "Unable to generate nutrition recommendation."
      );

    } finally {

      setNutritionLoading(false);
    }
  };

  // =====================================
  // RENDER
  // =====================================

  return (

    <div className="patient-dashboard">

      {/* DRAWER */}

      <div className={"drawer " + (isDrawerOpen ? "open" : "")}>

        <div className="drawer-header">
          <h2>Smart Care</h2>
          <FaTimes className="drawer-close" onClick={toggleDrawer} />
        </div>

        <div className="drawer-profile">
          <FaUserCircle className="drawer-profile-icon" />
          <h3>{user?.firstName || "Patient"}</h3>
          <p>Profile</p>
        </div>

        <div className="drawer-menu">

          <div className="drawer-item">
            <FaUserCircle />
            <span>Profile</span>
          </div>

          <div className="drawer-item">
            <FaHistory />
            <span>History</span>
          </div>

          <div className="drawer-item">
            <FaCog />
            <span>Settings</span>
          </div>

          <div className="drawer-item">
            <FaInfoCircle />
            <span>About</span>
          </div>

          <div
            className="drawer-item logout"
            onClick={handleLogout}
          >
            <FaSignOutAlt />
            <span>Logout</span>
          </div>

        </div>

      </div>

      {isDrawerOpen && (
        <div
          className="drawer-overlay"
          onClick={toggleDrawer}
        ></div>
      )}

      {/* HEADER */}

      <header className="dashboard-header">

        <div className="header-left">

          <FaBars
            className="menu-icon"
            onClick={toggleDrawer}
          />

          <img
            src={logo}
            alt="Smart Care Logo"
            className="smartCare-logo"
          />

          <h2 className="project-name">Smart Care</h2>

        </div>

        <div className="header-right">
          <FaRobot className="agent-icon" />
          <span className="agent-name">Smart Agent</span>
        </div>

      </header>

      {/* DASHBOARD */}

      <main className="dashboard-content">

        <div className="dashboard-cards">

          <div className="care-card emergency-card">
            <div className="card-icon">🚨</div>
            <div>
              <h3>Emergency Contact</h3>
              <p>Quick access to emergency numbers</p>
              <button
                className="view-btn"
                onClick={() => setShowEmergency(true)}
              >
                View Contacts
              </button>
            </div>
          </div>

          <div className="care-card">
            <div className="card-icon">🏥</div>
            <div>
              <h3>Hospital Availability</h3>
              <p>Find nearby hospitals using your location.</p>
              <button
                className="view-btn"
                onClick={() => setShowHospital(true)}
              >
                View Hospitals
              </button>
            </div>
          </div>

          <div className="care-card">
            <div className="card-icon">🫀</div>
            <div>
              <h3>Organ Donation</h3>
              <p>Register as an organ donor through the official portal.</p>
              <button
                className="view-btn"
                onClick={() => setShowDonation(true)}
              >
                Register
              </button>
            </div>
          </div>

          <div className="care-card">
            <div className="card-icon">🩺</div>
            <div>
              <h3>Camp Availability</h3>
              <p>
                {medicalCamps.length === 0
                  ? "No health camp details available"
                  : `${medicalCamps.length} health camps available`}
              </p>
              <button
                className="view-btn"
                onClick={() => setShowCamps(true)}
              >
                View Camps
              </button>
            </div>
          </div>

          <div className="care-card">
            <div className="card-icon">🥗</div>
            <div>
              <h3>Daily Nutrition</h3>
              <p>Get a simple AI-based daily nutrition recommendation.</p>
              <button
                className="view-btn"
                onClick={() => {
                  setShowNutrition(true);
                  setNutritionResult("");
                }}
              >
                Get Recommendation
              </button>
            </div>
          </div>

        </div>

        {/* AI CHAT */}

        <div className="ai-chat-section">

          {showChatAnswer && (

            <div
              className="agent-answer-box"
              style={{
                maxHeight: "400px",
                overflowY: "auto",
              }}
            >

              <div className="agent-answer-header">

                <div className="agent-title">
                  <FaRobot />
                  <strong>Smart Care Agent</strong>
                </div>

                <div>

                  <button
                    type="button"
                    className="agent-close-btn"
                    onClick={clearChatHistory}
                    title="Clear chat history"
                    disabled={chatLoading}
                  >
                    Clear
                  </button>

                  <button
                    type="button"
                    className="agent-close-btn"
                    onClick={() => setShowChatAnswer(false)}
                  >
                    ✕
                  </button>

                </div>

              </div>

              <div className="agent-answer-content">

                {chatHistoryLoading && (
                  <p>Loading chat history...</p>
                )}

                {chatMessages.map((chat) => (

                  <div
                    key={chat.id}
                    style={{
                      marginBottom: "14px",
                      padding: "10px 12px",
                      borderRadius: "12px",
                      background:
                        chat.sender === "user"
                          ? "rgba(255,255,255,0.08)"
                          : "rgba(255,255,255,0.04)",
                    }}
                  >

                    <strong>
                      {chat.sender === "user"
                        ? "You"
                        : "🤖 Smart Care Agent"}
                    </strong>

                    <p
                      style={{
                        whiteSpace: "pre-wrap",
                        marginTop: "6px",
                        marginBottom: "0",
                      }}
                    >
                      {chat.message}
                    </p>

                  </div>

                ))}

                {chatLoading && (
                  <p>Smart Care Agent is thinking...</p>
                )}

              </div>

            </div>

          )}

          {/* DOCUMENT ANALYSIS */}

          {documentAnalysis && (

            <div className="agent-answer-box">

              <div className="agent-answer-header">
                <div className="agent-title">
                  🩺
                  <strong>Medical Document Analysis</strong>
                </div>

                <button
                  type="button"
                  className="agent-close-btn"
                  onClick={() => setDocumentAnalysis("")}
                >
                  ✕
                </button>
              </div>

              <div className="agent-answer-content">

                <p style={{ whiteSpace: "pre-wrap" }}>
                  {documentAnalysis}
                </p>

                <p>
                  ⚠️ This AI-generated explanation is for informational purposes only and is not a medical diagnosis.
                </p>

              </div>

            </div>

          )}

          {/* SELECTED DOCUMENT */}

          {selectedFile && (

            <div className="document-upload-box">

              <span>📄 {selectedFile.name}</span>

              <button
                type="button"
                className="view-btn"
                onClick={handleDocumentUpload}
                disabled={uploadingDocument}
              >
                {uploadingDocument
                  ? "Analyzing..."
                  : "Upload & Analyze"}
              </button>

            </div>

          )}

          {/* CHAT INPUT */}

          <div className="ai-chat-container">

            <button
              type="button"
              className="chat-btn"
              title="Upload Medical Document"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploadingDocument}
            >
              📎
            </button>

            <input
              type="file"
              ref={fileInputRef}
              accept=".pdf,.txt,.jpg,.jpeg,.png"
              style={{ display: "none" }}
              onChange={handleDocumentSelect}
            />

            <button
              type="button"
              className="chat-btn"
              onClick={() => alert("Voice input will be added later.")}
            >
              🎤
            </button>

            <button
              type="button"
              className="chat-btn"
              onClick={() => alert("Web Search will be added in the next agent step.")}
            >
              🌐
            </button>

            <input
              type="text"
              placeholder="Ask Smart Care Agent..."
              className="chat-input"
              value={chatMessage}
              onChange={(e) => setChatMessage(e.target.value)}
              onKeyDown={handleChatKeyDown}
              disabled={chatLoading}
            />

            <button
              type="button"
              className="send-btn"
              onClick={sendAgentMessage}
              disabled={chatLoading || !chatMessage.trim()}
            >
              {chatLoading ? "..." : "➤"}
            </button>

          </div>

        </div>

      </main>

      {/* DAILY NUTRITION POPUP */}

      {showNutrition && (

        <div className="popup-overlay">

          <div
            className="popup-box"
            style={{
              maxHeight: "90vh",
              overflowY: "auto",
            }}
          >

            <button
              className="popup-close"
              onClick={() => setShowNutrition(false)}
            >
              <FaTimes />
            </button>

            <h2>🥗 Daily Nutrition</h2>

            <p>
              Get a simple AI-generated daily nutrition recommendation.
            </p>

            <div className="form-group">
              <label>Age</label>
              <input
                type="number"
                placeholder="Enter your age"
                id="nutritionAge"
                min="1"
                max="120"
              />
            </div>

            <div className="form-group">
              <label>Food Type</label>
              <select id="nutritionFoodType">
                <option value="Vegetarian">Vegetarian</option>
                <option value="Non-Vegetarian">Non-Vegetarian</option>
                <option value="Eggitarian">Eggitarian</option>
              </select>
            </div>

            <div className="form-group">
              <label>Goal</label>
              <select id="nutritionGoal">
                <option value="General Health">General Health</option>
                <option value="Balanced Nutrition">Balanced Nutrition</option>
                <option value="Healthy Eating">Healthy Eating</option>
              </select>
            </div>

            <button
              className="nutrition-generate-btn"
              onClick={generateNutrition}
              disabled={nutritionLoading}
            >
              {nutritionLoading
                ? "Generating..."
                : "Generate Recommendation"}
            </button>

            {nutritionResult && (

              <div
                className="agent-answer-content"
                style={{
                  marginTop: "20px",
                  whiteSpace: "pre-wrap",
                }}
              >

                <h3>🥗 AI Nutrition Recommendation</h3>

                <p>{nutritionResult}</p>

                <p>
                  ⚠️ This is general nutrition information and not personalized medical advice.
                </p>

              </div>

            )}

          </div>

        </div>

      )}

      {/* EMERGENCY POPUP */}

      {showEmergency && (

        <div className="popup-overlay">

          <div className="popup-box">

            <h3>Emergency Contacts</h3>

            {[
              ["🚑 Ambulance", "108"],
              ["🚒 Fire", "101"],
              ["👮 Police", "100"],
              ["☎ National Helpline", "112"],
              ["👩 Women Helpline", "181"],
              ["👶 Child Helpline", "1098"],
              ["🏥 Health Helpline", "104"],
            ].map(([name, number]) => (

              <div className="contact-row" key={number}>
                {name}
                <span>{number}</span>
              </div>

            ))}

            <button
              className="close-btn"
              onClick={() => setShowEmergency(false)}
            >
              Close
            </button>

          </div>

        </div>

      )}

      {/* HOSPITAL POPUP */}

      {showHospital && (

        <div className="popup-overlay">

          <div className="popup-box">

            <h3>Nearby Hospitals</h3>

            {location ? (

              <>
                <p>Your Location</p>

                <p>
                  Latitude: {location.latitude.toFixed(4)}
                </p>

                <p>
                  Longitude: {location.longitude.toFixed(4)}
                </p>

                <button
                  className="view-btn"
                  onClick={() =>
                    window.open(
                      `https://www.google.com/maps/search/hospitals/@${location.latitude},${location.longitude},15z`,
                      "_blank"
                    )
                  }
                >
                  Open Google Maps
                </button>
              </>

            ) : (

              <p>Getting your location...</p>

            )}

            <button
              className="close-btn"
              onClick={() => setShowHospital(false)}
            >
              Close
            </button>

          </div>

        </div>

      )}

      {/* ORGAN DONATION POPUP */}

      {showDonation && (

        <div className="popup-overlay">

          <div className="popup-box">

            <h2>🫀 Organ Donation</h2>

            <p>
              Register yourself as an organ donor through official portals.
            </p>

            {[
              "❤️ Heart",
              "🫁 Lungs",
              "🧠 Brain Tissue",
              "👁 Cornea (Eyes)",
              "🫘 Kidney",
              "🫀 Liver",
              "🦴 Bones",
              "🩸 Bone Marrow",
            ].map((item) => (

              <div className="contact-row" key={item}>
                {item}
              </div>

            ))}

            <br />

            <h4>Official Registration Links</h4>

            {[
              ["NOTTO", "https://notto.abdm.gov.in/"],
              ["ORBO (AIIMS)", "https://www.orbo.org.in/"],
              ["MOHAN Foundation", "https://www.mohanfoundation.org/"],
            ].map(([name, url]) => (

              <div className="contact-row" key={name}>
                {name}

                <button
                  className="view-btn"
                  onClick={() => window.open(url, "_blank")}
                >
                  Open
                </button>
              </div>

            ))}

            <button
              className="close-btn"
              onClick={() => setShowDonation(false)}
            >
              Close
            </button>

          </div>

        </div>

      )}

      {/* MEDICAL CAMPS POPUP */}

      {showCamps && (

        <div className="popup-overlay">

          <div
            className="popup-box camp-popup"
            style={{
              maxHeight: "90vh",
              overflowY: "auto",
            }}
          >

            <h2>🩺 Medical Camp Availability</h2>

            <p>
              Health camps posted by the doctor are shown here.
            </p>

            {medicalCamps.length === 0 ? (

              <div className="no-camp-message">
                <div className="card-icon">🩺</div>
                <h3>No Camps Available</h3>
                <p>No medical camps have been posted yet.</p>
              </div>

            ) : (

              <div className="camp-list">

                {medicalCamps.map((camp, index) => (

                  <div
                    className="camp-card"
                    key={camp.id || camp._id || index}
                  >

                    <div className="camp-card-header">
                      <h3>
                        🏥 {camp.campName || camp.name || "Medical Camp"}
                      </h3>
                    </div>

                    {camp.organizer && (
                      <p><strong>Organizer:</strong> {camp.organizer}</p>
                    )}

                    {camp.date && (
                      <p><strong>📅 Date:</strong> {camp.date}</p>
                    )}

                    {camp.time && (
                      <p><strong>⏰ Time:</strong> {camp.time}</p>
                    )}

                    {camp.location && (
                      <p><strong>📍 Location:</strong> {camp.location}</p>
                    )}

                    {camp.district && (
                      <p><strong>District:</strong> {camp.district}</p>
                    )}

                    {camp.state && (
                      <p><strong>State:</strong> {camp.state}</p>
                    )}

                    {camp.doctorName && (
                      <p><strong>👨‍⚕️ Posted By:</strong> {camp.doctorName}</p>
                    )}

                    {camp.services && (
                      <p><strong>🩺 Services:</strong> {camp.services}</p>
                    )}

                    {camp.description && (
                      <p><strong>Description:</strong> {camp.description}</p>
                    )}

                    {camp.contact && (
                      <p><strong>📞 Contact:</strong> {camp.contact}</p>
                    )}

                    {camp.email && (
                      <p><strong>📧 Email:</strong> {camp.email}</p>
                    )}

                    {camp.free !== undefined && (
                      <p>
                        <strong>💰 Fee:</strong>{" "}
                        {camp.free ? "Free" : "Paid"}
                      </p>
                    )}

                  </div>

                ))}

              </div>

            )}

            <button
              className="close-btn"
              onClick={() => setShowCamps(false)}
            >
              Close
            </button>

          </div>

        </div>

      )}

      {/* BOTTOM NAVIGATION */}

      <nav className="bottom-navigation">

        <div className="bottom-item active">
          <FaUserCircle />
          <span>Profile</span>
        </div>

      </nav>

    </div>
  );
};

export default PatientDashboard;
