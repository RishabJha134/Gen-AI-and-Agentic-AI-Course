import express from "express";
import dotenv from "dotenv";
// import { initChatModel } from "langchain";
import { createAgent } from "langchain";
import { TavilySearch } from "@langchain/tavily";

dotenv.config();

const app = express();

app.use(express.json());

const webSearchTool = new TavilySearch({
  tavilyApiKey:process.env.TAVILY_API_KEY
})

var agent = createAgent({ model: "google:gemini-3.5-flash", tools:[webSearchTool] });


app.post("/api/v1/chatbot", async (req, res) => {
  const { prompt } = req.body;

  

  const result = await agent.invoke({
    messages: [{ role: "user", content: prompt }],
  });

  return res.json({
    data: result.messages[result.messages.length-1].content,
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
