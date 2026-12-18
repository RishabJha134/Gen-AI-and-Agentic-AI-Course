import express from "express";
import dotenv from "dotenv";
import { MemorySaver, StateGraph, StateSchema } from "@langchain/langgraph";
import z from "zod";
import { ChatGroq } from "@langchain/groq"

dotenv.config();

const app = express();

app.use(express.json());

const checkpointer = new MemorySaver();

const customState = new StateSchema({
  prompt:z.string(),
  approvalRequires:z.boolean(),
  aiResponse:z.string(),
  approved:z.boolean(),
  result:z.string()
})

const model = new ChatGroq({
  model:"openai/gpt-oss-120b",
})





const agent = async (state)=>{

}


const approvalNode = async (state)=>{

}

const actionNode = async (state)=>{

}

async function shouldContinue(state){
  if(state.approvalRequires){
    return "approval";
  }

  return "__end__"
}

const graph = new StateGraph(customState)
.addNode("agent",agent)
.addNode("approval",approvalNode)
.addNode("action",actionNode)
.addEdge("__start__","agent")
.addConditionalEdges("agent",shouldContinue)
.addEdge("approval","action")
.addEdge("action","__end__")
.compile({
  checkpointer
})


app.post("/api/v1/chatbot", async (req, res) => {
  const { prompt } = req.body;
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
