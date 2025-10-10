#!/usr/bin/env node

const fs = require('fs');

const xmlFile = '/Users/paulmarshall/Downloads/skylerthomas.WordPress.2025-10-04 (1).xml';
const xml = fs.readFileSync(xmlFile, 'utf8');

// Extract all items
const items = xml.split('<item>').slice(1);

const posts = [];

for (const item of items) {
  // Check if it's a post
  if (item.includes('<wp:post_type><![CDATA[post]]></wp:post_type>')) {
    // Extract post ID
    const postIdMatch = item.match(/<wp:post_id>(\d+)<\/wp:post_id>/);
    const postId = postIdMatch ? postIdMatch[1] : '';

    // Extract title
    const titleMatch = item.match(/<title><!\[CDATA\[(.*?)\]\]><\/title>/);
    const title = titleMatch ? titleMatch[1] : '';

    if (postId && title) {
      posts.push({ id: postId, title: title });
    }
  }
}

// Sort by ID
posts.sort((a, b) => parseInt(a.id) - parseInt(b.id));

// Generate markdown table
let markdown = '| Post ID | Title |\n';
markdown += '|---------|-------|\n';

for (const post of posts) {
  markdown += `| ${post.id} | ${post.title} |\n`;
}

fs.writeFileSync('restore/inventory2.md', markdown);
console.log(`Extracted ${posts.length} posts to restore/inventory2.md`);
