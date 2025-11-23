
import { GoogleGenAI, Type } from "@google/genai";
import { LessonContent, QuizQuestion, PracticeProblem, ChatMessage, LessonVisual } from "../types";

const apiKey = process.env.API_KEY || '';
const ai = new GoogleGenAI({ apiKey });

const modelName = "gemini-2.5-flash";
const imageModelName = "gemini-2.5-flash-image";

// Critical helper to fix common AI JSON LaTeX errors where backslashes are eaten
const repairMalformedJson = (text: string): string => {
  let fixed = text;
  
  // Helper to fix specific commands if they lack a preceding backslash
  const fixCommand = (cmd: string) => {
    // Matches the command not preceded by \ or a letter
    const regex = new RegExp(`(^|[^a-zA-Z\\\\])(${cmd})`, 'g');
    fixed = fixed.replace(regex, '$1\\\\$2');
  };

  // Standard LaTeX commands
  fixCommand('text');
  fixCommand('textbf');
  fixCommand('textit');
  fixCommand('frac');
  fixCommand('sqrt');
  fixCommand('cdot');
  fixCommand('left');
  fixCommand('right');
  fixCommand('rightarrow');
  fixCommand('ce'); // Chemical equation
  fixCommand('pu'); // Physical unit

  // Greek letters (common in chemistry)
  fixCommand('alpha');
  fixCommand('beta');
  fixCommand('gamma');
  fixCommand('delta');
  fixCommand('pi');
  fixCommand('sigma');
  fixCommand('omega');
  fixCommand('Delta');

  // Fix known specific broken patterns
  fixed = fixed.replace(/(^|[^a-zA-Z\\])ext\{/g, '$1\\\\text{');
  fixed = fixed.replace(/(^|[^a-zA-Z\\])ightarrow/g, '$1\\\\rightarrow');
  fixed = fixed.replace(/(^|[^a-zA-Z\\])eft/g, '$1\\\\left');
  fixed = fixed.replace(/(^|[^a-zA-Z\\])rac\{/g, '$1\\\\frac{');

  // FIX ISOTOPES: \text{^12_6 C} -> {}^{12}_{6}\text{C}
  // The AI often tries to put math superscript/subscript inside \text, which fails or renders red.
  fixed = fixed.replace(/\\text\{\^([0-9A-Za-z]+)_([0-9A-Za-z]+)\s*([A-Za-z]+)\}/g, '{}^{$1}_{$2}\\\\text{$3}');
  
  // General clean up: remove markdown code blocks if present
  fixed = fixed.replace(/```json\n?|```/g, '').trim();

  return fixed;
};

const parseJSON = <T>(text: string): T => {
  const cleaned = repairMalformedJson(text);
  try {
    return JSON.parse(cleaned);
  } catch (e) {
    console.error("JSON Parse Error. Cleaned text snippet:", cleaned.substring(0, 200));
    // Fallback: try to parse the original just in case our repair broke valid JSON (unlikely but safe)
    try {
      return JSON.parse(text.replace(/```json\n?|```/g, '').trim());
    } catch (e2) {
      throw e;
    }
  }
};

export const generateLesson = async (topicTitle: string, subTopicTitle: string): Promise<LessonContent> => {
  const prompt = `
    Készíts egy RÉSZLETES, FELSŐFOKÚ (Emelt szintű érettségi) mélységű kémia tananyagot a következő témában: "${subTopicTitle}" (Főtéma: ${topicTitle}).
    
    KÖVETELMÉNYEK:
    1. **Tartalom**: 
       - Használj pontos tudományos szakkifejezéseket.
       - Térj ki a kivételekre, molekulaszerkezeti okokra.
       - Formázás: Használj címsorokat (###, ####), felsorolásokat, és táblázatokat ha szükséges.
    
    2. **Reakcióegyenletek és Képletek (KRITIKUS FONTOSSÁGÚ)**:
       - MINDEN kémiai egyenletet LaTeX formátumban írj, $ jelek közé zárva!
       - **IZOTÓPOK**: Izotópok jelölésére használd ezt a formátumot: "$\{}^{12}_{6}\\\\text{C\}$" (NE használd a \\text{^12_6 C} formátumot!)
       - A JSON válaszban a backslash karaktereket DUPLÁN kell írni! (pl. \\\\text{}, \\\\rightarrow). 
    
    3. **Vizuális elemek**:
       - Generálj 1-3 db vizuális elemet.
       - **EGYSZERŰ MOLEKULÁK**: Ha a téma egy konkrét molekuláról szól (pl. benzol, metán), használd a SMILES formátumot! ('type': 'smiles').
       - **ÖSSZETETT ÁBRÁK**: Minden más esetben (reakció mechanizmus, grafikon) kérj képgenerálást! ('type': 'image_prompt').
         - **FONTOS**: A 'content' mezőben írd le angolul az ábrát. 
         - Tedd hozzá: "Use minimal text. Labels must be in HUNGARIAN."
         - Ne kérj túl sok szöveget az ábrára, mert az torzulhat.
    
    A válaszod JSON formátumú legyen:
    {
      "title": "Cím",
      "summary": "Rövid összefoglaló",
      "content": "A teljes tananyag markdown formátumban. Táblázatok markdown formátumban (|...|).",
      "visuals": [
        {
          "id": "0",
          "type": "image_prompt",
          "content": "A clear, simple diagram of... . Labels: [list main labels in Hungarian].",
          "caption": "Ábra aláírása"
        }
      ]
    }
  `;

  const responseSchema = {
    type: Type.OBJECT,
    properties: {
      title: { type: Type.STRING },
      summary: { type: Type.STRING },
      content: { type: Type.STRING },
      visuals: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            id: { type: Type.STRING },
            type: { type: Type.STRING, enum: ["smiles", "image_prompt"] },
            content: { type: Type.STRING },
            caption: { type: Type.STRING },
          },
          required: ["id", "type", "content", "caption"],
        },
      },
    },
    required: ["title", "summary", "content", "visuals"],
  };

  try {
    const response = await ai.models.generateContent({
      model: modelName,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: responseSchema,
        systemInstruction: "Emelt szintű kémia tanár vagy. LaTeX képleteket használsz ($...$) duplán escaped backslashekkel.",
      },
    });

    if (response.text) {
      return parseJSON<LessonContent>(response.text);
    }
    throw new Error("Empty response from AI");
  } catch (error) {
    console.error("Error generating lesson:", error);
    throw error;
  }
};

