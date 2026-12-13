import express from "express";
import dotenv from "dotenv";
// import { GoogleGenAI } from "@google/genai";
import { ChatGoogle } from "@langchain/google";
import { ChatGroq } from "@langchain/groq";

dotenv.config();
const app = express();

app.use(express.json());

// const ai = new GoogleGenAI({
//     apiKey:process.env.GEMINI_API_KEY
// });

// async function main(){
// const stream = await ai.interactions.create({
//   model: "gemini-3.8-flash",
//   input: "Explain how AI works",
//   stream: true,
// });

// // console.log("steam",typeof stream);

// for await (const event of stream) {
//     if (event.event_type === "step.delta") {
//         if (event.delta.type === "text") {
//             process.stdout.write(event.delta.text);
//         }
//     }
// }
// }

// main();

app.post("/api/v1/chatbot", async (req, res) => {
  const { prompt } = req.body;

const ai = new ChatGroq({
   model: "openai/gpt-oss-120b",
});

const result = await ai.invoke([
  {
    role:"system",
    content:"you are a cricket analyst and expert please dont give me result if asking any question outside the cricket you have to answer only cricket related doubts"
  },
  {
    role:"human",
    content:prompt
  }
]);

return res.json({
  data:result.content
})
 
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log("server is running on PORT:", PORT);
});
