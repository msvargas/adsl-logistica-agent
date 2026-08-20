export class KapsoService {
  private apiKey: string
  private baseUrl: string

  constructor(apiKey: string, baseUrl: string = "https://api.kapso.ai/v1") {
    this.apiKey = apiKey
    this.baseUrl = baseUrl
  }

  /**
   * Sends a text message via Kapso API.
   * @param phone The recipient's phone number.
   * @param text The text content of the message.
   */
  async sendMessage(phone: string, text: string): Promise<void> {
    const response = await fetch(`${this.baseUrl}/messages`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${this.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        phone_number: phone,
        text,
      }),
    })

    if (!response.ok) {
      const errorBody = await response.text().catch(() => "Unknown error")
      throw new Error(`Failed to send message via Kapso: ${response.status} ${response.statusText} - ${errorBody}`)
    }
  }

  /**
   * Downloads media binary content from the given URL using the Kapso API key.
   * @param mediaUrl The URL of the media to download.
   * @returns An ArrayBuffer containing the binary media data.
   */
  async downloadMedia(mediaUrl: string): Promise<ArrayBuffer> {
    const response = await fetch(mediaUrl, {
      method: "GET",
      headers: {
        "Authorization": `Bearer ${this.apiKey}`,
      },
    })

    if (!response.ok) {
      const errorBody = await response.text().catch(() => "Unknown error")
      throw new Error(`Failed to download media from Kapso: ${response.status} ${response.statusText} - ${errorBody}`)
    }

    return await response.arrayBuffer()
  }
}
