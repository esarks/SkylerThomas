#!/usr/bin/env node

/**
 * WordPress Markdown Sync Tool
 * Syncs markdown files to WordPress via REST API
 */

const fs = require('fs');
const path = require('path');
const https = require('https');
require('dotenv').config();

// Markdown to HTML converter
function markdownToHTML(markdown) {
  // Basic markdown conversion (you can enhance this with a library like marked)
  let html = markdown;

  // Headers
  html = html.replace(/^### (.*$)/gim, '<h3>$1</h3>');
  html = html.replace(/^## (.*$)/gim, '<h2>$1</h2>');
  html = html.replace(/^# (.*$)/gim, '<h1>$1</h1>');

  // Bold
  html = html.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');

  // Italic
  html = html.replace(/\*(.+?)\*/g, '<em>$1</em>');

  // Links
  html = html.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');

  // Paragraphs
  html = html.split('\n\n').map(para => {
    if (!para.startsWith('<')) {
      return `<p>${para.replace(/\n/g, '<br>')}</p>`;
    }
    return para;
  }).join('\n');

  return html;
}

// WordPress REST API request
function wpRequest(endpoint, method = 'GET', data = null) {
  return new Promise((resolve, reject) => {
    const url = new URL(endpoint, process.env.WP_SITE_URL);
    const auth = Buffer.from(`${process.env.WP_USERNAME}:${process.env.WP_APP_PASSWORD}`).toString('base64');

    const options = {
      hostname: url.hostname,
      path: url.pathname + url.search,
      method: method,
      headers: {
        'Authorization': `Basic ${auth}`,
        'Content-Type': 'application/json',
        'User-Agent': 'WordPress-Sync-Tool/1.0',
        'Accept': 'application/json'
      }
    };

    const req = https.request(options, (res) => {
      let body = '';

      res.on('data', (chunk) => {
        body += chunk;
      });

      res.on('end', () => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve(JSON.parse(body));
        } else {
          reject(new Error(`HTTP ${res.statusCode}: ${body}`));
        }
      });
    });

    req.on('error', reject);

    if (data) {
      req.write(JSON.stringify(data));
    }

    req.end();
  });
}

// Get post by slug or ID
async function getPost(identifier) {
  try {
    // Try as ID first
    if (!isNaN(identifier)) {
      return await wpRequest(`/wp-json/wp/v2/posts/${identifier}`);
    }

    // Try as slug
    const posts = await wpRequest(`/wp-json/wp/v2/posts?slug=${identifier}`);
    return posts.length > 0 ? posts[0] : null;
  } catch (error) {
    return null;
  }
}

// Create or update post
async function syncPost(filePath, postIdentifier = null) {
  // Read markdown file
  if (!fs.existsSync(filePath)) {
    throw new Error(`File not found: ${filePath}`);
  }

  const markdown = fs.readFileSync(filePath, 'utf-8');

  // Extract title from first H1 or filename
  const titleMatch = markdown.match(/^#\s+(.+)$/m);
  const title = titleMatch ? titleMatch[1] : path.basename(filePath, '.md');

  // Convert to HTML
  const content = markdownToHTML(markdown);

  const postData = {
    title: title,
    content: content,
    status: 'draft' // Change to 'publish' when ready
  };

  let result;

  if (postIdentifier) {
    // Update existing post
    const existingPost = await getPost(postIdentifier);

    if (existingPost) {
      console.log(`Updating post: "${existingPost.title.rendered}" (ID: ${existingPost.id})`);
      result = await wpRequest(`/wp-json/wp/v2/posts/${existingPost.id}`, 'POST', postData);
      console.log(`✓ Post updated successfully!`);
    } else {
      console.log(`Post not found: ${postIdentifier}`);
      console.log(`Creating new post instead...`);
      result = await wpRequest('/wp-json/wp/v2/posts', 'POST', postData);
      console.log(`✓ New post created! ID: ${result.id}`);
    }
  } else {
    // Create new post
    console.log(`Creating new post: "${title}"`);
    result = await wpRequest('/wp-json/wp/v2/posts', 'POST', postData);
    console.log(`✓ Post created successfully! ID: ${result.id}`);
  }

  console.log(`View at: ${result.link}`);
  return result;
}

// CLI Interface
async function main() {
  const args = process.argv.slice(2);

  if (args.length === 0) {
    console.log(`
WordPress Markdown Sync Tool
Usage:
  ./wp-sync.js <markdown-file> [post-id-or-slug]

Examples:
  ./wp-sync.js chapter-01.md              # Create new post
  ./wp-sync.js chapter-01.md 123          # Update post ID 123
  ./wp-sync.js chapter-01.md my-slug      # Update post with slug "my-slug"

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
    process.exit(1);
  }
}

main();
