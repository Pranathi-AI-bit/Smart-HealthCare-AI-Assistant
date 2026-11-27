
const express = require("express");

const {
  doctorSupportAgent,
} = require("../services/doctorSupportAgent");

const {
  generateRAGAnswer,
} = require("../rag/ragAnswer");

const {
  routeQuestion,
} = require("../services/mainAgent");

const {
  safetyCheck,
} = require("../services/safetyCheck");

// Authentication middleware
const protect = require("../middleware/authMiddleware");

// MongoDB Chat History Model
const ChatHistory = require("../models/ChatHistory");

const router = express.Router();


// =====================================================
// ROLE MAPPING
// =====================================================

const roleMap = {
  "Patient": "patient",
  "Doctor": "doctor",
  "Medical Student": "medical_student",
};


// =====================================================
// SAVE CHAT HISTORY
// =====================================================


const saveChatHistory = async (
  userId,
  userRole,
  userMessage,
  answer
) => {
  await ChatHistory.findOneAndUpdate(
    {
      userId: userId,
      role: userRole,
    },
    {
      $setOnInsert: {
        userId: userId,
        role: userRole,
      },
      $push: {
        messages: {
          $each: [
            {
              sender: "user",
              message: userMessage,
            },
            {
              sender: "assistant",
              message: answer,
            },
          ],
          $slice: -20,
        },
      },
    },
    {
      upsert: true,
      new: true,
      runValidators: true,
    }
  );
};


// =====================================================
// SEND ANSWER AND SAVE HISTORY
// =====================================================

const sendAnswer = async (
  res,
  userId,
  userRole,
  userMessage,
  payload
) => {

  if (
    payload.success &&
    typeof payload.answer === "string" &&
    payload.answer.trim()
  ) {

    try {

      await saveChatHistory(
        userId,
        userRole,
        userMessage,
        payload.answer
      );

      console.log(
        "✅ Chat history saved successfully."
      );

    } catch (historyError) {

      console.error(
        "❌ Chat history save failed:",
        historyError.message
      );

      // AI answer is still returned even if
      // history saving fails.

      payload.historySaved = false;
    }
  }

  return res.status(200).json(payload);
};


// =====================================================
// POST CHAT
// =====================================================

