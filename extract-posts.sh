#!/bin/bash

# Extract posts from WordPress XML and create markdown files

XML_FILE="../SkylerThomas/skylerthomas.WordPress.2025-10-04 (1).xml"
OUTPUT_DIR="restore"

mkdir -p "$OUTPUT_DIR"

for POST_ID in 1457 946 781 1333; do
  echo "Extracting post $POST_ID..."

  # Extract the post section
  POST_DATA=$(grep -A500 "<wp:post_id>$POST_ID</wp:post_id>" "$XML_FILE" | grep -B500 "</item>" | head -500)

  # Get title
  TITLE=$(echo "$POST_DATA" | grep "<title>" | head -1 | sed 's/.*<!\[CDATA\[//;s/\]\]>.*//')

  # Get content
  CONTENT=$(echo "$POST_DATA" | sed -n '/<content:encoded>/,/<\/content:encoded>/p' | sed '1d;$d' | sed 's/<!\[CDATA\[//;s/\]\]>//')

  # Create safe filename
  FILENAME=$(echo "$TITLE" | tr '[:upper:]' '[:lower:]' | sed 's/[^a-z0-9]/-/g' | sed 's/--*/-/g' | sed 's/^-//;s/-$//')

  # Create markdown file
  cat > "$OUTPUT_DIR/${POST_ID}_${FILENAME}.md" << EOF
---
wp_post_id: $POST_ID
---

# $TITLE

$CONTENT
EOF

  echo "  Created: $OUTPUT_DIR/${POST_ID}_${FILENAME}.md"
done

echo ""
echo "Extraction complete!"
