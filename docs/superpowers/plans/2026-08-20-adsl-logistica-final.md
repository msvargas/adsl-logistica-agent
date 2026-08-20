# ADSL Logistica Final Integration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement actual Kapso API communication, Cloudflare R2 image storage, fallback error handling, and deploy the project to GitHub using the `gh` CLI.

**Architecture:** Cloudflare Workers making outbound `fetch` calls to Kapso API for messaging and media retrieval. Cloudflare R2 binding for binary object storage. GitHub CLI for VCS.

**Tech Stack:** Hono, Cloudflare R2, TypeScript, Kapso API, GitHub CLI.

## Global Constraints

- Code, variables, and comments must be strictly in English.
- Responses sent to the final user (WhatsApp) must remain in Spanish.
- D1 and R2 must use Cloudflare bindings.

---

### Task 1: R2 Storage Configuration & Service

**Files:**
- Modify: `wrangler.toml`
- Modify: `src/index.ts`
- Create: `src/services/storage.ts`

**Interfaces:**
- Consumes: Blob/Buffer from Kapso media webhook.
- Produces: `uploadImage(buffer: ArrayBuffer, fileName: string): Promise<string>`

- [ ] **Step 1: Update wrangler.toml**
Add the R2 bucket configuration.
```toml
[[r2_buckets]]
binding = "BUCKET"
bucket_name = "adsl-media"
```

- [ ] **Step 2: Update Bindings in index.ts**
Add `BUCKET: R2Bucket` to the Bindings type.

- [ ] **Step 3: Write Storage Service**
Create `src/services/storage.ts` with a class `StorageService` that takes `R2Bucket` in its constructor and implements `uploadImage(buffer, fileName)`.

- [ ] **Step 4: Commit**
```bash
git add wrangler.toml src/index.ts src/services/storage.ts
git commit -m "feat: add cloudflare r2 storage service"
```

### Task 2: Kapso API Client

**Files:**
- Create: `src/services/kapso.ts`

**Interfaces:**
- Produces: `sendMessage(phone: string, text: string): Promise<void>`
- Produces: `downloadMedia(mediaUrl: string): Promise<ArrayBuffer>`

- [ ] **Step 1: Write Kapso API Client**
Implement a class `KapsoService` taking `apiKey`. 
Implement `sendMessage` using `fetch` to `https://api.kapso.ai/v1/messages`.
Implement `downloadMedia` using `fetch` with the Authorization header.

- [ ] **Step 2: Commit**
```bash
git add src/services/kapso.ts
git commit -m "feat: add kapso api client"
```

### Task 3: AgentService Final Integration (Images & Fallbacks)

**Files:**
- Modify: `src/services/agent.ts`
- Modify: `src/index.ts`

**Interfaces:**
- Consumes: `KapsoService`, `StorageService`.

- [ ] **Step 1: Update AgentService constructor**
Add `kapso: KapsoService` and `storage: StorageService` to the constructor.
Replace `console.log` in `sendMessage` with `await this.kapso.sendMessage(phoneNumber, text)`.

- [ ] **Step 2: Add Global Try-Catch in processMessage**
Wrap the logic in a try/catch. In the catch block, use `kapso.sendMessage` to send a fallback message in Spanish: "Ocurrió un error procesando tu solicitud. Por favor, intenta de nuevo."

- [ ] **Step 3: Image Handling Logic**
If `payload.message_type === 'image'`, download it via `kapso.downloadMedia`.
Upload to R2 via `storage.uploadImage`.
*Note: We assume Gemini API call in `ai.ts` will be updated to accept images in a future iteration, for now, we just ensure it is saved in R2 and logged.*

- [ ] **Step 4: Wire everything in index.ts**
Instantiate `KapsoService` and `StorageService` inside `waitUntil`. Pass them to `AgentService`.

- [ ] **Step 5: Commit**
```bash
git add src/services/agent.ts src/index.ts
git commit -m "feat: integrate kapso messaging, r2 storage, and error handling"
```

### Task 4: GitHub Repository Creation

**Files:**
- No code files. Terminal execution only.

- [ ] **Step 1: Create .gitignore**
Ensure `.gitignore` exists and ignores `node_modules`, `.wrangler`, and `.dev.vars`.

- [ ] **Step 2: Push to GitHub**
```bash
gh repo create msvargas/dazzling-babbage --public --source=. --push
```
