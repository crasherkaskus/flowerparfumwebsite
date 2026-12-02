import { defineCliConfig } from 'sanity/cli';

const nodeEnv = (
  globalThis as { process?: { env?: Record<string, string | undefined> } }
).process?.env;

export default defineCliConfig({
  api: {
    projectId: nodeEnv?.PUBLIC_SANITY_PROJECT_ID || 'kndnj78z',
    dataset: nodeEnv?.PUBLIC_SANITY_DATASET || 'production',
  },
});
