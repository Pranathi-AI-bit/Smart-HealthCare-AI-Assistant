const fs = require("fs");
const path = require("path");
const pdfParse = require("pdf-parse");

const documentsFolder = path.join(__dirname, "documents");
const outputFolder = path.join(__dirname, "extracted");

async function extractPDF(fileName) {
  try {
    const pdfPath = path.join(documentsFolder, fileName);

    console.log("================================");
    console.log("Reading:", fileName);
    console.log("================================");

    const dataBuffer = fs.readFileSync(pdfPath);

    const data = await pdfParse(dataBuffer);

    console.log("Pages:", data.numpages);
    console.log("Characters:", data.text.length);

    return data.text;
  } catch (error) {
    console.error("PDF extraction failed:", fileName);
    console.error(error.message);

    return "";
  }
}

async function main() {
  if (!fs.existsSync(outputFolder)) {
    fs.mkdirSync(outputFolder);
  }

  const files = fs.readdirSync(documentsFolder);

  const pdfFiles = files.filter(
    (file) =>
      file.toLowerCase().endsWith(".pdf") &&
      !file.startsWith("~$")
  );

  console.log("PDF files found:");
  console.log(pdfFiles);

  for (const file of pdfFiles) {
    const text = await extractPDF(file);

    if (!text) {
      continue;
    }

    const outputFileName =
      path.basename(file, ".pdf") + ".txt";

    const outputPath = path.join(
      outputFolder,
      outputFileName
    );

    fs.writeFileSync(
      outputPath,
      text,
      "utf8"
    );

    console.log("✅ Saved:", outputFileName);
  }

  console.log("================================");
  console.log("PDF TEXT EXTRACTION COMPLETED");
  console.log("================================");
}

main();