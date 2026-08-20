import { Hono } from 'hono'
import { DatabaseRepository } from './db/repository'
import { AgentService, KapsoWebhookPayload } from './services/agent'
import { KapsoService } from './services/kapso'
import { StorageService } from './services/storage'

// Environment variables definition (Bindings in Cloudflare Workers)
type Bindings = {
  KAPSO_API_KEY: string
  GEMINI_API_KEY: string
  DB: D1Database
  BUCKET: R2Bucket
}

// Initialize Hono app with Bindings types
const app = new Hono<{ Bindings: Bindings }>()

// Healthcheck endpoint
app.get('/', (c) => c.text('ADSL Logistica Agent is running on the Edge!'))

// Main Webhook endpoint to receive Kapso/WhatsApp events
app.post('/webhook', async (c) => {
  try {
    const body = await c.req.json()
    console.log("Kapso event received:", JSON.stringify(body, null, 2))

    // Parse minimal payload (adjust according to real Kapso structure)
    // For local testing, we assume this structure is posted.
    const payload: KapsoWebhookPayload = {
      phone_number: body.attributes?.phone_number || body.phone_number,
      message_type: body.message_type || 'text',
      text: body.attributes?.content || body.text,
      media_url: body.media_url
    }

    // 1. Offload heavy lifting to the background (Cloudflare ExecutionContext)
    c.executionCtx.waitUntil(
      (async () => {
        try {
          console.log("Processing event in background...")
          const dbRepo = new DatabaseRepository(c.env.DB)
          const kapsoService = new KapsoService(c.env.KAPSO_API_KEY)
          const storageService = new StorageService(c.env.BUCKET)
          const agent = new AgentService(dbRepo, c.env.GEMINI_API_KEY, kapsoService, storageService)
          
          await agent.processMessage(payload)
        } catch (error) {
          console.error("Error in background task:", error)
        }
      })()
    )

    // 2. Respond instantly to Kapso
    return c.text('OK', 200)

  } catch (error) {
    console.error("Error processing webhook payload:", error)
    return c.text('Bad Request', 400)
  }
})

export default app
