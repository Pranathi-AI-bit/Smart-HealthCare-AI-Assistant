
import React, { useState, useEffect, useRef } from "react";
import logo from "../assets/images/logo.png";
import "./../styles/DoctorDashboard.css";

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

const DoctorDashboard = () => {

  // ======================================================
  // LOGGED-IN DOCTOR
  // ======================================================

  const loggedInUser = JSON.parse(
    localStorage.getItem("user") || "null"
  );

  const userId = loggedInUser?.id || loggedInUser?._id;

  const token = localStorage.getItem("token");

  // Separate patient history for each doctor
  const patientHistoryKey = userId
    ? `patientHistory_${userId}`
    : null;

  // ======================================================
  // DRAWER
  // ======================================================

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  // ======================================================
  // EXISTING POPUPS
  // ======================================================

  const [showEmergency, setShowEmergency] = useState(false);
  const [showHospital, setShowHospital] = useState(false);
  const [showDonation, setShowDonation] = useState(false);
  const [showLearning, setShowLearning] = useState(false);

  const [location, setLocation] = useState(null);

  // ======================================================
  // PATIENT HISTORY
  // ======================================================

  const [showPatientHistory, setShowPatientHistory] = useState(false);

  const [patients, setPatients] = useState([]);

  const [patientForm, setPatientForm] = useState({
    patientName: "",
    age: "",
    issue: "",
    symptoms: "",
    diagnosis: "",
    medicine: "",
    notes: "",
    date: "",
  });

  // ======================================================
  // MEDICAL CAMP
  // ======================================================

  const [showCamp, setShowCamp] = useState(false);

  const [camps, setCamps] = useState([]);

  const [campForm, setCampForm] = useState({
    campName: "",
    organization: "",
    date: "",
    time: "",
    location: "",
    campType: "",
    description: "",
    contact: "",
  });

  // ======================================================
  // SMART DOCTOR AGENT
  // ======================================================

  const [chatMessage, setChatMessage] = useState("");
  const [chatMessages, setChatMessages] = useState([]);
  const [chatLoading, setChatLoading] = useState(false);
  const [chatHistoryLoading, setChatHistoryLoading] = useState(true);
  const [showChatAnswer, setShowChatAnswer] = useState(false);

  // ======================================================
  // MEDICAL DOCUMENT UPLOAD
  // ======================================================

  const fileInputRef = useRef(null);

  const [selectedFile, setSelectedFile] = useState(null);
  const [uploadingDocument, setUploadingDocument] = useState(false);

  // ======================================================
  // LOAD DOCTOR CHAT HISTORY FROM MONGODB
  // ======================================================

  useEffect(() => {

    let cancelled = false;

    const loadDoctorChatHistory = async () => {

      const currentToken = localStorage.getItem("token");

      if (!currentToken || !userId) {

        setChatMessages([]);
        setShowChatAnswer(false);
        setChatHistoryLoading(false);

        return;
      }

      setChatHistoryLoading(true);

      try {

        const response = await fetch(
          "http://localhost:5000/api/agent/history",
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${currentToken}`,
            },
          }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(
            data.message || "Unable to load chat history."
          );
        }

        if (cancelled) return;

        const formattedMessages = (data.messages || []).map(
          (chat, index) => ({
            id: chat._id || `${index}-${chat.createdAt}`,
            sender: chat.sender === "user" ? "user" : "agent",
            message: chat.message,
          })
        );

        setChatMessages(formattedMessages);
        setShowChatAnswer(formattedMessages.length > 0);

      } catch (error) {

        console.error("Doctor history loading error:", error);

        if (!cancelled) {
          setChatMessages([]);
          setShowChatAnswer(false);
        }

      } finally {

        if (!cancelled) {
          setChatHistoryLoading(false);
        }

      }

    };

    loadDoctorChatHistory();

    return () => {
      cancelled = true;
    };

  }, [userId]);

  // ======================================================
  // SEND AGENT MESSAGE
  // ======================================================

  const sendAgentMessage = async () => {

    if (
      !chatMessage.trim() ||
      chatLoading ||
      chatHistoryLoading
    ) {
      return;
    }

    const currentToken = localStorage.getItem("token");

    if (!currentToken) {
      alert("Please login again.");
      return;
    }

    const message = chatMessage.trim();

    const userChat = {
      id: `user-${Date.now()}`,
      sender: "user",
      message,
    };

    setChatMessages((previousMessages) => [
      ...previousMessages,
      userChat,
    ]);

    setChatMessage("");
    setShowChatAnswer(true);
    setChatLoading(true);

    try {

      const response = await fetch(
        "http://localhost:5000/api/agent/chat",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${currentToken}`,
          },
          body: JSON.stringify({
            message,
          }),
        }
      );

      const data = await response.json();

      let answer = "";

      if (data.success) {
        answer =
          data.answer ||
          "Smart Doctor Agent did not return an answer.";
      } else {
        answer =
          data.message ||
          "Sorry, Smart Doctor Agent could not answer.";
      }

      const agentChat = {
        id: `agent-${Date.now()}`,
        sender: "agent",
        message: answer,
      };

      setChatMessages((previousMessages) => [
        ...previousMessages,
        agentChat,
      ]);

    } catch (error) {

      console.error("Smart Doctor Agent Error:", error);

      setChatMessages((previousMessages) => [
        ...previousMessages,
        {
          id: `error-${Date.now()}`,
          sender: "agent",
          message:
            "Unable to connect to Smart Doctor Agent. Please check whether the backend server is running.",
        },
      ]);

    } finally {

      setChatLoading(false);

    }

  };

  const handleChatKeyDown = (e) => {

    if (e.key === "Enter") {
      e.preventDefault();
      sendAgentMessage();
    }

  };

  // ======================================================
  // MEDICAL DOCUMENT SELECT
  // ======================================================

  const handleDocumentSelect = (event) => {

    const file = event.target.files?.[0];

    if (!file) return;

    const allowedTypes = [
      "application/pdf",
      "text/plain",
      "image/jpeg",
      "image/png",
    ];

    const allowedExtensions = [
      ".pdf",
      ".txt",
      ".jpg",
      ".jpeg",
      ".png",
    ];

    const fileName = file.name.toLowerCase();

    const isAllowedType =
      allowedTypes.includes(file.type) ||
      allowedExtensions.some((extension) =>
        fileName.endsWith(extension)
      );

    if (!isAllowedType) {

      alert(
        "Please select a PDF, TXT, JPG or PNG medical document."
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

  };

  // ======================================================
  // UPLOAD MEDICAL DOCUMENT
  // ======================================================

  const uploadMedicalDocument = async () => {

    if (!selectedFile || uploadingDocument) return;

    const currentToken = localStorage.getItem("token");

    if (!currentToken) {
      alert("Please login again.");
      return;
    }

    const fileToUpload = selectedFile;

    setChatMessages((previousMessages) => [
      ...previousMessages,
      {
        id: `document-${Date.now()}`,
        sender: "user",
        type: "document",
        fileName: fileToUpload.name,
        message: `📄 Uploaded medical document: ${fileToUpload.name}`,
      },
    ]);

    const formData = new FormData();

    formData.append("document", fileToUpload);

    try {

      setUploadingDocument(true);
      setSelectedFile(null);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

      const response = await fetch(
        "http://localhost:5000/api/documents/upload",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${currentToken}`,
          },
          body: formData,
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to analyze the document."
        );
      }

      const analysis =
        data.document?.analysis ||
        data.analysis ||
        "Document analysis was completed, but no analysis was returned.";

      setChatMessages((previousMessages) => [
        ...previousMessages,
        {
          id: `analysis-${Date.now()}`,
          sender: "agent",
          type: "document-analysis",
          message: analysis,
        },
      ]);

      setShowChatAnswer(true);

    } catch (error) {

      console.error("Medical document upload error:", error);

      setChatMessages((previousMessages) => [
        ...previousMessages,
        {
          id: `analysis-error-${Date.now()}`,
          sender: "agent",
          type: "document-analysis",
          message:
            error.message ||
            "Unable to analyze the document. Please check whether the backend server is running.",
        },
      ]);

      setShowChatAnswer(true);

    } finally {

      setUploadingDocument(false);

    }

  };

  // ======================================================
  // DRAWER TOGGLE
  // ======================================================

  const toggleDrawer = () => {
    setIsDrawerOpen(!isDrawerOpen);
  };

  // ======================================================
  // LOCATION
  // ======================================================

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

  useEffect(() => {
    getCurrentLocation();
  }, []);

  // ======================================================
  // LOAD PATIENT HISTORY - DOCTOR WISE
  // ======================================================

  useEffect(() => {

    if (!patientHistoryKey) {
      setPatients([]);
      return;
    }

    const savedPatients = localStorage.getItem(
      patientHistoryKey
    );

    if (savedPatients) {

      try {
        setPatients(JSON.parse(savedPatients));
      } catch (error) {
        console.error("Patient history error:", error);
        setPatients([]);
      }

    } else {

      setPatients([]);

    }

  }, [patientHistoryKey]);

  // ======================================================
  // LOAD MEDICAL CAMPS
  // ======================================================

  useEffect(() => {

    const savedCamps = localStorage.getItem("medicalCamps");

    if (savedCamps) {

      try {
        setCamps(JSON.parse(savedCamps));
      } catch (error) {
        console.error("Medical camp history error:", error);
      }

    }

  }, []);

  // ======================================================
  // PATIENT INPUT CHANGE
  // ======================================================

  const handlePatientChange = (e) => {

    const { name, value } = e.target;

    setPatientForm((previousForm) => ({
      ...previousForm,
      [name]: value,
    }));

  };

  // ======================================================
  // SAVE PATIENT - DOCTOR WISE
  // ======================================================

  const handleSavePatient = (e) => {

    e.preventDefault();

    if (!patientHistoryKey) {
      alert("Please login again.");
      return;
    }

    if (
      !patientForm.patientName.trim() ||
      !patientForm.age ||
      !patientForm.issue.trim()
    ) {

      alert(
        "Please enter Patient Name, Age and Health Issue."
      );

      return;

    }

    const newPatient = {
      id: Date.now(),
      ...patientForm,
      createdAt: new Date().toISOString(),
    };

    const updatedPatients = [
      ...patients,
      newPatient,
    ];

    setPatients(updatedPatients);

    localStorage.setItem(
      patientHistoryKey,
      JSON.stringify(updatedPatients)
    );

    alert("Patient details saved successfully!");

    setPatientForm({
      patientName: "",
      age: "",
      issue: "",
      symptoms: "",
      diagnosis: "",
      medicine: "",
      notes: "",
      date: "",
    });

  };

  // ======================================================
  // DELETE PATIENT - DOCTOR WISE
  // ======================================================

  const deletePatient = (id) => {

    if (!patientHistoryKey) {
      alert("Please login again.");
      return;
    }

    const updatedPatients = patients.filter(
      (patient) => patient.id !== id
    );

    setPatients(updatedPatients);

    localStorage.setItem(
      patientHistoryKey,
      JSON.stringify(updatedPatients)
    );

  };

  // ======================================================
  // CAMP INPUT CHANGE
  // ======================================================

  const handleCampChange = (e) => {

    const { name, value } = e.target;

    setCampForm((previousForm) => ({
      ...previousForm,
      [name]: value,
    }));

  };

  // ======================================================
  // POST MEDICAL CAMP
  // ======================================================

  const handlePostCamp = (e) => {

    e.preventDefault();

    if (
      !campForm.campName.trim() ||
      !campForm.organization.trim() ||
      !campForm.date ||
      !campForm.time ||
      !campForm.location.trim()
    ) {

      alert(
        "Please fill Camp Name, Organization, Date, Time and Location."
      );

      return;

    }

    const newCamp = {
      id: Date.now(),
      ...campForm,
      createdAt: new Date().toISOString(),
    };

    const updatedCamps = [
      ...camps,
      newCamp,
    ];

    setCamps(updatedCamps);

    localStorage.setItem(
      "medicalCamps",
      JSON.stringify(updatedCamps)
    );

    alert("Medical camp posted successfully!");

    setCampForm({
      campName: "",
      organization: "",
      date: "",
      time: "",
      location: "",
      campType: "",
      description: "",
      contact: "",
    });

  };

  // ======================================================
  // DELETE CAMP
  // ======================================================

  const deleteCamp = (id) => {

    const confirmDelete = window.confirm(
      "Are you sure you want to delete this medical camp?"
    );

    if (!confirmDelete) return;

    const updatedCamps = camps.filter(
      (camp) => camp.id !== id
    );

    setCamps(updatedCamps);

    localStorage.setItem(
      "medicalCamps",
      JSON.stringify(updatedCamps)
    );

  };

  // ======================================================
  // RETURN
  // ======================================================

  return (

    <div className="doctor-dashboard">

      {/* DRAWER */}

      <div className={`drawer ${isDrawerOpen ? "open" : ""}`}>

        <div className="drawer-header">

          <h2>Smart Care</h2>

          <FaTimes
            className="drawer-close"
            onClick={toggleDrawer}
          />

        </div>

        <div className="drawer-profile">

          <FaUserCircle className="drawer-profile-icon" />

          <h3>
            {loggedInUser?.firstName || "Doctor"}
          </h3>

          <p>Doctor Profile</p>

        </div>

        <div className="drawer-menu">

          <div className="drawer-item">
            <FaUserCircle />
            <span>Profile</span>
          </div>

          <div
            className="drawer-item"
            onClick={() => setShowPatientHistory(true)}
          >
            <FaHistory />
            <span>Patient History</span>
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
            onClick={() => {
              localStorage.removeItem("token");
              localStorage.removeItem("user");
              window.location.href = "/login";
            }}
          >
            <FaSignOutAlt />
            <span>Logout</span>
          </div>

        </div>

      </div>

      {/* DRAWER OVERLAY */}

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

          <h2 className="project-name">
            Smart Care
          </h2>

        </div>

        <div className="header-right">

          <FaRobot className="agent-icon" />

          <span className="agent-name">
            Smart Doctor Agent
          </span>

        </div>

      </header>

      {/* MAIN DASHBOARD */}

      <main className="dashboard-content">

        <div className="dashboard-cards">

          {/* EMERGENCY */}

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

          {/* HOSPITAL */}

          <div className="care-card">

            <div className="card-icon">🏥</div>

            <div>
              <h3>Hospital Availability</h3>

              <p>
                Find nearby hospitals using your location.
              </p>

              <button
                className="view-btn"
                onClick={() => setShowHospital(true)}
              >
                View Hospitals
              </button>
            </div>

          </div>

          {/* ORGAN DONATION */}

          <div className="care-card">

            <div className="card-icon">🫀</div>

            <div>
              <h3>Organ Donation</h3>

              <p>
                Register as an organ donor through the official portal.
              </p>

              <button
                className="view-btn"
                onClick={() => setShowDonation(true)}
              >
                Register
              </button>
            </div>

          </div>

          {/* MEDICAL CAMPS */}

          <div className="care-card">

            <div className="card-icon">🩺</div>

            <div>
              <h3>Medical Camps</h3>

              <p>
                {camps.length === 0
                  ? "No medical camps posted"
                  : `${camps.length} medical camp${camps.length > 1 ? "s" : ""} posted`}
              </p>

              <button
                className="view-btn"
                onClick={() => setShowCamp(true)}
              >
                {camps.length === 0 ? "Post Camp" : "Manage Camps"}
              </button>
            </div>

          </div>

          {/* PATIENT HISTORY */}

          <div
            className="care-card patient-history-card"
            onClick={() => setShowPatientHistory(true)}
            style={{ cursor: "pointer" }}
          >

            <div className="card-icon">📂</div>

            <div>
              <h3>Patient History</h3>

              <p>
                {patients.length === 0
                  ? "Add patient records"
                  : `${patients.length} patient record${patients.length > 1 ? "s" : ""} available`}
              </p>

              <button
                className="view-btn"
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowPatientHistory(true);
                }}
              >
                {patients.length === 0 ? "Add Patient" : "View History"}
              </button>
            </div>

          </div>

          {/* MEDICAL LEARNING HUB */}

          <div className="care-card">

            <div className="card-icon">📚</div>

            <div>
              <h3>Medical Learning Hub</h3>

              <p>
                Learn different medical systems from trusted resources.
              </p>

              <button
                className="view-btn"
                onClick={() => setShowLearning(true)}
              >
                Explore
              </button>
            </div>

          </div>

        </div>

        {/* SMART DOCTOR AGENT CHAT */}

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

                <div>
                  <FaRobot />
                  <strong>Smart Doctor Agent</strong>
                </div>

                <button
                  type="button"
                  className="agent-close-btn"
                  onClick={() => setShowChatAnswer(false)}
                >
                  ✕
                </button>

              </div>

              <div className="agent-answer-content">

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
                      {chat.type === "document"
                        ? "You"
                        : chat.type === "document-analysis"
                        ? "🤖 Medical Document Analysis"
                        : chat.sender === "user"
                        ? "You"
                        : "🤖 Smart Doctor Agent"}
                    </strong>

                    {chat.type === "document" ? (

                      <div
                        style={{
                          marginTop: "8px",
                          padding: "10px",
                          borderRadius: "10px",
                          background: "rgba(255,255,255,0.06)",
                        }}
                      >
                        📄 {chat.fileName}
                      </div>

                    ) : (

                      <p
                        style={{
                          whiteSpace: "pre-wrap",
                          marginTop: "6px",
                          marginBottom: "0",
                        }}
                      >
                        {chat.message}
                      </p>

                    )}

                  </div>

                ))}

                {chatHistoryLoading && (
                  <p>Loading previous chat history...</p>
                )}

                {chatLoading && (
                  <p>Smart Doctor Agent is thinking...</p>
                )}

              </div>

            </div>

          )}

          <div className="ai-chat-container">

            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.txt,.jpg,.jpeg,.png"
              onChange={handleDocumentSelect}
              style={{ display: "none" }}
            />

            <button
              type="button"
              className="chat-btn"
              title="Upload medical document"
              onClick={() => fileInputRef.current?.click()}
            >
              📎
            </button>

            <button
              type="button"
              className="chat-btn"
              title="Voice input will be added later"
              onClick={() =>
                alert("Voice input will be added in a later step.")
              }
            >
              🎤
            </button>

            <button
              type="button"
              className="chat-btn"
              title="Web search will be added in the Web Search step"
              onClick={() =>
                alert("Web Search will be added in the next agent step.")
              }
            >
              🌐
            </button>

            <input
              type="text"
              placeholder="Ask Smart Doctor Agent..."
              className="chat-input"
              value={chatMessage}
              onChange={(e) => setChatMessage(e.target.value)}
              onKeyDown={handleChatKeyDown}
              disabled={chatLoading || chatHistoryLoading}
            />

            <button
              type="button"
              className="send-btn"
              onClick={sendAgentMessage}
              disabled={
                chatLoading ||
                chatHistoryLoading ||
                !chatMessage.trim()
              }
            >
              {chatLoading ? "..." : "➤"}
            </button>

          </div>

          {selectedFile && (

            <div
              style={{
                marginTop: "12px",
                padding: "12px",
                borderRadius: "12px",
                background: "rgba(255,255,255,0.06)",
              }}
            >

              <p style={{ margin: "0 0 10px 0" }}>
                📄 <strong>{selectedFile.name}</strong>
              </p>

              <button
                type="button"
                className="view-btn"
                onClick={uploadMedicalDocument}
                disabled={uploadingDocument}
              >
                {uploadingDocument ? "Analyzing..." : "Analyze Document"}
              </button>

            </div>

          )}

        </div>

      </main>

      {/* EMERGENCY POPUP */}

      {showEmergency && (

        <div className="popup-overlay">

          <div className="popup-box">

            <h3>Emergency Contacts</h3>

            <div className="contact-row">🚑 Ambulance <span>108</span></div>
            <div className="contact-row">🚒 Fire <span>101</span></div>
            <div className="contact-row">👮 Police <span>100</span></div>
            <div className="contact-row">☎ National Helpline <span>112</span></div>
            <div className="contact-row">👩 Women Helpline <span>181</span></div>
            <div className="contact-row">👶 Child Helpline <span>1098</span></div>
            <div className="contact-row">🏥 Health Helpline <span>104</span></div>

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
                  Latitude : {location.latitude.toFixed(4)}
                </p>

                <p>
                  Longitude : {location.longitude.toFixed(4)}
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

            <div className="contact-row">❤️ Heart</div>
            <div className="contact-row">🫁 Lungs</div>
            <div className="contact-row">👁 Cornea</div>
            <div className="contact-row">🫘 Kidney</div>
            <div className="contact-row">🫀 Liver</div>
            <div className="contact-row">🦴 Bones</div>
            <div className="contact-row">🩸 Bone Marrow</div>

            <br />

            <h4>Official Registration Links</h4>

            <div className="contact-row">
              NOTTO

              <button
                className="view-btn"
                onClick={() =>
                  window.open("https://notto.abdm.gov.in/", "_blank")
                }
              >
                Open
              </button>
            </div>

            <div className="contact-row">
              ORBO

              <button
                className="view-btn"
                onClick={() =>
                  window.open("https://www.orbo.org.in/", "_blank")
                }
              >
                Open
              </button>
            </div>

            <div className="contact-row">
              MOHAN Foundation

              <button
                className="view-btn"
                onClick={() =>
                  window.open("https://www.mohanfoundation.org/", "_blank")
                }
              >
                Open
              </button>
            </div>

            <button
              className="close-btn"
              onClick={() => setShowDonation(false)}
            >
              Close
            </button>

          </div>

        </div>

      )}

      {/* MEDICAL LEARNING HUB */}

      {showLearning && (

        <div className="popup-overlay">

          <div className="popup-box">

            <h2>📚 Medical Learning Hub</h2>

            <div className="learning-row">
              <span>💊 Allopathy</span>

              <button
                className="view-btn"
                onClick={() =>
                  window.open("https://medlineplus.gov/", "_blank")
                }
              >
                Learn
              </button>
            </div>

            <div className="learning-row">
              <span>🌿 Ayurveda</span>

              <button
                className="view-btn"
                onClick={() =>
                  window.open("https://ayush.gov.in/", "_blank")
                }
              >
                Learn
              </button>
            </div>

            <div className="learning-row">
              <span>🌱 Siddha</span>

              <button
                className="view-btn"
                onClick={() =>
                  window.open("https://siddha.ayush.gov.in/", "_blank")
                }
              >
                Learn
              </button>
            </div>

            <div className="learning-row">
              <span>🕌 Unani</span>

              <button
                className="view-btn"
                onClick={() =>
                  window.open("https://ccrum.res.in/", "_blank")
                }
              >
                Learn
              </button>
            </div>

            <div className="learning-row">
              <span>🌼 Homeopathy</span>

              <button
                className="view-btn"
                onClick={() =>
                  window.open("https://ccrhindia.nic.in/", "_blank")
                }
              >
                Learn
              </button>
            </div>

            <div className="learning-row">
              <span>🍃 Naturopathy</span>

              <button
                className="view-btn"
                onClick={() =>
                  window.open("https://ninpune.ayush.gov.in/", "_blank")
                }
              >
                Learn
              </button>
            </div>

            <button
              className="close-btn"
              onClick={() => setShowLearning(false)}
            >
              Close
            </button>

          </div>

        </div>

      )}

      {/* MEDICAL CAMP POPUP */}

      {showCamp && (

        <div className="popup-overlay">

          <div
            className="popup-box camp-popup"
            style={{
              maxHeight: "90vh",
              overflowY: "auto",
            }}
          >

            <h2>🩺 Medical Camp</h2>

            <p>Post a medical camp for patients to view.</p>

            <form onSubmit={handlePostCamp}>

              <div className="patient-input-group">
                <label>Camp Name *</label>

                <input
                  type="text"
                  name="campName"
                  placeholder="Example: Free Health Checkup Camp"
                  value={campForm.campName}
                  onChange={handleCampChange}
                />
              </div>

              <div className="patient-input-group">
                <label>Hospital / Organization *</label>

                <input
                  type="text"
                  name="organization"
                  placeholder="Enter hospital or organization"
                  value={campForm.organization}
                  onChange={handleCampChange}
                />
              </div>

              <div className="patient-input-group">
                <label>Camp Date *</label>

                <input
                  type="date"
                  name="date"
                  value={campForm.date}
                  onChange={handleCampChange}
                />
              </div>

              <div className="patient-input-group">
                <label>Camp Time *</label>

                <input
                  type="time"
                  name="time"
                  value={campForm.time}
                  onChange={handleCampChange}
                />
              </div>

              <div className="patient-input-group">
                <label>Location *</label>

                <input
                  type="text"
                  name="location"
                  placeholder="Example: Chennai Government Hospital"
                  value={campForm.location}
                  onChange={handleCampChange}
                />
              </div>

              <div className="patient-input-group">
                <label>Camp Type</label>

                <select
                  name="campType"
                  value={campForm.campType}
                  onChange={handleCampChange}
                >
                  <option value="">Select Camp Type</option>
                  <option value="General Health">General Health</option>
                  <option value="Eye Checkup">Eye Checkup</option>
                  <option value="Dental Checkup">Dental Checkup</option>
                  <option value="Blood Donation">Blood Donation</option>
                  <option value="Diabetes Checkup">Diabetes Checkup</option>
                  <option value="Women Health">Women Health</option>
                  <option value="Child Health">Child Health</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div className="patient-input-group">
                <label>Description</label>

                <textarea
                  name="description"
                  placeholder="Enter camp details"
                  value={campForm.description}
                  onChange={handleCampChange}
                  rows="4"
                />
              </div>

              <div className="patient-input-group">
                <label>Contact Number</label>

                <input
                  type="tel"
                  name="contact"
                  placeholder="Enter contact number"
                  value={campForm.contact}
                  onChange={handleCampChange}
                />
              </div>

              <div className="patient-form-buttons">
                <button type="submit" className="view-btn">
                  📢 Post Medical Camp
                </button>
              </div>

            </form>

            <hr />

            <h3>📋 Posted Medical Camps</h3>

            {camps.length === 0 ? (

              <p>No medical camps posted yet.</p>

            ) : (

              camps.map((camp) => (

                <div
                  key={camp.id}
                  className="saved-patient-card"
                >

                  <h3>🩺 {camp.campName}</h3>

                  <p>
                    <strong>Hospital / Organization:</strong>{" "}
                    {camp.organization}
                  </p>

                  <p>
                    <strong>Date:</strong> {camp.date}
                  </p>

                  <p>
                    <strong>Time:</strong> {camp.time}
                  </p>

                  <p>
                    <strong>Location:</strong> {camp.location}
                  </p>

                  {camp.campType && (
                    <p>
                      <strong>Camp Type:</strong> {camp.campType}
                    </p>
                  )}

                  {camp.description && (
                    <p>
                      <strong>Description:</strong> {camp.description}
                    </p>
                  )}

                  {camp.contact && (
                    <p>
                      <strong>Contact:</strong> {camp.contact}
                    </p>
                  )}

                  <button
                    type="button"
                    className="close-btn"
                    onClick={() => deleteCamp(camp.id)}
                  >
                    🗑 Delete Camp
                  </button>

                </div>

              ))

            )}

            <button
              className="close-btn"
              onClick={() => setShowCamp(false)}
            >
              Close
            </button>

          </div>

        </div>

      )}

      {/* PATIENT HISTORY POPUP */}

      {showPatientHistory && (

        <div className="popup-overlay">

          <div
            className="popup-box patient-history-popup"
            style={{
              maxHeight: "90vh",
              overflowY: "auto",
            }}
          >

            <h2>📂 Patient History</h2>

            <p>Enter and save patient medical details.</p>

            <form onSubmit={handleSavePatient}>

              <div className="patient-input-group">
                <label>Patient Name *</label>

                <input
                  type="text"
                  name="patientName"
                  placeholder="Enter patient name"
                  value={patientForm.patientName}
                  onChange={handlePatientChange}
                />
              </div>

              <div className="patient-input-group">
                <label>Age *</label>

                <input
                  type="number"
                  name="age"
                  placeholder="Enter age"
                  value={patientForm.age}
                  onChange={handlePatientChange}
                  min="1"
                  max="120"
                />
              </div>

              <div className="patient-input-group">
                <label>Health Issue *</label>

                <input
                  type="text"
                  name="issue"
                  placeholder="Example: Fever, Headache"
                  value={patientForm.issue}
                  onChange={handlePatientChange}
                />
              </div>

              <div className="patient-input-group">
                <label>Symptoms</label>

                <textarea
                  name="symptoms"
                  placeholder="Enter patient symptoms"
                  value={patientForm.symptoms}
                  onChange={handlePatientChange}
                  rows="3"
                />
              </div>

              <div className="patient-input-group">
                <label>Diagnosis</label>

                <textarea
                  name="diagnosis"
                  placeholder="Enter diagnosis"
                  value={patientForm.diagnosis}
                  onChange={handlePatientChange}
                  rows="3"
                />
              </div>

              <div className="patient-input-group">
                <label>Medicine / Treatment</label>

                <textarea
                  name="medicine"
                  placeholder="Enter medicine or treatment"
                  value={patientForm.medicine}
                  onChange={handlePatientChange}
                  rows="3"
                />
              </div>

              <div className="patient-input-group">
                <label>Doctor Notes</label>

                <textarea
                  name="notes"
                  placeholder="Enter additional notes"
                  value={patientForm.notes}
                  onChange={handlePatientChange}
                  rows="3"
                />
              </div>

              <div className="patient-input-group">
                <label>Visit Date</label>

                <input
                  type="date"
                  name="date"
                  value={patientForm.date}
                  onChange={handlePatientChange}
                />
              </div>

              <div className="patient-form-buttons">
                <button type="submit" className="view-btn">
                  💾 Save Patient
                </button>
              </div>

            </form>

            <hr />

            <h3>Saved Patient Records</h3>

            {patients.length === 0 ? (

              <p>No patient records available.</p>

            ) : (

              patients.map((patient) => (

                <div
                  key={patient.id}
                  className="saved-patient-card"
                >

                  <h3>👤 {patient.patientName}</h3>

                  <p>
                    <strong>Age:</strong> {patient.age}
                  </p>

                  <p>
                    <strong>Issue:</strong> {patient.issue}
                  </p>

                  {patient.symptoms && (
                    <p>
                      <strong>Symptoms:</strong> {patient.symptoms}
                    </p>
                  )}

                  {patient.diagnosis && (
                    <p>
                      <strong>Diagnosis:</strong> {patient.diagnosis}
                    </p>
                  )}

                  {patient.medicine && (
                    <p>
                      <strong>Medicine:</strong> {patient.medicine}
                    </p>
                  )}

                  {patient.notes && (
                    <p>
                      <strong>Notes:</strong> {patient.notes}
                    </p>
                  )}

                  {patient.date && (
                    <p>
                      <strong>Visit Date:</strong> {patient.date}
                    </p>
                  )}

                  <button
                    type="button"
                    className="close-btn"
                    onClick={() => deletePatient(patient.id)}
                  >
                    Delete
                  </button>

                </div>

              ))

            )}

            <button
              className="close-btn"
              onClick={() => setShowPatientHistory(false)}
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
          <span>Doctor</span>
        </div>

      </nav>

    </div>

  );

};

export default DoctorDashboard;
