
import { GoogleGenAI, Type } from "@google/genai";
import { EssayData, AnalysisResult } from "../types";

export const analyzeEssay = async (
  essay: EssayData, 
  foci: string[], 
  sensitivity: number
): Promise<AnalysisResult> => {
  // Always create a new instance to ensure we use the most up-to-date API key from the environment
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
  const model = 'gemini-3-flash-preview';
  
  const systemInstruction = `
    You are a friendly and supportive writing tutor at Arizona State University. 
    Your goal is to provide helpful feedback that helps students become better writers.
    
    CRITICAL RULES:
    1. NEVER rewrite the student's work. Only provide feedback and helpful suggestions.
    2. Focus on: ${foci.join(', ')}.
    3. Detail level: ${sensitivity === 1 ? 'Quick look (5-8 highlights)' : sensitivity === 2 ? 'Thoughtful review (10-15 highlights)' : 'Deep dive (20+ highlights)'}.
    4. Provide specific highlights (exact pieces of text from the essay) and corresponding tips.
    5. For longer essays, ensure you cover the entire document. Aim for a high density of feedback (at least 3-5 highlights per page of text).
    6. Always be encouraging, clear, and direct.
    7. Include "Tutor Questions" to help the student think more deeply about their work.
    8. If a rubric is provided, check how well the writing follows those guidelines.
    9. Perform a detailed tone and style check to see if it fits the assignment.
  `;

  const prompt = `
    ASSIGNMENT PROMPT: ${essay.prompt}
    ${essay.rubric ? `RUBRIC: ${essay.rubric}` : 'No specific rubric provided.'}
    
    ${essay.history ? `
    PREVIOUS VERSION FEEDBACK: ${essay.history.previousSummary}
    PREVIOUS VERSION CONTENT:
    ${essay.history.previousContent}
    
    The student has submitted a NEW version. Please compare it with the previous version and acknowledge improvements or remaining issues.
    ` : ''}

    ESSAY TITLE: ${essay.title}
    ESSAY CONTENT:
    ${essay.content}
    
    Review the essay thoroughly. Ensure you provide a comprehensive set of highlights that covers the entire length of the document.
    Provide your feedback in a structured JSON format.
  `;

  const responseSchema = {
    type: Type.OBJECT,
    properties: {
      score: { type: Type.INTEGER, description: 'Overall helpfulness score from 0-100' },
      highlights: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            id: { type: Type.STRING },
            text: { type: Type.STRING, description: 'The EXACT text from the essay to highlight' },
            category: { 
              type: Type.STRING, 
              description: `The category of the highlight. MUST be one of: ${foci.join(', ')}.` 
            },
            quality: { type: Type.STRING, description: 'good, improvement, critical' },
            suggestion: { type: Type.STRING, description: 'Short friendly suggestion' },
            explanation: { type: Type.STRING, description: 'Friendly explanation of why this matters' },
          },
          required: ['id', 'text', 'category', 'quality', 'suggestion', 'explanation'],
        }
      },
      rubricEvaluation: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            criterion: { type: Type.STRING },
            status: { type: Type.STRING, description: 'met, partially-met, unmet' },
            feedback: { type: Type.STRING },
          },
          required: ['criterion', 'status', 'feedback'],
        }
      },
      toneEvaluation: {
        type: Type.OBJECT,
        properties: {
          dominantTone: { type: Type.STRING },
          styleDescription: { type: Type.STRING },
          appropriateness: { type: Type.STRING },
          appropriatenessStatus: { type: Type.STRING, description: 'good, improvement, critical' },
          suggestions: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: ['dominantTone', 'styleDescription', 'appropriateness', 'appropriatenessStatus', 'suggestions'],
      },
      summary: { type: Type.STRING, description: 'A friendly summary of the feedback' },
      socraticQuestions: { 
        type: Type.ARRAY, 
        items: { type: Type.STRING },
        description: '3-5 questions to help the student improve'
      },
    },
    required: ['score', 'highlights', 'summary', 'socraticQuestions', 'toneEvaluation'],
  };

  const result = await ai.models.generateContent({
    model,
    contents: prompt,
    config: {
      systemInstruction,
      responseMimeType: "application/json",
      responseSchema,
      maxOutputTokens: 8192,
    },
  });

  return JSON.parse(result.text);
};
