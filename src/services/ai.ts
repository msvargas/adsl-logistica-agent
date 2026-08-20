import { GoogleGenAI, Type } from '@google/genai'
import { z } from 'zod'

// 1. Zod Schema for Structured Output Validation
export const CargoRequestSchema = z.object({
  origin: z.string().describe("City or place of origin. Empty string if not mentioned."),
  destination: z.string().describe("City or place of destination. Empty string if not mentioned."),
  weight_kg: z.number().nullable().describe("Weight in kilograms. If tons are mentioned, convert to kg (1 ton = 1000 kg). Return null if not mentioned."),
  service_order: z.string().nullable().describe("Optional service order code (e.g. R-123). Return null if not mentioned."),
})

export type CargoRequest = z.infer<typeof CargoRequestSchema>

// 2. Gemini API Service
export class AIService {
  private ai: GoogleGenAI

  constructor(apiKey: string) {
    this.ai = new GoogleGenAI({ apiKey })
  }

  // Merges the new message with the existing context using Gemini 3.7 Flash
  async extractCargoDetails(message: string, currentContext: Partial<CargoRequest> = {}): Promise<CargoRequest> {
    
    // We can use the GenAI native Type definitions for JSON Schema conversion if Zod fails in edge
    // But since Zod v4+ supports toJSONSchema(), we could use it. Here we define it explicitly 
    // for @google/genai compatibility which expects a specific JSON schema format.
    const schema = {
      type: Type.OBJECT,
      properties: {
        origin: { type: Type.STRING, description: "City or place of origin. Empty string if not mentioned." },
        destination: { type: Type.STRING, description: "City or place of destination. Empty string if not mentioned." },
        weight_kg: { type: Type.NUMBER, nullable: true, description: "Weight in kilograms. If tons are mentioned, convert to kg (1 ton = 1000 kg)." },
        service_order: { type: Type.STRING, nullable: true, description: "Optional service order code." }
      },
      required: ["origin", "destination", "weight_kg", "service_order"]
    }

    const prompt = `
    You are a logistics assistant for ADSL Logistica (Colombia). Your job is to extract cargo shipping details from the user's message.
    The user might provide partial information. Combine their message with any previous context provided below.
    
    Previous Context (already known):
    ${JSON.stringify(currentContext)}
    
    New Message:
    "${message}"
    
    Output strictly following the schema. If a value is missing from both the new message and context, set strings to empty "" and numbers to null.
    `

    const response = await this.ai.models.generateContent({
      model: 'gemini-3.7-flash', // Using the 2026 latest model requested
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: schema,
        temperature: 0.1, // Low temperature for deterministic extraction
      }
    })

    const responseText = response.text
    if (!responseText) {
      throw new Error("Empty response from Gemini")
    }

    return JSON.parse(responseText) as CargoRequest
  }
}
