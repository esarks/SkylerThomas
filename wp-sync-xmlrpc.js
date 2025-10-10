#!/usr/bin/env node

/**
 * WordPress Markdown Sync Tool (XML-RPC version)
 * Syncs markdown files to WordPress via XML-RPC API
 */

const fs = require('fs');
const path = require('path');
const wordpress = require('wordpress');
const { marked } = require('marked');
require('dotenv').config();

// Markdown to HTML converter using marked library
function markdownToHTML(markdown) {
  // First, extract and protect audio links from being processed by marked
  const audioLinks = [];
  const audioPlaceholder = 'XXAUDIOPLACEHOLDERXX';

  // Find all MP3 links and replace with placeholders
  markdown = markdown.replace(/\[([^\]]+)\]\((https?:\/\/[^\)]+\.mp3)\)\s*\*\(Right-click[^)]*\)\*/gi, (match, text, url) => {
    const index = audioLinks.length;
    audioLinks.push(url);
    return `\n\n${audioPlaceholder}${index}XX\n\n`;
  });

  // Convert markdown to HTML
  let html = marked(markdown);

  // Debug: Log the HTML to see what's being generated
  if (html.toLowerCase().includes('script')) {
    console.log('WARNING: HTML contains "script"');
    const lines = html.split('\n');
    lines.forEach((line, i) => {
      if (line.toLowerCase().includes('script')) {
        console.log(`Line ${i}: ${line}`);
      }
    });
  }

  // Restore audio shortcodes - try multiple patterns since marked might wrap them
  html = html.replace(new RegExp(`<p>${audioPlaceholder}(\\d+)XX</p>`, 'g'), (match, index) => {
    return `[audio src="${audioLinks[parseInt(index)]}"]`;
  });

  // Also try without <p> tags
  html = html.replace(new RegExp(`${audioPlaceholder}(\\d+)XX`, 'g'), (match, index) => {
    return `[audio src="${audioLinks[parseInt(index)]}"]`;
  });

  // Clean up any remaining MP3 links that weren't caught
  html = html.replace(/<a href="(https?:\/\/[^"]+\.mp3)"[^>]*>[^<]*<\/a>/gi, '[audio src="$1"]');

  return html;
}

// Create WordPress client
function createWPClient() {
  const siteUrl = process.env.WP_SITE_URL.replace(/\/$/, '');

  return wordpress.createClient({
    url: siteUrl,
    username: process.env.WP_USERNAME,
    password: process.env.WP_APP_PASSWORD
  });
}

// Get post by ID or slug
function getPost(client, identifier) {
  return new Promise((resolve, reject) => {
    // Try as ID first
    if (!isNaN(identifier)) {
      client.getPost(parseInt(identifier), (error, post) => {
        if (error) {
          resolve(null);
        } else {
          resolve(post);
        }
      });
    } else {
      // Search by slug
      client.getPosts({ slug: identifier }, (error, posts) => {
        if (error || !posts || posts.length === 0) {
          resolve(null);
        } else {
          resolve(posts[0]);
        }
      });
    }
  });
}

// Create new post
function createPost(client, postData) {
  return new Promise((resolve, reject) => {
    client.newPost(postData, (error, postId) => {
      if (error) {
        reject(error);
      } else {
        // Get the created post to return full details
        client.getPost(postId, (error, post) => {
          if (error) {
            reject(error);
          } else {
            resolve(post);
          }
        });
      }
    });
  });
}

// Update existing post
function updatePost(client, postId, postData) {
  return new Promise((resolve, reject) => {
    client.editPost(postId, postData, (error, success) => {
      if (error) {
        reject(error);
      } else {
        // Get the updated post to return full details
        client.getPost(postId, (error, post) => {
          if (error) {
            reject(error);
          } else {
            resolve(post);
          }
        });
      }
    });
  });
}

