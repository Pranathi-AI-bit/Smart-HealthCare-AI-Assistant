const fs = require("fs");
const path = require("path");

const inputFolder = path.join(__dirname, "extracted");
const outputFolder = path.join(__dirname, "chunks");

const CHUNK_SIZE = 1000;
const CHUNK_OVERLAP = 200;

function createChunks(text) {
  const chunks = [];

  let start = 0;

  while (start < text.length) {
    let end = start + CHUNK_SIZE;

    let chunk = text.slice(start, end);

    // Try to avoid cutting a sentence in the middle
    if (end < text.length) {
      const lastPeriod = chunk.lastIndexOf(".");
      const lastNewLine = chunk.lastIndexOf("\n");

      const splitPoint = Math.max(
        lastPeriod,
        lastNewLine
      );

      if (splitPoint > CHUNK_SIZE * 0.5) {
        chunk = chunk.slice(0, splitPoint + 1);
        end = start + chunk.length;
      }
    }

    chunk = chunk.trim();

    if (chunk.length > 0) {
      chunks.push(chunk);
    }

    start = end - CHUNK_OVERLAP;

    if (start < 0) {
      start = 0;
    }

    if (end >= text.length) {
      break;
    }
  }

  return chunks;
}

function main() {
  if (!fs.existsSync(outputFolder)) {
    fs.mkdirSync(outputFolder);
  }

  const files = fs.readdirSync(inputFolder);

  const textFiles = files.filter(
    (file) => file.toLowerCase().endsWith(".txt")
  );

  console.log("================================");
  console.log("TEXT CHUNKING STARTED");
  console.log("================================");

  for (const file of textFiles) {
    const inputPath = path.join(inputFolder, file);

    const text = fs.readFileSync(
      inputPath,
      "utf8"
    );

    console.log("\nProcessing:", file);
    console.log("Characters:", text.length);

    const chunks = createChunks(text);

    const outputFileName =
      path.basename(file, ".txt") + "_chunks.json";

    const outputPath = path.join(
      outputFolder,
      outputFileName
    );

    const chunkData = chunks.map(
      (chunk, index) => ({
        chunk_id: `${path.basename(
          file,
          ".txt"
        )}_${index + 1}`,

        source: file,

        chunk_number: index + 1,

        text: chunk,
      })
    );

    fs.writeFileSync(
      outputPath,
      JSON.stringify(
        chunkData,
        null,
        2
      ),
      "utf8"
    );

    console.log("Chunks created:", chunks.length);
    console.log("Saved:", outputFileName);
  }

  console.log("\n================================");
  console.log("TEXT CHUNKING COMPLETED");
  console.log("================================");
}

main();