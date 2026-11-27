require("dotenv").config();

const { GoogleGenAI } = require("@google/genai");
const { Pinecone } = require("@pinecone-database/pinecone");

const gemini = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

const pinecone = new Pinecone({
  apiKey: process.env.PINECONE_API_KEY,
});

const index = pinecone.index({
  name: process.env.PINECONE_INDEX_NAME,
});

const namespace = "smart-care";

async function createQueryEmbedding(question) {
  const response = await gemini.models.embedContent({
    model: "gemini-embedding-001",
    contents: question,
    config: {
      taskType: "RETRIEVAL_QUERY",
      outputDimensionality: 768,
    },
  });

  return response.embeddings[0].values;
}

async function searchPinecone(question) {
  console.log("================================");
  console.log("RAG SEARCH");
  console.log("================================");

  console.log("Question:", question);

  // 1. Create embedding for user question
  const queryEmbedding =
    await createQueryEmbedding(question);

  console.log("✅ Query embedding created");
  console.log(
    "Embedding dimensions:",
    queryEmbedding.length
  );

  // 2. Search Pinecone
  const results = await index.namespace(namespace).query({
    vector: queryEmbedding,
    topK: 5,
    includeMetadata: true,
  });

  console.log("\n================================");
  console.log("SEARCH RESULTS");
  console.log("================================");

  if (!results.matches || results.matches.length === 0) {
    console.log("No matching documents found.");
    return;
  }

  results.matches.forEach((match, index) => {
    console.log(`\nResult ${index + 1}`);
    console.log("----------------------------");

    console.log("ID:", match.id);
    console.log("Score:", match.score);
    console.log("Source:", match.metadata?.source);
    console.log(
      "Chunk:",
      match.metadata?.chunk_number
    );

    console.log("\nText:");
    console.log(match.metadata?.text);
  });

  console.log("\n================================");
  console.log("RAG SEARCH COMPLETED");
  console.log("================================");
}

// Test question
searchPinecone(
  "What is Ayurveda and what are its traditional principles?"
).catch((error) => {
  console.error("❌ RAG search failed:");
  console.error(error.message);
});