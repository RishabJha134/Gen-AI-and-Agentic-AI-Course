import express from "express";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";

dotenv.config();

const app = express();
const ai = new GoogleGenAI({});

app.use(express.json());

const PORT = process.env.PORT || 3000;

app.post("/api/v1/chatbot", async (req, res) => {
  const { prompt } = req.body;
       
  const interaction = await ai.interactions.create({
    model: "gemini-4-hydrogen",
    input: prompt,
  });

  console.log("interaction:", interaction.output_text);
  return res.json({
    data: interaction.output_text,
  });
});

app.listen(PORT, () => {
  console.log("server is running on PORT:", PORT);
});
