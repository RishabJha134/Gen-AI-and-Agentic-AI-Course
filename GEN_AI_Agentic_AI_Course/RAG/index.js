import express from "express";
import dotenv from "dotenv";

import { ChatGroq } from "@langchain/groq";
import { WeaviateStore } from "@langchain/weaviate";
import weaviate from "weaviate-client";
import { GoogleGenerativeAIEmbeddings } from "@langchain/google-genai";
import fs from "fs";
import { PDFParse } from "pdf-parse";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";

dotenv.config();

const app = express();

app.use(express.json());

const model = new ChatGroq({
  model: "openai/gpt-oss-120b",
});

const embeddings = new GoogleGenerativeAIEmbeddings({
  model: "gemini-embedding-001", // 3072 dimensions by default
  apiKey: process.env.GOOGLE_API_KEY,
});

// WEAVIATE CLOUD CONNECTION
const weaviateClient = await weaviate.connectToWeaviateCloud(
  process.env.WEAVIATE_URL,
  {
    authCredentials: new weaviate.ApiKey(process.env.WEAVIATE_API_KEY),
  },
);

// vector store:-
const vectorStore = new WeaviateStore(embeddings, {
  client: weaviateClient,
  indexName: "pdfDocument",
});

const upload = async () => {
  const pdfPath = "./knowledge.pdf";
  const buffer = fs.readFileSync(pdfPath);

  const pdfResult = new PDFParse({ data: buffer });

  const result = await pdfResult.getText();
  const text = result.text;

  console.log("Total extracted characters:", text.length);

console.log("Extracted PDF text:");
console.log(text.slice(0, 3000));

  const splitter = new RecursiveCharacterTextSplitter({
    chunkSize: 100,
    chunkOverlap: 1,
  });

  const docs = await splitter.createDocuments([text]);

  

  console.log("total chunks:", docs.length);

  await vectorStore.addDocuments(docs);

  console.log("documents uploaded successfully:");

  return {
    totalChunks: docs.length,
  };
};

app.post("/upload", async (req, res) => {
  const result = await upload();

  return res.json({
    success: true,
    message: "pdf uploaded successfully",
    ...result,
  });
});

app.post("/chat", async (req, res) => {
  const { prompt } = req.body;
  if (!prompt) {
    return res.status(400).json({
      message: "please provide a prompt",
    });
  }

  const docs = await vectorStore.similaritySearch(prompt, 5);
  const context = docs
    .map((doc) => {
      return doc.pageContent;
    })
    .join("\n\n");

console.log("Retrieved Documents:", docs);
console.log("Final Context:", context);


  const result = await model.invoke([
    {
      role: "system",
      content: `you are a rag assistant. answer using this context ${context}`,
    },
    {
      role: "human",
      content: prompt,
    },
  ]);

  return res.json({
    answer: result.content,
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