router.post("/chat", protect, async (req, res) => {

  const { message } = req.body;

  // =====================================================
  // VALIDATE MESSAGE
  // =====================================================

  if (
    !message ||
    typeof message !== "string" ||
    !message.trim()
  ) {

    return res.status(400).json({
      success: false,
      message: "Please enter a question.",
    });
  }

  // =====================================================
  // GET AUTHENTICATED USER DETAILS
  // =====================================================

  const userId = req.user.id;

  const userRole = roleMap[req.user.role];

  if (!userRole) {

    return res.status(403).json({
      success: false,
      message: "Invalid user role.",
    });
  }

  const userMessage = message.trim();

  console.log("================================");
  console.log("SMART CARE AI REQUEST");
  console.log("================================");
  console.log("User ID:", userId);
  console.log("Role:", userRole);
  console.log("Message:", userMessage);
  console.log("================================");


  // =====================================================
  // STEP 1: GENERAL SAFETY CHECK
  // =====================================================

  let safetyResult;

  try {

    safetyResult = safetyCheck(userMessage);

    console.log(
      "🛡️ Safety Level:",
      safetyResult.level
    );

    console.log(
      "🛡️ Safety Context:",
      safetyResult.context
    );

  } catch (safetyError) {

    console.error(
      "❌ Safety Check failed:",
      safetyError.message
    );

    safetyResult = {
      level: "NORMAL",
      context: {},
      requiresImmediateCare: false,
      message: "",
    };
  }


  // =====================================================
  // STEP 2: EMERGENCY RESPONSE
  // =====================================================

  if (
    safetyResult.level === "EMERGENCY" ||
    safetyResult.requiresImmediateCare === true
  ) {

    console.log("🚨 Emergency detected.");

    return sendAnswer(
      res,
      userId,
      userRole,
      userMessage,
      {
        success: true,

        answer: safetyResult.message,

        source: "smart_care_safety_check",

        role: userRole,

        agent: "SMART_HEALTH_AGENT",

        safety: {
          level: safetyResult.level,

          requiresImmediateCare: true,

          context: safetyResult.context || {},
        },
      }
    );
  }


  // =====================================================
  // STEP 3: SMART HEALTH MAIN AGENT
  // =====================================================

  let selectedAgent;

  try {

    selectedAgent = routeQuestion(
      userMessage,
      userRole
    );

    console.log(
      "🧠 Main Agent selected:",
      selectedAgent
    );

  } catch (mainAgentError) {

    console.error(
      "❌ Main Agent failed:",
      mainAgentError.message
    );

    selectedAgent = "MEDICAL_KNOWLEDGE_AGENT";
  }


  // =====================================================
  // STEP 4: MEDICAL KNOWLEDGE AGENT
  // =====================================================

  if (
    selectedAgent === "MEDICAL_KNOWLEDGE_AGENT"
  ) {

    try {

      console.log(
        "📚 Medical Knowledge Agent started..."
      );

      console.log(
        "🔎 Searching medical knowledge..."
      );

      const ragResult = await generateRAGAnswer(
        userMessage
      );


      // -------------------------------------------------
      // CHECK RAG ANSWER
      // -------------------------------------------------

      if (
        ragResult &&
        ragResult.answer &&
        typeof ragResult.answer === "string" &&
        ragResult.answer.trim()
      ) {

        console.log(
          "✅ Medical Knowledge Agent answer generated."
        );

        return sendAnswer(
          res,
          userId,
          userRole,
          userMessage,
          {
            success: true,

            answer: ragResult.answer,

            source: "medical_knowledge_agent",

            sources: ragResult.sources || [],

            role: userRole,

            agent: "MEDICAL_KNOWLEDGE_AGENT",

            safety: {
              level: safetyResult.level,

              requiresImmediateCare: false,

              context: safetyResult.context || {},
            },
          }
        );
      }


      // -------------------------------------------------
      // NO RAG ANSWER
      // -------------------------------------------------

      console.log(
        "⚠️ Medical Knowledge Agent returned no answer."
      );

      return res.status(503).json({

        success: false,

        message:
          "Medical Knowledge Agent could not generate an answer.",

        source: "medical_knowledge_agent",

        role: userRole,

        agent: "MEDICAL_KNOWLEDGE_AGENT",

        safety: {
          level: safetyResult.level,

          context: safetyResult.context || {},
        },
      });

    } catch (ragError) {

      console.error(
        "⚠️ Medical Knowledge Agent failed:"
      );

      console.error(ragError.message);


      // ================================================
      // CHECK GEMINI QUOTA ERROR
      // ================================================

      const errorMessage = String(
        ragError.message || ""
      ).toLowerCase();

      const isQuotaError =
        errorMessage.includes("429") ||
        errorMessage.includes("resource_exhausted") ||
        errorMessage.includes("quota exceeded") ||
        errorMessage.includes("free_tier_requests");


      if (isQuotaError) {

        console.error(
          "🚫 Gemini API quota exceeded."
        );

        return res.status(429).json({

          success: false,

          message:
            "Gemini API quota has been exceeded. Please try again after the quota resets.",

          source: "medical_knowledge_agent",

          agent: "MEDICAL_KNOWLEDGE_AGENT",

          role: userRole,

          error: "GEMINI_QUOTA_EXCEEDED",

          safety: {
            level: safetyResult.level,

            context: safetyResult.context || {},
          },
        });
      }


      // ================================================
      // OTHER RAG ERROR
      // ================================================

      return res.status(503).json({

        success: false,

        message:
          "Medical Knowledge Agent is temporarily unavailable.",

        error: ragError.message,

        source: "medical_knowledge_agent_failed",

        role: userRole,

        agent: "MEDICAL_KNOWLEDGE_AGENT",

        safety: {
          level: safetyResult.level,

          context: safetyResult.context || {},
        },
      });
    }
  }


  // =====================================================
  // STEP 5: DOCTOR SUPPORT AGENT
  // =====================================================

  if (
    selectedAgent === "DOCTOR_SUPPORT_AGENT"
  ) {

    try {

      console.log(
        "👨‍⚕️ Doctor Support Agent started..."
      );

      const answer = await doctorSupportAgent(
        userMessage,
        userRole
      );


      // -------------------------------------------------
      // CHECK DOCTOR AGENT ANSWER
      // -------------------------------------------------

      if (
        !answer ||
        typeof answer !== "string" ||
        !answer.trim()
      ) {

        return res.status(503).json({

          success: false,

          message:
            "Doctor Support Agent returned no answer.",

          source: "doctor_support_agent",

          role: userRole,

          agent: "DOCTOR_SUPPORT_AGENT",
        });
      }


      console.log(
        "✅ Doctor Support Agent answer generated."
      );

      return sendAnswer(
        res,
        userId,
        userRole,
        userMessage,
        {
          success: true,

          answer: answer,

          source: "doctor_support_agent",

          role: userRole,

          agent: "DOCTOR_SUPPORT_AGENT",

          safety: {
            level: safetyResult.level,

            requiresImmediateCare: false,

            context: safetyResult.context || {},
          },
        }
      );

    } catch (doctorError) {

      console.error(
        "❌ Doctor Support Agent failed:"
      );

      console.error(doctorError.message);


      // ================================================
      // CHECK GEMINI QUOTA ERROR
      // ================================================

      const errorMessage = String(
        doctorError.message || ""
      ).toLowerCase();

      const isQuotaError =
        errorMessage.includes("429") ||
        errorMessage.includes("resource_exhausted") ||
        errorMessage.includes("quota exceeded") ||
        errorMessage.includes("free_tier_requests");


      if (isQuotaError) {

        console.error(
          "🚫 Gemini API quota exceeded."
        );

        return res.status(429).json({

          success: false,

          message:
            "Gemini API quota has been exceeded. Please try again after the quota resets.",

          source: "doctor_support_agent",

          agent: "DOCTOR_SUPPORT_AGENT",

          role: userRole,

          error: "GEMINI_QUOTA_EXCEEDED",

          safety: {
            level: safetyResult.level,

            context: safetyResult.context || {},
          },
        });
      }


      // ================================================
      // OTHER DOCTOR AGENT ERROR
      // ================================================

      return res.status(503).json({

        success: false,

        message:
          "Doctor Support Agent is temporarily unavailable. Please try again.",

        error: doctorError.message,

        source: "doctor_support_agent_failed",

        role: userRole,

        agent: "DOCTOR_SUPPORT_AGENT",

        safety: {
          level: safetyResult.level,

          context: safetyResult.context || {},
        },
      });
    }
  }


  // =====================================================
  // UNKNOWN AGENT
  // =====================================================

  console.error(
    "❌ Unknown agent selected:",
    selectedAgent
  );

  return res.status(500).json({

    success: false,

    message:
      "Smart Health Agent selected an unknown agent.",

    source: "main_agent",

    role: userRole,

    agent: selectedAgent,

    error: "UNKNOWN_AGENT",

    safety: {
      level: safetyResult.level,

      context: safetyResult.context || {},
    },
  });

});


// =====================================================
// GET USER CHAT HISTORY
// =====================================================

router.get("/history", protect, async (req, res) => {

  try {

    const userId = req.user.id;

    const userRole = roleMap[req.user.role];

    if (!userRole) {

      return res.status(403).json({
        success: false,
        message: "Invalid user role.",
      });
    }


    const history = await ChatHistory.findOne({
      userId: userId,
      role: userRole,
    });


    return res.status(200).json({

      success: true,

      messages: history ? history.messages : [],

    });

  } catch (error) {

    console.error(
      "❌ History Fetch Error:",
      error.message
    );

    return res.status(500).json({

      success: false,

      message: "Unable to fetch chat history.",

    });
  }
});

// =====================================================
// DELETE USER CHAT HISTORY
// =====================================================

router.delete("/history", protect, async (req, res) => {

  try {

    await ChatHistory.deleteOne({
      userId: req.user.id,
      role: roleMap[req.user.role]
    });

    return res.status(200).json({
      success: true,
      message: "Chat history cleared successfully."
    });

  } catch (error) {

    console.error("Clear History Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to clear chat history."
    });
  }
});


module.exports = router;
