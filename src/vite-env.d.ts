/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL: string;
  readonly VITE_AUTH_TOKEN?: string;
  readonly VITE_LEARNER_URL: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
