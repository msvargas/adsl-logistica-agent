import { DatabaseRepository } from '../db/repository'
import { AIService, CargoRequest } from './ai'

export interface KapsoWebhookPayload {
  phone_number: string
  message_type: 'text' | 'image'
  text?: string
  media_url?: string
}

export class AgentService {
  private db: DatabaseRepository
  private ai: AIService

  constructor(db: DatabaseRepository, geminiApiKey: string) {
    this.db = db
    this.ai = new AIService(geminiApiKey)
  }

  async processMessage(payload: KapsoWebhookPayload): Promise<void> {
    const { phone_number, message_type, text } = payload

    // We start with Text flow logic (Image flow will be added later)
    const userMessage = text || ""
    if (!userMessage && message_type !== 'image') return

    // 1. Get or Create session
    let session = await this.db.getSession(phone_number)
    if (!session) {
      session = { phone_number, state: 'GATHERING_DATA', context_json: '{}' }
    }

    // 2. Route to the proper state handler
    if (session.state === 'WAITING_CONFIRMATION') {
      await this.handleConfirmation(phone_number, userMessage, session)
    } else {
      await this.handleDataGathering(phone_number, userMessage, session)
    }
  }

  private async handleDataGathering(phone_number: string, userMessage: string, session: any): Promise<void> {
    const currentContext: Partial<CargoRequest> = JSON.parse(session.context_json)
    
    // Extract data via Gemini
    const extractedData = await this.ai.extractCargoDetails(userMessage, currentContext)

    // Validate if we have the mandatory fields
    const missingFields: string[] = []
    if (!extractedData.origin || extractedData.origin.trim() === '') missingFields.push('origin')
    if (!extractedData.destination || extractedData.destination.trim() === '') missingFields.push('destination')
    if (extractedData.weight_kg === null || extractedData.weight_kg === undefined) missingFields.push('weight')

    if (missingFields.length > 0) {
      // Save partial progress
      await this.db.upsertSession(phone_number, 'GATHERING_DATA', JSON.stringify(extractedData))

      // Generate conversational follow-up questions
      // Note: Responses to user remain in Spanish per business requirements in Colombia
      let reply = 'Entendí parte de tu solicitud, pero me faltan algunos datos:\n'
      if (missingFields.includes('origin')) reply += '- ¿De qué ciudad sale la carga?\n'
      if (missingFields.includes('destination')) reply += '- ¿A qué ciudad va la carga?\n'
      if (missingFields.includes('weight')) reply += '- ¿Cuál es el peso de la carga en kilogramos (o toneladas)?\n'
      
      await this.sendMessage(phone_number, reply)
      return
    }

    // All mandatory data is present! Move to confirmation phase
    await this.db.upsertSession(phone_number, 'WAITING_CONFIRMATION', JSON.stringify(extractedData))

    const reply = `¡Perfecto! Entendí lo siguiente:\n- Origen: ${extractedData.origin}\n- Destino: ${extractedData.destination}\n- Peso: ${extractedData.weight_kg} kg\n\n¿Confirmas esta solicitud? Responde "1" para confirmar o "2" para cancelar.`
    await this.sendMessage(phone_number, reply)
  }

  private async handleConfirmation(phone_number: string, userMessage: string, session: any): Promise<void> {
    const data: CargoRequest = JSON.parse(session.context_json)
    const choice = userMessage.trim()

    if (choice === '1') {
      // Confirm -> Find Vehicle -> Save to DB
      const vehicle = await this.db.findAvailableVehicle(data.weight_kg!)
      
      if (!vehicle) {
        await this.sendMessage(phone_number, 'Lo siento, no tenemos vehículos disponibles con esa capacidad en este momento.')
        await this.db.clearSession(phone_number)
        return
      }

      // Create schedule record (Mocking ID for now)
      const scheduleId = crypto.randomUUID()
      await this.db.createSchedule({
        id: scheduleId,
        client_id: phone_number,
        origin: data.origin,
        destination: data.destination,
        weight_kg: data.weight_kg!,
        vehicle_license_plate: vehicle.license_plate
      })

      await this.sendMessage(phone_number, `✅ Programación exitosa. Vehículo asignado: ${vehicle.model_line} (Placa: ${vehicle.license_plate}).`)
      await this.db.clearSession(phone_number)

    } else if (choice === '2') {
      // Cancel
      await this.sendMessage(phone_number, '❌ Solicitud cancelada. Si necesitas algo más, escríbeme.')
      await this.db.clearSession(phone_number)
    } else {
      // Invalid input
      await this.sendMessage(phone_number, 'No entendí. Responde "1" para confirmar o "2" para cancelar.')
    }
  }

  // Mock sending a message (To be replaced with real Kapso/Twilio HTTP call in Milestone 4)
  private async sendMessage(phoneNumber: string, text: string): Promise<void> {
    console.log(`\n==========================================`)
    console.log(`[OUTBOUND WHATSAPP to ${phoneNumber}]:`)
    console.log(`${text}`)
    console.log(`==========================================\n`)
  }
}
