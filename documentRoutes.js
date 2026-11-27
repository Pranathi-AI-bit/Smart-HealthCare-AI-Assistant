
const express = require("express");
const multer = require("multer");
const path = require("path");

const {
  extractTextFromPDF,
} = require("../services/documentService");

const {
  analyzeMedicalDocument,
} = require("../services/documentAnalysisService");

const router = express.Router();

/*
  ========================================
  SMART CARE - MEDICAL DOCUMENT UPLOAD
  ========================================
*/

// Upload folder
const uploadFolder = path.join(__dirname, "../uploads");

// File storage configuration
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadFolder);
  },

  filename: function (req, file, cb) {
    const uniqueName =
      Date.now() +
      "-" +
      Math.round(Math.random() * 1e9) +
      path.extname(file.originalname);

    cb(null, uniqueName);
  },
});

// Allowed file types
const fileFilter = (req, file, cb) => {
  const allowedTypes = [
    "application/pdf",
    "text/plain",
    "image/jpeg",
    "image/png",
    "image/jpg",
  ];

  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(
      new Error(
        "Only PDF, TXT, JPG, and PNG medical documents are allowed."
      ),
      false
    );
  }
};

// Multer configuration
const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024,
  },
});

/*
  ========================================
  POST /api/documents/upload
  ========================================
  Upload medical document
  ↓
  Extract PDF text
  ↓
  Analyze with Gemini
*/

router.post(
  "/upload",
  upload.single("document"),
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: "No document uploaded.",
        });
      }

      console.log("================================");
      console.log("📄 MEDICAL DOCUMENT UPLOAD");
      console.log("================================");

      console.log("Original Name:", req.file.originalname);
      console.log("Saved Name:", req.file.filename);
      console.log("File Type:", req.file.mimetype);
      console.log("File Size:", req.file.size);

      let extractedText = null;
      let pages = null;
      let analysis = null;

      /*
        ========================================
        STEP 1 — PDF TEXT EXTRACTION
        ========================================
      */

      if (req.file.mimetype === "application/pdf") {
        console.log("📖 PDF detected.");
        console.log("🔎 Extracting PDF text...");

        const result = await extractTextFromPDF(
          req.file.path
        );

        extractedText = result.text;
        pages = result.pages;

        console.log("✅ PDF text extracted successfully.");
        console.log("📄 Pages:", pages);
        console.log(
          "📝 Extracted characters:",
          extractedText.length
        );

        /*
          ========================================
          STEP 2 — GEMINI DOCUMENT ANALYSIS
          ========================================
        */

        console.log("🧠 Sending report to Gemini...");
        
        const analysisResult =
          await analyzeMedicalDocument(
            extractedText
          );

        analysis = analysisResult.analysis;

        console.log(
          "✅ Medical report analysis completed."
        );
      }

      /*
        ========================================
        RESPONSE
        ========================================
      */

      res.status(200).json({
        success: true,
        message:
          "Medical document uploaded and analyzed successfully.",

        document: {
          originalName: req.file.originalname,
          fileName: req.file.filename,
          fileType: req.file.mimetype,
          fileSize: req.file.size,
          path: req.file.path,

          pages: pages,
          extractedText: extractedText,

          analysis: analysis,
        },
      });
    } catch (error) {
      console.error(
        "❌ Document processing error:"
      );
      console.error(error.message);

      res.status(500).json({
        success: false,
        message: "Document processing failed.",
        error: error.message,
      });
    }
  }
);

module.exports = router;

