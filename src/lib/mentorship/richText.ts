import DOMPurify from "dompurify";

/*
 * Descrição da aula em HTML, escrita no editor rich-text do admin.
 *
 * Duas camadas: o backend limpa ao SALVAR (`backend/src/app/mentorship/
 * rich-text.ts`) e este arquivo limpa de novo antes de RENDERIZAR — o HTML
 * entra via innerHTML na tela de todos os alunos. A allowlist é a mesma nos
 * dois lados; mudar uma sem a outra faz o admin ver no editor algo que o aluno
 * não vê.
 *
 * Descrições antigas são texto puro (o campo era um textarea). Elas continuam
 * válidas: `toLessonHtml` as converte em parágrafos, respeitando as quebras.
 */

const ALLOWED_TAGS = [
  "p",
  "h2",
  "h3",
  "h4",
  "br",
  "strong",
  "b",
  "em",
  "i",
  "u",
  "s",
  "code",
  "pre",
  "blockquote",
  "ul",
  "ol",
  "li",
  "a",
  "hr",
];

const ALIGN = /text-align:\s*(left|center|right|justify)\b/;

/** HTML do editor começa por um bloco; texto puro antigo, não. */
const STARTS_WITH_BLOCK = /^\s*<(p|h[1-6]|ul|ol|blockquote|pre|hr)[\s>/]/i;

export function isLessonHtml(value: string): boolean {
  return STARTS_WITH_BLOCK.test(value);
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Qualquer descrição (HTML novo ou texto puro antigo) como HTML. No texto
 * puro, linha em branco separa parágrafos e quebra simples vira `<br>`.
 */
export function toLessonHtml(value: string): string {
  if (!value.trim()) return "";
  if (isLessonHtml(value)) return value;
  return value
    .trim()
    .split(/\n\s*\n/)
    .map((para) => `<p>${escapeHtml(para.trim()).replace(/\n/g, "<br>")}</p>`)
    .join("");
}

let purifier: ReturnType<typeof DOMPurify> | null = null;

/**
 * Instância própria do DOMPurify: os hooks abaixo não vazam para outros usos
 * da lib. Criada no primeiro uso porque precisa de `window`.
 */
function getPurifier() {
  if (purifier) return purifier;
  const p = DOMPurify(window);
  p.addHook("uponSanitizeAttribute", (_node, data) => {
    // De `style`, só o alinhamento do editor; o resto (cor, url(), posição) sai.
    if (data.attrName !== "style") return;
    const m = ALIGN.exec(data.attrValue);
    if (m) data.attrValue = `text-align: ${m[1]}`;
    else data.keepAttr = false;
  });
  p.addHook("afterSanitizeAttributes", (node) => {
    if (node.tagName === "A") {
      node.setAttribute("target", "_blank");
      node.setAttribute("rel", "noopener noreferrer nofollow");
    }
  });
  purifier = p;
  return p;
}

/**
 * HTML seguro para `dangerouslySetInnerHTML`. Sem `window` (render no
 * servidor) devolve vazio: a tela da aula busca os dados no cliente, então no
 * servidor ainda não há descrição para mostrar.
 */
export function sanitizeLessonHtml(value: string): string {
  if (typeof window === "undefined") return "";
  return getPurifier().sanitize(toLessonHtml(value), {
    ALLOWED_TAGS,
    ALLOWED_ATTR: ["href", "target", "rel", "style"],
    ALLOWED_URI_REGEXP: /^(?:https?|mailto):/i,
  });
}

const ENTITIES: Record<string, string> = {
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&#39;": "'",
  "&nbsp;": " ",
};

/**
 * Texto corrido, sem marcação — para prévias de uma linha (card "continue
 * assistindo"). Vai para um nó de TEXTO do React, então não precisa ser HTML
 * seguro: só legível.
 */
export function lessonPlainText(value: string): string {
  if (!isLessonHtml(value)) return value.replace(/\s+/g, " ").trim();
  return value
    .replace(/<(br|hr)[^>]*>|<\/(p|h[1-6]|li|blockquote|pre)>/gi, " ")
    .replace(/<[^>]*>/g, "")
    .replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (e) => ENTITIES[e] ?? e)
    .replace(/\s+/g, " ")
    .trim();
}
