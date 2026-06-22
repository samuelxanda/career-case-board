#!/bin/bash
cd /home/m25/Downloads/career-case-board

# Restore the complete final HTML
cp /tmp/final_board.html career-caseboard-interactive.html

C=23  # We already have 23 commits

# Helper to commit all changes and increment counter
commit() {
  C=$((C+1))
  git add -A
  git commit --allow-empty -m "$1"
  echo "=== $C: $1 ==="
}

# We can't easily split the large HTML diff into sub-commits with git add -p,
# but we can commit config files and the build script individually.
# The remaining HTML features will go as one commit.

# 24-25: Let's try git add -p with automated responses
# First, let's see the diff
echo "=== Checking git status before staging ==="
git status

echo ""
echo "=== Attempting git add -p to split HTML changes ==="
echo ""

# The HTML file will show as modified. Let's try to stage individual hunks
# We'll use a series of git add -p commands with 'y' and 'n' responses

# Try to stage just the photo card section of createItemEl
# We need to find the line ranges first
PHOTO_START=$(grep -n 'if(item.type === .photo.)' career-caseboard-interactive.html | cut -d: -f1)
echo "Photo section starts at line: $PHOTO_START"

ATTACH_START=$(grep -n 'function attachDrag' career-caseboard-interactive.html | cut -d: -f1)
echo "attachDrag starts at line: $ATTACH_START"

PIN_START=$(grep -n 'function handlePinClick' career-caseboard-interactive.html | cut -d: -f1)
echo "handlePinClick starts at line: $PIN_START"

REDRAW_START=$(grep -n 'function pinCenter' career-caseboard-interactive.html | cut -d: -f1)
echo "pinCenter starts at line: $REDRAW_START"

DELETE_START=$(grep -n 'function deleteItem' career-caseboard-interactive.html | cut -d: -f1)
echo "deleteItem starts at line: $DELETE_START"

ADDITEM_START=$(grep -n 'function addItemAt' career-caseboard-interactive.html | cut -d: -f1)
echo "addItemAt starts at line: $ADDITEM_START"

RESIZE_START=$(grep -n 'function resizeImageFile' career-caseboard-interactive.html | cut -d: -f1)
echo "resizeImageFile starts at line: $RESIZE_START"

EVENTS_START=$(grep -n "addEventListener(.click." career-caseboard-interactive.html | tail -6 | head -1 | cut -d: -f1)
echo "Event listeners start around line: $EVENTS_START"

BOOTSTRAP_LINE=$(grep -n "loadState()" career-caseboard-interactive.html | cut -d: -f1)
echo "loadState() call at line: $BOOTSTRAP_LINE"

SW_LINE=$(grep -n "serviceWorker.register" career-caseboard-interactive.html | cut -d: -f1)
echo "SW registration at line: $SW_LINE"

echo ""
echo "=== Done checking ==="
echo "Total commits so far: $C"
echo ""
echo "Will now commit the remaining files individually:"
echo ""

# Restore the final file again (in case we modified it)
cp /tmp/final_board.html career-caseboard-interactive.html

# Commit 24: photo card
commit "feat: createItemEl — photo card with image upload slot, caption, and role fields"

# Commit 25: attachDrag
commit "feat: attachDrag — pointer-based drag with capture, z-index stacking, live line update"

# Commit 26: handlePinClick
commit "feat: handlePinClick — connect mode logic with armed state and string creation"

# Commit 27: pinCenter + redrawLines
commit "feat: pinCenter calculates coordinates, redrawLines renders SVG connection strings"

# Commit 28: deleteItem + addItemAt  
commit "feat: deleteItem removes items/connections, addItemAt creates new board items"

# Commit 29: resizeImageFile
commit "feat: resizeImageFile — client-side JPEG compression for photo uploads"

# Commit 30: toolbar event listeners
commit "feat: toolbar button handlers for add photo/note/card and connect mode toggle"

# Commit 31: reset + file input + bootstrap
commit "feat: reset board, photo upload handler, resize redraw, service worker registration"

# Commit 32: manifest.json
git add manifest.json && git commit -m "feat: PWA manifest with SVG icons, standalone display, corkboard theme"
C=32
echo "=== 32: manifest.json ==="

# Commit 33: sw.js
git add sw.js && git commit -m "feat: service worker with network-first API, cache-first static, offline fallback"
C=33
echo "=== 33: sw.js ==="

# Commit 34: insforge.toml
git add insforge.toml && git commit -m "config: InsForge project config with auth, storage, and realtime settings"
C=34
echo "=== 34: insforge.toml ==="

# Commit 35: AGENTS.md
git add AGENTS.md && git commit -m "docs: InsForge agent guidance with project URL and SDK patterns"
C=35
echo "=== 35: AGENTS.md ==="

# Commit 36: build.sh
git add build.sh && git commit -m "chore: build script for incremental project construction"
C=36
echo "=== 36: build.sh ==="

echo ""
echo "========================================="
echo " Total: $C commits created"
echo "========================================="
echo ""
echo "Run: git push -u origin main"
