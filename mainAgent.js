
/*
  SMART HEALTH AGENT
  ------------------
  This is the MAIN AGENT.

  Its job:
  1. Understand the user's question
  2. Decide which SUB AGENT should handle it
  3. Return the selected agent

  NOTE:
  This router does NOT call Gemini.
  This saves Gemini API quota.
*/

function routeQuestion(message, role = "patient") {
  if (!message || !message.trim()) {
    throw new Error("Message is empty.");
  }

  const userMessage = message.toLowerCase().trim();

  console.log("================================");
  console.log("🧠 SMART HEALTH AGENT");
  console.log("================================");
  console.log("Role:", role);
  console.log("Question:", message);
  console.log("🔎 Selecting sub-agent...");

  /*
    ==========================================
    DOCTOR SUPPORT AGENT
    ==========================================

    Doctor / Medical Student related
    questions are sent here.
  */

  const doctorKeywords = [
    "doctor",
    "medical student",
    "clinical",
    "patient history",
    "diagnosis",
    "treatment",
    "clinical case",
    "medical learning",
    "medical concept",
    "management",
    "differential diagnosis",
    "symptoms of",
    "explain diabetes",
    "explain hypertension",
    "explain cancer",
  ];

  const isDoctorQuestion = doctorKeywords.some(
    (keyword) => userMessage.includes(keyword)
  );

  /*
    If the logged-in user is a doctor
    or medical student, doctor-support
    questions can be handled by the
    Doctor Support Agent.
  */

  if (
    (role === "doctor" || role === "medical_student") &&
    isDoctorQuestion
  ) {
    console.log(
      "🤖 Selected Agent: DOCTOR_SUPPORT_AGENT"
    );

    return "DOCTOR_SUPPORT_AGENT";
  }

  /*
    ==========================================
    MEDICAL KNOWLEDGE AGENT
    ==========================================

    General medical knowledge and
    medical-system questions go to RAG.
  */

  const medicalKeywords = [
    "ayurveda",
    "siddha",
    "unani",
    "allopathy",
    "homeopathy",
    "naturopathy",
    "medicine",
    "medical",
    "health",
    "disease",
    "drug",
    "tablet",
    "hospital",
    "healthcare",
    "medical knowledge",
    "what is",
    "what are",
    "meaning of",
    "define",
    "definition",
  ];

  const isMedicalQuestion = medicalKeywords.some(
    (keyword) => userMessage.includes(keyword)
  );

  if (isMedicalQuestion) {
    console.log(
      "🤖 Selected Agent: MEDICAL_KNOWLEDGE_AGENT"
    );

    return "MEDICAL_KNOWLEDGE_AGENT";
  }

  /*
    ==========================================
    DEFAULT ROUTING
    ==========================================

    If the question is related to healthcare
    but no specific keyword is found,
    send it to Medical Knowledge Agent.
  */

  console.log(
    "🤖 Selected Agent: MEDICAL_KNOWLEDGE_AGENT"
  );

  return "MEDICAL_KNOWLEDGE_AGENT";
}

module.exports = {
  routeQuestion,
};

