import { VertexAI } from "@google-cloud/vertexai";

// Initialize Vertex AI
// Note: This should only be used on the server-side
const project = process.env.GCP_PROJECT_ID;
const location = process.env.GCP_LOCATION || "us-central1";

const vertexAI = project ? new VertexAI({ project: project, location: location }) : null;

export const getGeminiModel = (modelName: string = "gemini-1.5-flash-001") => {
  if (!vertexAI) {
    throw new Error("Vertex AI not initialized. Check GCP_PROJECT_ID.");
  }
  return vertexAI.getGenerativeModel({ model: modelName });
};
