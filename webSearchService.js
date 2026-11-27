
/*
  SMART CARE WEB SEARCH SERVICE
  -----------------------------

  Purpose:
  --------
  This service searches trusted medical information
  when Pinecone RAG does not have relevant knowledge.

  Flow:

  User Question
       ↓
  Pinecone RAG
       ↓
  Low Relevance
       ↓
  Tavily Web Search
       ↓
  Medical Web Results
       ↓
  Gemini
*/


require("dotenv").config();

const { tavily } = require("@tavily/core");


// =====================================================
// TAVILY CLIENT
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
// BUILD MEDICAL SEARCH QUERY
// =====================================================

function buildMedicalSearchQuery(question) {

  if (!question || !question.trim()) {
    throw new Error(
      "Search question is empty."
    );
  }

  return `
${question.trim()}
medical information
health guidance
trusted medical sources
`.trim();
}


// =====================================================
// SEARCH MEDICAL WEB
// =====================================================

async function searchMedicalWeb(question) {

  if (!process.env.TAVILY_API_KEY) {
    throw new Error(
      "TAVILY_API_KEY is missing in .env"
    );
  }

  console.log(
    "================================"
  );

  console.log(
    "🌐 SMART CARE WEB SEARCH"
  );

  console.log(
    "================================"
  );

  console.log(
    "Question:",
    question
  );

  const searchQuery =
    buildMedicalSearchQuery(
      question
    );

  console.log(
    "🔎 Search query:",
    searchQuery
  );

  try {

    const response =
      await tvly.search(
        searchQuery,
        {
          searchDepth: "advanced",

          maxResults: 5,

          includeAnswer: false,

          includeRawContent: true,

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
          `📌 Result ${index + 1}:`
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


    const sources =
      results.map(
        (result) => ({
          title:
            result.title || "",

          url:
            result.url || "",

          score:
            result.score || 0,

          content:
            result.rawContent ||
            result.content ||
            "",
        })
      );


    return {
      success: true,

      query: searchQuery,

      results,

      sources,
    };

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
// EXPORT
// =====================================================

module.exports = {
  searchMedicalWeb,
  buildMedicalSearchQuery,
  TRUSTED_MEDICAL_DOMAINS,
};

