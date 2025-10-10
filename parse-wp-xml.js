#!/usr/bin/env node

/**
 * Parse WordPress XML export and match posts to markdown files
 */

const fs = require('fs');
const path = require('path');

// Simple XML parser to extract post data
function parseWordPressXML(xmlContent) {
  const posts = [];

  // Split by <item> tags
  const itemMatches = xmlContent.match(/<item>[\s\S]*?<\/item>/g) || [];

  for (const item of itemMatches) {
    // Extract post_id
    const idMatch = item.match(/<wp:post_id>(\d+)<\/wp:post_id>/);

    // Extract title
    const titleMatch = item.match(/<title><!\[CDATA\[(.*?)\]\]><\/title>/);

    // Extract post_type
    const typeMatch = item.match(/<wp:post_type><!\[CDATA\[(.*?)\]\]><\/wp:post_type>/);

    // Extract status
    const statusMatch = item.match(/<wp:status><!\[CDATA\[(.*?)\]\]><\/wp:status>/);

    if (idMatch && titleMatch && typeMatch) {
      const postType = typeMatch[1];
      const status = statusMatch ? statusMatch[1] : 'unknown';

      // Only include actual posts (not attachments, pages, etc.)
      if (postType === 'post') {
        posts.push({
          id: parseInt(idMatch[1]),
          title: titleMatch[1],
          type: postType,
          status: status
        });
      }
    }
  }

  return posts;
}

// Normalize title for comparison
function normalizeTitle(title) {
  return title.toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

// Match posts to markdown files
function matchPostsToFiles(posts, mdFiles) {
  const matches = [];

  for (const mdFile of mdFiles) {
    const fileName = path.basename(mdFile);

    // Read first few lines to get markdown title
    const content = fs.readFileSync(mdFile, 'utf-8');
    const lines = content.split('\n').slice(0, 10);

    // Find first heading (H1, H2, or H3)
    let mdTitle = null;
    for (const line of lines) {
      const match = line.match(/^#{1,3}\s+(.+)$/);
      if (match) {
        mdTitle = match[1];
        break;
      }
    }

    if (!mdTitle) {
      console.warn(`No title found in ${fileName}`);
      continue;
    }

    const normalizedMdTitle = normalizeTitle(mdTitle);

    // Try to find matching post
    let bestMatch = null;
    let bestScore = 0;

    // Extract chapter/movement number from markdown title
    const chapterMatch = mdTitle.match(/chapter\s+(\d+)/i);
    const movementMatch = mdTitle.match(/movement\s+(\d+)/i);

    for (const post of posts) {
      const normalizedPostTitle = normalizeTitle(post.title);

      // Try chapter number matching first
      if (chapterMatch) {
        const chapterNum = chapterMatch[1];
        const postChapterMatch = post.title.match(/chapter\s+(\d+)/i);
        if (postChapterMatch && postChapterMatch[1] === chapterNum) {
          bestMatch = post;
          break;
        }
      }

      // Try movement number matching
      if (movementMatch) {
        const movementNum = movementMatch[1];
        const postMovementMatch = post.title.match(/movement\s+(\d+)/i);
        if (postMovementMatch && postMovementMatch[1] === movementNum) {
          bestMatch = post;
          break;
        }
      }

      // Fallback to substring matching
      if (normalizedPostTitle.includes(normalizedMdTitle) ||
          normalizedMdTitle.includes(normalizedPostTitle)) {
        const score = Math.min(normalizedPostTitle.length, normalizedMdTitle.length);
        if (score > bestScore) {
          bestScore = score;
          bestMatch = post;
        }
      }
    }

    if (bestMatch) {
      matches.push({
        file: mdFile,
        fileName: fileName,
        mdTitle: mdTitle,
        post: bestMatch
      });
    } else {
      console.warn(`No match found for: ${fileName} (title: ${mdTitle})`);
    }
  }

  return matches;
}

// Main
async function main() {
  const xmlFile = process.argv[2] || 'skylerthomas.WordPress.2025-10-04 (1).xml';
  const mdDir = process.argv[3] || '../skylerthomaswiki';

  console.log(`Reading XML: ${xmlFile}`);
  const xmlContent = fs.readFileSync(xmlFile, 'utf-8');

  console.log('Parsing WordPress export...');
  const posts = parseWordPressXML(xmlContent);
  console.log(`Found ${posts.length} posts in XML`);

  console.log(`\nScanning markdown files in: ${mdDir}`);
  const mdFiles = fs.readdirSync(mdDir)
    .filter(f => f.endsWith('.md') && f.includes('chapter') || f.includes('introduction') || f.includes('movement'))
    .map(f => path.join(mdDir, f))
    .sort();

  console.log(`Found ${mdFiles.length} markdown files`);

  console.log('\nMatching posts to files...');
  const matches = matchPostsToFiles(posts, mdFiles);

  console.log(`\n=== MATCHES (${matches.length}) ===\n`);
  for (const match of matches) {
    console.log(`${match.fileName}`);
    console.log(`  MD Title: ${match.mdTitle}`);
    console.log(`  WP Post:  ${match.post.title} (ID: ${match.post.id}, Status: ${match.post.status})`);
    console.log();
  }

  // Output JSON mapping
  const mapping = {};
  for (const match of matches) {
    mapping[match.fileName] = {
      post_id: match.post.id,
      wp_title: match.post.title,
      status: match.post.status
    };
  }

  fs.writeFileSync('post-mapping.json', JSON.stringify(mapping, null, 2));
  console.log('\nMapping saved to: post-mapping.json');
}

main();
