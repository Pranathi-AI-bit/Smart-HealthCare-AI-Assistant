require("dotenv").config({
  path: "../.env"
});

const fs = require("fs");
const path = require("path");
const { Pinecone } = require("@pinecone-database/pinecone");

// ===============================
// ENVIRONMENT VARIABLES
// ===============================

const apiKey = process.env.PINECONE_API_KEY;
const indexName = process.env.PINECONE_INDEX_NAME;

if (!apiKey) {
  throw new Error("PINECONE_API_KEY is missing from .env");
}

if (!indexName) {
  throw new Error("PINECONE_INDEX_NAME is missing from .env");
}

// ===============================
// PINECONE CONNECTION
// ===============================

const pc = new Pinecone({
  apiKey: apiKey,
});

const index = pc.index({
  name: indexName,
});

// ===============================
// EMBEDDINGS FOLDER
// ===============================

const embeddingsFolder = path.join(
  __dirname,
  "embeddings"
);

// ===============================
// UPLOAD ONE FILE
// ===============================

async function uploadFile(fileName) {
  const filePath = path.join(
    embeddingsFolder,
    fileName
  );

  const records = JSON.parse(
    fs.readFileSync(filePath, "utf8")
  );

  console.log("================================");
  console.log("Uploading:", fileName);
  console.log("Records:", records.length);
  console.log("================================");

  const batchSize = 50;

  for (
    let i = 0;
    i < records.length;
    i += batchSize
  ) {
    const batch = records.slice(
      i,
      i + batchSize
    );

    const vectors = batch.map((record) => ({
      id: record.chunk_id,
      values: record.embedding,
      metadata: {
        source: record.source,
        chunk_number: record.chunk_number,
        text: record.text,
      },
    }));

    // Check batch
    if (vectors.length === 0) {
      console.log("⚠️ Empty batch. Skipping...");
      continue;
    }

    // IMPORTANT:
    // Current Pinecone SDK format
    await index.upsert({
      records: vectors,
      namespace: "smart-care",
    });

    console.log(
      `✅ Uploaded ${Math.min(
        i + batchSize,
        records.length
      )}/${records.length}`
    );
  }
}

// ===============================
// MAIN
// ===============================

async function main() {
  try {
    console.log("================================");
    console.log("PINECONE EMBEDDING UPLOAD");
    console.log("================================");

    console.log("Index:", indexName);
    console.log("Namespace: smart-care");

    const files = fs
      .readdirSync(embeddingsFolder)
      .filter((file) =>
        file.endsWith("_embeddings.json")
      );

    console.log("\nEmbedding files found:");
    console.log(files);

    if (files.length === 0) {
      throw new Error(
        "No embedding files found."
      );
    }

    for (const file of files) {
      await uploadFile(file);
    }

    console.log("\n================================");
    console.log("✅ PINECONE UPLOAD COMPLETED");
    console.log("================================");

  } catch (error) {
    console.error("\n❌ Pinecone upload failed:");
    console.error(error.message);

    if (error.stack) {
      console.error(error.stack);
    }
  }
}

main();