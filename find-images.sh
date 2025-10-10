#!/bin/bash

# Find images in WordPress posts

XML_FILE="../SkylerThomas/skylerthomas.WordPress.2025-10-04 (1).xml"

for id in 1516 1536 1518 1529 1540 1551 1589 1591 1593 1595; do
  echo "=== Checking Post ID: $id ==="

  # Get title
  title=$(grep -A5 "<wp:post_id>$id</wp:post_id>" "$XML_FILE" | grep "<title>" | head -1 | sed 's/.*<!\[CDATA\[//;s/\]\]>.*//')
  echo "Title: $title"

  # Get images
  images=$(grep -A100 "<wp:post_id>$id</wp:post_id>" "$XML_FILE" | grep "img src" | sed 's/.*img src="//;s/".*//')

  if [ ! -z "$images" ]; then
    echo "Images found:"
    echo "$images"
  else
    echo "No images found"
  fi

  echo ""
done
