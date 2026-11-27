
const fs = require("fs");
const path = require("path");

const { PDFParse } = require("pdf-parse");

/*
  ========================================
  SMART CARE - DOCUMENT SERVICE
  ========================================
  Purpose:
  Read an uploaded medical PDF
  and extract its text.
*/

async function extractTextFromPDF(filePath) {
  if (!filePath) {
    throw new Error("PDF file path is missing.");
  }

  const absolutePath = path.resolve(filePath);

  if (!fs.existsSync(absolutePath)) {
    throw new Error("PDF file not found.");
  }

  console.log("================================");
  console.log("📄 SMART CARE PDF EXTRACTION");
  console.log("================================");
  console.log("File:", absolutePath);

  try {
    const pdfBuffer = fs.readFileSync(absolutePath);

    console.log("📖 Reading PDF...");

    // Create PDF parser
    const parser = new PDFParse({
      data: pdfBuffer,
    });

    // Extract text
    const result = await parser.getText();

    const extractedText = result.text?.trim() || "";

    console.log("✅ PDF text extraction successful.");
    console.log("📄 Pages:", result.total);
    console.log(
      "📝 Extracted characters:",
      extractedText.length
    );

    // Release parser resources
    await parser.destroy();

    if (!extractedText) {
      throw new Error(
        "No readable text was found in the PDF."
      );
    }

    return {
      success: true,
      pages: result.total,
      text: extractedText,
    };
  } catch (error) {
    console.error("❌ PDF extraction failed:");
    console.error(error.message);

    throw error;
  }
}

module.exports = {
  extractTextFromPDF,
};

