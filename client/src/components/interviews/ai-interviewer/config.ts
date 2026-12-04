import type { InterviewerLanguage } from "./voice-client";

export type InterviewMode = "coding" | "ai";

export type AiInterviewConfig = {
  role: string;
  topics: string[];
  questions: string[];
  instructions: string;
  languages: InterviewerLanguage[];
};

export const AI_LANGUAGES: InterviewerLanguage[] = ["en", "fr", "ar"];

export const LANGUAGE_LABELS: Record<InterviewerLanguage, { label: string; native: string }> = {
  en: { label: "English", native: "English" },
  fr: { label: "French", native: "Français" },
  ar: { label: "Arabic (Tunisian)", native: "العربية" },
};

/** An interview is either coding problems or a spoken AI interview, never both. */
export function interviewMode(settings: Record<string, unknown> | undefined | null): InterviewMode {
  return settings?.mode === "ai" ? "ai" : "coding";
}

export function aiInterviewConfig(settings: Record<string, unknown> | undefined | null): AiInterviewConfig {
  const raw = (settings?.ai_interviewer ?? {}) as Record<string, unknown>;
  const languages = Array.isArray(raw.languages)
    ? (raw.languages.filter((code) => AI_LANGUAGES.includes(code as InterviewerLanguage)) as InterviewerLanguage[])
    : AI_LANGUAGES;
  const topics = Array.isArray(raw.topics) ? raw.topics.map((topic) => String(topic).trim()).filter(Boolean) : [];
  const questions = Array.isArray(raw.questions) ? raw.questions.map((q) => String(q).trim()).filter(Boolean) : [];
  return {
    role: typeof raw.role === "string" ? raw.role : "",
    topics,
    questions,
    instructions: typeof raw.instructions === "string" ? raw.instructions : "",
    languages: languages.length ? languages : AI_LANGUAGES,
  };
}
