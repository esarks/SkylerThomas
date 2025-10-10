#!/usr/bin/env node

/**
 * WordPress Markdown Sync Tool (WPAPI version)
 * Syncs markdown files to WordPress via REST API using wpapi library
 */

const fs = require('fs');
const path = require('path');
const WPAPI = require('wpapi');
const { marked } = require('marked');
require('dotenv').config();

// Markdown to HTML converter using marked library
function markdownToHTML(markdown) {
  // Convert markdown to HTML first
  let html = marked(markdown);

  // Then replace MP3 links with WordPress audio shortcode
  // Pattern: <a href="url.mp3">text</a> -> [audio src="url.mp3"]
  html = html.replace(/<a href="(https?:\/\/[^"]+\.mp3)"[^>]*>[^<]*<\/a>/gi, '[audio src="$1"]');

  return html;
}

// Create WordPress API client
function createWPClient() {
  const siteUrl = process.env.WP_SITE_URL.replace(/\/$/, '');

  const wp = new WPAPI({
    endpoint: `${siteUrl}/wp-json`,
    username: process.env.WP_USERNAME,
    password: process.env.WP_APP_PASSWORD
  });

  return wp;
}

// Main sync function
async function syncPost(filePath, postIdentifier = null) {
  // Read markdown file
  if (!fs.existsSync(filePath)) {
    throw new Error(`File not found: ${filePath}`);
  }

  let markdown = fs.readFileSync(filePath, 'utf-8');

  // Extract metadata from frontmatter (if present)
  let wpPostId = null;
  let existingFrontmatter = {};
  const frontmatterMatch = markdown.match(/^---\s*\n([\s\S]*?)\n---\s*\n/);
  if (frontmatterMatch) {
    const frontmatter = frontmatterMatch[1];
    const idMatch = frontmatter.match(/wp_post_id:\s*(\d+)/);
    if (idMatch) {
      wpPostId = parseInt(idMatch[1]);
      existingFrontmatter.wp_post_id = wpPostId;
    }
    // Remove frontmatter from markdown
    markdown = markdown.replace(/^---\s*\n[\s\S]*?\n---\s*\n/, '').trim();
  }

  // Update timestamp
  const now = new Date();
  const timestamp = now.toISOString().replace('T', ' ').substring(0, 19);
  existingFrontmatter.last_updated = timestamp;

  // Extract title from first H1
  const titleMatch = markdown.match(/^#\s*(.+)$/m);
  const title = titleMatch ? titleMatch[1] : path.basename(filePath, '.md');

  // Remove any orphaned "last_updated:" lines
  markdown = markdown.replace(/^last_updated:.*$/gm, '');

  // Add/update timestamp line after the FIRST H1 heading only
  const timestampLine = `*Last updated: ${existingFrontmatter.last_updated}*`;

  if (markdown.match(/^\*Last updated:.*\*$/m)) {
    // Update existing timestamp
    markdown = markdown.replace(/^\*Last updated:.*\*$/m, timestampLine);
  } else {
    // Add timestamp after FIRST H1 heading
    markdown = markdown.replace(/^(#\s*.+)$/m, `$1\n\n${timestampLine}`);
  }

  // Clean up any extra blank lines
  markdown = markdown.replace(/\n{3,}/g, '\n\n');

  // Remove the first H1 from content (it becomes the WordPress title)
  const markdownWithoutTitle = markdown.replace(/^#\s*.+$/m, '').trim();

  // Convert to HTML
  let content = markdownToHTML(markdownWithoutTitle);

  const postData = {
    title: title,
    content: content,
    status: 'publish'
  };

  // Write updated frontmatter and content back to file
  const frontmatterLines = [];
  if (existingFrontmatter.wp_post_id) {
    frontmatterLines.push(`wp_post_id: ${existingFrontmatter.wp_post_id}`);
  }
  frontmatterLines.push(`last_updated: ${existingFrontmatter.last_updated}`);

  const newFrontmatter = `---\n${frontmatterLines.join('\n')}\n---\n\n`;
  const updatedFileContent = newFrontmatter + markdown;
  fs.writeFileSync(filePath, updatedFileContent);
  console.log(`Updated timestamp: ${existingFrontmatter.last_updated}`);

  const wp = createWPClient();
  let result;

  // Use command line arg if provided, otherwise use metadata from file
  const effectiveIdentifier = postIdentifier || wpPostId;

  if (effectiveIdentifier) {
    if (!isNaN(effectiveIdentifier)) {
      const postId = parseInt(effectiveIdentifier);
      const source = wpPostId ? 'from file metadata' : 'from command line';
      console.log(`Updating post ID: ${postId} (${source})`);
      console.log(`New title will be: "${title}"`);

      result = await wp.posts().id(postId).update(postData);
      console.log(`✓ Post updated successfully!`);
    } else {
      // Try to find by slug
      const posts = await wp.posts().slug(effectiveIdentifier).get();

      if (posts && posts.length > 0) {
        const existingPost = posts[0];
        const postId = existingPost.id;
        const oldTitle = existingPost.title.rendered;
        console.log(`Updating post: "${oldTitle}" (ID: ${postId})`);
        console.log(`New title will be: "${title}"`);

        result = await wp.posts().id(postId).update(postData);
        console.log(`✓ Post updated successfully!`);
      } else {
        console.log(`Post not found: ${postIdentifier}`);
        console.log(`Creating new post instead...`);
        result = await wp.posts().create(postData);
        console.log(`✓ New post created! ID: ${result.id}`);
      }
    }
  } else {
    // Create new post
    console.log(`Creating new post: "${title}"`);
    result = await wp.posts().create(postData);
    console.log(`✓ Post created successfully! ID: ${result.id}`);

    // Update the markdown file with the new post ID
    if (result.id && !wpPostId) {
      console.log(`Adding wp_post_id to file metadata...`);
      const currentContent = fs.readFileSync(filePath, 'utf-8');

      const updatedContent = currentContent.replace(
        /^---\n([\s\S]*?)\n---\n/,
        `---\nwp_post_id: ${result.id}\n$1\n---\n`
      );
      fs.writeFileSync(filePath, updatedContent);
      console.log(`✓ Post ID ${result.id} added to file metadata!`);
    }
  }

  console.log(`View at: ${result.link}`);
  return result;
}

// CLI Interface
async function main() {
  const args = process.argv.slice(2);

  if (args.length === 0) {
    console.log(`
WordPress Markdown Sync Tool (WPAPI)
Usage:
  ./wp-sync-wpapi.js <markdown-file> [post-id-or-slug]

Examples:
  ./wp-sync-wpapi.js chapter-01.md              # Create new post
  ./wp-sync-wpapi.js chapter-01.md 123          # Update post ID 123
  ./wp-sync-wpapi.js chapter-01.md my-slug      # Update post with slug "my-slug"

Environment variables required (.env file):
  WP_SITE_URL         - Your WordPress site URL (e.g., https://www.skylerthomas.com)
  WP_USERNAME         - WordPress username
  WP_APP_PASSWORD     - WordPress application password
    `);
    process.exit(1);
  }

  const filePath = args[0];
  const postIdentifier = args[1] || null;

  // Check environment variables
  if (!process.env.WP_SITE_URL || !process.env.WP_USERNAME || !process.env.WP_APP_PASSWORD) {
    console.error('Error: Missing required environment variables.');
    console.error('Please create a .env file with WP_SITE_URL, WP_USERNAME, and WP_APP_PASSWORD');
    process.exit(1);
  }

  try {
    await syncPost(filePath, postIdentifier);
  } catch (error) {
    console.error('Error:', error.message);
    if (error.data) {
      console.error('Error data:', JSON.stringify(error.data, null, 2));
    }
    process.exit(1);
  }
}

main();
