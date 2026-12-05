"use client";

import { useMemo } from "react";

import { cn } from "@/lib/cn";
import { sanitizeLessonHtml } from "@/lib/mentorship/richText";

/**
 * Descrição da aula formatada (títulos, listas, links...). O HTML passa pelo
 * DOMPurify aqui, mesmo já tendo sido limpo pelo backend ao salvar — ver
 * `lib/mentorship/richText.ts`. A tipografia vem de `.lesson-prose`
 * (globals.css), a mesma classe do editor do admin: o que o admin vê ao
 * escrever é o que o aluno vê.
 */
export function LessonRichText({
  value,
  className,
}: {
  value: string;
  className?: string;
}) {
  const html = useMemo(() => sanitizeLessonHtml(value), [value]);
  if (!html) return null;
  return (
    <div
      className={cn("lesson-prose", className)}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
