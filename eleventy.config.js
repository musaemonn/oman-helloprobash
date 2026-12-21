module.exports = function (cfg) {
  cfg.addPassthroughCopy("assets");
  cfg.addPassthroughCopy("admin");
  cfg.addPassthroughCopy({ "robots.txt": "robots.txt" });
  cfg.addPassthroughCopy({ "_headers": "_headers" });
  const bn = (d) => new Date(d).toLocaleDateString("bn-BD", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Dhaka" });
  cfg.addFilter("bnDate", bn);
  cfg.addFilter("iso", (d) => new Date(d).toISOString());
  cfg.addFilter("strip", (s) => String(s || "").replace(/<[^>]+>/g, " ").replace(/[#*_>`\[\]]/g, "").replace(/\s+/g, " ").trim());
  cfg.addFilter("limit", (a, n) => (a || []).slice(0, n));
  cfg.addFilter("json", (v) => JSON.stringify(v));
  cfg.addCollection("posts", (api) =>
    api.getFilteredByGlob("posts/*.md")
      .filter((p) => p.data.status === "publish")
      .sort((a, b) => b.date - a.date));
  return { dir: { input: ".", includes: "_includes", output: "_site" }, markdownTemplateEngine: false, htmlTemplateEngine: "njk", templateFormats: ["md", "njk", "html"] };
};
