import { beforeAll, describe, expect, it, vi } from "vitest";
import { useState } from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";

import { RichTextEditor } from "@/components/admin/RichTextEditor";

function Harness({
  initial,
  onChange,
}: {
  initial: string;
  onChange?: (html: string) => void;
}) {
  const [value, setValue] = useState(initial);
  return (
    <>
      <RichTextEditor
        label="Description"
        value={value}
        onChange={(html) => {
          setValue(html);
          onChange?.(html);
        }}
      />
      <button type="button" onClick={() => setValue("<p>trocado</p>")}>
        reset
      </button>
    </>
  );
}

const textbox = () => screen.findByRole("textbox", { name: "Description" });

// O ProseMirror mede a seleção para rolar até o cursor; o jsdom não tem
// layout, então Range não implementa essas medidas.
beforeAll(() => {
  Range.prototype.getClientRects = () =>
    Object.assign([], { item: () => null }) as unknown as DOMRectList;
  Range.prototype.getBoundingClientRect = () => new DOMRect();
});

describe("RichTextEditor", () => {
  it("abre a descrição antiga em texto puro como parágrafos", async () => {
    render(<Harness initial={"linha 1\nlinha 2\n\nsegundo"} />);
    const box = await textbox();
    const paras = box.querySelectorAll("p");
    expect(paras).toHaveLength(2);
    expect(paras[0].innerHTML).toBe("linha 1<br>linha 2");
    expect(paras[1].textContent).toBe("segundo");
  });

  it("tem a toolbar completa", async () => {
    render(<Harness initial="" />);
    await textbox();
    for (const name of [
      "Title",
      "Subtitle",
      "Bold",
      "Italic",
      "Underline",
      "Bulleted list",
      "Numbered list",
      "Link",
      "Align center",
      "Undo",
    ]) {
      expect(screen.getByRole("button", { name })).toBeInTheDocument();
    }
  });

  it("Title transforma o parágrafo em h2 e emite o HTML", async () => {
    const onChange = vi.fn();
    render(<Harness initial="<p>Intro</p>" onChange={onChange} />);
    await textbox();
    fireEvent.click(screen.getByRole("button", { name: "Title" }));
    await waitFor(() => expect(onChange).toHaveBeenLastCalledWith("<h2>Intro</h2>"));
    expect(
      screen.getByRole("button", { name: "Title" }),
    ).toHaveAttribute("aria-pressed", "true");
  });

  it("recarrega quando o valor muda por fora", async () => {
    render(<Harness initial="<p>original</p>" />);
    const box = await textbox();
    fireEvent.click(screen.getByRole("button", { name: "reset" }));
    await waitFor(() => expect(box.textContent).toBe("trocado"));
  });
});
