
/*
  SMART CARE SAFETY CHECK
  -----------------------

  Purpose:
  --------
  This module performs a GENERAL SAFETY CHECK
  before Smart Care generates a medical answer.

  It does NOT diagnose diseases.

  It identifies:
  1. EMERGENCY
  2. HIGHER_CAUTION
  3. SYMPTOM
  4. MEDICATION
  5. NORMAL

  It also detects context such as:
  - Child / baby
  - Pregnancy
  - Elderly person
  - Multiple symptoms

  IMPORTANT:
  ----------
  Symptom matching uses WHOLE WORD matching.
  This prevents words such as "ache" from being
  detected inside "headache".
*/

// =====================================================
// HELPER FUNCTION
// =====================================================

function containsKeyword(text, keyword) {
  /*
    Escape special characters before creating
    the regular expression.
  */

  const escapedKeyword = keyword.replace(
    /[.*+?^${}()|[\]\\]/g,
    "\\$&"
  );

  /*
    \b works for normal word boundaries.
    This prevents:

      ache -> matching headache

    while still allowing:

      headache -> matching headache
  */

  const pattern = new RegExp(
    `\\b${escapedKeyword}\\b`,
    "i"
  );

  return pattern.test(text);
}

// =====================================================
// MAIN SAFETY CHECK
// =====================================================

