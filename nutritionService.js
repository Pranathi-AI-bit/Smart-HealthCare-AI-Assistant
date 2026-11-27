
const { GoogleGenAI } = require("@google/genai");

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

// =====================================
// WAIT HELPER
// =====================================

function wait(ms) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

// =====================================
// GEMINI REQUEST WITH RETRY
// =====================================

async function generateWithRetry(prompt, model, maxRetries = 2) {
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      console.log(`🤖 Gemini model: ${model}`);
      console.log(
        `🔄 Attempt: ${attempt + 1}/${maxRetries + 1}`
      );

      const response = await ai.models.generateContent({
        model: model,
        contents: prompt,
      });

      let answer = "";

      if (typeof response.text === "function") {
        answer = response.text();
      } else if (typeof response.text === "string") {
        answer = response.text;
      }

      answer = answer?.trim() || "";

      if (!answer) {
        throw new Error("Gemini returned an empty response.");
      }

      return answer;
    } catch (error) {
      const errorMessage =
        error?.message || String(error);

      console.error(`❌ ${model} failed:`);
      console.error(errorMessage);

      const lowerMessage =
        errorMessage.toLowerCase();

      const isTemporaryError =
        errorMessage.includes("503") ||
        errorMessage.includes("UNAVAILABLE") ||
        lowerMessage.includes("high demand") ||
        lowerMessage.includes("temporarily unavailable");

      if (
        isTemporaryError &&
        attempt < maxRetries
      ) {
        const delay =
          2000 * Math.pow(2, attempt);

        console.log(
          `⏳ Retrying in ${delay / 1000} seconds...`
        );

        await wait(delay);

        continue;
      }

      throw error;
    }
  }

  throw new Error(
    "Gemini request failed after all retry attempts."
  );
}

// =====================================
// DAILY NUTRITION AI
// =====================================

async function generateNutritionRecommendation(
  age,
  foodType,
  goal
) {
  if (!age || !foodType || !goal) {
    throw new Error(
      "Age, food type, and goal are required."
    );
  }

  console.log("================================");
  console.log("🥗 SMART CARE NUTRITION AI");
  console.log("================================");

  console.log("Age:", age);
  console.log("Food Type:", foodType);
  console.log("Goal:", goal);

  const prompt = `
You are the Smart Care Daily Nutrition Assistant.

Provide a simple and balanced daily nutrition recommendation.

User information:

Age: ${age}
Food Type: ${foodType}
Goal: ${goal}

Important rules:

Give general healthy eating guidance.
Do not diagnose any medical condition.
Do not prescribe medicines.
Do not recommend supplements as treatment.
Do not give extreme dieting advice.
Do not recommend restrictive eating.
Do not focus on weight loss or body appearance.
Include a variety of nutritious foods.
Include fruits and vegetables.
Include suitable grain or carbohydrate sources.
Include suitable protein sources based on the selected food type.
Include healthy fluids.
Keep the recommendation simple and practical.
Avoid medical claims.
Mention that this is general nutrition information and not personalized medical advice.

Give the response in exactly these sections:

Daily Nutrition Recommendation
Breakfast
Mid-Morning
Lunch
Evening
Dinner
Hydration
Healthy Tips
Important Note
`;

  try {
    console.log(
      "🚀 Trying primary Gemini model..."
    );

    // =====================================
    // PRIMARY MODEL
    // =====================================

    try {
      const answer =
        await generateWithRetry(
          prompt,
          "gemini-3.8-flash",
          2
        );

      console.log(
        "✅ Nutrition generated successfully."
      );

      return {
        success: true,
        recommendation: answer,
        model: "gemini-3.8-flash",
      };
    } catch (primaryError) {
      console.log(
        "⚠️ Primary Gemini model failed."
      );

      console.log(
        "🔁 Trying fallback model..."
      );
    }

    // =====================================
    // FALLBACK MODEL
    // =====================================

    const fallbackAnswer =
      await generateWithRetry(
        prompt,
        "gemini-3.5-flash-lite",
        2
      );

    console.log(
      "✅ Nutrition generated using fallback model."
    );

    return {
      success: true,
      recommendation: fallbackAnswer,
      model: "gemini-3.5-flash-lite",
    };
  } catch (error) {
    console.error("================================");
    console.error(
      "❌ ALL NUTRITION MODELS FAILED"
    );
    console.error("================================");

    console.error(
      error?.message || String(error)
    );

    throw new Error(
      "The AI nutrition service is temporarily unavailable. Please try again after a short time."
    );
  }
}

// =====================================
// EXPORT
// =====================================

module.exports = {
  generateNutritionRecommendation,
};
