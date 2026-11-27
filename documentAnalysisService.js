
const { GoogleGenAI } = require("@google/genai");

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

// =====================================
// GENERATE WITH MODEL FALLBACK
// =====================================

async function generateWithFallback(prompt) {
  const models = [
    "gemini-3.8-flash",
    "gemini-3.5-flash-lite",
  ];

  let lastError = null;

  for (const model of models) {
    try {
      console.log(`🤖 Trying Gemini model: ${model}`);

      const response = await ai.models.generateContent({
        model,
        contents: prompt,
      });

      const answer = response.text?.trim() || "";

      if (!answer) {
        throw new Error(
          `${model} returned an empty response.`
        );
      }

      console.log(
        `✅ Document analysis generated using: ${model}`
      );

      return answer;
    } catch (error) {
      lastError = error;

      console.error(`${model} failed:`);
      console.error(error.message);

      console.log(
        "↩️ Trying the fallback Gemini model..."
      );
    }
  }

  throw lastError || new Error(
    "All Gemini models failed."
  );
}

// =====================================
// MEDICAL DOCUMENT ANALYSIS
// =====================================

async function analyzeMedicalDocument(extractedText) {
  if (!extractedText || !extractedText.trim()) {
    throw new Error("Medical document text is empty.");
  }

  console.log("================================");
  console.log("🩺 SMART CARE DOCUMENT ANALYSIS");
  console.log("================================");

  const prompt = `
You are the Smart Care Medical Report Assistant.

Analyze the medical report and explain the patient's possible health concerns
in very simple English.

IMPORTANT RULES:

- Keep the answer SHORT and SIMPLE.
- Do not give a long report summary.
- Identify only abnormal or concerning test values.
- Explain what the abnormal values may indicate.
- Do not list every normal test value.
- Do not invent missing values or reference ranges.
- If all values are within the provided reference ranges,
  clearly say that no abnormal values were identified.
- Do not diagnose any disease.
- Do not say the patient definitely has a disease.
- Do not prescribe medicines or dosages.
- If the report is a sample/demo report, mention it.
- Recommend consulting a qualified healthcare professional
  for abnormal or concerning results.
- If the report is unclear, mention that.

Medical Report:
----------------
${extractedText}
----------------

Give the answer in exactly these sections:

### Possible Health Problem
Briefly explain the possible health concerns based on abnormal values.
If no abnormal values are found, say so.

### What It Means
Explain the abnormal findings in simple words.
Mention only important findings.

### Advice
Give a short recommendation to consult a healthcare professional
if needed.

### Important Note
This is an AI-generated explanation, not a medical diagnosis.
`;

  try {
    const answer = await generateWithFallback(prompt);

    console.log(
      "✅ Medical document analysis successful."
    );

    return {
      success: true,
      analysis: answer,
    };

  } catch (error) {
    console.error(
      "❌ Medical document analysis failed:"
    );
    console.error(error.message);

    throw error;
  }
}

// =====================================
// EXPORT
// =====================================

module.exports = {
  analyzeMedicalDocument,
};
