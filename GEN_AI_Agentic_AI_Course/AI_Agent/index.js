import express from "express";
import dotenv from "dotenv";
// import { initChatModel } from "langchain";
import { createAgent, tool } from "langchain";
import { TavilySearch } from "@langchain/tavily";
import z from "zod";

dotenv.config();

const app = express();

app.use(express.json());

const webSearchTool = new TavilySearch({
  tavilyApiKey: process.env.TAVILY_API_KEY,
});

const sendMailTool = tool(
  ({ receiver, content }) => {
    return `send this mail to the ${receiver} with this ${content}`;
  },
  {
    name: "mail_tool",
    description:
      "use this mail tool to send the email to the receiver with this content",
    schema: z.object({
      receiver: z.string().describe("this is receiver email id"),
      content: z
        .string()
        .describe("this is content which we have to send to the reciever"),
    }),
  },
);




var agent = createAgent({
  model: "google:gemini-3.5-flash",
  tools: [webSearchTool, sendMailTool],
});

app.post("/api/v1/chatbot", async (req, res) => {
  const { prompt } = req.body;

  const result = await agent.invoke({
    messages: [{ role: "user", content: prompt }],
  });


  return res.json({
    data: result.messages[result.messages.length-1].content,
    // data: result,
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
