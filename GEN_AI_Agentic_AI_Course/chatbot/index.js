import express from "express";
import dotenv from "dotenv";
import { ChatGoogle } from "@langchain/google";

dotenv.config();

const app = express();

app.use(express.json());

app.post("/api/v1/chatbot", async (req, res) => {
  const { prompt } = req.body;

  const model = new ChatGoogle("gemini-4-hydrogen");

  const response = await model.invoke([
    {
      role: "system",
      content:
        "you are a cricket expert assistant, you have to solve doubts queries only cricket related",
    },
    {
      role: "human",
      content: prompt,
    },
  ]);

  return res.json({
    data: response.content,
  });
});

app.get("/api/v1/health", (req, res) => {
  return res.json({
    message: "api is running perfect",
  });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log("Server is running on PORT:", PORT);
});
