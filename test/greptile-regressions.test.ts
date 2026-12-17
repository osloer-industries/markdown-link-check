import { parseLoadedConfigJson } from "../src/parse-loaded-config.ts";

const expect = require("expect.js");
const markdownLinkCheck = require("..");

describe("Greptile review regressions", function () {
  this.timeout(5000);

  it("parseLoadedConfigJson keeps ms-format timeout and fallbackRetryDelay strings", function () {
    const config = parseLoadedConfigJson(
      JSON.stringify({
        timeout: "20s",
        fallbackRetryDelay: "30s",
      }),
    );
    expect(config.timeout).to.be("20s");
    expect(config.fallbackRetryDelay).to.be("30s");
  });

  it("preserves heading text when a label is not an adjacent markdown link", function (done) {
    const markdown = [
      "## [BETA] Use [guide](#beta-use-guide)",
      "",
      "See [beta use guide](#beta-use-guide).",
      "",
    ].join("\n");

    markdownLinkCheck(markdown, {}, (error: Error | null, results?: Array<{ link: string; status: string }>) => {
      expect(error).to.be(null);
      const betaLink = results?.find((entry) => entry.link === "#beta-use-guide");
      expect(betaLink?.status).to.be("alive");
      done();
    });
  });

  it("reserves disambiguated section slugs when a heading text already ends with -N", function (done) {
    const markdown = [
      "# Foo",
      "# Foo",
      "# Foo 1",
      "",
      "Duplicate slug collision link [third foo](#foo-1-1).",
      "",
    ].join("\n");

    markdownLinkCheck(markdown, {}, (error: Error | null, results?: Array<{ link: string; status: string }>) => {
      expect(error).to.be(null);
      const link = results?.find((entry) => entry.link === "#foo-1-1");
      expect(link?.status).to.be("alive");
      done();
    });
  });
});