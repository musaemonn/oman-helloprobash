const markdownIt = require("markdown-it");
const md = markdownIt({ html: true, linkify: true });
module.exports = function (cfg) {
  cfg.addPassthroughCopy("assets");
  cfg.addPassthroughCopy("admin");
  cfg.addPassthroughCopy({ "robots.txt": "robots.txt" });
  cfg.addPassthroughCopy({ "_headers": "_headers" });
  cfg.addFilter("fmtDate", (d, lang) => new Date(d).toLocaleDateString(lang === "en" ? "en-GB" : "bn-BD", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Dhaka" }));
  cfg.addFilter("iso", (d) => new Date(d).toISOString());
  cfg.addFilter("md", (s) => md.render(String(s || "")));
  cfg.addFilter("strip", (s) => String(s || "").replace(/<[^>]+>/g, " ").replace(/[#*_>`\[\]]/g, "").replace(/\s+/g, " ").trim());
  cfg.addFilter("json", (v) => JSON.stringify(v));
  const pub = (api) => api.getFilteredByGlob("posts/*.md").filter((p) => p.data.status === "publish").sort((a, b) => b.date - a.date);
  cfg.addCollection("posts", pub);
  cfg.addCollection("postsEn", (api) => pub(api).filter((p) => p.data.title_en));
  return { dir: { input: ".", includes: "_includes", output: "_site" }, markdownTemplateEngine: false, htmlTemplateEngine: "njk", templateFormats: ["md", "njk", "html"] };
};
