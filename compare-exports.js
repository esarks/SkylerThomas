#!/usr/bin/env node

const fs = require('fs');

const xmlFile1 = '/Users/paulmarshall/Downloads/skylerthomas.WordPress.2025-10-04 (1).xml';
const xmlFile2 = '/Users/paulmarshall/Downloads/skylerthomas.WordPress.2025-10-05.xml';

// Function to extract posts from XML
function extractPosts(xmlFile) {
  const xml = fs.readFileSync(xmlFile, 'utf8');
  const items = xml.split('<item>').slice(1);
  const posts = {};

  for (const item of items) {
    if (item.includes('<wp:post_type><![CDATA[post]]></wp:post_type>')) {
      const postIdMatch = item.match(/<wp:post_id>(\d+)<\/wp:post_id>/);
      const postId = postIdMatch ? postIdMatch[1] : '';

      const titleMatch = item.match(/<title><!\[CDATA\[(.*?)\]\]><\/title>/);
      const title = titleMatch ? titleMatch[1] : '';

      if (postId && title) {
        posts[postId] = title;
      }
    }
  }

  return posts;
}

console.log('Extracting posts from first export...');
const posts1 = extractPosts(xmlFile1);

console.log('Extracting posts from second export...');
const posts2 = extractPosts(xmlFile2);

// Get all unique post IDs
const allIds = new Set([...Object.keys(posts1), ...Object.keys(posts2)]);
const sortedIds = Array.from(allIds).sort((a, b) => parseInt(a) - parseInt(b));

// Generate markdown table
let markdown = '| ID | Export 2025-10-04 | Export 2025-10-05 |\n';
markdown += '|----|-------------------|-------------------|\n';

for (const id of sortedIds) {
  const title1 = posts1[id] || '(not found)';
  const title2 = posts2[id] || '(not found)';

  // Mark differences
  let marker = '';
  if (title1 !== title2) {
    marker = ' ⚠️';
  }

  markdown += `| ${id} | ${title1} | ${title2}${marker} |\n`;
}

fs.writeFileSync('compare.md', markdown);

const total1 = Object.keys(posts1).length;
const total2 = Object.keys(posts2).length;

console.log(`\nComparison complete!`);
console.log(`Export 2025-10-04: ${total1} posts`);
console.log(`Export 2025-10-05: ${total2} posts`);
console.log(`Total unique IDs: ${sortedIds.length}`);
console.log(`\nSaved to compare.md`);
