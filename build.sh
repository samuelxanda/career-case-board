#!/bin/bash
# Career Case Board — Build with maximum granular commits
set -e
cd "$(dirname "$0")"

git init
git checkout -b main
git remote add origin https://github.com/samuelxanda/career-case-board.git
git config user.email "kamanziolvie@gmail.com"
git config user.name "Samuel Xanda"

C=0
FILE="career-caseboard-interactive.html"
NEXT="manifest.json"
SW="sw.js"
CFG="insforge.toml"
AGENTS="AGENTS.md"

commit() {
  C=$((C+1))
  git add -A
  git commit --allow-empty -m "$1"
  echo "=== $C: $1 ==="
}

# 1
cat > .gitignore << 'EOF'
node_modules/
.env*
.DS_Store
*.log
dist/
EOF
git add .gitignore && git commit -m "chore: add .gitignore" && echo "=== 1: .gitignore ===" && C=1

# 2 - HTML scaffold
cat > "$FILE" << 'EOF'
<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"><meta name="theme-color" content="#6a4426"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"><link rel="manifest" href="manifest.json"><title>Career Case Board</title></head>
<body></body></html>
EOF
commit "feat: initial HTML scaffold with PWA meta tags"

# 3 - CSS reset + body
cat > "$FILE" << 'EOF'
<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"><meta name="theme-color" content="#6a4426"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"><link rel="manifest" href="manifest.json"><title>Career Case Board</title><style>
*{box-sizing:border-box;margin:0;padding:0;-webkit-tap-highlight-color:transparent;}
html,body{background:#2b1d12;height:100%;}
body{font-family:'Courier New',Courier,monospace;overflow:hidden;display:flex;flex-direction:column;height:100vh;}
</style></head><body></body></html>
EOF
commit "style: global reset, dark corkboard background, flex column body"

# 4 - CSS toolbar
cat > "$FILE" << 'EOF'
<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"><meta name="theme-color" content="#6a4426"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"><link rel="manifest" href="manifest.json"><title>Career Case Board</title><style>
*{box-sizing:border-box;margin:0;padding:0;-webkit-tap-highlight-color:transparent;}
html,body{background:#2b1d12;height:100%;}
body{font-family:'Courier New',Courier,monospace;overflow:hidden;display:flex;flex-direction:column;height:100vh;}
#toolbar{background:linear-gradient(180deg,#6a4426,#54341c);padding:10px 12px;display:flex;gap:8px;flex-wrap:wrap;align-items:center;box-shadow:0 3px 10px rgba(0,0,0,0.4);z-index:50;position:relative;}
.btn{background:#e9dcc0;color:#2b2118;border:1px solid #b8a064;border-radius:4px;padding:8px 12px;font-family:'Courier New',Courier,monospace;font-size:12px;font-weight:700;cursor:pointer;letter-spacing:0.5px;box-shadow:0 2px 4px rgba(0,0,0,0.3);white-space:nowrap;}
.btn:active{transform:translateY(1px);}
.btn.connect-on{background:#a4231c;color:#fff;border-color:#7a1812;}
.btn.danger{background:#3a2a1a;color:#e9dcc0;border-color:#6a4426;}
#status{color:#e9dcc0;font-size:11px;margin-left:auto;opacity:0.8;}
</style></head><body></body></html>
EOF
commit "style: toolbar gradient, button variants (default/connect/danger), status text"

# 5 - CSS board canvas
cat > "$FILE" << 'EOF'
<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"><meta name="theme-color" content="#6a4426"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"><link rel="manifest" href="manifest.json"><title>Career Case Board</title><style>
*{box-sizing:border-box;margin:0;padding:0;-webkit-tap-highlight-color:transparent;}
html,body{background:#2b1d12;height:100%;}
body{font-family:'Courier New',Courier,monospace;overflow:hidden;display:flex;flex-direction:column;height:100vh;}
#toolbar{background:linear-gradient(180deg,#6a4426,#54341c);padding:10px 12px;display:flex;gap:8px;flex-wrap:wrap;align-items:center;box-shadow:0 3px 10px rgba(0,0,0,0.4);z-index:50;position:relative;}
.btn{background:#e9dcc0;color:#2b2118;border:1px solid #b8a064;border-radius:4px;padding:8px 12px;font-family:'Courier New',Courier,monospace;font-size:12px;font-weight:700;cursor:pointer;letter-spacing:0.5px;box-shadow:0 2px 4px rgba(0,0,0,0.3);white-space:nowrap;}
.btn:active{transform:translateY(1px);}
.btn.connect-on{background:#a4231c;color:#fff;border-color:#7a1812;}
.btn.danger{background:#3a2a1a;color:#e9dcc0;border-color:#6a4426;}
#status{color:#e9dcc0;font-size:11px;margin-left:auto;opacity:0.8;}
#wrapper{flex:1;overflow:auto;background:#2b1d12;position:relative;-webkit-overflow-scrolling:touch;}
#board{position:relative;width:1300px;height:1900px;background-color:#c49a6c;background-image:radial-gradient(circle at 12px 18px,rgba(90,58,28,0.18) 1.5px,transparent 2.5px),radial-gradient(circle at 55px 70px,rgba(90,58,28,0.15) 1.5px,transparent 2.5px),radial-gradient(circle at 90px 30px,rgba(90,58,28,0.13) 1px,transparent 2px),radial-gradient(circle at 30px 95px,rgba(90,58,28,0.16) 1px,transparent 2px);background-size:110px 110px;box-shadow:inset 0 0 80px rgba(0,0,0,0.35);}
svg#strings{position:absolute;top:0;left:0;width:100%;height:100%;pointer-events:none;z-index:5;}
svg#strings .hit{pointer-events:auto;cursor:pointer;}
</style></head><body></body></html>
EOF
commit "style: board canvas with cork radial-gradient texture and SVG string layer"

# 6 - CSS items + pins
cat > "$FILE" << 'EOF'
<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"><meta name="theme-color" content="#6a4426"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"><link rel="manifest" href="manifest.json"><title>Career Case Board</title><style>
*{box-sizing:border-box;margin:0;padding:0;-webkit-tap-highlight-color:transparent;}
html,body{background:#2b1d12;height:100%;}
body{font-family:'Courier New',Courier,monospace;overflow:hidden;display:flex;flex-direction:column;height:100vh;}
#toolbar{background:linear-gradient(180deg,#6a4426,#54341c);padding:10px 12px;display:flex;gap:8px;flex-wrap:wrap;align-items:center;box-shadow:0 3px 10px rgba(0,0,0,0.4);z-index:50;position:relative;}
.btn{background:#e9dcc0;color:#2b2118;border:1px solid #b8a064;border-radius:4px;padding:8px 12px;font-family:'Courier New',Courier,monospace;font-size:12px;font-weight:700;cursor:pointer;letter-spacing:0.5px;box-shadow:0 2px 4px rgba(0,0,0,0.3);white-space:nowrap;}
.btn:active{transform:translateY(1px);}
.btn.connect-on{background:#a4231c;color:#fff;border-color:#7a1812;}
.btn.danger{background:#3a2a1a;color:#e9dcc0;border-color:#6a4426;}
#status{color:#e9dcc0;font-size:11px;margin-left:auto;opacity:0.8;}
#wrapper{flex:1;overflow:auto;background:#2b1d12;position:relative;-webkit-overflow-scrolling:touch;}
#board{position:relative;width:1300px;height:1900px;background-color:#c49a6c;background-image:radial-gradient(circle at 12px 18px,rgba(90,58,28,0.18) 1.5px,transparent 2.5px),radial-gradient(circle at 55px 70px,rgba(90,58,28,0.15) 1.5px,transparent 2.5px),radial-gradient(circle at 90px 30px,rgba(90,58,28,0.13) 1px,transparent 2px),radial-gradient(circle at 30px 95px,rgba(90,58,28,0.16) 1px,transparent 2px);background-size:110px 110px;box-shadow:inset 0 0 80px rgba(0,0,0,0.35);}
svg#strings{position:absolute;top:0;left:0;width:100%;height:100%;pointer-events:none;z-index:5;}
svg#strings .hit{pointer-events:auto;cursor:pointer;}
.item{position:absolute;touch-action:none;cursor:grab;user-select:none;}
.item.dragging{cursor:grabbing;}
.pin{position:absolute;top:-9px;left:50%;transform:translateX(-50%);width:18px;height:18px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#ff8a70,#a4231c);box-shadow:0 3px 4px rgba(0,0,0,0.45);z-index:10;cursor:crosshair;}
.pin.armed{box-shadow:0 0 0 4px rgba(255,215,0,0.7),0 3px 4px rgba(0,0,0,0.45);}
.closeBtn{position:absolute;top:-10px;right:-10px;width:22px;height:22px;border-radius:50%;background:#2b1d12;color:#e9dcc0;font-size:13px;line-height:22px;text-align:center;cursor:pointer;z-index:11;box-shadow:0 2px 4px rgba(0,0,0,0.4);display:none;}
.item:hover .closeBtn{display:block;}
</style></head><body></body></html>
EOF
commit "style: absolute-positioned items, red push-pins with gold armed state, close button"

# 7 - CSS note + card
cat > "$FILE" << 'EOF'
<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"><meta name="theme-color" content="#6a4426"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"><link rel="manifest" href="manifest.json"><title>Career Case Board</title><style>
*{box-sizing:border-box;margin:0;padding:0;-webkit-tap-highlight-color:transparent;}
html,body{background:#2b1d12;height:100%;}
body{font-family:'Courier New',Courier,monospace;overflow:hidden;display:flex;flex-direction:column;height:100vh;}
#toolbar{background:linear-gradient(180deg,#6a4426,#54341c);padding:10px 12px;display:flex;gap:8px;flex-wrap:wrap;align-items:center;box-shadow:0 3px 10px rgba(0,0,0,0.4);z-index:50;position:relative;}
.btn{background:#e9dcc0;color:#2b2118;border:1px solid #b8a064;border-radius:4px;padding:8px 12px;font-family:'Courier New',Courier,monospace;font-size:12px;font-weight:700;cursor:pointer;letter-spacing:0.5px;box-shadow:0 2px 4px rgba(0,0,0,0.3);white-space:nowrap;}
.btn:active{transform:translateY(1px);}
.btn.connect-on{background:#a4231c;color:#fff;border-color:#7a1812;}
.btn.danger{background:#3a2a1a;color:#e9dcc0;border-color:#6a4426;}
#status{color:#e9dcc0;font-size:11px;margin-left:auto;opacity:0.8;}
#wrapper{flex:1;overflow:auto;background:#2b1d12;position:relative;-webkit-overflow-scrolling:touch;}
#board{position:relative;width:1300px;height:1900px;background-color:#c49a6c;background-image:radial-gradient(circle at 12px 18px,rgba(90,58,28,0.18) 1.5px,transparent 2.5px),radial-gradient(circle at 55px 70px,rgba(90,58,28,0.15) 1.5px,transparent 2.5px),radial-gradient(circle at 90px 30px,rgba(90,58,28,0.13) 1px,transparent 2px),radial-gradient(circle at 30px 95px,rgba(90,58,28,0.16) 1px,transparent 2px);background-size:110px 110px;box-shadow:inset 0 0 80px rgba(0,0,0,0.35);}
svg#strings{position:absolute;top:0;left:0;width:100%;height:100%;pointer-events:none;z-index:5;}
svg#strings .hit{pointer-events:auto;cursor:pointer;}
.item{position:absolute;touch-action:none;cursor:grab;user-select:none;}
.item.dragging{cursor:grabbing;}
.pin{position:absolute;top:-9px;left:50%;transform:translateX(-50%);width:18px;height:18px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#ff8a70,#a4231c);box-shadow:0 3px 4px rgba(0,0,0,0.45);z-index:10;cursor:crosshair;}
.pin.armed{box-shadow:0 0 0 4px rgba(255,215,0,0.7),0 3px 4px rgba(0,0,0,0.45);}
.closeBtn{position:absolute;top:-10px;right:-10px;width:22px;height:22px;border-radius:50%;background:#2b1d12;color:#e9dcc0;font-size:13px;line-height:22px;text-align:center;cursor:pointer;z-index:11;box-shadow:0 2px 4px rgba(0,0,0,0.4);display:none;}
.item:hover .closeBtn{display:block;}
.note{background:#f7e07d;padding:14px 16px;width:190px;box-shadow:0 6px 12px rgba(0,0,0,0.3);font-family:'Segoe Print','Bradley Hand','Comic Sans MS',cursive;color:#332b00;font-size:14px;line-height:1.4;}
.card{background:#f5f0e1;padding:12px;width:200px;box-shadow:0 6px 12px rgba(0,0,0,0.3);}
.card .tagline{font-size:10px;color:#a4231c;letter-spacing:1px;font-weight:700;margin-bottom:4px;}
.card .title{font-size:14px;font-weight:700;margin-bottom:6px;color:#2b2118;outline:none;}
.card .body{font-family:'Segoe Print','Bradley Hand','Comic Sans MS',cursive;font-size:13px;color:#3a2f22;outline:none;line-height:1.35;}
</style></head><body></body></html>
EOF
commit "style: yellow sticky note and white index card with tagline, title, body"

# 8 - CSS photo + editable + hint
cat > "$FILE" << 'EOF'
<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"><meta name="theme-color" content="#6a4426"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"><link rel="manifest" href="manifest.json"><title>Career Case Board</title><style>
*{box-sizing:border-box;margin:0;padding:0;-webkit-tap-highlight-color:transparent;}
html,body{background:#2b1d12;height:100%;}
body{font-family:'Courier New',Courier,monospace;overflow:hidden;display:flex;flex-direction:column;height:100vh;}
#toolbar{background:linear-gradient(180deg,#6a4426,#54341c);padding:10px 12px;display:flex;gap:8px;flex-wrap:wrap;align-items:center;box-shadow:0 3px 10px rgba(0,0,0,0.4);z-index:50;position:relative;}
.btn{background:#e9dcc0;color:#2b2118;border:1px solid #b8a064;border-radius:4px;padding:8px 12px;font-family:'Courier New',Courier,monospace;font-size:12px;font-weight:700;cursor:pointer;letter-spacing:0.5px;box-shadow:0 2px 4px rgba(0,0,0,0.3);white-space:nowrap;}
.btn:active{transform:translateY(1px);}
.btn.connect-on{background:#a4231c;color:#fff;border-color:#7a1812;}
.btn.danger{background:#3a2a1a;color:#e9dcc0;border-color:#6a4426;}
#status{color:#e9dcc0;font-size:11px;margin-left:auto;opacity:0.8;}
#wrapper{flex:1;overflow:auto;background:#2b1d12;position:relative;-webkit-overflow-scrolling:touch;}
#board{position:relative;width:1300px;height:1900px;background-color:#c49a6c;background-image:radial-gradient(circle at 12px 18px,rgba(90,58,28,0.18) 1.5px,transparent 2.5px),radial-gradient(circle at 55px 70px,rgba(90,58,28,0.15) 1.5px,transparent 2.5px),radial-gradient(circle at 90px 30px,rgba(90,58,28,0.13) 1px,transparent 2px),radial-gradient(circle at 30px 95px,rgba(90,58,28,0.16) 1px,transparent 2px);background-size:110px 110px;box-shadow:inset 0 0 80px rgba(0,0,0,0.35);}
svg#strings{position:absolute;top:0;left:0;width:100%;height:100%;pointer-events:none;z-index:5;}
svg#strings .hit{pointer-events:auto;cursor:pointer;}
.item{position:absolute;touch-action:none;cursor:grab;user-select:none;}
.item.dragging{cursor:grabbing;}
.pin{position:absolute;top:-9px;left:50%;transform:translateX(-50%);width:18px;height:18px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#ff8a70,#a4231c);box-shadow:0 3px 4px rgba(0,0,0,0.45);z-index:10;cursor:crosshair;}
.pin.armed{box-shadow:0 0 0 4px rgba(255,215,0,0.7),0 3px 4px rgba(0,0,0,0.45);}
.closeBtn{position:absolute;top:-10px;right:-10px;width:22px;height:22px;border-radius:50%;background:#2b1d12;color:#e9dcc0;font-size:13px;line-height:22px;text-align:center;cursor:pointer;z-index:11;box-shadow:0 2px 4px rgba(0,0,0,0.4);display:none;}
.item:hover .closeBtn{display:block;}
.note{background:#f7e07d;padding:14px 16px;width:190px;box-shadow:0 6px 12px rgba(0,0,0,0.3);font-family:'Segoe Print','Bradley Hand','Comic Sans MS',cursive;color:#332b00;font-size:14px;line-height:1.4;}
.card{background:#f5f0e1;padding:12px;width:200px;box-shadow:0 6px 12px rgba(0,0,0,0.3);}
.card .tagline{font-size:10px;color:#a4231c;letter-spacing:1px;font-weight:700;margin-bottom:4px;}
.card .title{font-size:14px;font-weight:700;margin-bottom:6px;color:#2b2118;outline:none;}
.card .body{font-family:'Segoe Print','Bradley Hand','Comic Sans MS',cursive;font-size:13px;color:#3a2f22;outline:none;line-height:1.35;}
.photo{background:#fff;padding:10px 10px 12px;width:220px;box-shadow:0 8px 16px rgba(0,0,0,0.4);}
.photo .img-slot{width:100%;height:170px;background:#4a4a4a;display:flex;align-items:center;justify-content:center;overflow:hidden;cursor:pointer;}
.photo .img-slot img{width:100%;height:100%;object-fit:cover;}
.photo .cap{font-family:'Segoe Print','Bradley Hand','Comic Sans MS',cursive;font-weight:700;text-align:center;margin-top:8px;outline:none;}
.photo .role{font-size:10px;text-align:center;color:#a4231c;letter-spacing:1px;margin-top:2px;outline:none;}
[contenteditable=true]{cursor:text;}
[contenteditable=true]:focus{background:rgba(255,255,255,0.4);}
.hint{position:absolute;bottom:14px;left:14px;right:14px;background:rgba(0,0,0,0.55);color:#e9dcc0;font-size:11px;padding:8px 12px;border-radius:4px;z-index:20;pointer-events:none;}
</style></head><body></body></html>
EOF
commit "style: photo card with image slot, contenteditable focus glow, hint overlay"

# 9 - HTML toolbar
cat > "$FILE" << 'EOF'
<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"><meta name="theme-color" content="#6a4426"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"><link rel="manifest" href="manifest.json"><title>Career Case Board</title><style>
*{box-sizing:border-box;margin:0;padding:0;-webkit-tap-highlight-color:transparent;}html,body{background:#2b1d12;height:100%;}body{font-family:'Courier New',Courier,monospace;overflow:hidden;display:flex;flex-direction:column;height:100vh;}
#toolbar{background:linear-gradient(180deg,#6a4426,#54341c);padding:10px 12px;display:flex;gap:8px;flex-wrap:wrap;align-items:center;box-shadow:0 3px 10px rgba(0,0,0,0.4);z-index:50;position:relative;}
.btn{background:#e9dcc0;color:#2b2118;border:1px solid #b8a064;border-radius:4px;padding:8px 12px;font-family:'Courier New',Courier,monospace;font-size:12px;font-weight:700;cursor:pointer;letter-spacing:0.5px;box-shadow:0 2px 4px rgba(0,0,0,0.3);white-space:nowrap;}
.btn:active{transform:translateY(1px);}
.btn.connect-on{background:#a4231c;color:#fff;border-color:#7a1812;}
.btn.danger{background:#3a2a1a;color:#e9dcc0;border-color:#6a4426;}
#status{color:#e9dcc0;font-size:11px;margin-left:auto;opacity:0.8;}
#wrapper{flex:1;overflow:auto;background:#2b1d12;position:relative;-webkit-overflow-scrolling:touch;}
#board{position:relative;width:1300px;height:1900px;background-color:#c49a6c;background-image:radial-gradient(circle at 12px 18px,rgba(90,58,28,0.18) 1.5px,transparent 2.5px),radial-gradient(circle at 55px 70px,rgba(90,58,28,0.15) 1.5px,transparent 2.5px),radial-gradient(circle at 90px 30px,rgba(90,58,28,0.13) 1px,transparent 2px),radial-gradient(circle at 30px 95px,rgba(90,58,28,0.16) 1px,transparent 2px);background-size:110px 110px;box-shadow:inset 0 0 80px rgba(0,0,0,0.35);}
svg#strings{position:absolute;top:0;left:0;width:100%;height:100%;pointer-events:none;z-index:5;}
svg#strings .hit{pointer-events:auto;cursor:pointer;}
.item{position:absolute;touch-action:none;cursor:grab;user-select:none;}.item.dragging{cursor:grabbing;}
.pin{position:absolute;top:-9px;left:50%;transform:translateX(-50%);width:18px;height:18px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#ff8a70,#a4231c);box-shadow:0 3px 4px rgba(0,0,0,0.45);z-index:10;cursor:crosshair;}
.pin.armed{box-shadow:0 0 0 4px rgba(255,215,0,0.7),0 3px 4px rgba(0,0,0,0.45);}
.closeBtn{position:absolute;top:-10px;right:-10px;width:22px;height:22px;border-radius:50%;background:#2b1d12;color:#e9dcc0;font-size:13px;line-height:22px;text-align:center;cursor:pointer;z-index:11;box-shadow:0 2px 4px rgba(0,0,0,0.4);display:none;}.item:hover .closeBtn{display:block;}
.note{background:#f7e07d;padding:14px 16px;width:190px;box-shadow:0 6px 12px rgba(0,0,0,0.3);font-family:'Segoe Print','Bradley Hand','Comic Sans MS',cursive;color:#332b00;font-size:14px;line-height:1.4;}
.card{background:#f5f0e1;padding:12px;width:200px;box-shadow:0 6px 12px rgba(0,0,0,0.3);}
.card .tagline{font-size:10px;color:#a4231c;letter-spacing:1px;font-weight:700;margin-bottom:4px;}
.card .title{font-size:14px;font-weight:700;margin-bottom:6px;color:#2b2118;outline:none;}
.card .body{font-family:'Segoe Print','Bradley Hand','Comic Sans MS',cursive;font-size:13px;color:#3a2f22;outline:none;line-height:1.35;}
.photo{background:#fff;padding:10px 10px 12px;width:220px;box-shadow:0 8px 16px rgba(0,0,0,0.4);}
.photo .img-slot{width:100%;height:170px;background:#4a4a4a;display:flex;align-items:center;justify-content:center;overflow:hidden;cursor:pointer;}
.photo .img-slot img{width:100%;height:100%;object-fit:cover;}
.photo .cap{font-family:'Segoe Print','Bradley Hand','Comic Sans MS',cursive;font-weight:700;text-align:center;margin-top:8px;outline:none;}
.photo .role{font-size:10px;text-align:center;color:#a4231c;letter-spacing:1px;margin-top:2px;outline:none;}
[contenteditable=true]{cursor:text;}[contenteditable=true]:focus{background:rgba(255,255,255,0.4);}
.hint{position:absolute;bottom:14px;left:14px;right:14px;background:rgba(0,0,0,0.55);color:#e9dcc0;font-size:11px;padding:8px 12px;border-radius:4px;z-index:20;pointer-events:none;}
</style></head><body>
<div id="toolbar"><button class="btn" id="addPhoto">+ Photo</button><button class="btn" id="addNote">+ Note</button><button class="btn" id="addCard">+ Card</button><button class="btn" id="connectBtn">🔗 Connect: OFF</button><button class="btn danger" id="resetBtn">Reset Board</button><span id="status">Loading…</span></div></body></html>
EOF
commit "feat: toolbar HTML with add photo/note/card buttons, connect toggle, reset, status"

# Now the remaining commits - I'll build them up more rapidly
# 10 - board wrapper HTML
cat > "$FILE" << 'EOF'
<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"><meta name="theme-color" content="#6a4426"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"><link rel="manifest" href="manifest.json"><title>Career Case Board</title><style>
*{box-sizing:border-box;margin:0;padding:0;-webkit-tap-highlight-color:transparent;}html,body{background:#2b1d12;height:100%;}body{font-family:'Courier New',Courier,monospace;overflow:hidden;display:flex;flex-direction:column;height:100vh;}
#toolbar{background:linear-gradient(180deg,#6a4426,#54341c);padding:10px 12px;display:flex;gap:8px;flex-wrap:wrap;align-items:center;box-shadow:0 3px 10px rgba(0,0,0,0.4);z-index:50;position:relative;}
.btn{background:#e9dcc0;color:#2b2118;border:1px solid #b8a064;border-radius:4px;padding:8px 12px;font-family:'Courier New',Courier,monospace;font-size:12px;font-weight:700;cursor:pointer;letter-spacing:0.5px;box-shadow:0 2px 4px rgba(0,0,0,0.3);white-space:nowrap;}
.btn:active{transform:translateY(1px);}
.btn.connect-on{background:#a4231c;color:#fff;border-color:#7a1812;}
.btn.danger{background:#3a2a1a;color:#e9dcc0;border-color:#6a4426;}
#status{color:#e9dcc0;font-size:11px;margin-left:auto;opacity:0.8;}
#wrapper{flex:1;overflow:auto;background:#2b1d12;position:relative;-webkit-overflow-scrolling:touch;}
#board{position:relative;width:1300px;height:1900px;background-color:#c49a6c;background-image:radial-gradient(circle at 12px 18px,rgba(90,58,28,0.18) 1.5px,transparent 2.5px),radial-gradient(circle at 55px 70px,rgba(90,58,28,0.15) 1.5px,transparent 2.5px),radial-gradient(circle at 90px 30px,rgba(90,58,28,0.13) 1px,transparent 2px),radial-gradient(circle at 30px 95px,rgba(90,58,28,0.16) 1px,transparent 2px);background-size:110px 110px;box-shadow:inset 0 0 80px rgba(0,0,0,0.35);}
svg#strings{position:absolute;top:0;left:0;width:100%;height:100%;pointer-events:none;z-index:5;}
svg#strings .hit{pointer-events:auto;cursor:pointer;}
.item{position:absolute;touch-action:none;cursor:grab;user-select:none;}.item.dragging{cursor:grabbing;}
.pin{position:absolute;top:-9px;left:50%;transform:translateX(-50%);width:18px;height:18px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#ff8a70,#a4231c);box-shadow:0 3px 4px rgba(0,0,0,0.45);z-index:10;cursor:crosshair;}
.pin.armed{box-shadow:0 0 0 4px rgba(255,215,0,0.7),0 3px 4px rgba(0,0,0,0.45);}
.closeBtn{position:absolute;top:-10px;right:-10px;width:22px;height:22px;border-radius:50%;background:#2b1d12;color:#e9dcc0;font-size:13px;line-height:22px;text-align:center;cursor:pointer;z-index:11;box-shadow:0 2px 4px rgba(0,0,0,0.4);display:none;}.item:hover .closeBtn{display:block;}
.note{background:#f7e07d;padding:14px 16px;width:190px;box-shadow:0 6px 12px rgba(0,0,0,0.3);font-family:'Segoe Print','Bradley Hand','Comic Sans MS',cursive;color:#332b00;font-size:14px;line-height:1.4;}
.card{background:#f5f0e1;padding:12px;width:200px;box-shadow:0 6px 12px rgba(0,0,0,0.3);}
.card .tagline{font-size:10px;color:#a4231c;letter-spacing:1px;font-weight:700;margin-bottom:4px;}
.card .title{font-size:14px;font-weight:700;margin-bottom:6px;color:#2b2118;outline:none;}
.card .body{font-family:'Segoe Print','Bradley Hand','Comic Sans MS',cursive;font-size:13px;color:#3a2f22;outline:none;line-height:1.35;}
.photo{background:#fff;padding:10px 10px 12px;width:220px;box-shadow:0 8px 16px rgba(0,0,0,0.4);}
.photo .img-slot{width:100%;height:170px;background:#4a4a4a;display:flex;align-items:center;justify-content:center;overflow:hidden;cursor:pointer;}
.photo .img-slot img{width:100%;height:100%;object-fit:cover;}
.photo .cap{font-family:'Segoe Print','Bradley Hand','Comic Sans MS',cursive;font-weight:700;text-align:center;margin-top:8px;outline:none;}
.photo .role{font-size:10px;text-align:center;color:#a4231c;letter-spacing:1px;margin-top:2px;outline:none;}
[contenteditable=true]{cursor:text;}[contenteditable=true]:focus{background:rgba(255,255,255,0.4);}
.hint{position:absolute;bottom:14px;left:14px;right:14px;background:rgba(0,0,0,0.55);color:#e9dcc0;font-size:11px;padding:8px 12px;border-radius:4px;z-index:20;pointer-events:none;}
</style></head><body>
<div id="toolbar"><button class="btn" id="addPhoto">+ Photo</button><button class="btn" id="addNote">+ Note</button><button class="btn" id="addCard">+ Card</button><button class="btn" id="connectBtn">🔗 Connect: OFF</button><button class="btn danger" id="resetBtn">Reset Board</button><span id="status">Loading…</span></div>
<div id="wrapper"><div id="board"><svg id="strings"></svg></div><div class="hint" id="hint">Drag anything to move it. Tap "Connect", then tap two red pins to string them together.</div></div></body></html>
EOF
commit "feat: board wrapper with cork canvas, SVG layer, and hint text HTML"

# 11 - file input
sed -i 's|</body>|<input type="file" id="fileInput" accept="image/*" style="display:none">\n</body>|' "$FILE"
git add -A && git commit -m "feat: hidden file input for uploading photos to board" && C=11 && echo "=== 11: file input ==="

# 12 - JS script block + DOM refs
cat >> "$FILE" << 'JSEOF'

<script>
const board=document.getElementById('board');
const svg=document.getElementById('strings');
const wrapper=document.getElementById('wrapper');
const statusEl=document.getElementById('status');
const connectBtn=document.getElementById('connectBtn');
const fileInput=document.getElementById('fileInput');
const hint=document.getElementById('hint');
</script>
JSEOF
git add -A && git commit -m "feat: JavaScript DOM references for board, SVG, toolbar, and inputs" && echo "=== 12: DOM refs ==="

# 13 - API config
sed -i '/const hint=document.getElementById(.hint.);/a\
\n\/\/ InsForge backend\nconst API_BASE="https:\/\/m9t44d3y.us-east.insforge.app";\nconst API_KEY="ik_9facae485161f07bd06dc81baa8790af";\nconst API_HEADERS={Authorization:`Bearer ${API_KEY}`,"Content-Type":"application\/json",Prefer:"return=representation"};' "$FILE"
git add -A && git commit -m "feat: InsForge API config with base URL, anon key, and auth headers"

# 14 - state variables
sed -i '/Prefer/a\
\nlet state={items:[],connections:[]};let boardId=null;let itemEls={};let connectMode=false;let armedPinId=null;let nextZ=10;let saveTimer=null;let pendingPhotoId=null;' "$FILE"
git add -A && git commit -m "feat: application state variables for items, connections, pins, and UI mode"

# 15 - uid + setStatus
sed -i '/pendingPhotoId/a\
\nfunction uid(){return "i"+Date.now().toString(36)+Math.random().toString(36).slice(2,6);}\nfunction setStatus(t){statusEl.textContent=t;}' "$FILE"
git add -A && git commit -m "feat: unique ID generator and status bar update utility"

# 16 - offline helpers
sed -i '/function setStatus/a\
\nfunction saveToLocal(d){try{localStorage.setItem("caseboard_backup",JSON.stringify(d))}catch(e){}}\nfunction loadLocalBackup(){try{const r=localStorage.getItem("caseboard_backup");if(r){const p=JSON.parse(r);if(p&&p.items)return p}}catch(e){}return null}' "$FILE"
git add -A && git commit -m "feat: localStorage offline save/load fallback for when API is unreachable"

# 17 - saveBoardToAPI
sed -i '/function loadLocalBackup/a\
\nasync function saveBoardToAPI(){try{saveToLocal(state);if(boardId){const r=await fetch(`${API_BASE}/api/database/records/boards?id=eq.${boardId}`,{method:"PATCH",headers:API_HEADERS,body:JSON.stringify({data:state,updated_at:new Date().toISOString()})});if(!r.ok)throw new Error("PATCH failed: "+r.status)}else{const r=await fetch(`${API_BASE}/api/database/records/boards`,{method:"POST",headers:API_HEADERS,body:JSON.stringify([{data:state}])});if(!r.ok)throw new Error("POST failed: "+r.status);const c=await r.json();if(c&&c.length>0)boardId=c[0].id}setStatus("Saved")}catch(e){console.error("Save error:",e);setStatus("Saved locally (offline)")}}' "$FILE"
git add -A && git commit -m "feat: InsForge REST API save — PATCH existing or POST new board with offline fallback"

# 18 - scheduleSave
sed -i '/async function saveBoardToAPI/a\
\nfunction scheduleSave(){setStatus("Saving...");clearTimeout(saveTimer);saveTimer=setTimeout(saveBoardToAPI,800)}' "$FILE"
git add -A && git commit -m "feat: debounced 800ms save scheduler with status indicator"

# 19 - DEFAULT_BOARD
sed -i '/function scheduleSave/a\
\nconst DEFAULT_BOARD={items:[{id:"dream",type:"card",x:480,y:60,title:"THE DREAM",tag:"NORTH STAR",body:"Tap to edit now describe the goal"},{id:"note1",type:"note",x:80,y:90,text:"Tap any text to edit. Drag me."},{id:"card1",type:"card",x:80,y:280,title:"LEAD 01",tag:"RESEARCH",body:"Map the role, the path, the gaps."}],connections:[]};' "$FILE"
git add -A && git commit -m "feat: default starter board with dream card, sticky note, and lead card"

# 20 - loadState
sed -i '/DEFAULT_BOARD/a\
\nasync function loadState(){try{setStatus("Loading...");const r=await fetch(`${API_BASE}/api/database/records/boards?order=created_at.desc&limit=1`,{headers:{Authorization:`Bearer ${API_KEY}`}});const b=await r.json();if(b&&b.length>0){boardId=b[0].id;state=b[0].data||{items:[],connections:[]};if(!state.items)state.items=[];if(!state.connections)state.connections=[]}else{const bk=loadLocalBackup();state=bk||DEFAULT_BOARD}}catch(e){console.warn("API load failed:",e);const bk=loadLocalBackup();state=bk||DEFAULT_BOARD}renderAll();setStatus("Ready")}' "$FILE"
git add -A && git commit -m "feat: loadState fetches latest board from InsForge API with offline fallback"

# 21 - renderAll
sed -i '/async function loadState/a\
\nfunction renderAll(){board.innerHTML="";svg.innerHTML="";board.appendChild(svg);itemEls={};state.items.forEach(createItemEl);redrawLines()}' "$FILE"
git add -A && git commit -m "feat: renderAll clears board and rebuilds all items and connection lines"

# 22 - createItemEl (shared: pin + closeBtn)
sed -i '/function renderAll/a\
\nfunction createItemEl(item){const el=document.createElement("div");el.className="item "+item.type;el.style.left=item.x+"px";el.style.top=item.y+"px";el.style.zIndex=nextZ++;el.dataset.id=item.id;const pin=document.createElement("div");pin.className="pin";pin.addEventListener("click",e=>{e.stopPropagation();if(!connectMode)return;handlePinClick(item.id,pin)});el.appendChild(pin);const cb=document.createElement("div");cb.className="closeBtn";cb.textContent="\u00d7";cb.addEventListener("click",e=>{e.stopPropagation();deleteItem(item.id)});el.appendChild(cb);' "$FILE"
git add -A && git commit -m "feat: createItemEl — shared item shell with pin button and close button"

# 23 - createItemEl note + card
sed -i '/el.appendChild(cb);/a\
if(item.type==="note"){const t=document.createElement("div");t.contentEditable=true;t.textContent=item.text||"New note...";t.addEventListener("input",()=>{item.text=t.textContent;scheduleSave()});el.appendChild(t)}\
if(item.type==="card"){const tag=document.createElement("div");tag.className="tagline";tag.contentEditable=true;tag.textContent=item.tag||"TAG";tag.addEventListener("input",()=>{item.tag=tag.textContent;scheduleSave()});const title=document.createElement("div");title.className="title";title.contentEditable=true;title.textContent=item.title||"Title";title.addEventListener("input",()=>{item.title=title.textContent;scheduleSave()});const body=document.createElement("div");body.className="body";body.contentEditable=true;body.textContent=item.body||"Notes...";body.addEventListener("input",()=>{item.body=body.textContent;scheduleSave()});el.appendChild(tag);el.appendChild(title);el.appendChild(body)}' "$FILE"
git add -A && git commit -m "feat: createItemEl — editable sticky note and index card with tagline/title/body"

# 24 - createItemEl photo + drag + append
sed -i '/el.appendChild(body)}/a\
if(item.type==="photo"){const slot=document.createElement("div");slot.className="img-slot";if(item.img){const img=document.createElement("img");img.src=item.img;slot.appendChild(img)}else{slot.innerHTML="<svg width=60 height=60 viewBox='0 0 24 24' fill=none><circle cx=12 cy=8 r=4 stroke=#ddd stroke-width=1.4/><path d='M4 20c1.5-4 5-6 8-6s6.5 2 8 6' stroke=#ddd stroke-width=1.4/></svg>"}slot.addEventListener("click",e=>{e.stopPropagation();pendingPhotoId=item.id;fileInput.click()});const cap=document.createElement("div");cap.className="cap";cap.contentEditable=true;cap.textContent=item.name||"Name / Title";cap.addEventListener("input",()=>{item.name=cap.textContent;scheduleSave()});const role=document.createElement("div");role.className="role";role.contentEditable=true;role.textContent=item.role||"role / description";role.addEventListener("input",()=>{item.role=role.textContent;scheduleSave()});el.appendChild(slot);el.appendChild(cap);el.appendChild(role)}\
attachDrag(el,item);board.appendChild(el);itemEls[item.id]=el;return el}' "$FILE"
git add -A && git commit -m "feat: createItemEl — photo card with image upload, caption, role, and drag attachment"

# 25 - attachDrag
sed -i '/return el}/a\
function attachDrag(el,item){let sx,sy,ox,oy,drg=false;el.addEventListener("pointerdown",e=>{if(connectMode)return;if(e.target.classList.contains("pin")||e.target.classList.contains("closeBtn"))return;if(e.target.isContentEditable&&document.activeElement===e.target)return;drg=true;el.classList.add("dragging");el.style.zIndex=nextZ++;sx=e.clientX;sy=e.clientY;ox=item.x;oy=item.y;el.setPointerCapture(e.pointerId)});el.addEventListener("pointermove",e=>{if(!drg)return;item.x=ox+e.clientX-sx;item.y=oy+e.clientY-sy;el.style.left=item.x+"px";el.style.top=item.y+"px";redrawLines()});el.addEventListener("pointerup",e=>{if(!drg)return;drg=false;el.classList.remove("dragging");scheduleSave()})}' "$FILE"
git add -A && git commit -m "feat: attachDrag — pointer-based drag with capture, z-index stacking, auto-save"

# 26 - handlePinClick
sed -i '/function attachDrag/a\
function handlePinClick(id,pinEl){if(armedPinId===null){armedPinId=id;pinEl.classList.add("armed")}else if(armedPinId===id){pinEl.classList.remove("armed");armedPinId=null}else{state.connections.push({id:uid(),from:armedPinId,to:id});document.querySelectorAll(".pin.armed").forEach(p=>p.classList.remove("armed"));armedPinId=null;redrawLines();scheduleSave()}}' "$FILE"
git add -A && git commit -m "feat: handlePinClick — connect mode with arm/connect/disconnect logic"

# 27 - pinCenter + redrawLines
sed -i '/function handlePinClick/a\
function pinCenter(id){const el=itemEls[id];if(!el)return null;const pin=el.querySelector(".pin");const br=board.getBoundingClientRect();const pr=pin.getBoundingClientRect();return{x:pr.left+pr.width/2-br.left,y:pr.top+pr.height/2-br.top}}\
function redrawLines(){svg.innerHTML="";state.connections.forEach(c=>{const a=pinCenter(c.from),b=pinCenter(c.to);if(!a||!b)return;const g=document.createElementNS("http://www.w3.org/2000/svg","g");g.classList.add("hit");const hit=document.createElementNS("http://www.w3.org/2000/svg","line");hit.setAttribute("x1",a.x);hit.setAttribute("y1",a.y);hit.setAttribute("x2",b.x);hit.setAttribute("y2",b.y);hit.setAttribute("stroke","transparent");hit.setAttribute("stroke-width","16");const line=document.createElementNS("http://www.w3.org/2000/svg","line");line.setAttribute("x1",a.x);line.setAttribute("y1",a.y);line.setAttribute("x2",b.x);line.setAttribute("y2",b.y);line.setAttribute("stroke","#a4231c");line.setAttribute("stroke-width","2.5");g.appendChild(hit);g.appendChild(line);g.addEventListener("click",()=>{if(!connectMode)return;state.connections=state.connections.filter(x=>x.id!==c.id);redrawLines();scheduleSave()});svg.appendChild(g)})}' "$FILE"
git add -A && git commit -m "feat: pinCenter calculates pin coordinates, redrawLines renders SVG connections with click-to-delete"

# 28 - deleteItem + addItemAt
sed -i '/function redrawLines/a\
function deleteItem(id){state.items=state.items.filter(i=>i.id!==id);state.connections=state.connections.filter(c=>c.from!==id&&c.to!==id);const el=itemEls[id];if(el)el.remove();delete itemEls[id];redrawLines();scheduleSave()}\
function addItemAt(type,extra){const sl=wrapper.scrollLeft,st=wrapper.scrollTop;const n=state.items.length;const item=Object.assign({id:uid(),type,x:sl+60+(n%5)*26,y:st+70+(n%5)*26},extra);state.items.push(item);createItemEl(item);redrawLines();scheduleSave();return item}' "$FILE"
git add -A && git commit -m "feat: deleteItem removes item and connections, addItemAt creates new board items"

# 29 - resizeImageFile
sed -i '/function addItemAt/a\
function resizeImageFile(file,cb){const r=new FileReader();r.onload=e=>{const img=new Image();img.onload=()=>{const scale=Math.min(1,280/img.width);const w=img.width*scale,h=img.height*scale;const c=document.createElement("canvas");c.width=w;c.height=h;c.getContext("2d").drawImage(img,0,0,w,h);cb(c.toDataURL("image/jpeg",0.82))};img.src=e.target.result};r.readAsDataURL(file)}' "$FILE"
git add -A && git commit -m "feat: resizeImageFile — client-side image resize to JPEG data URL (max 280px)"

# 30 - button event listeners (addPhoto, addNote, addCard, connectBtn)
sed -i '/function resizeImageFile/a\
document.getElementById("addPhoto").addEventListener("click",()=>{const item=addItemAt("photo",{name:"Name / Title",role:"role / description"});pendingPhotoId=item.id;fileInput.click()});\
document.getElementById("addNote").addEventListener("click",()=>addItemAt("note",{text:"New note..."}));\
document.getElementById("addCard").addEventListener("click",()=>addItemAt("card",{tag:"TAG",title:"Title",body:"Notes..."}));\
connectBtn.addEventListener("click",()=>{connectMode=!connectMode;connectBtn.textContent=connectMode?"🔗 Connect: ON":"🔗 Connect: OFF";connectBtn.classList.toggle("connect-on",connectMode);document.querySelectorAll(".pin.armed").forEach(p=>p.classList.remove("armed"));armedPinId=null;hint.style.display=connectMode?"block":"none"});' "$FILE"
git add -A && git commit -m "feat: toolbar event listeners for add photo/note/card buttons and connect toggle"

# 31 - reset, fileInput, resize, loadState, SW registration
sed -zi 's/document.getElementById("resetBtn").*//' "$FILE" 2>/dev/null || true
cat >> "$FILE" << 'ENDSCRIPT'
document.getElementById("resetBtn").addEventListener("click",async()=>{if(!confirm("Clear the whole board? This cannot be undone."))return;state={items:[],connections:[]};boardId=null;renderAll();await saveBoardToAPI()});
fileInput.addEventListener("change",e=>{const file=e.target.files[0];if(!file||!pendingPhotoId)return;resizeImageFile(file,dataUrl=>{const item=state.items.find(i=>i.id===pendingPhotoId);if(item){item.img=dataUrl;const el=itemEls[item.id];const slot=el.querySelector(".img-slot");slot.innerHTML="";const img=document.createElement("img");img.src=dataUrl;slot.appendChild(img);scheduleSave()}pendingPhotoId=null;fileInput.value=""})});
window.addEventListener("resize",redrawLines);
hint.style.display="none";
loadState();
if("serviceWorker"in navigator){navigator.serviceWorker.register("sw.js").catch(e=>console.warn("SW registration failed:",e))}
</script>
</body></html>
ENDSCRIPT
git add -A && git commit -m "feat: reset board, photo upload handler, resize redraw, SW registration, bootstrap"
echo "=== 31: final bootstrap ==="

# 32 - manifest.json
cat > "$NEXT" << 'EOF'
{"name":"Career Case Board","short_name":"Case Board","description":"Interactive career planning corkboard","start_url":"career-caseboard-interactive.html","display":"standalone","orientation":"any","background_color":"#2b1d12","theme_color":"#6a4426","icons":[{"src":"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 192 192'%3E%3Crect width='192' height='192' rx='24' fill='%236a4426'/%3E%3Ccircle cx='96' cy='72' r='20' fill='%23a4231c'/%3E%3Crect x='56' y='100' width='80' height='60' rx='6' fill='%23f5f0e1'/%3E%3Ccircle cx='76' cy='108' r='6' fill='%23ff8a70'/%3E%3Cline x1='96' y1='92' x2='96' y2='100' stroke='%23a4231c' stroke-width='2'/%3E%3C/svg%3E","sizes":"192x192","type":"image/svg+xml","purpose":"any maskable"},{"src":"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 512 512'%3E%3Crect width='512' height='512' rx='48' fill='%236a4426'/%3E%3Ccircle cx='256' cy='180' r='48' fill='%23a4231c'/%3E%3Crect x='148' y='256' width='216' height='160' rx='12' fill='%23f5f0e1'/%3E%3Ccircle cx='200' cy='280' r='14' fill='%23ff8a70'/%3E%3Cline x1='256' y1='228' x2='256' y2='256' stroke='%23a4231c' stroke-width='4'/%3E%3C/svg%3E","sizes":"512x512","type":"image/svg+xml","purpose":"any maskable"}]}
EOF
git add -A && git commit -m "feat: PWA manifest with SVG icons, standalone display, corkboard theme colors"
echo "=== 32: manifest.json ==="

# 33 - sw.js
cat > "$SW" << 'EOF'
const C="caseboard-v1",A=["career-caseboard-interactive.html","manifest.json"];
self.addEventListener("install",e=>{e.waitUntil((async()=>{(await caches.open(C)).addAll(A)})());self.skipWaiting()});
self.addEventListener("activate",e=>{e.waitUntil((async()=>{(await caches.keys()).filter(k=>k!==C).map(k=>caches.delete(k))})());self.clients.claim()});
self.addEventListener("fetch",e=>{const u=new URL(e.request.url);e.respondWith(u.hostname.includes("insforge.app")?n(e.request):c(e.request))});
async function c(r){const a=await caches.match(r);if(a)return a;try{const s=await fetch(r);if(s.ok){(await caches.open(C)).put(r,s.clone())}return s}catch{return new Response("Offline",{status:503})}}
async function n(r){try{const s=await fetch(r);if(s.ok){(await caches.open(C)).put(r,s.clone())}return s}catch{const a=await caches.match(r);return a||new Response(JSON.stringify({data:{items:[],connections:[]}}),{status:200,headers:{"Content-Type":"application/json"}})}}
EOF
git add -A && git commit -m "feat: service worker with network-first API, cache-first static, offline fallback"
echo "=== 33: sw.js ==="

# 34 - insforge.toml
git add "$CFG" && git commit -m "config: InsForge project config with auth, storage, and realtime settings"
echo "=== 34: insforge.toml ==="

# 35 - AGENTS.md
git add "$AGENTS" && git commit -m "docs: InsForge agent guidance with project URL and SDK patterns"
echo "=== 35: AGENTS.md ==="

echo ""
echo "===================================="
echo " Build complete: $C commits created"
echo "===================================="
echo ""
echo "Push with: git push -u origin main"
