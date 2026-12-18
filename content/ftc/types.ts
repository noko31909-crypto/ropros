import type { Locale } from "@/lib/i18n/config";

/** One string in every site language. */
export type L = Record<Locale, string>;

/** A quiz option. Every wrong option names the misconception it catches (`why`), like the Switch Lab. */
export type FtcOption = { text: L; ok?: true; why: L };
export type FtcQuestion = { id: string; prompt: L; options: FtcOption[] };

/** A link to an official or vendor document. `official` marks FIRST / FTC sources. */
export type FtcDoc = { label: string; href: string; official?: boolean };

export type FtcCode = {
  /** "java" for FTC SDK code; "text" for a config listing. */
  lang: "java" | "text";
  source: string;
  /**
   * Honest status of the code. "reviewed": read against the FTC SDK API named in `sdk`, not compiled here.
   * Nothing on this site claims robot-tested code unless a team member ran it on a robot and says so.
   */
  status: "reviewed";
  /** SDK the code was written against, e.g. "FTC SDK 12.0". */
  sdk: string;
};

export type FtcLesson = {
  id: string;
  level: 1 | 2 | 3 | 4 | 5;
  title: L;
  /** One sentence for cards. */
  summary: L;
  /** Estimated time to complete, minutes. */
  minutes: number;
  objectives: L[];
  /** Explanation, one paragraph per entry. */
  body: L[];
  code?: FtcCode;
  /** Plain-text diagram (monospace), when a picture helps. Language-free. */
  diagram?: string;
  mistakes: L[];
  exercise: L;
  expected: L;
  questions: FtcQuestion[];
  docs: FtcDoc[];
  /** Season-specific content: shown with a season label so it can be updated each year. */
  season?: string;
  /** Interactive calculator shown in the lesson. */
  tool?: "gear-ratio" | "drivetrain-speed" | "encoder-distance" | "arm-torque" | "battery-runtime";
  /** Related Switch Lab skills and ropros guides (slugs). */
  related?: { lab?: string[]; guides?: string[] };
};
