
const express = require("express");

const {
  generateNutritionRecommendation,
} = require("../services/nutritionService");

const router = express.Router();

// =====================================
// DAILY NUTRITION AI
// =====================================

router.post("/recommendation", async (req, res) => {
  try {

    const {
      age,
      foodType,
      goal,
    } = req.body;

    console.log("================================");
    console.log("🥗 NUTRITION REQUEST");
    console.log("================================");

    console.log("Age:", age);
    console.log("Food Type:", foodType);
    console.log("Goal:", goal);

    // Validate input
    if (!age || !foodType || !goal) {

      return res.status(400).json({
        success: false,
        message:
          "Age, food type, and goal are required.",
      });

    }

    // Generate AI recommendation
    const result =
      await generateNutritionRecommendation(
        age,
        foodType,
        goal
      );

    return res.status(200).json({
      success: true,
      message:
        "Nutrition recommendation generated successfully.",
      recommendation:
        result.recommendation,
    });

  } catch (error) {

    console.error(
      "❌ Nutrition route error:"
    );

    console.error(
      error.message
    );

    return res.status(500).json({
      success: false,
      message:
        "Unable to generate nutrition recommendation.",
      error:
        error.message,
    });

  }
});

module.exports = router;

