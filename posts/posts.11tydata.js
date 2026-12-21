module.exports = {
  layout: "post.njk",
  eleventyComputed: {
    permalink: (d) => (d.status === "publish" ? `/${d.slug || d.page.fileSlug}/` : false),
    eleventyExcludeFromCollections: (d) => d.status !== "publish",
  },
};