// Generates a raster image from a text description
export const generateDiagramImage = async (prompt: string): Promise<string | null> => {
  const timeoutMs = 45000; // Increased to 45 seconds

  const generateAttempt = async () => {
    // Enhanced prompt engineering to fix "funny text" issues
    const enhancedPrompt = `
      ${prompt}
      
      STRICT VISUAL REQUIREMENTS:
      - Style: High-quality scientific textbook illustration. Vector art style, flat design.
      - Background: Pure white. High contrast black lines.
      - Typography: Labels must be in HUNGARIAN. Use clear, bold, sans-serif fonts (like Arial). Use LARGE font sizes.
      - Text Quality: Ensure text is legible, correctly spelled, and not distorted. Avoid "alien" gibberish text. Minimal labels.
      - Complexity: Keep the layout clean and organized. Do not overcrowd.
    `;
    
    const response = await ai.models.generateContent({
      model: imageModelName,
      contents: { parts: [{ text: enhancedPrompt }] },
      config: {}
    });

    if (response.candidates?.[0]?.content?.parts) {
      for (const part of response.candidates[0].content.parts) {
        if (part.inlineData && part.inlineData.data) {
          return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
        }
      }
    }
    return null;
  };

  // Try twice
  for (let i = 0; i < 2; i++) {
    try {
      const timeoutPromise = new Promise<null>((_, reject) => {
        setTimeout(() => reject(new Error("Image generation timed out")), timeoutMs);
      });
      
      const result = await Promise.race([generateAttempt(), timeoutPromise]);
      if (result) return result;
    } catch (e) {
      console.warn(`Image generation attempt ${i+1} failed`, e);
      if (i === 1) return null; // Return null after last attempt fails
    }
  }
  return null;
};