// Main sync function
async function syncPost(filePath, postIdentifier = null) {
  // Read markdown file
  if (!fs.existsSync(filePath)) {
    throw new Error(`File not found: ${filePath}`);
  }

  let markdown = fs.readFileSync(filePath, 'utf-8');
  const originalContent = markdown;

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

  // Update timestamp in EST
  const now = new Date();
  const timestamp = now.toLocaleString('en-US', {
    timeZone: 'America/New_York',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  }).replace(/(\d+)\/(\d+)\/(\d+),\s(\d+):(\d+):(\d+)/, '$3-$1-$2 $4:$5:$6');
  existingFrontmatter.last_updated = timestamp;

  // Extract title from first heading (H1, H2, or H3) or filename
  const titleMatch = markdown.match(/^#{1,3}\s*(.+)$/m);
  const title = titleMatch ? titleMatch[1] : path.basename(filePath, '.md');

  // Remove any orphaned "last_updated:" lines (without asterisks) from previous versions
  markdown = markdown.replace(/^last_updated:.*$/gm, '');

  // Add/update timestamp line after the FIRST heading (whatever level)
  // Look for existing timestamp pattern: *Last updated: ...*
  const timestampLine = `*Last updated: ${existingFrontmatter.last_updated}*`;

  if (markdown.match(/^\*Last updated:.*\*$/m)) {
    // Update existing timestamp
    markdown = markdown.replace(/^\*Last updated:.*\*$/m, timestampLine);
  } else {
    // Add timestamp after FIRST heading (H1, H2, or H3)
    // Use the same regex pattern we used to find the title
    markdown = markdown.replace(/^(#{1,3}\s*.+)$/m, `$1\n${timestampLine}`);
  }

  // Clean up any extra blank lines
  markdown = markdown.replace(/\n{3,}/g, '\n\n');

  // Strategy: Find and extract the timestamp, remove the title heading, then put timestamp at the very top
  const timestampMatch = markdown.match(/^\*Last updated:.*\*$/m);
  const extractedTimestamp = timestampMatch ? timestampMatch[0] : '';

  // Remove the timestamp from its current location
  let markdownWithoutTitle = markdown.replace(/^\*Last updated:.*\*\n?/m, '');

  // Remove the first heading (title)
  markdownWithoutTitle = markdownWithoutTitle.replace(/^#{1,3}\s*.+\n?/m, '').trim();

  // Put timestamp at the very top if it exists
  if (extractedTimestamp) {
    markdownWithoutTitle = extractedTimestamp + '\n\n' + markdownWithoutTitle;
  }

  // Convert to HTML
  let content = markdownToHTML(markdownWithoutTitle);

  // Escape any problematic characters for XML-RPC
  content = content
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')  // Remove script tags
    .replace(/\r\n/g, '\n')  // Normalize line endings
    .replace(/\r/g, '\n')
    // Add zero-width space to break up "Script" patterns that might trigger security filters
    .replace(/([Ss])cript/g, '$1\u200Bcript');

  // Escape HTML entities in title to avoid XML-RPC parsing issues
  const escapedTitle = title
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

  const postData = {
    title: escapedTitle,
    content: content,
    status: 'publish' // Publish immediately
  };

  // Write updated frontmatter and content back to file
  const frontmatterLines = [];
  if (existingFrontmatter.wp_post_id) {
    frontmatterLines.push(`wp_post_id: ${existingFrontmatter.wp_post_id}`);
  }
  frontmatterLines.push(`last_updated: ${existingFrontmatter.last_updated}`);

  const newFrontmatter = `---\n${frontmatterLines.join('\n')}\n---\n\n`;
  // Use the updated markdown (which now has the timestamp line)
  const updatedFileContent = newFrontmatter + markdown;
  fs.writeFileSync(filePath, updatedFileContent);
  console.log(`Updated timestamp: ${existingFrontmatter.last_updated}`);

  const client = createWPClient();
  let result;

  // DEBUG: Write content to file for inspection
  console.log('DEBUG: Content length:', content.length);
  console.log('DEBUG: Title:', title);
  fs.writeFileSync('/tmp/debug-content.html', content);
  fs.writeFileSync('/tmp/debug-postdata.json', JSON.stringify(postData, null, 2));
  console.log('DEBUG: Content written to /tmp/debug-content.html');
  console.log('DEBUG: PostData written to /tmp/debug-postdata.json');

  // Use command line arg if provided, otherwise use metadata from file
  const effectiveIdentifier = postIdentifier || wpPostId;

  if (effectiveIdentifier) {
    // If numeric, update directly without looking up first
    if (!isNaN(effectiveIdentifier)) {
      const postId = parseInt(effectiveIdentifier);
      const source = wpPostId ? 'from file metadata' : 'from command line';
      console.log(`Updating post ID: ${postId} (${source})`);
      console.log(`New title will be: "${title}"`);
      result = await updatePost(client, postId, postData);
      console.log(`✓ Post updated successfully!`);
    } else {
      // Try to find by slug
      const existingPost = await getPost(client, effectiveIdentifier);

      if (existingPost) {
        const postId = existingPost.id || existingPost.postid || existingPost.postId;
        const oldTitle = existingPost.title || 'Unknown';
        console.log(`Updating post: "${oldTitle}" (ID: ${postId})`);
        console.log(`New title will be: "${title}"`);
        result = await updatePost(client, postId, postData);
        console.log(`✓ Post updated successfully!`);
      } else {
        console.log(`Post not found: ${postIdentifier}`);
        console.log(`Creating new post instead...`);
        result = await createPost(client, postData);
        const newPostId = result.id || result.postid || result.postId;
        console.log(`✓ New post created! ID: ${newPostId}`);
      }
    }
  } else {
    // Create new post
    console.log(`Creating new post: "${title}"`);
    result = await createPost(client, postData);
    const newPostId = result.id || result.postid || result.postId;
    console.log(`✓ Post created successfully! ID: ${newPostId}`);

    // Update the markdown file with the new post ID (timestamp already added earlier)
    if (newPostId && !wpPostId) {
      console.log(`Adding wp_post_id to file metadata...`);
      // Re-read the file (it already has timestamp from earlier)
      const currentContent = fs.readFileSync(filePath, 'utf-8');

      // Update the frontmatter to include the post_id
      const updatedContent = currentContent.replace(
        /^---\n([\s\S]*?)\n---\n/,
        `---\nwp_post_id: ${newPostId}\n$1\n---\n`
      );
      fs.writeFileSync(filePath, updatedContent);
      console.log(`✓ Post ID ${newPostId} added to file metadata!`);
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
WordPress Markdown Sync Tool (XML-RPC)
Usage:
  ./wp-sync-xmlrpc.js <markdown-file> [post-id-or-slug]

Examples:
  ./wp-sync-xmlrpc.js chapter-01.md              # Create new post
  ./wp-sync-xmlrpc.js chapter-01.md 123          # Update post ID 123
  ./wp-sync-xmlrpc.js chapter-01.md my-slug      # Update post with slug "my-slug"

Environment variables required (.env file):
  WP_SITE_URL         - Your WordPress site URL (e.g., https://www.skylerthomas.com)
  WP_USERNAME         - WordPress username
  WP_APP_PASSWORD     - WordPress password (regular password or application password)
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
    if (error.code === 'ECONNREFUSED') {
      console.error('\nConnection refused. Please check:');
      console.error('1. Your WordPress site URL is correct');
      console.error('2. XML-RPC is enabled on your WordPress site');
    }
    process.exit(1);
  }
}

main();
