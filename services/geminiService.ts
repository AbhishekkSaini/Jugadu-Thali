
import { GoogleGenAI, Type } from "@google/genai";
import { UserState, MealPlanResponse, SwapMealParams, Meal, GroundingSource } from "../types";
import { getCachedPlan, setCachedPlan } from "./cacheService";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const mealSchema = {
  type: Type.OBJECT,
  properties: {
    name: {type: Type.STRING},
    description: {type: Type.STRING},
    prepTime: {type: Type.NUMBER, description: "Must be less than user's available time slot."},
    protein: {type: Type.NUMBER},
    calories: {type: Type.NUMBER},
    jugaadScore: {type: Type.NUMBER},
    effortLevel: {type: Type.STRING, enum: ['Chill', 'Medium', 'Chef Mode']},
    nutrition: {
      type: Type.OBJECT,
      properties: {
        protein: {type: Type.STRING},
        calories: {type: Type.STRING},
        proteinSources: {type: Type.ARRAY, items: {type: Type.STRING}}
      },
      required: ["protein", "calories", "proteinSources"]
    },
    ingredients: {type: Type.ARRAY, items: {type: Type.STRING}},
    instructions: {type: Type.ARRAY, items: {type: Type.STRING}},
    proteinSource: {type: Type.STRING, description: "Identify 1 main protein source."},
    substitutions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          original: {type: Type.STRING},
          alternative: {type: Type.STRING}
        },
        required: ["original", "alternative"]
      },
      minItems: 2,
      maxItems: 2,
      description: "Exactly 2 affordable substitutions."
    }
  },
  required: ["name", "description", "prepTime", "protein", "calories", "jugaadScore", "effortLevel", "nutrition", "ingredients", "instructions", "substitutions", "proteinSource"]
};

/**
 * Uses gemini-3-flash-preview with googleSearch to get current market insights.
 */
export const getMarketIntel = async (persona: string): Promise<{ intel: string, sources: GroundingSource[] }> => {
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: `What are the current prices of staple Indian vegetables (Onions, Tomatoes, Potatoes) and pulses in major cities for a ${persona}? Provide a brief witty summary of market trends.`,
    config: {
      tools: [{ googleSearch: {} }]
    }
  });

  const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
  const sources: GroundingSource[] = groundingChunks
    .filter(chunk => chunk.web)
    .map(chunk => ({
      title: chunk.web!.title || 'Market Source',
      uri: chunk.web!.uri
    }));

  return {
    intel: response.text || "Market data is currently elusive, sticking to standard prices.",
    sources
  };
};

export const generateMealPlan = async (state: UserState, useThinking: boolean = true): Promise<MealPlanResponse> => {
  const cached = getCachedPlan(state);
  if (cached) return cached;

  // Step 1: Get real-time market data
  const market = await getMarketIntel(state.persona);

  const constraintsText = state.constraints
    .map(c => `Day ${c.day}: ${c.isSkipped ? 'No meals' : (c.busyFrom ? `Busy ${c.busyFrom}-${c.busyTo}` : 'Available')}`)
    .join('; ');

  const systemInstruction = `
    You are "Jugaadu Thali" - an AI Indian Meal Architect. 
    Design a 3-day thali-based meal plan optimized for:
    - Persona: ${state.persona}
    - Diet: ${state.diet}
    - Budget: ${state.budget} INR total
    - Pantry: ${state.pantry.join(', ')}
    - Locked for Reuse: ${state.lockedPantry.join(', ')}
    - Constraints: ${constraintsText}
    - Protein Priority: ${state.proteinFocus ? 'Strict High' : 'Standard'}
    - Current Market Intel: ${market.intel}

    Strategy:
    1. Reuse cooked components from Day 1 in Day 2/3 (e.g. leftover sabzi in parathas).
    2. Maintain thali-style nutrition balance.
    3. Be witty and practical (Zomato-style).
  `;

  const response = await ai.models.generateContent({
    model: 'gemini-3-pro-preview',
    contents: 'Generate a structured 3-day Indian meal plan.',
    config: {
      systemInstruction,
      thinkingConfig: useThinking ? { thinkingBudget: 32768 } : undefined,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          plan: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                day: { type: Type.NUMBER },
                breakfast: mealSchema,
                lunch: mealSchema,
                dinner: mealSchema,
                cookingSequence: { type: Type.ARRAY, items: { type: Type.STRING } }
              },
              required: ["day", "breakfast", "lunch", "dinner", "cookingSequence"]
            }
          },
          shoppingList: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                quantity: { type: Type.STRING },
                category: { type: Type.STRING, enum: ['Vegetables', 'Staples', 'Proteins', 'Others'] }
              },
              required: ["name", "quantity", "category"]
            }
          },
          totalCost: { type: Type.NUMBER },
          allowedBudget: { type: Type.NUMBER },
          budgetStatus: { type: Type.STRING, enum: ['Infeasible', 'Within Budget', 'Tight'] },
          feasibilityLogic: { type: Type.STRING },
          reusedIngredients: { type: Type.ARRAY, items: { type: Type.STRING } },
          personaInsight: { type: Type.STRING }
        },
        required: ["plan", "shoppingList", "totalCost", "allowedBudget", "budgetStatus", "feasibilityLogic", "reusedIngredients", "personaInsight"]
      }
    }
  });

  const plan = JSON.parse(response.text.trim());
  plan.marketSources = market.sources;
  setCachedPlan(state, plan);
  return plan;
};

export const swapMeal = async (params: SwapMealParams): Promise<Meal> => {
  const { day, mealType, userState } = params;
  
  const systemInstruction = `
    You are an expert Indian chef. Swap the ${mealType} for Day ${day}.
    Keep it within a ₹${Math.round(userState.budget/9)} per-meal budget.
    Return ONLY the meal JSON object.
  `;

  const response = await ai.models.generateContent({
    // Fix: Updated model name to follow guidelines for flash lite models.
    model: 'gemini-flash-lite-latest', // Fast response for UI edits
    contents: `Regenerate ${mealType} for Day ${day} for a ${userState.persona}.`,
    config: {
      systemInstruction,
      responseMimeType: "application/json",
      responseSchema: mealSchema
    }
  });

  return JSON.parse(response.text.trim());
};

export const chatWithAI = async (history: { role: 'user' | 'model', parts: { text: string }[] }[], message: string) => {
  const chat = ai.chats.create({
    model: 'gemini-3-pro-preview',
    config: {
      systemInstruction: "You are the Jugaadu Thali assistant. Help the user with Indian cooking tips, budget advice, and thali combinations. Be witty, encouraging, and highly practical."
    }
  });

  // Sending the full history is better for context
  const response = await chat.sendMessage({ message });
  return response.text;
};