export const generateQuiz = async (topicTitle: string): Promise<QuizQuestion[]> => {
  const prompt = `
    Készíts 5 db NEHÉZ, EMELT SZINTŰ érettségi típusú feleletválasztós kémia tesztkérdést: "${topicTitle}".
    
    Minden LaTeX parancsot dupla backslash-el írj (\\\\text{}, \\\\ce{})!
    
    JSON válasz:
    [{
      "question": "Kérdés szövege ($LaTeX$)",
      "options": ["A", "B", "C", "D"],
      "correctIndex": 0,
      "explanation": "Részletes magyarázat"
    }]
  `;

  const responseSchema = {
    type: Type.ARRAY,
    items: {
      type: Type.OBJECT,
      properties: {
        question: { type: Type.STRING },
        options: { type: Type.ARRAY, items: { type: Type.STRING } },
        correctIndex: { type: Type.INTEGER },
        explanation: { type: Type.STRING },
      },
      required: ["question", "options", "correctIndex", "explanation"],
    },
  };

  try {
    const response = await ai.models.generateContent({
      model: modelName,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: responseSchema,
      },
    });

    if (response.text) {
      return parseJSON<QuizQuestion[]>(response.text);
    }
    throw new Error("Empty response from AI");
  } catch (error) {
    console.error("Error generating quiz:", error);
    throw error;
  }
};

export const generatePracticeProblem = async (topicTitle: string): Promise<PracticeProblem> => {
  const prompt = `
    Generálj egy ÖSSZETETT, EMELT SZINTŰ számítási vagy elemző feladatot: "${topicTitle}".
    
    KÖVETELMÉNYEK:
    1. Képletek: Minden kémiai képletet és egyenletet LaTeX-ben írj ($...$), DUPLA BACKSLASH-el (\\\\text{})!
    2. Vizuális: Ha szükséges ábra, 'image_prompt'-ot generálj, amiben angolul leírod az ábrát.
       - Add hozzá: "Labels must be in HUNGARIAN. Keep text minimal and clear."
    
    JSON válasz:
    {
      "problem": "Feladat szövege (LaTeX-szel)",
      "hint": "Rövid segítség",
      "solution": "Végeredmény",
      "stepByStep": ["1. lépés...", "2. lépés..."],
      "visual": { "type": "image_prompt", ... }
    }
  `;

  const responseSchema = {
    type: Type.OBJECT,
    properties: {
      problem: { type: Type.STRING },
      hint: { type: Type.STRING },
      solution: { type: Type.STRING },
      stepByStep: { type: Type.ARRAY, items: { type: Type.STRING } },
      visual: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          type: { type: Type.STRING, enum: ["smiles", "image_prompt"] },
          content: { type: Type.STRING },
          caption: { type: Type.STRING },
        },
        nullable: true,
      },
    },
    required: ["problem", "hint", "solution", "stepByStep"],
  };

  try {
    const response = await ai.models.generateContent({
      model: modelName,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: responseSchema,
      },
    });

    if (response.text) {
      return parseJSON<PracticeProblem>(response.text);
    }
    throw new Error("Empty response from AI");
  } catch (error) {
    console.error("Error generating problem:", error);
    throw error;
  }
};

export const chatWithTutor = async (context: string, userMessage: string, history: ChatMessage[]): Promise<string> => {
  const historyText = history.map(h => `${h.role === 'user' ? 'Diák' : 'Tanár'}: ${h.text}`).join('\n');
  
  const prompt = `
    KONTEXTUS:
    ${context}

    EDDIGI BESZÉLGETÉS:
    ${historyText}

    A DIÁK ÚJ KÉRDÉSE:
    ${userMessage}

    Válaszolj. Ha képletet írsz, használd a LaTeX formátumot ($...$).
  `;

  try {
    const response = await ai.models.generateContent({
      model: modelName,
      contents: prompt,
      config: {
        systemInstruction: "Segítőkész magántanár vagy. LaTeX-et használsz.",
      },
    });

    return response.text || "Sajnos nem tudtam választ generálni.";
  } catch (error) {
    console.error("Chat error:", error);
    return "Hiba történt a válasz generálásakor.";
  }
};
