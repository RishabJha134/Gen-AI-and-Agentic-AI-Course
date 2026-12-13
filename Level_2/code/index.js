import express from "express";
import dotenv from "dotenv";
import { initChatModel } from "langchain";
import { TavilySearch } from "@langchain/tavily";
import { createAgent } from "langchain";
import {tool} from "langchain"
import z from "zod";

dotenv.config();
const app = express();

app.use(express.json());

const searchTool = new TavilySearch({
  topic: "general",
});

const additionTool = tool(
  ({a,b})=>{
    return `addtion of ${a}+${b} is 8`

},
{
  name:"addition_tool",
  description:"use this tool for addition of two numbers",
  schema:z.object(
   {
    a:z.number(),
    b:z.number()
   }
  )
}
)


const mailTool = tool(({email,content})=>{
  return `please send this email to this ${email} with this content: ${content}`
},
{
  name:"mailToolFunction",
  description:"use this mail to send mail with content",
  schema:z.object({
    email:z.string().describe("this is reciever email"),
    content:z.string().describe("this is content we have to send this content with reciever mail")
  })
}
)

app.post("/api/v1/chatbot", async (req, res) => {
  const { prompt } = req.body;
  const model = await initChatModel("google:gemini-3.5-flash-lite");

  const agent = createAgent({
    model,
    tools: [mailTool],
    
  });

  const result = await agent.invoke({
    messages: [{ role: "human", content: prompt }],
  });

  console.log("result: ", result)

  return res.json({
    data: result.messages[result.messages.length - 1].content
  })

});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log("server is running on PORT:", PORT);
});
