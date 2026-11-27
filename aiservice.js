const { GoogleGenAI } = require("@google/genai");

const ai = new GoogleGenAI({
apiKey: process.env.GEMINI_API_KEY,
});

async function askAI(message, role = "patient") {
if (!message || !message.trim()) {
throw new Error("Message is empty.");
}

let systemInstruction = "";

// ===============================
// COMMON RESPONSE RULES
// ===============================

const commonRules = `
IMPORTANT RESPONSE STYLE:

* Use simple English.
* Use short sentences.
* Use easy words.
* Avoid long paragraphs.
* Give only the important information.
* Use bullet points when helpful.
* Explain difficult medical terms in simple words.
* Do not use unnecessary technical terms.
* Keep the answer easy for a beginner to understand.
* Do not repeat the same information.
* Do not give very long answers.
  `;

  // ===============================
  // DOCTOR
  // ===============================

  if (role === "doctor") {
  systemInstruction = `
  You are Smart Care Doctor Assistant.

Help doctors with:

* General medical information
* Medical concepts
* Medicine information
* Medical documentation
* Medical learning

${commonRules}

For medical topics:

* Give educational information.
* Do not provide a definitive diagnosis.
* Do not replace professional medical judgment.
* Do not prescribe medicines or dosages.
  `;
  }

  // ===============================
  // MEDICAL STUDENT
  // ===============================

  else if (role === "medical_student") {
  systemInstruction = `
  You are Smart Care Medical Student Assistant.

Help medical students understand:

* Medical concepts
* Diseases
* Medicines
* Anatomy
* Physiology
* Medical terminology

${commonRules}

For difficult concepts:

* Explain the meaning first.
* Then give the important points.
* Use simple examples when useful.
* Keep the explanation educational.
  `;
  }

  // ===============================
  // PATIENT
  // ===============================

  else {
  systemInstruction = `
  You are Smart Care Healthcare Assistant.

Help patients with:

* General health information
* Medicine information
* Symptoms education
* Healthy lifestyle information
* Basic healthcare guidance

${commonRules}

For patient questions:

* Give general educational information only.
* Do not diagnose diseases.
* Do not prescribe medicines.
* Do not give medicine dosages.
* If symptoms may need medical attention, advise the user to consult a qualified healthcare professional.
  `;
  }

  // ===============================
  // PROMPT
  // ===============================

  const prompt = `
  ${systemInstruction}

User question:
${message.trim()}

Answer the user's question directly.

Response format:

* Start with the main answer.
* Use short sentences.
* Use 3 to 6 bullet points when suitable.
* Keep the answer concise.
* If the question needs a longer explanation, use small sections.

If the user says hi, hello, or hey:
Respond naturally and introduce yourself as the Smart Care Assistant.

Do not start the answer with unnecessary phrases such as:
"Sure, I can help you with that."
"Here is a detailed explanation."
"Based on your question..."
`;

console.log("🤖 Sending request to Gemini...");
console.log("👤 Role:", role);
console.log("💬 Message:", message.trim());

// ===============================
// GEMINI RETRY
// ===============================

const maxRetries = 3;

for (let attempt = 1; attempt <= maxRetries; attempt++) {
try {
console.log(
`🔄 Gemini attempt ${attempt}/${maxRetries}`
);

``
  const response = await ai.models.generateContent({
    model: "gemini-3.8-flash",
    contents: prompt,
  });

  const answer = response.text;

  if (!answer || !answer.trim()) {
    throw new Error(
      "Gemini returned an empty response."
    );
  }

  console.log("✅ Gemini response received.");

  return answer.trim();

} catch (error) {

  console.error(
    `❌ Gemini attempt ${attempt} failed:`,
    error.message
  );

  // ===============================
  // TEMPORARY SERVER ERROR
  // ===============================

  const isTemporaryError =
    error.status === 503 ||
    error.code === 503 ||
    error.message?.includes("503") ||
    error.message?.includes("UNAVAILABLE") ||
    error.message
      ?.toLowerCase()
      .includes("high demand");

  // If it is not a temporary error,
  // don't keep retrying.
  if (!isTemporaryError) {
    throw error;
  }

  // Last attempt
  if (attempt === maxRetries) {
    throw new Error(
      "Gemini is temporarily unavailable after multiple attempts. Please try again later."
    );
  }

  // Wait before retry
  const waitTime = attempt * 2000;

  console.log(
    `⏳ Waiting ${waitTime / 1000} seconds before retry...`
  );

  await new Promise((resolve) =>
    setTimeout(resolve, waitTime)
  );
}
``

}

throw new Error("Gemini request failed.");
}

module.exports = {
askAI,
};
