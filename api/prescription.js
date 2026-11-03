
import { GoogleGenerativeAI } from "@google/generative-ai";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({
      error: "Method not allowed",
    });
  }

  try {
    const { image, mimeType } = req.body || {};

    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({
        error: "Gemini API key is not configured on the server.",
      });
    }

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "application/pdf",
    ];

    if (
      typeof image !== "string" ||
      !allowedTypes.includes(mimeType)
    ) {
      return res.status(400).json({
        error: "Upload a valid JPG, PNG, or PDF prescription.",
      });
    }

    // Remove data URL prefix if present
    const base64 = image.replace(/^data:[^,]+,/, "");

    // Keep request comfortably within Vercel's payload limit
    if (
      !base64 ||
      base64.length > 4_200_000 ||
      !/^[A-Za-z0-9+/]*={0,2}$/.test(base64)
    ) {
      return res.status(413).json({
        error: "Prescription is too large or has invalid image data. Please upload a smaller file.",
      });
    }

    const genAI = new GoogleGenerativeAI(
      process.env.GEMINI_API_KEY
    );

    const model = genAI.getGenerativeModel({
      model: "gemini-3.5-flash",
      generationConfig: {
        temperature: 0.1,
        responseMimeType: "application/json",
      },
    });

    const prompt = `
You are a prescription OCR assistant.

Carefully examine the uploaded doctor's prescription.

Extract only medicines and instructions that are visibly
written in the prescription.

Return ONLY valid JSON in this structure:

{
  "medicines": [
    {
      "name": "Medicine name or Unclear",
      "strength": "Strength or Unclear",
      "dosage": "Dosage or Unclear",
      "frequency": "Frequency or Unclear",
      "duration": "Duration or Unclear",
      "confidence": 0
    }
  ]
}

IMPORTANT RULES:

1. Read handwritten and printed medicine names carefully.
2. Never invent or guess a medicine name.
3. Never invent dosage, frequency or duration.
4. Use "Unclear" for unreadable information.
5. Confidence must be a number from 0 to 100.
6. Confidence indicates OCR reading confidence,
   not medical correctness.
7. Extract only medicines actually written.
8. Do not diagnose or recommend medicines.
9. Return an empty medicines array if nothing is readable.
10. A qualified pharmacist or doctor must verify
    every extracted medicine and instruction.

Return valid JSON only.
`;

    const result = await model.generateContent([
      { text: prompt },
      {
        inlineData: {
          mimeType,
          data: base64,
        },
      },
    ]);

    const responseText = result.response.text();

    let parsed;

    try {
      parsed = JSON.parse(responseText);
    } catch {
      throw new Error("Gemini returned invalid JSON.");
    }

    if (!Array.isArray(parsed.medicines)) {
      throw new Error("Invalid medicine extraction response.");
    }

    const medicines = parsed.medicines.map((item) => ({
      name: String(item.name || "Unclear"),
      strength: String(item.strength || "Unclear"),
      dosage: String(item.dosage || "Unclear"),
      frequency: String(item.frequency || "Unclear"),
      duration: String(item.duration || "Unclear"),

      confidence:
        Number.isFinite(Number(item.confidence))
          ? Math.max(
              0,
              Math.min(100, Number(item.confidence))
            )
          : null,
    }));

    return res.status(200).json({
      success: true,
      medicines,
      message: "Prescription analysis completed. Please verify all extracted details.",
    });

  } catch (error) {
    console.error(
      "Prescription scanner error:",
      error.message
    );

    return res.status(500).json({
      error: "Could not analyze the prescription. Please try again.",
    });
  }
}
