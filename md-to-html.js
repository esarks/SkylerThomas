#!/usr/bin/env node

/**
 * Markdown to HTML converter for manual WordPress updates
 * Generates HTML files that can be copy/pasted into WordPress
 */

const fs = require('fs');
const path = require('path');
const { marked } = require('marked');

// Markdown to HTML converter using marked library
function markdownToHTML(markdown) {
  // Convert markdown to HTML first
  let html = marked(markdown);

  // Then replace MP3 links with WordPress audio shortcode
  // Pattern: <a href="url.mp3">text</a> -> [audio src="url.mp3"]
  html = html.replace(/<a href="(https?:\/\/[^"]+\.mp3)"[^>]*>[^<]*<\/a>/gi, '[audio src="$1"]');

  return html;
}

// Main conversion function
function convertToHTML(filePath) {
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

  // Extract title from first heading (H1, H2, or H3) or filename
  const titleMatch = markdown.match(/^#{1,3}\s*(.+)$/m);
  const title = titleMatch ? titleMatch[1] : path.basename(filePath, '.md');

  // Remove any orphaned "last_updated:" lines
  markdown = markdown.replace(/^last_updated:.*$/gm, '');

  // Add/update timestamp line after the FIRST heading
  const timestampLine = `*Last updated: ${existingFrontmatter.last_updated}*`;

  if (markdown.match(/^\*Last updated:.*\*$/m)) {
    // Update existing timestamp
    markdown = markdown.replace(/^\*Last updated:.*\*$/m, timestampLine);
  } else {
    // Add timestamp after FIRST heading
    markdown = markdown.replace(/^(#{1,3}\s*.+)$/m, `$1\n\n${timestampLine}`);
  }

  // Clean up any extra blank lines
  markdown = markdown.replace(/\n{3,}/g, '\n\n');

  // Remove the first heading from content (it becomes the WordPress title)
  const markdownWithoutTitle = markdown.replace(/^#{1,3}\s*.+$/m, '').trim();

  // Convert to HTML
  let content = markdownToHTML(markdownWithoutTitle);

  // Write updated frontmatter and content back to markdown file
  const frontmatterLines = [];
  if (existingFrontmatter.wp_post_id) {
    frontmatterLines.push(`wp_post_id: ${existingFrontmatter.wp_post_id}`);
  }
  frontmatterLines.push(`last_updated: ${existingFrontmatter.last_updated}`);

  const newFrontmatter = `---\n${frontmatterLines.join('\n')}\n---\n\n`;
  const updatedFileContent = newFrontmatter + markdown;
  fs.writeFileSync(filePath, updatedFileContent);

  // Generate HTML output file
  const baseName = path.basename(filePath, '.md');
  const outputDir = path.join(path.dirname(filePath), 'html-output');
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  const htmlOutputPath = path.join(outputDir, `${baseName}.html`);

  const htmlContent = `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>${title}</title>
  <style>
    body { font-family: Arial, sans-serif; max-width: 800px; margin: 40px auto; padding: 20px; }
    .meta { background: #f0f0f0; padding: 15px; border-radius: 5px; margin-bottom: 20px; }
    .instructions { background: #fffacd; padding: 15px; border-radius: 5px; margin-bottom: 20px; border-left: 4px solid #ffa500; }
    .content { border: 1px solid #ddd; padding: 20px; border-radius: 5px; }
    pre { background: #f5f5f5; padding: 10px; overflow-x: auto; }
  </style>
</head>
<body>
  <h1>WordPress Post Content</h1>

  <div class="meta">
    <strong>Post Title:</strong> ${title}<br>
    ${wpPostId ? `<strong>Post ID:</strong> ${wpPostId}<br>` : ''}
    <strong>Last Updated:</strong> ${existingFrontmatter.last_updated}<br>
    <strong>Source File:</strong> ${path.basename(filePath)}
  </div>

  <div class="instructions">
    <strong>📋 Instructions:</strong>
    <ol>
      <li>Open WordPress admin and ${wpPostId ? `edit post ID ${wpPostId}` : 'create a new post'}</li>
      <li>Set the post title to: <code>${title}</code></li>
      <li>Switch to "Code Editor" or "HTML" view (not Visual Editor)</li>
      <li>Select all content below (from the gray box) and copy it</li>
      <li>Paste into WordPress post content area</li>
      <li>Click "Update" or "Publish"</li>
    </ol>
  </div>

  <h2>Content to Copy (select all text in gray box below):</h2>
  <div class="content">
    <pre>${content.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</pre>
  </div>

  <h2>Preview:</h2>
  <div class="content">
    ${content}
  </div>
</body>
</html>`;

  fs.writeFileSync(htmlOutputPath, htmlContent);

  return {
    title,
    wpPostId,
    timestamp: existingFrontmatter.last_updated,
    htmlFile: htmlOutputPath
  };
}

// CLI Interface
function main() {
  const args = process.argv.slice(2);

  if (args.length === 0) {
    console.log(`
Markdown to HTML Converter for WordPress
Usage:
  ./md-to-html.js <markdown-file>

Example:
  ./md-to-html.js ../skylerthomaswiki/00_introduction-pre-final.md

This will:
  1. Update the timestamp in the markdown file
  2. Generate an HTML file in the html-output directory
  3. Open the HTML file in your browser
  4. You can then copy/paste the content into WordPress manually
    `);
    process.exit(1);
  }

  const filePath = args[0];

  try {
    const result = convertToHTML(filePath);
    console.log(`✓ Conversion complete!`);
    console.log(`  Title: ${result.title}`);
    if (result.wpPostId) {
      console.log(`  Post ID: ${result.wpPostId}`);
      console.log(`  Edit at: https://www.skylerthomas.com/wp-admin/post.php?post=${result.wpPostId}&action=edit`);
    } else {
      console.log(`  New post - create at: https://www.skylerthomas.com/wp-admin/post-new.php`);
    }
    console.log(`  Updated: ${result.timestamp}`);
    console.log(`  HTML file: ${result.htmlFile}`);
    console.log(`\nOpen the HTML file in your browser to copy the content.`);
  } catch (error) {
    console.error('Error:', error.message);
    process.exit(1);
  }
}

main();
