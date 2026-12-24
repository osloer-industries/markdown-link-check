import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

import extractMarkdownLinks from "../extract-markdown-links.mts";
import { extractHtmlLinks } from "../extract-html-links.mts";

const require = createRequire(import.meta.url);
const expect = require("expect.js");

const dirname =
  process.platform === "win32"
    ? path.dirname(fileURLToPath(import.meta.url)).replace(/\\/g, "/")
    : path.dirname(fileURLToPath(import.meta.url));

describe("extract-markdown-links", function () {
  it("returns an empty array when no links are present", function () {
    expect(extractMarkdownLinks("No links here")).to.eql([]);
  });

  it("extracts links with emojis", function () {
    expect(extractMarkdownLinks("**[📣 Foo!](https://www.example.com)**")).to.eql([
      "https://www.example.com",
    ]);
  });

  it("extracts inline links", function () {
    expect(extractMarkdownLinks("[example](http://www.example.com)")).to.eql([
      "http://www.example.com",
    ]);
  });

  it("extracts hash links", function () {
    expect(extractMarkdownLinks("[foobar](#foobar)")).to.eql(["#foobar"]);
  });

  it("extracts inline HTML anchors", function () {
    expect(extractMarkdownLinks('<a href="http://foo.bar.test">foo</a>')).to.eql([
      "http://foo.bar.test",
    ]);
  });

  it("extracts mailto autolinks", function () {
    expect(extractMarkdownLinks("<test@example.com>)")).to.eql(["mailto:test@example.com"]);
  });

  it("unescapes parentheses in link destinations", function () {
    expect(
      extractMarkdownLinks(
        "[XMLHttpRequest](http://msdn.microsoft.com/library/ie/ms535874\\(v=vs.85\\).aspx)",
      ),
    ).to.eql(["http://msdn.microsoft.com/library/ie/ms535874(v=vs.85).aspx"]);
  });

  it("extracts image links", function () {
    expect(extractMarkdownLinks("![example](http://www.example.com/image.jpg)")).to.eql([
      "http://www.example.com/image.jpg",
    ]);
    expect(extractMarkdownLinks("![example](foo/image.jpg)")).to.eql(["foo/image.jpg"]);
  });

  it("extracts multiple image links", function () {
    expect(
      extractMarkdownLinks("![img](http://www.example.test/hello.jpg) ![img](hello.jpg)"),
    ).to.eql(["http://www.example.test/hello.jpg", "hello.jpg"]);
  });

  it("extracts bare links", function () {
    expect(extractMarkdownLinks("This is a link: http://www.example.com")).to.eql([
      "http://www.example.com",
    ]);
  });

  it("extracts multiple inline links", function () {
    expect(
      extractMarkdownLinks(
        "This is an [example](http://www.example.com). Hope it [works](http://www.example.com/works)",
      ),
    ).to.eql(["http://www.example.com", "http://www.example.com/works"]);
  });

  it("skips links inside fenced code blocks", function () {
    const input = ["```", "[no](http://skip.test)", "```", "[yes](http://keep.test)"].join("\n");
    expect(extractMarkdownLinks(input)).to.eql(["http://keep.test"]);
  });

  it("skips links inside inline code", function () {
    expect(extractMarkdownLinks("`[no](http://skip.test)` [yes](http://keep.test)")).to.eql([
      "http://keep.test",
    ]);
  });

  it("resolves reference-style links", function () {
    expect(extractMarkdownLinks("[link][def]\n\n[def]: http://reference.test")).to.eql([
      "http://reference.test",
    ]);
  });

  it("extracts links from repository fixture markdown files", function () {
    const fixtures = ["sample.md", "hash-links.md", "file.md", "local-file.md"];
    for (const name of fixtures) {
      const markdown = fs.readFileSync(path.join(dirname, name), "utf8");
      const links = extractMarkdownLinks(markdown);
      expect(links.length).to.be.greaterThan(0);
    }
  });

  it("ignores HTML comments when extracting raw tags", function () {
    expect(extractHtmlLinks('<!-- <a href="http://hidden.test"> -->')).to.eql([]);
  });

  it("reads unquoted href attributes like cheerio", function () {
    expect(extractHtmlLinks("<a href=foo>bar</a>")).to.eql(["foo"]);
    expect(extractHtmlLinks("<link href=/style.css>")).to.eql(["/style.css"]);
  });

  it("orders links by tag name like html-link-extractor", function () {
    expect(
      extractHtmlLinks('<img src="a.png"><link href="b.css"><video src="c.mp4"></video>'),
    ).to.eql(["b.css", "a.png", "c.mp4"]);
  });

  it("does not treat partial attribute names as href", function () {
    expect(extractHtmlLinks('<a data-href="http://wrong.test" href="http://right.test">')).to.eql([
      "http://right.test",
    ]);
  });

  it("decodes HTML character references in href attributes", function () {
    expect(
      extractHtmlLinks('<a href="https://entities.test?q=1&amp;b=2&#47;c">'),
    ).to.eql(["https://entities.test?q=1&b=2/c"]);
  });
});