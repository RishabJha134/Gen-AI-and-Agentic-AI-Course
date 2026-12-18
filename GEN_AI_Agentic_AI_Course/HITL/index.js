import express from "express";
import dotenv from "dotenv";
import {
  Command,
  interrupt,
  MemorySaver,
  StateGraph,
  StateSchema,
} from "@langchain/langgraph";
import z from "zod";
import { ChatGroq } from "@langchain/groq";
import { randomUUID } from "node:crypto";

dotenv.config();

const app = express();

app.use(express.json());

const checkpointer = new MemorySaver();

const customState = new StateSchema({
  prompt: z.string(),
  approvalRequires: z.boolean(),
  aiResponse: z.string(),
  approved: z.boolean(),
  result: z.string(),
});

const model = new ChatGroq({
  model: "openai/gpt-oss-120b",
});

const agent = async (state) => {
  const result = await model.invoke([
    {
      role: "system",
      content: `you are a helpful assistant.
    if the user is greeting or asking a normal question,
    response normally and set approvalRequires to false.
    
    if the request requires a senstive external action, such as sending an email or deleting the file,
    then set approvalRequires to true.
    
    return JSON with:
    {
    "response":"your response",
    "approvalRequires": true or false
    }
    `,
    },
    {
      role: "user",
      content: state.prompt,
    },
  ]);

  const parsed = JSON.parse(result.content);

  return {
    aiResponse: parsed.response,
    approvalRequires: parsed.approvalRequires,
  };
};

const approvalNode = async (state) => {
  const answer = interrupt({
    message: "Do you approve this action?",
    prompt: state.prompt,
    aiResponse: state.aiResponse,
  });

  return {
    approved: String(answer).trim().toLowerCase() === "yes",
  };
};

const actionNode = async (state) => {
  if (state.approved) {
    return {
      result: `action approved`,
    };
  }

  return {
    result: "action reject by human",
  };
};

async function shouldContinue(state) {
  if (state.approvalRequires) {
    return "approval";
  }

  return "__end__";
}

const graph = new StateGraph(customState)
  .addNode("agent", agent)
  .addNode("approval", approvalNode)
  .addNode("action", actionNode)
  .addEdge("__start__", "agent")
  .addConditionalEdges("agent", shouldContinue)
  .addEdge("approval", "action")
  .addEdge("action", "__end__")
  .compile({
    checkpointer,
  });

app.post("/chat", async (req, res) => {
  const { prompt } = req.body;
  console.log("prompt:",prompt)
  const threadId = randomUUID();

  const result = await graph.invoke(
    {
      prompt,
    },
    {
      configurable: { thread_id: threadId },
    },
  );

  return res.json({
    threadId,
    result: result.result,
    ai: result.aiResponse,
  });
});

app.post("/chat/resume", async (req, res) => {
  const { threadId, answer } = req.body;

  const result = await graph.invoke(
    new Command({
      resume: String(answer),
    }),
    {
      configurable: { thread_id: threadId },
    },
  );

  console.log("result:",result);

  return res.json({
    threadId,
    result: result.result,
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
