import type { Language } from "../languages";
import en from "../../messages/memories/en.json";
import hi from "../../messages/memories/hi.json";

export type MemoryMessages = typeof en;

const hindi: MemoryMessages = hi;

export function memoryMessages(language: Language): MemoryMessages {
  return language === "hi" ? hindi : en;
}
