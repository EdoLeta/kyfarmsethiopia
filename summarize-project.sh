#!/usr/bin/env bash
# summarize-project.sh
# Generates CLAUDE.md — a compact project summary Claude Code reads automatically.
# Run this whenever your architecture, routes, or dependencies change significantly.
# Usage: ./summarize-project.sh [project-root]

set -euo pipefail

ROOT="${1:-.}"
OUT="$ROOT/CLAUDE.md"
TMPFILE=$(mktemp)

echo "🔍 Scanning project at: $(realpath "$ROOT")"

has() { command -v "$1" &>/dev/null; }

detect_pm() {
  if [ -f "$ROOT/bun.lockb" ]; then echo "bun"
  elif [ -f "$ROOT/pnpm-lock.yaml" ]; then echo "pnpm"
  elif [ -f "$ROOT/yarn.lock" ]; then echo "yarn"
  elif [ -f "$ROOT/package-lock.json" ]; then echo "npm"
  else echo "npm"
  fi
}

pkg_deps() {
  if [ -f "$ROOT/package.json" ]; then
    node -e "
      const p = require('./package.json');
      const all = {...(p.dependencies||{}), ...(p.devDependencies||{})};
      console.log(Object.keys(all).join(' '));
    " 2>/dev/null || true
  fi
}

detect_framework() {
  local deps="$1"
  if echo "$deps" | grep -q "next"; then echo "Next.js"
  elif echo "$deps" | grep -q "nuxt"; then echo "Nuxt"
  elif echo "$deps" | grep -q "sveltekit\|@sveltejs/kit"; then echo "SvelteKit"
  elif echo "$deps" | grep -q "remix\|@remix-run"; then echo "Remix"
  elif echo "$deps" | grep -q "expo"; then echo "Expo (React Native)"
  elif echo "$deps" | grep -q "react-native"; then echo "React Native"
  elif echo "$deps" | grep -q "react"; then echo "React"
  elif echo "$deps" | grep -q "vue"; then echo "Vue"
  elif echo "$deps" | grep -q "svelte"; then echo "Svelte"
  elif echo "$deps" | grep -q "angular"; then echo "Angular"
  elif echo "$deps" | grep -q "express\|fastify\|koa\|hono"; then echo "Node backend"
  else echo "JavaScript"
  fi
}

detect_notable_libs() {
  local deps="$1"
  local libs=()
  for lib in \
    "typescript:TypeScript" \
    "tailwindcss:Tailwind" \
    "shadcn:shadcn/ui" \
    "prisma:Prisma" \
    "drizzle-orm:Drizzle" \
    "mongoose:Mongoose" \
    "trpc:tRPC" \
    "graphql:GraphQL" \
    "zustand:Zustand" \
    "jotai:Jotai" \
    "redux:Redux" \
    "react-query\|@tanstack/react-query:React Query" \
    "zod:Zod" \
    "jest:Jest" \
    "vitest:Vitest" \
    "playwright:Playwright" \
    "stripe:Stripe" \
    "firebase:Firebase" \
    "supabase:Supabase" \
    "clerk:Clerk" \
    "next-auth\|@auth:Auth.js" \
    "framer-motion:Framer Motion" \
    "react-hook-form:RHF" \
    "axios:axios" \
    "swr:SWR"; do
    local pattern="${lib%%:*}"
    local label="${lib##*:}"
    if echo "$deps" | grep -qE "$pattern"; then
      libs+=("$label")
    fi
  done
  echo "${libs[*]}"
}

collect_routes() {
  local routes=()
  if [ -d "$ROOT/app" ]; then
    while IFS= read -r f; do
      local route
      route=$(echo "$f" | sed "s|$ROOT/app||;s|/page\.\(tsx\|ts\|jsx\|js\)||;s|/route\.\(tsx\|ts\|jsx\|js\)||")
      [ -n "$route" ] && routes+=("$route")
    done < <(find "$ROOT/app" -name "page.*" -o -name "route.*" 2>/dev/null | sort | head -30)
  fi
  if [ -d "$ROOT/pages" ]; then
    while IFS= read -r f; do
      local route
      route=$(echo "$f" | sed "s|$ROOT/pages||;s|\.\(tsx\|ts\|jsx\|js\)||")
      [[ "$route" =~ ^/_app|^/_document|^/api ]] || routes+=("$route")
      [[ "$route" =~ ^/api ]] && routes+=("$route (API)")
    done < <(find "$ROOT/pages" -name "*.tsx" -o -name "*.ts" -o -name "*.jsx" -o -name "*.js" 2>/dev/null | sort | head -30)
  fi
  printf '%s\n' "${routes[@]}" | sort -u | head -30
}

