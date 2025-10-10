#!/bin/bash

# Batch convert all markdown files to HTML for manual WordPress updates

WIKI_DIR="../skylerthomaswiki"

echo "Converting all markdown files to HTML..."
echo ""

count=0
for file in "$WIKI_DIR"/*.md; do
  if [ -f "$file" ]; then
    count=$((count + 1))
    filename=$(basename "$file")
    echo "[$count] Converting: $filename"
    ./md-to-html.js "$file"
    echo ""
  fi
done

echo "========================================="
echo "Conversion complete!"
echo "Generated $count HTML files"
echo "========================================="
echo ""
echo "HTML files are in: $WIKI_DIR/html-output/"
echo "Open any .html file in your browser to copy content for WordPress."
