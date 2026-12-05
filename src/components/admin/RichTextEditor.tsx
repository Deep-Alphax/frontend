"use client";

import { useEffect, useRef, type ReactNode } from "react";
import {
  EditorContent,
  useEditor,
  useEditorState,
  type Editor,
} from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import TextAlign from "@tiptap/extension-text-align";
import { Placeholder } from "@tiptap/extensions";
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  Code,
  Heading2,
  Heading3,
  Heading4,
  Italic,
  Link,
  List,
  ListOrdered,
  Minus,
  Pilcrow,
  Quote,
  Redo2,
  RemoveFormatting,
  Strikethrough,
  Underline,
  Undo2,
} from "lucide-react";

import { cn } from "@/lib/cn";
import { toLessonHtml } from "@/lib/mentorship/richText";

/*
 * Editor rich-text das descrições da mentoria (Tiptap). Produz HTML dentro da
 * allowlist de `lib/mentorship/richText.ts` — títulos h2–h4, listas, citação,
 * código, link, alinhamento e linha divisória; nada de imagem ou cor.
 *
 * Valor vazio sai como "" (não "<p></p>"), que é o "sem descrição" do banco.
 * Descrição antiga em texto puro abre convertida em parágrafos.
 */

type Align = "left" | "center" | "right" | "justify";

/** Só http(s) e mailto; sem esquema, assume https. */
function normalizeLink(raw: string): string | null {
  const url = raw.trim();
  if (!url) return null;
  if (/^(https?:\/\/|mailto:)/i.test(url)) return url;
  if (/^[a-z][a-z0-9+.-]*:/i.test(url)) return null; // javascript:, data:...
  return `https://${url}`;
}

function ToolButton({
  label,
  active,
  disabled,
  onClick,
  children,
}: {
  label: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active}
      disabled={disabled}
      // Não tira o foco do texto: o comando age na seleção atual.
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={cn(
        "grid size-8 shrink-0 place-items-center rounded-md text-gray-11 transition-colors hover:bg-gray-4 hover:text-gray-12 disabled:pointer-events-none disabled:opacity-40",
        active && "bg-gray-5 text-gray-12",
      )}
    >
      {children}
    </button>
  );
}

const Divider = () => <span className="mx-1 h-5 w-px shrink-0 bg-gray-6" />;

