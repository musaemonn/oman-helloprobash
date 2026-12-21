module.exports = {
  layout: "post.njk",
  lang: "bn",
  eleventyComputed: {
    permalink: (d) => (d.status === "publish" ? `/${d.slug || d.page.fileSlug}/` : false),
    eleventyExcludeFromCollections: (d) => d.status !== "publish",
    pTitle: (d) => d.title,
    pDesc: (d) => d.description,
    pImage: (d) => d.image,
    bnUrl: (d) => `/${d.slug || d.page.fileSlug}/`,
    enUrl: (d) => (d.title_en ? `/en/${d.slug || d.page.fileSlug}/` : null),
  },
};
