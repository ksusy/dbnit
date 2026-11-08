/// <reference types="vite/client" />

interface ImportMetaEnv {
  // Set: the client talks to the API. Unset: read-only copy of the data file (GitHub Pages)
  readonly VITE_API_URL: string | undefined;
}
