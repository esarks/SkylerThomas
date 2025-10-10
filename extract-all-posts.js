#!/usr/bin/env node

const fs = require('fs');

const xmlFile = '/Users/paulmarshall/Downloads/skylerthomas.WordPress.2025-10-04 (1).xml';
const outputDir = 'restore2';

// Create output directory
if (!fs.existsSync(outputDir)) {
  fs.mkdirSync(outputDir);
}

const xml = fs.readFileSync(xmlFile, 'utf8');

// Extract all items
const items = xml.split('<item>').slice(1);

let postCount = 0;

for (const item of items) {
  // Check if it's a post
  if (item.includes('<wp:post_type><![CDATA[post]]></wp:post_type>')) {
    // Extract post ID
    const postIdMatch = item.match(/<wp:post_id>(\d+)<\/wp:post_id>/);
    const postId = postIdMatch ? postIdMatch[1] : '';

    // Extract title
    const titleMatch = item.match(/<title><!\[CDATA\[(.*?)\]\]><\/title>/);
    const title = titleMatch ? titleMatch[1] : '';

    // Extract content
    const contentMatch = item.match(/<content:encoded><!\[CDATA\[([\s\S]*?)\]\]><\/content:encoded>/);
    const content = contentMatch ? contentMatch[1] : '';

    if (postId && title) {
      // Create safe filename
      const safeTitle = title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .substring(0, 50);

      const filename = `${outputDir}/${postId}_${safeTitle}.md`;

      // Create markdown content
      const markdown = `---
wp_post_id: ${postId}
---

# ${title}

${content}
`;

      fs.writeFileSync(filename, markdown);
      postCount++;
      console.log(`Created: ${filename}`);
    }
  }
}

console.log(`\nExtracted ${postCount} posts to ${outputDir}/`);
