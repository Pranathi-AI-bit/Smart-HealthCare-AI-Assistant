require("dotenv").config();

const { Pinecone } = require("@pinecone-database/pinecone");

const pc = new Pinecone({
  apiKey: process.env.PINECONE_API_KEY,
});

const indexName = process.env.PINECONE_INDEX_NAME;

async function setupPinecone() {
  try {
    if (!process.env.PINECONE_API_KEY) {
      throw new Error("PINECONE_API_KEY is missing from .env");
    }

    if (!indexName) {
      throw new Error("PINECONE_INDEX_NAME is missing from .env");
    }

    console.log("================================");
    console.log("PINECONE SETUP");
    console.log("================================");

    const existingIndexes = await pc.listIndexes();

    const exists = existingIndexes.indexes?.some(
      (index) => index.name === indexName
    );

    if (exists) {
      console.log("✅ Pinecone index already exists:");
      console.log(indexName);
      return;
    }

    console.log("Creating Pinecone index...");

    await pc.createIndex({
      name: indexName,
      dimension: 768,
      metric: "cosine",
      spec: {
        serverless: {
          cloud: "aws",
          region: "us-east-1",
        },
      },
    });

    console.log("✅ Pinecone index created:");
    console.log(indexName);

    console.log("================================");
    console.log("PINECONE SETUP COMPLETED");
    console.log("================================");

  } catch (error) {
    console.error("❌ Pinecone setup failed:");
    console.error(error.message);
  }
}

setupPinecone();