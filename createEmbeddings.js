require("dotenv").config({
  path: "../.env"
});
const fs = require("fs");
const path = require("path");

const { GoogleGenAI } = require("@google/genai");

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

const chunksFolder = path.join(__dirname, "chunks");
const embeddingsFolder = path.join(
  __dirname,
  "embeddings"
);

async function createEmbedding(text) {
  const response = await ai.models.embedContent({
    model: "gemini-embedding-001",
    contents: text,
    config: {
      taskType: "RETRIEVAL_DOCUMENT",
      outputDimensionality: 768,
    },
  });

  return response.embeddings[0].values;
}

async function processFile(fileName) {
  const filePath = path.join(
    chunksFolder,
    fileName
  );

  const chunks = JSON.parse(
    fs.readFileSync(filePath, "utf8")
  );

  console.log("================================");
  console.log("Processing:", fileName);
  console.log("Total chunks:", chunks.length);
  console.log("================================");

  const embeddedChunks = [];

  for (let i = 0; i < chunks.length; i++) {
    const chunk = chunks[i];

    console.log(
      `Embedding ${i + 1}/${chunks.length}`
    );

    try {
      const vector = await createEmbedding(
        chunk.text
      );

      embeddedChunks.push({
        ...chunk,
        embedding: vector,
      });

    } catch (error) {
      console.error(
        "Embedding failed for chunk:",
        chunk.chunk_id
      );

      console.error(error.message);
    }
  }

  const outputFileName =
    fileName.replace(
      "_chunks.json",
      "_embeddings.json"
    );

  const outputPath = path.join(
    embeddingsFolder,
    outputFileName
  );

  fs.writeFileSync(
    outputPath,
    JSON.stringify(
      embeddedChunks,
      null,
      2
    ),
    "utf8"
  );

  console.log(
    "✅ Saved:",
    outputFileName
  );

  console.log(
    "Embedded chunks:",
    embeddedChunks.length
  );
}

async function main() {
  try {
    if (!process.env.GEMINI_API_KEY) {
      throw new Error(
        "GEMINI_API_KEY is missing from .env"
      );
    }

    if (!fs.existsSync(embeddingsFolder)) {
      fs.mkdirSync(embeddingsFolder);
    }

    const files = fs
      .readdirSync(chunksFolder)
      .filter(
        (file) =>
          file.endsWith("_chunks.json")
      );

    console.log(
      "Chunk files found:",
      files
    );

    for (const file of files) {
      await processFile(file);
    }

    console.log(
      "================================"
    );

    console.log(
      "EMBEDDINGS COMPLETED"
    );

    console.log(
      "================================"
    );

  } catch (error) {
    console.error(
      "Embedding process failed:"
    );

    console.error(error.message);
  }
}

main();