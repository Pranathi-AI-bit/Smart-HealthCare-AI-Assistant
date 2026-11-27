require("dotenv").config();

const { GoogleGenAI } = require("@google/genai");
const { Pinecone } = require("@pinecone-database/pinecone");
const { tavily } = require("@tavily/core");

// =====================================================
// GEMINI
// =====================================================

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

// =====================================================
// PINECONE
// =====================================================

const pinecone = new Pinecone({
  apiKey: process.env.PINECONE_API_KEY,
});

const index = pinecone.index(
  process.env.PINECONE_INDEX_NAME
);

const namespace = index.namespace("smart-care");

// =====================================================
// TAVILY
// =====================================================

if (!process.env.TAVILY_API_KEY) {
  console.warn(
    "⚠️ TAVILY_API_KEY is missing in .env"
  );
}

const tvly = tavily({
  apiKey: process.env.TAVILY_API_KEY,
});

// =====================================================
// RAG RELEVANCE SETTINGS
// =====================================================

const RAG_RELEVANCE_THRESHOLD = 0.70;

// =====================================================
// TRUSTED MEDICAL DOMAINS
// =====================================================

const TRUSTED_MEDICAL_DOMAINS = [
  "who.int",
  "cdc.gov",
  "medlineplus.gov",
  "nih.gov",
  "nhs.uk",
  "mayoclinic.org",
];

// =====================================================
// LANGUAGE DETECTION
// =====================================================

function detectResponseLanguage(question) {
  if (!question || !question.trim()) {
    return "english";
  }

  const text = question.trim().toLowerCase();

  // ---------------------------------------------------
  // TAMIL SCRIPT DETECTION
  // ---------------------------------------------------

  const tamilScriptPattern = /[\u0B80-\u0BFF]/;

  if (tamilScriptPattern.test(text)) {
    console.log("🌐 Detected language: TAMIL");

    return "tamil";
  }

  // ---------------------------------------------------
  // THANGlish DETECTION
  // ---------------------------------------------------

  const thanglishWords = [
    "enna",
    "ennanu",
    "enaku",
    "enakku",
    "ennaku",
    "epdi",
    "eppadi",
    "eppadiya",
    "epdiya",
    "irukku",
    "iruku",
    "irukkum",
    "iruka",
    "irukiya",
    "illa",
    "illai",
    "venum",
    "venuma",
    "venumaa",
    "mudiyuma",
    "mudiyum",
    "panna",
    "panrathu",
    "panradhu",
    "panra",
    "panren",
    "pannunga",
    "pannalama",
    "solunga",
    "sollunga",
    "sollu",
    "pathi",
    "patthi",
    "na",
    "naan",
    "neenga",
    "unga",
    "ungalukku",
    "enoda",
    "ennoda",
    "unoda",
    "ungaoda",
    "inga",
    "anga",
    "ipo",
    "ippo",
    "ippa",
    "aprom",
    "apparam",
    "romba",
    "konjam",
    "nalla",
    "seri",
    "illaama",
    "illama",
    "ku",
    "la",
    "oda",
    "ah",
    "aah",
    "thaan",
    "than",
    "irundha",
    "iruntha",
    "irunthal",
    "sari",
    "doctor",
    "hospital",
    "tablet",
    "fever",
    "headache",
  ];

  const words = text
    .replace(/[?!.,:;()]/g, " ")
    .split(/\s+/)
    .filter(Boolean);

  let thanglishScore = 0;

  for (const word of words) {
    if (thanglishWords.includes(word)) {
      thanglishScore++;
    }
  }

  // ---------------------------------------------------
  // THANGlish RESULT
  // ---------------------------------------------------

  if (thanglishScore >= 1) {
    console.log("🌐 Detected language: THANGLISH");

    return "thanglish";
  }

  // ---------------------------------------------------
  // DEFAULT
  // ---------------------------------------------------

  console.log("🌐 Detected language: ENGLISH");

  return "english";
}

// =====================================================
// LANGUAGE INSTRUCTION
// =====================================================

