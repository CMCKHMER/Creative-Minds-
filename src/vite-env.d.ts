/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL?: string;
  readonly VITE_SUPABASE_PUBLISHABLE_KEY?: string;
  readonly VITE_SUPABASE_ANON_KEY?: string;
  /** Public OAuth client id for Google Drive + Classroom (docs/google-classroom-drive.md). */
  readonly VITE_GOOGLE_CLIENT_ID?: string;
  /** Optional direct Gemini key for the page assistant (docs/ai-assistant.md). Unset → Firebase AI Logic path. */
  readonly VITE_GEMINI_API_KEY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}