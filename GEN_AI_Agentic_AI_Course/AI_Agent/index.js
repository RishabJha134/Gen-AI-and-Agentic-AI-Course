import express from "express";
import dotenv from "dotenv";
// import { initChatModel } from "langchain";
import { createAgent, tool } from "langchain";
import { TavilySearch } from "@langchain/tavily";
import z from "zod";
import { ChatGoogle } from "@langchain/google";
import { ToolNode } from "@langchain/langgraph/prebuilt";
import { MessagesAnnotation, StateGraph } from "@langchain/langgraph";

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

const tools = [webSearchTool, sendMailTool];

const model = new ChatGoogle("gemini-4-hydrogen").bindTools(tools);

const toolNode = new ToolNode(tools);

const agentNode = async (state) => {
  const result = await model.invoke(state.messages);
  return {
    messages: [result],
  };
};

async function shouldWeContinue(state) {
  if (state.messages[state.messages.length - 1].tool_calls.length > 0) {
    return "tool_node";
  } else {
    return "__end__";
  }
}

const graph = new StateGraph(MessagesAnnotation)
  .addNode("agentNode", agentNode)
  .addNode("tool_node", toolNode)
  .addEdge("__start__", "agentNode")
  .addConditionalEdges("agentNode", shouldWeContinue)
  .addEdge("tool_node", "agentNode")
  .compile();

// var agent = createAgent({
//   model: "google:gemini-3.5-flash",
//   tools: [webSearchTool, sendMailTool],
// });

app.post("/api/v1/chatbot", async (req, res) => {
  const { prompt } = req.body;

  const result = await graph.invoke({
    messages: [{ role: "user", content: prompt }],
  });

  return res.json({
    data: result.messages[result.messages.length - 1].content,
    // data: result.messages,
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
