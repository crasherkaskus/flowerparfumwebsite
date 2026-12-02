import { defineConfig } from 'sanity';
import { structureTool } from 'sanity/structure';
import { visionTool } from '@sanity/vision';
import { schemaTypes } from './src/sanity/schemaTypes';

const nodeEnv = (
  globalThis as { process?: { env?: Record<string, string | undefined> } }
).process?.env;

const projectId =
  import.meta.env?.PUBLIC_SANITY_PROJECT_ID ||
  nodeEnv?.PUBLIC_SANITY_PROJECT_ID ||
  'placeholder';

const dataset =
  import.meta.env?.PUBLIC_SANITY_DATASET ||
  nodeEnv?.PUBLIC_SANITY_DATASET ||
  'production';

export default defineConfig({
  name: 'flowerparfum-studio',
  title: 'Flower Parfum Katalog',
  projectId,
  dataset,
  plugins: [structureTool(), visionTool()],
  schema: {
    types: schemaTypes,
  },
});
