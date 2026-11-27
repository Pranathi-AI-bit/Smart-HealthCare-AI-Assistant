
const fs = require("fs");
const path = require("path");

async function testDocumentUpload() {
  try {
    // PDF file from Downloads folder
    const filePath = path.join(
      process.env.USERPROFILE,
      "Downloads",
      "Smart_Care_Sample_Blood_Report.pdf"
    );

    // Check whether PDF exists
    if (!fs.existsSync(filePath)) {
      console.log("❌ PDF file not found.");
      console.log("Expected file:");
      console.log(filePath);
      return;
    }

    const formData = new FormData();

    const fileBuffer = fs.readFileSync(filePath);

    const file = new File(
      [fileBuffer],
      "Smart_Care_Sample_Blood_Report.pdf",
      {
        type: "application/pdf",
      }
    );

    formData.append("document", file);

    console.log("================================");
    console.log("🧪 TESTING PDF DOCUMENT UPLOAD");
    console.log("================================");
    console.log("PDF:", filePath);

    const response = await fetch(
      "http://localhost:5000/api/documents/upload",
      {
        method: "POST",
        body: formData,
      }
    );

    const result = await response.json();

    console.log("Response:");
    console.log(result);

    if (result.success) {
      console.log("================================");
      console.log("✅ PDF UPLOAD SUCCESS");
      console.log("================================");

      console.log("📄 Pages:", result.document.pages);
      console.log(
        "📝 Extracted Text:",
        result.document.extractedText
      );
    } else {
      console.log("❌ PDF UPLOAD FAILED");
    }
  } catch (error) {
    console.error("❌ Test error:");
    console.error(error.message);
  }
}

testDocumentUpload();

