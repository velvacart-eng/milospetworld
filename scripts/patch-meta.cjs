const fs = require("fs");
const p = "src/app/(store)/store/product/[slug]/page.tsx";
let src = fs.readFileSync(p, "utf8");

const oldBlock = `  return {
    title: product.name,
    description:
      product.description?.slice(0, 160) ??
      \`Buy \${product.name} from Milo's Pet World store.\`,
    openGraph: { images: product.images?.[0] ? [product.images[0]] : undefined },
  };`;

const newBlock = `  const desc = (product.description ?? "")
    .replace(/\\s+/g, " ")
    .slice(0, 158);
  const baseName = product.name.split(" — ")[0];
  return {
    title: \`\${product.name} | Buy Online at Milo's Pet World\`,
    description:
      desc ||
      \`Shop \${baseName} online at Milo's Pet World. Free shipping over $75, 30-day returns, fast US delivery.\`,
    keywords: [
      baseName,
      \`\${baseName} for dogs\`,
      \`\${baseName} for cats\`,
      \`buy \${baseName} online\`,
      product.category_slug
        ? \`\${product.category_slug} pet supplies\`
        : "pet supplies",
      "Milo's Pet World",
    ],
    alternates: {
      canonical: \`https://shop.milospetworld.com/product/\${product.slug}\`,
    },
    openGraph: {
      title: product.name,
      description: desc,
      type: "website",
      images: product.images?.[0] ? [product.images[0]] : undefined,
    },
  };`;

if (!src.includes(oldBlock)) {
  console.log("OLD BLOCK NOT FOUND");
  process.exit(1);
}
src = src.replace(oldBlock, newBlock);
fs.writeFileSync(p, src);
console.log("meta updated ok");
