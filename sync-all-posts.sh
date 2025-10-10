#!/bin/bash

# Batch sync all markdown files in skylerthomaswiki folder
# This will update all posts that have metadata, and create new posts for those that don't

WIKI_DIR="../skylerthomaswiki"
SCRIPT_PATH="./wp-sync-xmlrpc.js"

echo "========================================="
echo "WordPress Batch Sync"
echo "========================================="
echo ""

# Check if wiki directory exists
if [ ! -d "$WIKI_DIR" ]; then
    echo "Error: Directory $WIKI_DIR not found"
    exit 1
fi

# Find all .md files in the wiki directory
md_files=$(find "$WIKI_DIR" -name "*.md" -type f | sort)

# Count files
file_count=$(echo "$md_files" | wc -l | tr -d ' ')

echo "Found $file_count markdown files to sync"
echo ""

# Counter
current=0

# Loop through each file
for file in $md_files; do
    current=$((current + 1))
    filename=$(basename "$file")

    echo "[$current/$file_count] Syncing: $filename"
    echo "----------------------------------------"

    # Run the sync script
    $SCRIPT_PATH "$file"

    # Check exit status
    if [ $? -eq 0 ]; then
        echo "✓ Success!"
    else
        echo "✗ Failed to sync $filename"
    fi

    echo ""
done

echo "========================================="
echo "Batch sync complete!"
echo "Processed $file_count files"
echo "========================================="
