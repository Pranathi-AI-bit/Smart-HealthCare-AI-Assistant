
require("dotenv").config();

const {
  searchMedicalWeb,
} = require("./services/webSearchService");

async function testWebSearch() {
  try {

    console.log("================================");
    console.log("🧪 TESTING TAVILY WEB SEARCH");
    console.log("================================");

    const result =
      await searchMedicalWeb(
        "What is a headache?"
      );

    console.log(
      "================================"
    );

    console.log(
      "✅ SEARCH TEST SUCCESS"
    );

    console.log(
      "Number of results:",
      result.results.length
    );

    result.results.forEach(
      (item, index) => {

        console.log(
          `\nResult ${index + 1}`
        );

        console.log(
          "Title:",
          item.title
        );

        console.log(
          "URL:",
          item.url
        );

        console.log(
          "Score:",
          item.score
        );
      }
    );

  } catch (error) {

    console.error(
      "❌ SEARCH TEST FAILED"
    );

    console.error(
      error.message
    );
  }
}

testWebSearch();