collect_api() {
  local apis=()
  if [ -d "$ROOT/pages/api" ]; then
    while IFS= read -r f; do
      local ep
      ep=$(echo "$f" | sed "s|$ROOT/pages||;s|\.\(tsx\|ts\|jsx\|js\)||")
      apis+=("$ep")
    done < <(find "$ROOT/pages/api" -name "*.ts" -o -name "*.js" 2>/dev/null | sort | head -20)
  fi
  if [ -d "$ROOT/app/api" ]; then
    while IFS= read -r f; do
      local ep
      ep=$(echo "$f" | sed "s|$ROOT/app||;s|/route\.\(tsx\|ts\|jsx\|js\)||")
      apis+=("$ep")
    done < <(find "$ROOT/app/api" -name "route.*" 2>/dev/null | sort | head -20)
  fi
  printf '%s\n' "${apis[@]}" | sort -u | head -20
}

collect_structure() {
  local dirs=()
  for d in src app components lib utils hooks stores services types schema db prisma middleware; do
    [ -d "$ROOT/$d" ] && dirs+=("$d/")
  done
  echo "${dirs[*]}"
}

collect_env_keys() {
  local envfile=""
  for f in ".env.example" ".env.local.example" ".env.sample" ".env"; do
    [ -f "$ROOT/$f" ] && envfile="$ROOT/$f" && break
  done
  if [ -n "$envfile" ]; then
    grep -v '^#' "$envfile" | grep '=' | cut -d= -f1 | tr '\n' ' '
  fi
}

count_files() {
  find "$ROOT/src" "$ROOT/app" "$ROOT/pages" "$ROOT/components" \
    -name "*.tsx" -o -name "*.ts" -o -name "*.jsx" -o -name "*.js" 2>/dev/null | \
    grep -v "node_modules\|\.next\|dist\|build" | wc -l | tr -d ' ' || echo "0"
}

PM=$(detect_pm)
DEPS=$(pkg_deps)
FRAMEWORK=$(detect_framework "$DEPS")
LIBS=$(detect_notable_libs "$DEPS")
ROUTES=$(collect_routes)
API_ROUTES=$(collect_api)
STRUCTURE=$(collect_structure)
ENV_KEYS=$(collect_env_keys)
FILE_COUNT=$(count_files)
PROJECT_NAME=$(node -e "try{console.log(require('./package.json').name)}catch(e){}" 2>/dev/null || basename "$(realpath "$ROOT")")
NODE_VERSION=$(node -v 2>/dev/null || echo "unknown")

SCRIPTS=$(node -e "
  try {
    const s = require('./package.json').scripts || {};
    Object.entries(s).slice(0,10).forEach(([k,v]) => console.log(\`  \${k}: \${v.slice(0,60)}\`));
  } catch(e) {}
" 2>/dev/null || true)

GIT_SUMMARY=""
if git -C "$ROOT" rev-parse --git-dir &>/dev/null 2>&1; then
  BRANCH=$(git -C "$ROOT" branch --show-current 2>/dev/null || echo "unknown")
  RECENT_FILES=$(git -C "$ROOT" diff --name-only HEAD~3 HEAD 2>/dev/null | head -10 | tr '\n' ' ')
  GIT_SUMMARY="- Branch: $BRANCH
- Recently changed: ${RECENT_FILES:-none}"
fi

cat > "$TMPFILE" << HEREDOC
# CLAUDE.md — Project Context
> Auto-generated by summarize-project.sh on $(date '+%Y-%m-%d %H:%M')
> Re-run when architecture, routes, or deps change significantly.

## Project
- **Name**: $PROJECT_NAME
- **Framework**: $FRAMEWORK
- **Package manager**: $PM (Node $NODE_VERSION)
- **Key libraries**: ${LIBS:-see package.json}
- **Source files**: ~$FILE_COUNT

## Directory structure
\`\`\`
${STRUCTURE}
\`\`\`

## npm scripts
\`\`\`
$SCRIPTS
\`\`\`

HEREDOC

if [ -n "$ROUTES" ]; then
  cat >> "$TMPFILE" << HEREDOC
## Routes / Screens
\`\`\`
$ROUTES
\`\`\`

HEREDOC
fi

if [ -n "$API_ROUTES" ]; then
  cat >> "$TMPFILE" << HEREDOC
## API endpoints
\`\`\`
$API_ROUTES
\`\`\`

HEREDOC
fi

if [ -n "$ENV_KEYS" ]; then
  cat >> "$TMPFILE" << HEREDOC
## Env vars (keys only)
\`\`\`
$ENV_KEYS
\`\`\`

HEREDOC
fi

if [ -n "$GIT_SUMMARY" ]; then
  cat >> "$TMPFILE" << HEREDOC
## Git
$GIT_SUMMARY

HEREDOC
fi

cat >> "$TMPFILE" << 'HEREDOC'
## Architecture notes
<!-- Add key patterns, decisions, or gotchas here — this section is yours to maintain -->

## What NOT to do
<!-- Anti-patterns or project-specific rules Claude should know -->
HEREDOC

mv "$TMPFILE" "$OUT"

echo "✅ CLAUDE.md written to: $OUT"
echo "   (~$(wc -w < "$OUT") words, $(wc -l < "$OUT") lines)"
echo ""
echo "💡 Next: open CLAUDE.md and fill in the 'Architecture notes' and 'What NOT to do' sections."