function getLanguageInstruction(language) {
  if (language === "tamil") {
    return `
LANGUAGE REQUIREMENT:

The user wrote in Tamil.

Reply completely in natural Tamil.

Use simple, easy-to-understand Tamil.

Do not switch to English unless an English medical
term is necessary.

If an English medical term is necessary,
you may include the English term in brackets.
`;
  }

  if (language === "thanglish") {
    return `
LANGUAGE REQUIREMENT:

The user wrote in Thanglish.

Reply in natural Thanglish.

Use Tamil words written using English letters.

Do NOT convert the answer into Tamil script.

Do NOT reply fully in formal English.

Keep the same casual and simple Thanglish style
used by the user.

Medical terms such as diabetes, fever, blood pressure,
hospital, doctor, etc. can remain in English when useful.
`;
  }

  return `
LANGUAGE REQUIREMENT:

The user wrote in English.

Reply completely in simple English.

Do not unnecessarily switch to Tamil or Thanglish.
`;
}

// =====================================================
// WAIT HELPER
// =====================================================

function wait(ms) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

// =====================================================
// GEMINI REQUEST WITH RETRY
// =====================================================

async function generateWithRetry(
  prompt,
  systemInstruction,
  model,
  maxRetries = 2
) {
  for (
    let attempt = 0;
    attempt <= maxRetries;
    attempt++
  ) {
    try {
      console.log(
        `🤖 Gemini model: ${model}`
      );

      console.log(
        `🔄 Attempt: ${attempt + 1}/${maxRetries + 1}`
      );

      const response =
        await ai.models.generateContent({
          model: model,
          contents: prompt,

          config: {
            systemInstruction:
              systemInstruction,
          },
        });

      let answer = "";

      if (
        typeof response.text === "function"
      ) {
        answer = response.text();
      } else if (
        typeof response.text === "string"
      ) {
        answer = response.text;
      }

      answer =
        answer?.trim() || "";

      if (!answer) {
        throw new Error(
          "Gemini returned an empty response."
        );
      }

      return answer;

    } catch (error) {
      const errorMessage =
        error?.message ||
        String(error);

      console.error(
        `❌ ${model} failed:`
      );

      console.error(
        errorMessage
      );

      const lowerMessage =
        errorMessage.toLowerCase();

      const isTemporaryError =
        error?.status === 503 ||
        error?.code === 503 ||
        errorMessage.includes("503") ||
        errorMessage.includes("UNAVAILABLE") ||
        lowerMessage.includes("high demand") ||
        lowerMessage.includes("temporarily unavailable");

      if (
        isTemporaryError &&
        attempt < maxRetries
      ) {
        const delay =
          2000 *
          Math.pow(2, attempt);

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

// =====================================================
// CREATE QUERY EMBEDDING
// =====================================================

async function createQueryEmbedding(
  question
) {
  try {
    if (!process.env.GEMINI_API_KEY) {
      throw new Error(
        "GEMINI_API_KEY is missing in .env"
      );
    }

    console.log(
      "🧠 Creating Gemini embedding..."
    );

    console.log(
      "🔑 Gemini API key detected."
    );

    const response =
      await ai.models.embedContent({
        model:
          "gemini-embedding-001",

        contents:
          question,

        config: {
          taskType:
            "RETRIEVAL_QUERY",

          outputDimensionality:
            768,
        },
      });

    const embedding =
      response.embeddings?.[0]?.values;

    if (
      !embedding ||
      !Array.isArray(embedding)
    ) {
      throw new Error(
        "Gemini embedding was not created."
      );
    }

    console.log(
      "✅ Embedding created."
    );

    console.log(
      "📏 Dimensions:",
      embedding.length
    );

    return embedding;

  } catch (error) {
    console.error(
      "❌ Embedding creation failed:"
    );

    console.error(
      error.message
    );

    throw error;
  }
}

// =====================================================
// SEARCH PINECONE
// =====================================================

async function searchMedicalKnowledge(
  question
) {
  try {
    if (!process.env.PINECONE_API_KEY) {
      throw new Error(
        "PINECONE_API_KEY is missing in .env"
      );
    }

    if (!process.env.PINECONE_INDEX_NAME) {
      throw new Error(
        "PINECONE_INDEX_NAME is missing in .env"
      );
    }

    console.log(
      "🔎 Searching Pinecone..."
    );

    console.log(
      "🌲 Pinecone index:",
      process.env.PINECONE_INDEX_NAME
    );

    console.log(
      "📦 Pinecone namespace:",
      "smart-care"
    );

    const queryEmbedding =
      await createQueryEmbedding(
        question
      );

    console.log(
      "🔎 Querying Pinecone..."
    );

    const result =
      await namespace.query({
        vector:
          queryEmbedding,

        topK:
          5,

        includeMetadata:
          true,
      });

    const matches =
      result.matches || [];

    console.log(
      "✅ Pinecone search successful."
    );

    console.log(
      "📚 Retrieved chunks:",
      matches.length
    );

    matches.forEach(
      (match, index) => {
        console.log(
          `📌 Match ${index + 1}:`,
          match.id
        );

        console.log(
          "   Score:",
          match.score
        );

        console.log(
          "   Source:",
          match.metadata?.source ||
            "Unknown"
        );
      }
    );

    return matches;

  } catch (error) {
    console.error(
      "❌ Pinecone search failed:"
    );

    console.error(
      error.message
    );

    throw error;
  }
}

// =====================================================
// CHECK RAG RELEVANCE
// =====================================================

function checkRAGRelevance(
  matches
) {
  if (
    !matches ||
    matches.length === 0
  ) {
    console.log(
      "⚠️ No Pinecone matches found."
    );

    return {
      relevant: false,
      bestScore: 0,
      relevantMatches: [],
    };
  }

  const bestScore =
    Math.max(
      ...matches.map(
        (match) =>
          Number(match.score) || 0
      )
    );

  const relevantMatches =
    matches.filter(
      (match) =>
        Number(match.score) >=
        RAG_RELEVANCE_THRESHOLD
    );

  const relevant =
    relevantMatches.length > 0;

  console.log(
    "================================"
  );

  console.log(
    "📊 RAG RELEVANCE CHECK"
  );

  console.log(
    "Best score:",
    bestScore
  );

  console.log(
    "Threshold:",
    RAG_RELEVANCE_THRESHOLD
  );

  console.log(
    "Relevant chunks:",
    relevantMatches.length
  );

  console.log(
    "Relevant:",
    relevant
  );

  console.log(
    "================================"
  );

  if (!relevant) {
    console.log(
      "⚠️ RAG relevance is LOW."
    );
  } else {
    console.log(
      "✅ RAG relevance is GOOD."
    );
  }

  return {
    relevant,
    bestScore,
    relevantMatches,
  };
}

// =====================================================
// BUILD MEDICAL CONTEXT
// =====================================================

function buildMedicalContext(
  matches
) {
  if (
    !matches ||
    matches.length === 0
  ) {
    return "";
  }

  return matches
    .map(
      (match, index) => {
        const source =
          match.metadata?.source ||
          "Unknown source";

        const text =
          match.metadata?.text ||
          match.metadata?.content ||
          "";

        return `

SOURCE ${index + 1}:
${source}

CONTENT:
${text}
`;
      }
    )
    .join("\n");
}

// =====================================================
// TAVILY WEB SEARCH
// =====================================================

async function searchMedicalWeb(
  question
) {
  if (!process.env.TAVILY_API_KEY) {
    throw new Error(
      "TAVILY_API_KEY is missing in .env"
    );
  }

  console.log(
    "================================"
  );

  console.log(
    "🌐 TAVILY MEDICAL WEB SEARCH"
  );

  console.log(
    "================================"
  );

  console.log(
    "Question:",
    question
  );

  const searchQuery =
    `${question.trim()}
medical information
health guidance
trusted medical sources`.trim();

  console.log(
    "🔎 Search query:",
    searchQuery
  );

  try {
    const response =
      await tvly.search(
        searchQuery,
        {
          searchDepth:
            "advanced",

          maxResults:
            5,

          includeAnswer:
            false,

          includeRawContent:
            true,

          includeDomains:
            TRUSTED_MEDICAL_DOMAINS,
        }
      );

    const results =
      response.results || [];

    console.log(
      "✅ Tavily search successful."
    );

    console.log(
      "📚 Web results:",
      results.length
    );

    results.forEach(
      (result, index) => {
        console.log(
          `📌 Web Result ${index + 1}:`
        );

        console.log(
          "Title:",
          result.title
        );

        console.log(
          "URL:",
          result.url
        );

        console.log(
          "Score:",
          result.score
        );
      }
    );

    return results;

  } catch (error) {
    console.error(
      "❌ Tavily Web Search failed:"
    );

    console.error(
      error.message
    );

    throw error;
  }
}

// =====================================================
// BUILD WEB CONTEXT
// =====================================================

function buildWebContext(
  results
) {
  if (
    !results ||
    results.length === 0
  ) {
    return "";
  }

  return results
    .map(
      (result, index) => {
        const content =
          result.rawContent ||
          result.content ||
          "";

        return `

WEB SOURCE ${index + 1}:

TITLE:
${result.title || "Unknown"}

URL:
${result.url || "Unknown"}

CONTENT:
${content}
`;
      }
    )
    .join("\n");
}

// =====================================================
// GET MEDICAL KNOWLEDGE
// =====================================================

async function getMedicalKnowledge(
  question
) {
  console.log(
    "================================"
  );

  console.log(
    "SMART CARE MEDICAL KNOWLEDGE"
  );

  console.log(
    "Question:",
    question
  );

  console.log(
    "================================"
  );

  const matches =
    await searchMedicalKnowledge(
      question
    );

  const relevance =
    checkRAGRelevance(
      matches
    );

  // ---------------------------------------------------
  // RAG IS RELEVANT
  // ---------------------------------------------------

  if (relevance.relevant) {
    const context =
      buildMedicalContext(
        relevance.relevantMatches
      );

    const sources =
      relevance.relevantMatches.map(
        (match) =>
          match.metadata?.source ||
          "Unknown source"
      );

    return {
      relevant: true,

      sourceType:
        "rag",

      bestScore:
        relevance.bestScore,

      context,

      matches:
        relevance.relevantMatches,

      sources,
    };
  }

  // ---------------------------------------------------
  // RAG IS NOT RELEVANT
  // → USE TAVILY
  // ---------------------------------------------------

  console.log(
    "⚠️ RAG relevance is LOW."
  );

  console.log(
    "🌐 Switching to Tavily Web Search..."
  );

  const webResults =
    await searchMedicalWeb(
      question
    );

  if (
    !webResults ||
    webResults.length === 0
  ) {
    console.log(
      "⚠️ No useful web results found."
    );

    return {
      relevant: false,

      sourceType:
        "none",

      bestScore:
        relevance.bestScore,

      context: "",

      matches: [],

      sources: [],
    };
  }

  const webContext =
    buildWebContext(
      webResults
    );

  const webSources =
    webResults.map(
      (result) => ({
        title:
          result.title || "",

        url:
          result.url || "",

        score:
          result.score || 0,
      })
    );

  return {
    relevant: true,

    sourceType:
      "web",

    bestScore:
      relevance.bestScore,

    context:
      webContext,

    matches:
      webResults,

    sources:
      webSources,
  };
}

// =====================================================
// GENERATE ANSWER
// =====================================================

async function generateRAGAnswer(
  question
) {
  console.log(
    "================================"
  );

  console.log(
    "SMART CARE RAG"
  );

  console.log(
    "Question:",
    question
  );

  console.log(
    "================================"
  );

  // ---------------------------------------------------
  // DETECT USER LANGUAGE
  // ---------------------------------------------------

  const responseLanguage =
    detectResponseLanguage(
      question
    );

  console.log(
    "🌐 Response language:",
    responseLanguage
  );

  const languageInstruction =
    getLanguageInstruction(
      responseLanguage
    );

  // ---------------------------------------------------
  // GET MEDICAL KNOWLEDGE
  // ---------------------------------------------------

  const knowledge =
    await getMedicalKnowledge(
      question
    );

  // ---------------------------------------------------
  // NO KNOWLEDGE
  // ---------------------------------------------------

  if (
    !knowledge.relevant ||
    !knowledge.context
  ) {
    console.log(
      "⚠️ No relevant medical knowledge found."
    );

    return {
      answer: null,

      relevant: false,

      sourceType:
        "none",

      bestScore:
        knowledge.bestScore,

      sources: [],

      context: "",
    };
  }

  console.log(
    "📚 Knowledge source:",
    knowledge.sourceType
  );

  // ---------------------------------------------------
  // USER-FRIENDLY GEMINI SYSTEM INSTRUCTION
  // ---------------------------------------------------

  const systemInstruction = `
You are the Medical Knowledge Agent of Smart Care.

Talk to the user like a friendly and helpful person.

${languageInstruction}

IMPORTANT:

The language of the user's question is very important.

Always answer in the SAME language style as the user.

If the user uses English:
→ Answer in English.

If the user uses Tamil script:
→ Answer in Tamil script.

If the user uses Thanglish:
→ Answer in Thanglish using English letters.

Do not unnecessarily change the user's language.

IMPORTANT RESPONSE STYLE:

- Use very simple language.
- Use short sentences.
- Sound natural and friendly.
- Talk directly to the user.
- Do not sound like a textbook.
- Do not sound like a research paper.
- Do not use complicated medical words unless necessary.
- If you use a medical word, explain it simply.
- Keep the answer short.
- Use simple bullet points when useful.
- Give only the important information.
- Do not repeat the question.
- Do not give a long introduction.
- Do not add unnecessary disclaimers.

For simple questions like:
"What is fever?"
"What is Ayurveda?"
"What is diabetes?"

Start with a simple 1 or 2 sentence explanation.

For symptom questions like:
"I feel fever."
"I have a headache."
"My stomach hurts."

Talk directly to the user.

For symptom questions:

- Give simple general information.
- Give safe things the user can do.
- Mention important warning signs when needed.
- Encourage appropriate medical care when needed.

For children, pregnancy, older adults,
or serious symptoms:

- Be more cautious.
- Recommend appropriate professional medical care.

IMPORTANT SAFETY RULES:

- Do not diagnose the user.
- Do not say the user definitely has a disease.
- Do not prescribe medicines.
- Do not give individualized medicine doses.
- Do not tell the user to stop prescribed treatment.
- Do not invent medical information.
- Use the provided medical knowledge.
- If the information is insufficient, say so clearly.
- Do not mention Pinecone, Tavily, RAG, Gemini, or internal tools.

For traditional medicine:

- Explain the information as a traditional medical system or practice.
- Do not present traditional claims as proven scientific facts.
- Mention evidence limitations when relevant.

The final answer should feel like
a helpful person explaining something
in the user's own language.
`;

  // ---------------------------------------------------
  // GEMINI PROMPT
  // ---------------------------------------------------

  const prompt = `
USER QUESTION:

${question}

USER RESPONSE LANGUAGE:

${responseLanguage}

MEDICAL KNOWLEDGE:

${knowledge.context}

SOURCE TYPE:

${knowledge.sourceType}

LANGUAGE INSTRUCTION:

${languageInstruction}

TASK:

Answer the user's question using
the medical knowledge provided above.

IMPORTANT:

The final answer MUST use the same language
or language style as the user's question.

English question:
→ English answer.

Tamil script question:
→ Tamil script answer.

Thanglish question:
→ Thanglish answer using English letters.

Do not switch languages unnecessarily.

Make the answer:

Simple
Short
Clear
Friendly
Easy to understand

Answer the question directly.

Use bullets or small sections
when they improve readability.

Do not add unsupported medical information.

Do not diagnose the user.

Do not prescribe medicines or doses.

If the available information is insufficient,
say that clearly instead of guessing.

If this is a symptom-related question,
give general information and mention
when professional medical care is appropriate.
`;

  // ---------------------------------------------------
  // GENERATE GEMINI ANSWER
  // ---------------------------------------------------

  try {
    console.log(
      "🤖 Generating answer with Gemini..."
    );

    // =========================================
    // PRIMARY MODEL
    // =========================================

    try {
      const answer =
        await generateWithRetry(
          prompt,
          systemInstruction,
          "gemini-3.8-flash",
          2
        );

      console.log(
        "✅ Medical answer generated using gemini-3.8-flash."
      );

      return {
        answer,

        relevant: true,

        sourceType:
          knowledge.sourceType,

        bestScore:
          knowledge.bestScore,

        sources:
          knowledge.sources,

        context:
          knowledge.context,
      };

    } catch (primaryError) {
      console.log(
        "⚠️ Primary Gemini model unavailable."
      );

      console.log(
        "🔁 Switching to fallback model..."
      );
    }

    // =========================================
    // FALLBACK MODEL
    // =========================================

    const fallbackAnswer =
      await generateWithRetry(
        prompt,
        systemInstruction,
        "gemini-3.5-flash-lite",
        2
      );

    console.log(
      "✅ Medical answer generated using fallback model."
    );

    return {
      answer:
        fallbackAnswer,

      relevant: true,

      sourceType:
        knowledge.sourceType,

      bestScore:
        knowledge.bestScore,

      sources:
        knowledge.sources,

      context:
        knowledge.context,
    };

  } catch (error) {
    console.error(
      "❌ Gemini answer generation failed:"
    );

    console.error(
      error.message
    );

    throw error;
  }
}

// =====================================================
// EXPORT
// =====================================================

module.exports = {
  generateRAGAnswer,
  getMedicalKnowledge,
  searchMedicalKnowledge,
  searchMedicalWeb,
  checkRAGRelevance,
  detectResponseLanguage,
};