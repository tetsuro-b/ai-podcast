import { NextRequest, NextResponse } from "next/server";
import { getGeminiModel } from "@/lib/vertex";

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const audioFile = formData.get("audio") as File;
    const history = formData.get("history") as string;

    if (!audioFile) {
      return NextResponse.json({ error: "No audio file provided" }, { status: 400 });
    }

    const buffer = await audioFile.arrayBuffer();
    const base64Audio = Buffer.from(buffer).toString("base64");

    const model = getGeminiModel("gemini-1.5-flash-001");

    const chatHistory = history ? JSON.parse(history) : [];
    
    const chat = model.startChat({
      history: chatHistory,
    });

    const result = await chat.sendMessage([
      {
        inlineData: {
          mimeType: "audio/webm",
          data: base64Audio,
        },
      },
      { text: "Please respond to this audio input as a friendly podcast co-host. Keep it concise." }
    ]);

    const response = await result.response;
    const text = response.candidates?.[0].content.parts[0].text || "";

    return NextResponse.json({ text });
  } catch (error) {
    console.error("Error processing audio:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
