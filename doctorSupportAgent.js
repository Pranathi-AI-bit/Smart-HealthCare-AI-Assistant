const { GoogleGenAI } = require("@google/genai");

const {
  getMedicalKnowledge,
} = require("../rag/ragAnswer");

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

/*
  DOCTOR SUPPORT AGENT
  --------------------

  SUB AGENT of Smart Health Agent.

  Flow:

  Doctor Question
        ↓
  Doctor Support Agent
        ↓
  Medical Knowledge Agent / RAG
        ↓
  Pinecone
        ↓
  Medical Context
        ↓
  Gemini
        ↓
  Doctor Support Answer
*/

async function doctorSupportAgent(
  message,
  role = "doctor"
) {
  if (!message || !message.trim()) {
    throw new Error("Message is empty.");
  }

  const userMessage = message.trim();

  console.log("================================");
  console.log("👨‍⚕️ DOCTOR SUPPORT AGENT");
  console.log("================================");
  console.log("Role:", role);
  console.log("Question:", userMessage);

  try {
    // =================================================
    // STEP 1: GET MEDICAL KNOWLEDGE FROM RAG
    // =================================================

    console.log(
      "📚 Doctor Support Agent searching medical knowledge..."
    );

    const knowledge =
      await getMedicalKnowledge(userMessage);

    // =================================================
    // STEP 2: CHECK MEDICAL KNOWLEDGE
    // =================================================

    if (
      !knowledge ||
      !knowledge.context ||
      !knowledge.context.trim()
    ) {
      console.log(
        "⚠️ No relevant medical knowledge found."
      );

      throw new Error(
        "No relevant medical knowledge found in the Smart Care knowledge base."
      );
    }

    console.log(
      "✅ Medical context retrieved."
    );

    console.log(
      "📚 Retrieved sources:",
      knowledge.sources || []
    );

    // =================================================
    // STEP 3: DOCTOR SUPPORT INSTRUCTION
    // =================================================

    const systemInstruction = `
You are the Doctor Support Agent of Smart Care.

You support doctors and medical students
with educational medical information.

The medical knowledge below was retrieved
from the Smart Care trusted medical knowledge base.

Use ONLY the provided medical context
to answer the question.

IMPORTANT SAFETY RULES:

- Do not diagnose a patient.
- Do not replace a qualified healthcare professional.
- Do not invent medical information.
- Do not provide unsupported medical claims.
- Do not prescribe medicines.
- Do not provide individualized dosage instructions.
- If the context is insufficient, clearly say so.
- Clearly distinguish traditional medical claims
  from evidence-based information when the context
  provides that distinction.
- For urgent or life-threatening situations,
  recommend immediate professional medical care.

RESPONSE STYLE:

- Use clear and simple English.
- Explain medical terminology when necessary.
- Use short sections.
- Use bullet points when useful.
- Give structured educational answers.
`;

    // =================================================
    // STEP 4: CREATE DOCTOR PROMPT
    // =================================================

    const prompt = `
DOCTOR / MEDICAL STUDENT QUESTION:

${userMessage}


MEDICAL KNOWLEDGE FROM SMART CARE RAG:

${knowledge.context}


SOURCE INFORMATION:

${JSON.stringify(
  knowledge.sources || [],
  null,
  2
)}


TASK:

Answer the doctor or medical student's question
using the medical knowledge provided above.

Do not add unsupported information.

If the retrieved medical knowledge is not sufficient
to answer the question, clearly state that the available
Smart Care medical knowledge is insufficient.
`;

    // =================================================
    // STEP 5: GEMINI GENERATION
    // =================================================

    console.log(
      "🤖 Generating Doctor Support answer..."
    );

    const response =
      await ai.models.generateContent({
        model: "gemini-3.8-flash",

        contents: prompt,

        config: {
          systemInstruction:
            systemInstruction,
        },
      });
      
    // =================================================
    // STEP 6: GET ANSWER
    // =================================================

    const answer =
      response.text?.trim();

    if (!answer) {
      throw new Error(
        "Doctor Support Agent returned an empty response."
      );
    }

    console.log(
      "✅ Doctor Support Agent response generated."
    );

    return answer;

  } catch (error) {

    console.error(
      "❌ Doctor Support Agent failed:"
    );

    console.error(
      error.message
    );

    throw error;
  }
}

module.exports = {
  doctorSupportAgent,
};
