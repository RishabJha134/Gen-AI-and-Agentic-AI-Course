import express from "express";
import dotenv from "dotenv";
import { ChatGroq } from "@langchain/groq";

import { Client } from "@modelcontextprotocol/client";
import { StdioClientTransport } from "@modelcontextprotocol/client/stdio";

dotenv.config();

const PORT = process.env.PORT || 3000;

const app = express();

app.use(express.json());

const llm = new ChatGroq({
  model: "openai/gpt-oss-120b",
});

const client = new Client({
  name: "client",
  version: "1.0.0",
});

async function start() {
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: ["./server.js"],
  });

  await client.connect(transport);

  const { tools } = await client.listTools();

  console.log("tools:", tools);

  const modelWithTools = llm.bindTools(
    tools.map((t) => ({
      type: "function",
      function: {
        name: t.name,
        description: t.description,
        parameters: t.inputSchema,
      },
    })),
  );

  app.post("/chat", async (req, res) => {
    const { prompt } = req.body;

    const response = await modelWithTools.invoke([
      {
        role: "user",
        content: prompt,
      },
    ]);

    console.log("response:",response);

    if (response.tool_calls.length) {
      const tool = response.tool_calls[0];
      const result = await client.callTool({
        name: tool.name,
        arguments: tool.args,
      });

      return res.json(result.content[0].text);
    } else {
      return res.json(response.content);
    }
  });

  app.listen(PORT, async (req, res) => {
    console.log("server is running on PORT: ", PORT);
  });
}

start();
