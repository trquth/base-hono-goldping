import { createApp } from './app.ts'
import { scheduled } from './scheduled.ts'

const app = createApp()

// Annotated rather than inferred: cloudflare.config.ts derives `Env` from this module's type, and `Env` is used
// by the app, so an inferred type here is a cycle that tsc may fail to resolve.
const worker: ExportedHandler<Env> = {
  fetch: app.fetch,
  scheduled
}

export default worker
