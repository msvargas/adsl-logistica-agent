export interface Vehicle {
  license_plate: string
  model_line: string
  capacity_kg: number
  type: string
  status: string
}

export interface Session {
  phone_number: string
  state: string
  context_json: string
}

export class DatabaseRepository {
  constructor(private db: D1Database) {}

  // Find the smallest available vehicle that can carry the requested weight
  async findAvailableVehicle(weightKg: number): Promise<Vehicle | null> {
    const stmt = this.db.prepare(
      `SELECT * FROM vehicles WHERE capacity_kg >= ? AND status = 'AVAILABLE' ORDER BY capacity_kg ASC LIMIT 1`
    )
    const vehicle = await stmt.bind(weightKg).first<Vehicle>()
    return vehicle || null
  }

  // Save or update the user's conversational session
  async upsertSession(phoneNumber: string, state: string, contextJson: string): Promise<void> {
    const stmt = this.db.prepare(
      `INSERT INTO session_state (phone_number, state, context_json, updated_at) 
       VALUES (?, ?, ?, CURRENT_TIMESTAMP)
       ON CONFLICT(phone_number) DO UPDATE SET 
         state = excluded.state, 
         context_json = excluded.context_json,
         updated_at = CURRENT_TIMESTAMP`
    )
    await stmt.bind(phoneNumber, state, contextJson).run()
  }

  // Get the current session for the user
  async getSession(phoneNumber: string): Promise<Session | null> {
    const stmt = this.db.prepare(`SELECT * FROM session_state WHERE phone_number = ?`)
    const session = await stmt.bind(phoneNumber).first<Session>()
    return session || null
  }

  // Delete session once the flow is completed
  async clearSession(phoneNumber: string): Promise<void> {
    const stmt = this.db.prepare(`DELETE FROM session_state WHERE phone_number = ?`)
    await stmt.bind(phoneNumber).run()
  }

  // Create final schedule record
  async createSchedule(data: { id: string, client_id: string, origin: string, destination: string, weight_kg: number, vehicle_license_plate: string, photo_url?: string }): Promise<void> {
    const stmt = this.db.prepare(
      `INSERT INTO schedules (id, client_id, origin, destination, weight_kg, vehicle_license_plate, photo_url)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
    await stmt.bind(data.id, data.client_id, data.origin, data.destination, data.weight_kg, data.vehicle_license_plate, data.photo_url || null).run()
  }
}