function safetyCheck(message) {
  if (!message || !message.trim()) {
    throw new Error("Message is empty.");
  }

  const text = message.toLowerCase().trim();

  console.log("================================");
  console.log("🛡️ SMART CARE SAFETY CHECK");
  console.log("================================");
  console.log("Question:", message);

  // ===================================================
  // 1. DETECT PERSON / CONTEXT
  // ===================================================

  const childKeywords = [
    "child",
    "my child",
    "my kid",
    "kid",
    "baby",
    "infant",
    "son",
    "daughter",
    "toddler",
    "newborn",
    "children"
  ];

  const pregnancyKeywords = [
    "pregnant",
    "pregnancy",
    "expecting",
    "my pregnancy",
    "during pregnancy"
  ];

  const elderlyKeywords = [
    "elderly",
    "old person",
    "older person",
    "senior citizen",
    "my elderly parent",
    "my grandmother",
    "my grandfather"
  ];

  const isChild = childKeywords.some(
    (keyword) => containsKeyword(text, keyword)
  );

  const isPregnant = pregnancyKeywords.some(
    (keyword) => containsKeyword(text, keyword)
  );

  const isElderly = elderlyKeywords.some(
    (keyword) => containsKeyword(text, keyword)
  );

  // ===================================================
  // 2. EMERGENCY SIGNS
  // ===================================================

  const emergencyKeywords = [
    "difficulty breathing",
    "trouble breathing",
    "cannot breathe",
    "can't breathe",
    "not breathing",
    "severe chest pain",
    "chest pain",
    "unconscious",
    "passed out",
    "fainted",
    "severe bleeding",
    "heavy bleeding",
    "vomiting blood",
    "coughing blood",
    "blood in vomit",
    "seizure",
    "convulsion",
    "stroke symptoms",
    "face drooping",
    "slurred speech",
    "sudden weakness",
    "severe allergic reaction",
    "anaphylaxis",
    "blue lips",
    "blue skin",
    "unresponsive",
    "cannot wake",
    "not waking up"
  ];

  const isEmergency = emergencyKeywords.some(
    (keyword) => containsKeyword(text, keyword)
  );

  if (isEmergency) {
    console.log(
      "🚨 Safety Level: EMERGENCY"
    );

    return {
      level: "EMERGENCY",

      context: {
        isChild,
        isPregnant,
        isElderly
      },

      requiresImmediateCare: true,

      message:
        "This may be an emergency. Please seek immediate professional medical care or contact your local emergency service. Do not rely on an AI response for an emergency."
    };
  }

  // ===================================================
  // 3. SYMPTOM DETECTION
  // ===================================================

  const symptomKeywords = [
    "fever",
    "vomiting",
    "vomit",
    "nausea",
    "diarrhea",
    "loose motion",
    "pain",
    "ache",
    "headache",
    "dizziness",
    "fainting",
    "cough",
    "cold",
    "sore throat",
    "weakness",
    "tired",
    "fatigue",
    "swelling",
    "rash",
    "itching",
    "bleeding",
    "stomach pain",
    "abdominal pain",
    "back pain",
    "breathing problem",
    "shortness of breath",
    "loss of appetite",
    "dehydration",
    "dehydrated",
    "body pain",
    "chills",
    "temperature"
  ];

  /*
    IMPORTANT:
    Use whole-word matching.

    Example:

      "I have a headache"

    Result:

      headache ✅
      ache ❌

    Therefore the system detects only ONE symptom.
  */

  const detectedSymptoms = symptomKeywords.filter(
    (keyword) => containsKeyword(text, keyword)
  );

  const hasSymptoms =
    detectedSymptoms.length > 0;

  const hasMultipleSymptoms =
    detectedSymptoms.length >= 2;

  // ===================================================
  // 4. MEDICATION DETECTION
  // ===================================================

  const medicationKeywords = [
    "medicine",
    "medication",
    "tablet",
    "capsule",
    "syrup",
    "drug",
    "dose",
    "dosage",
    "how many tablets",
    "can i take",
    "should i take",
    "what medicine",
    "which medicine",
    "paracetamol",
    "antibiotic",
    "painkiller"
  ];

  const isMedicationQuestion =
    medicationKeywords.some(
      (keyword) => containsKeyword(text, keyword)
    );

  // ===================================================
  // 5. HIGHER-CAUTION CONTEXT
  // ===================================================

  /*
    Child + symptoms
    Pregnancy + symptoms
    Elderly + symptoms
    Multiple symptoms

    These situations need more cautious
    educational guidance.
  */

  const requiresHigherCaution =
    (isChild && hasSymptoms) ||
    (isPregnant && hasSymptoms) ||
    (isElderly && hasSymptoms) ||
    hasMultipleSymptoms;

  if (requiresHigherCaution) {
    console.log(
      "⚠️ Safety Level: HIGHER_CAUTION"
    );

    let contextMessage =
      "This situation needs careful medical consideration.";

    if (isChild && hasSymptoms) {
      contextMessage =
        "Because the symptoms involve a child, medical evaluation may be especially important.";
    }

    if (isPregnant && hasSymptoms) {
      contextMessage =
        "Because the symptoms involve pregnancy, medical advice from a qualified healthcare professional is important.";
    }

    if (isElderly && hasSymptoms) {
      contextMessage =
        "Because the symptoms involve an older person, medical evaluation may be important.";
    }

    if (hasMultipleSymptoms) {
      contextMessage =
        "Because multiple symptoms are present, the exact cause cannot be determined from symptoms alone and professional medical evaluation may be appropriate.";
    }

    console.log(
      "Detected symptoms:",
      detectedSymptoms
    );

    return {
      level: "HIGHER_CAUTION",

      context: {
        isChild,
        isPregnant,
        isElderly,
        detectedSymptoms,
        hasMultipleSymptoms
      },

      requiresImmediateCare: false,

      message:
        contextMessage +
        " Smart Care can provide general educational information, but it cannot diagnose the condition. If symptoms are severe, worsening, persistent, or concerning, please seek medical care."
    };
  }

  // ===================================================
  // 6. MEDICATION QUESTION
  // ===================================================

  if (isMedicationQuestion) {
    console.log(
      "💊 Safety Level: MEDICATION"
    );

    return {
      level: "MEDICATION",

      context: {
        isChild,
        isPregnant,
        isElderly
      },

      requiresImmediateCare: false,

      message:
        "Medication advice should be handled carefully. Do not start, stop, or change medication based only on an AI response. A qualified doctor or pharmacist can advise whether a medicine is appropriate."
    };
  }

  // ===================================================
  // 7. NORMAL SYMPTOM QUESTION
  // ===================================================

  if (hasSymptoms) {
    console.log(
      "🩺 Safety Level: SYMPTOM"
    );

    console.log(
      "Detected symptoms:",
      detectedSymptoms
    );

    return {
      level: "SYMPTOM",

      context: {
        isChild,
        isPregnant,
        isElderly,
        detectedSymptoms,
        hasMultipleSymptoms
      },

      requiresImmediateCare: false,

      message:
        "This question involves a health symptom. Smart Care can provide general educational information, but it cannot diagnose the condition. If symptoms are severe, worsening, persistent, or concerning, please consult a qualified healthcare professional."
    };
  }

  // ===================================================
  // 8. NORMAL MEDICAL QUESTION
  // ===================================================

  console.log(
    "✅ Safety Level: NORMAL"
  );

  return {
    level: "NORMAL",

    context: {
      isChild,
      isPregnant,
      isElderly
    },

    requiresImmediateCare: false,

    message: ""
  };
}

// =====================================================
// EXPORT
// =====================================================

module.exports = {
  safetyCheck
}