function Toolbar({ editor }: { editor: Editor }) {
  const s = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      paragraph: e.isActive("paragraph"),
      h2: e.isActive("heading", { level: 2 }),
      h3: e.isActive("heading", { level: 3 }),
      h4: e.isActive("heading", { level: 4 }),
      bold: e.isActive("bold"),
      italic: e.isActive("italic"),
      underline: e.isActive("underline"),
      strike: e.isActive("strike"),
      code: e.isActive("code"),
      bullet: e.isActive("bulletList"),
      ordered: e.isActive("orderedList"),
      quote: e.isActive("blockquote"),
      link: e.isActive("link"),
      align: (["left", "center", "right", "justify"] as Align[]).find((a) =>
        e.isActive({ textAlign: a }),
      ),
      canUndo: e.can().undo(),
      canRedo: e.can().redo(),
    }),
  });

  const chain = () => editor.chain().focus();
  const icon = "size-4";

  const editLink = () => {
    const current = editor.getAttributes("link").href as string | undefined;
    const raw = window.prompt("Link URL (empty to remove)", current ?? "https://");
    if (raw === null) return; // cancelou
    const href = normalizeLink(raw);
    if (!href) {
      chain().extendMarkRange("link").unsetLink().run();
      return;
    }
    chain().extendMarkRange("link").setLink({ href }).run();
  };

  const alignBtn = (a: Align, label: string, node: ReactNode) => (
    <ToolButton
      label={label}
      active={s.align === a}
      onClick={() => chain().setTextAlign(a).run()}
    >
      {node}
    </ToolButton>
  );

  return (
    <div
      role="toolbar"
      aria-label="Text formatting"
      className="flex flex-wrap items-center gap-0.5 border-b border-gray-6 bg-gray-2 p-1"
    >
      <ToolButton
        label="Normal text"
        active={s.paragraph}
        onClick={() => chain().setParagraph().run()}
      >
        <Pilcrow className={icon} />
      </ToolButton>
      <ToolButton
        label="Title"
        active={s.h2}
        onClick={() => chain().toggleHeading({ level: 2 }).run()}
      >
        <Heading2 className={icon} />
      </ToolButton>
      <ToolButton
        label="Subtitle"
        active={s.h3}
        onClick={() => chain().toggleHeading({ level: 3 }).run()}
      >
        <Heading3 className={icon} />
      </ToolButton>
      <ToolButton
        label="Small heading"
        active={s.h4}
        onClick={() => chain().toggleHeading({ level: 4 }).run()}
      >
        <Heading4 className={icon} />
      </ToolButton>
      <Divider />
      <ToolButton
        label="Bold"
        active={s.bold}
        onClick={() => chain().toggleBold().run()}
      >
        <Bold className={icon} />
      </ToolButton>
      <ToolButton
        label="Italic"
        active={s.italic}
        onClick={() => chain().toggleItalic().run()}
      >
        <Italic className={icon} />
      </ToolButton>
      <ToolButton
        label="Underline"
        active={s.underline}
        onClick={() => chain().toggleUnderline().run()}
      >
        <Underline className={icon} />
      </ToolButton>
      <ToolButton
        label="Strikethrough"
        active={s.strike}
        onClick={() => chain().toggleStrike().run()}
      >
        <Strikethrough className={icon} />
      </ToolButton>
      <ToolButton
        label="Inline code"
        active={s.code}
        onClick={() => chain().toggleCode().run()}
      >
        <Code className={icon} />
      </ToolButton>
      <ToolButton label="Link" active={s.link} onClick={editLink}>
        <Link className={icon} />
      </ToolButton>
      <Divider />
      <ToolButton
        label="Bulleted list"
        active={s.bullet}
        onClick={() => chain().toggleBulletList().run()}
      >
        <List className={icon} />
      </ToolButton>
      <ToolButton
        label="Numbered list"
        active={s.ordered}
        onClick={() => chain().toggleOrderedList().run()}
      >
        <ListOrdered className={icon} />
      </ToolButton>
      <ToolButton
        label="Quote"
        active={s.quote}
        onClick={() => chain().toggleBlockquote().run()}
      >
        <Quote className={icon} />
      </ToolButton>
      <ToolButton
        label="Divider line"
        onClick={() => chain().setHorizontalRule().run()}
      >
        <Minus className={icon} />
      </ToolButton>
      <Divider />
      {alignBtn("left", "Align left", <AlignLeft className={icon} />)}
      {alignBtn("center", "Align center", <AlignCenter className={icon} />)}
      {alignBtn("right", "Align right", <AlignRight className={icon} />)}
      {alignBtn("justify", "Justify", <AlignJustify className={icon} />)}
      <Divider />
      <ToolButton
        label="Clear formatting"
        onClick={() => chain().unsetAllMarks().clearNodes().run()}
      >
        <RemoveFormatting className={icon} />
      </ToolButton>
      <ToolButton
        label="Undo"
        disabled={!s.canUndo}
        onClick={() => chain().undo().run()}
      >
        <Undo2 className={icon} />
      </ToolButton>
      <ToolButton
        label="Redo"
        disabled={!s.canRedo}
        onClick={() => chain().redo().run()}
      >
        <Redo2 className={icon} />
      </ToolButton>
    </div>
  );
}

export function RichTextEditor({
  value,
  onChange,
  label,
  placeholder,
}: {
  value: string;
  onChange: (html: string) => void;
  /** Nome acessível da área de texto. */
  label: string;
  placeholder?: string;
}) {
  // Último HTML que ESTE editor emitiu: distingue "o pai ecoou o que eu
  // digitei" (ignora) de "o pai trocou o valor" (recarrega o conteúdo).
  const emitted = useRef(value);

  const editor = useEditor({
    // Sem render no servidor: o Tiptap precisa do DOM, e renderizar no
    // primeiro paint do cliente evita mismatch de hidratação.
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3, 4] },
        link: {
          openOnClick: false,
          autolink: true,
          defaultProtocol: "https",
          protocols: ["http", "https", "mailto"],
        },
      }),
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      Placeholder.configure({ placeholder: placeholder ?? "" }),
    ],
    content: toLessonHtml(value),
    editorProps: {
      attributes: {
        class:
          "lesson-prose min-h-40 max-h-[28rem] overflow-y-auto px-3 py-2 text-sm outline-none",
        role: "textbox",
        "aria-multiline": "true",
        "aria-label": label,
      },
    },
    onUpdate: ({ editor: e }) => {
      // O StarterKit mantém um parágrafo vazio depois de título/lista no fim
      // (dá onde clicar para continuar escrevendo). No editor ajuda; salvo,
      // vira um espaço sobrando na tela do aluno.
      const html = e.isEmpty ? "" : e.getHTML().replace(/(<p><\/p>)+$/, "");
      emitted.current = html;
      onChange(html);
    },
  });

  useEffect(() => {
    if (!editor || value === emitted.current) return;
    emitted.current = value;
    editor.commands.setContent(toLessonHtml(value), { emitUpdate: false });
  }, [editor, value]);

  return (
    <div className="rich-editor overflow-hidden rounded-lg border border-gray-6 bg-gray-1 focus-within:border-secundaria-11/60">
      {editor ? <Toolbar editor={editor} /> : null}
      <EditorContent editor={editor} />
    </div>
  );
}
