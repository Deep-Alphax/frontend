import { describe, it, expect } from "vitest";

import {
  isLessonHtml,
  lessonPlainText,
  sanitizeLessonHtml,
  toLessonHtml,
} from "@/lib/mentorship/richText";

describe("toLessonHtml", () => {
  it("mantém o HTML do editor como está", () => {
    const html = "<h2>Intro</h2><p>oi</p>";
    expect(toLessonHtml(html)).toBe(html);
  });

  it("converte o texto puro antigo em parágrafos, com escape", () => {
    expect(toLessonHtml("linha 1\nlinha 2\n\nnovo <b>parágrafo</b> & cia")).toBe(
      "<p>linha 1<br>linha 2</p><p>novo &lt;b&gt;parágrafo&lt;/b&gt; &amp; cia</p>",
    );
  });

  it("vazio continua vazio", () => {
    expect(toLessonHtml("")).toBe("");
    expect(toLessonHtml("   \n ")).toBe("");
  });

  it("texto que só começa com '<' não é confundido com HTML", () => {
    expect(isLessonHtml("<3 essa aula")).toBe(false);
    expect(isLessonHtml("<p>x</p>")).toBe(true);
  });
});

describe("sanitizeLessonHtml", () => {
  it("mantém a formatação do editor", () => {
    const html =
      '<h2 style="text-align: center">T</h2><h3>S</h3><p><strong>b</strong> <em>i</em> <u>u</u> <s>s</s> <code>c</code></p>' +
      "<ul><li><p>a</p></li></ul><ol><li><p>b</p></li></ol><blockquote><p>q</p></blockquote><hr>";
    expect(sanitizeLessonHtml(html)).toBe(html);
  });

  it("remove script, handlers, imagens e iframes", () => {
    expect(
      sanitizeLessonHtml(
        '<p onclick="alert(1)">oi</p><script>alert(1)</script><img src=x onerror="alert(1)"><iframe src="https://x"></iframe>',
      ),
    ).toBe("<p>oi</p>");
  });

  it("derruba href javascript: e força target/rel", () => {
    expect(sanitizeLessonHtml('<p><a href="javascript:alert(1)">x</a></p>')).toBe(
      '<p><a target="_blank" rel="noopener noreferrer nofollow">x</a></p>',
    );
    expect(
      sanitizeLessonHtml('<p><a href="https://deepalpha.fun" target="_self">s</a></p>'),
    ).toBe(
      '<p><a href="https://deepalpha.fun" target="_blank" rel="noopener noreferrer nofollow">s</a></p>',
    );
  });

  it("de style, só o text-align", () => {
    expect(
      sanitizeLessonHtml(
        '<p style="text-align: right; color: red; background: url(x)">c</p>',
      ),
    ).toBe('<p style="text-align: right">c</p>');
    expect(sanitizeLessonHtml('<p style="color: red">c</p>')).toBe("<p>c</p>");
  });

  it("texto puro antigo sai como parágrafos seguros", () => {
    expect(sanitizeLessonHtml("a <script>x</script>\nb")).toBe(
      "<p>a &lt;script&gt;x&lt;/script&gt;<br>b</p>",
    );
  });
});

describe("lessonPlainText", () => {
  it("achata o HTML numa linha legível", () => {
    expect(
      lessonPlainText(
        "<h2>Intro</h2><p>Use <strong>stop</strong> &amp; gestão</p><ul><li><p>um</p></li><li><p>dois</p></li></ul>",
      ),
    ).toBe("Intro Use stop & gestão um dois");
  });

  it("texto puro antigo só perde as quebras", () => {
    expect(lessonPlainText("linha 1\n\nlinha 2")).toBe("linha 1 linha 2");
  });
});
