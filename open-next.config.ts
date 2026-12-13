// OpenNext adapter for Cloudflare Workers (docs/deploy-cloudflare.md).
// No incremental cache: every page renders on the client and /api responses are never cached.
import { defineCloudflareConfig } from "@opennextjs/cloudflare";

export default defineCloudflareConfig({});
