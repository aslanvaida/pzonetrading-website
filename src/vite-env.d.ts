/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** URL that accepts a JSON POST of the RFQ (Formspree, Web3Forms, your own API…). */
  readonly VITE_RFQ_ENDPOINT?: string;
  /** Optional key sent as `access_key` in the body (required by Web3Forms). */
  readonly VITE_RFQ_ACCESS_KEY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
