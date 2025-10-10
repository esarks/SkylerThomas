#!/bin/bash

# WordPress Batch Sync - Syncs files from restore folder

SCRIPT_PATH="./wp-sync-xmlrpc.js"

# List of files to sync from restore folder
FILES=(
    "restore/1457_named-by-god.md"
    "restore/946_playlist.md"
    "restore/781_what-is-prayer-devotional-and-song.md"
    "restore/1333_the-rythm-of-life.md"
)

echo "========================================="
echo "WordPress Restore Sync"
echo "========================================="
echo ""

# Count files
file_count=${#FILES[@]}

echo "Found $file_count files to restore"
echo ""

# Counter
current=0
success=0
failed=0

# Loop through each file in the list
for filepath in "${FILES[@]}"; do
    current=$((current + 1))

    echo "[$current/$file_count] Syncing: $filepath"
    echo "----------------------------------------"

    # Check if file exists
    if [ ! -f "$filepath" ]; then
        echo "✗ File not found: $filepath"
        failed=$((failed + 1))
        echo ""
        continue
    fi

    # Run the sync script
    $SCRIPT_PATH "$filepath"

    # Check exit status
    if [ $? -eq 0 ]; then
        echo "✓ Success!"
        success=$((success + 1))
    else
        echo "✗ Failed to sync $filepath"
        failed=$((failed + 1))
    fi

    echo ""
done

echo "========================================="
echo "Restore sync complete!"
echo "Processed: $file_count files"
echo "Success: $success"
echo "Failed: $failed"
echo "========================================="
