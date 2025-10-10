# WordPress Markdown Sync Tool

Syncs markdown files to your WordPress site (skylerthomas.com) via REST API.

## Setup

### 1. Create WordPress Application Password

1. Log into WordPress Admin at https://www.skylerthomas.com/wp-admin
2. Go to **Users → Your Profile**
3. Scroll to **Application Passwords** section
4. Enter name: "Markdown Sync Tool"
5. Click **Add New Application Password**
6. Copy the generated password (format: `xxxx xxxx xxxx xxxx xxxx xxxx`)

### 2. Configure Environment Variables

1. Copy the example file:
   ```bash
   cp .env.example .env
   ```

2. Edit `.env` and add your credentials:
   ```bash
   WP_SITE_URL=https://www.skylerthomas.com
   WP_USERNAME=your-wordpress-username
   WP_APP_PASSWORD=xxxx xxxx xxxx xxxx xxxx xxxx
   ```

3. Save the file. **Never commit `.env` to git** (it's already in `.gitignore`)

### 3. Make Script Executable

```bash
chmod +x wp-sync.js
```

## Usage

### Create New Post

```bash
./wp-sync.js path/to/chapter.md
```

This creates a new draft post in WordPress using the markdown file.

### Update Existing Post by ID

```bash
./wp-sync.js path/to/chapter.md 123
```

Updates post with ID `123`.

### Update Existing Post by Slug

```bash
./wp-sync.js path/to/chapter.md my-chapter-slug
```

Updates post with slug `my-chapter-slug`.

## Examples

```bash
# Sync a chapter from the wiki folder
./wp-sync.js ../skylerthomaswiki/02_chapter-01-my-swamp-pre-final.md

# Update an existing post
./wp-sync.js ../skylerthomaswiki/02_chapter-01-my-swamp-pre-final.md 456

# Update by slug
./wp-sync.js ../skylerthomaswiki/02_chapter-01-my-swamp-pre-final.md chapter-01-my-swamp
```

## Features

- ✓ Converts markdown to WordPress HTML
- ✓ Creates new posts as drafts
- ✓ Updates existing posts by ID or slug
- ✓ Extracts title from first `# Heading` in markdown
- ✓ Secure authentication via application passwords
- ✓ Supports basic markdown: headings, bold, italic, links

## Post Status

By default, posts are created as **drafts**. To publish immediately, edit `wp-sync.js` line 104:

```javascript
status: 'publish'  // Change from 'draft' to 'publish'
```

## Troubleshooting

**Error: Missing environment variables**
- Make sure `.env` exists and contains all three variables
- Check that there are no spaces around `=` signs

**Error: HTTP 401 Unauthorized**
- Verify your WordPress username is correct
- Regenerate application password and update `.env`
- Ensure REST API is enabled on your WordPress site

**Error: File not found**
- Check the path to your markdown file
- Use relative paths like `../skylerthomaswiki/filename.md`

**Post not updating**
- Verify post ID or slug is correct
- Check WordPress Admin to confirm post exists

## Finding Post IDs

1. Go to **Posts → All Posts** in WordPress Admin
2. Hover over a post title
3. Look at the URL in browser status bar: `post.php?post=123&action=edit`
4. The number after `post=` is the post ID

## Security Notes

- `.env` file is git-ignored and will not be committed
- Application passwords can be revoked anytime from WordPress Admin
- Script uses HTTPS for secure communication
- Never share your application password

## Next Steps

- Enhance markdown conversion with `marked` library for advanced formatting
- Add category and tag support
- Add featured image upload
- Create batch sync for multiple files
