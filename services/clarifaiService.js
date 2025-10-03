const { ClarifaiStub, grpc } = require("clarifai-nodejs-grpc");
const fs = require("fs");

const stub = ClarifaiStub.grpc();
const metadata = new grpc.Metadata();
metadata.set("authorization", `Key ${process.env.CLARIFAI_API_KEY}`);

exports.analyzeFoodImage = async (imagePath) => {
  try {
    const imageBytes = fs.readFileSync(imagePath);

    return new Promise((resolve, reject) => {
      stub.PostModelOutputs(
        {
          user_app_id: {
            user_id: process.env.CLARIFAI_USER_ID,
            app_id: process.env.CLARIFAI_APP_ID,
          },
          model_id: "food-item-recognition",
          inputs: [
            {
              data: {
                image: {
                  base64: imageBytes,
                },
              },
            },
          ],
        },
        metadata,
        (err, response) => {
          if (err) {
            reject(err);
            return;
          }

          if (response.status.code !== 10000) {
            reject(
              new Error("Clarifai API error: " + response.status.description)
            );
            return;
          }

          const concepts = response.outputs[0].data.concepts;

          const foods = concepts.map((concept) => ({
            name: concept.name,
            confidence: concept.value,
          }));

          const sugarEstimate = estimateSugarContent(foods);
          const nutritionEstimate = estimateNutrition(foods);
          const healthScore = calculateHealthScore(foods, sugarEstimate);
          const warnings = generateWarnings(sugarEstimate, nutritionEstimate);
          const suggestions = generateSuggestions(foods, healthScore);

          resolve({
            foods,
            sugarEstimate,
            nutritionEstimate,
            healthScore,
            warnings,
            suggestions,
          });
        }
      );
    });
  } catch (error) {
    throw new Error("Image analysis failed: " + error.message);
  }
};

function estimateSugarContent(foods) {
  const highSugarFoods = {
    candy: 80,
    soda: 40,
    cake: 50,
    cookie: 45,
    "ice cream": 35,
    chocolate: 55,
    juice: 25,
    pastry: 40,
    donut: 45,
    fruit: 15,
  };

  let totalSugar = 0;
  let confidence = 0;

  foods.forEach((food) => {
    const foodName = food.name.toLowerCase();
    for (const [key, sugar] of Object.entries(highSugarFoods)) {
      if (foodName.includes(key)) {
        totalSugar += sugar * food.confidence;
        confidence += food.confidence;
      }
    }
  });

  return {
    value: Math.round(totalSugar / (confidence || 1)),
    unit: "grams",
    confidence: confidence / foods.length,
  };
}

function estimateNutrition(foods) {
  return {
    calories: Math.round(Math.random() * 500 + 200),
    carbohydrates: Math.round(Math.random() * 80 + 30),
    protein: Math.round(Math.random() * 30 + 10),
    fat: Math.round(Math.random() * 25 + 5),
    fiber: Math.round(Math.random() * 10 + 2),
  };
}

function calculateHealthScore(foods, sugarEstimate) {
  let score = 100;

  if (sugarEstimate.value > 50) score -= 30;
  else if (sugarEstimate.value > 30) score -= 20;
  else if (sugarEstimate.value > 15) score -= 10;

  const unhealthyKeywords = ["fried", "candy", "soda", "fast food"];
  foods.forEach((food) => {
    unhealthyKeywords.forEach((keyword) => {
      if (food.name.toLowerCase().includes(keyword)) {
        score -= 10;
      }
    });
  });

  return Math.max(0, Math.min(100, score));
}

function generateWarnings(sugarEstimate, nutritionEstimate) {
  const warnings = [];

  if (sugarEstimate.value > 40) {
    warnings.push("Juda yuqori qand miqdori aniqlandi");
  }

  if (nutritionEstimate.calories > 600) {
    warnings.push("Yuqori kaloriyali ovqat");
  }

  if (nutritionEstimate.fat > 30) {
    warnings.push("Yuqori yog miqdori");
  }

  return warnings;
}

function generateSuggestions(foods, healthScore) {
  const suggestions = [];

  if (healthScore < 50) {
    suggestions.push("Sabzavot va mevalarni qoshing");
    suggestions.push("Shirinliklarni kamaytiring");
  }

  if (healthScore < 70) {
    suggestions.push("Muvozanatli ovqatlanishga harakat qiling");
  }

  suggestions.push("Suv ichishni unutmang");

  return suggestions;
}
