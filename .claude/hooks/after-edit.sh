#!/usr/bin/env bash
# PostToolUse (Edit|Write): format and lint the changed file, remember which folder was touched.
root="$(cd "$(dirname "$0")/../.." && pwd)"
file="$(node -e "let d='';process.stdin.on('data',c=>d+=c).on('end',()=>{const j=JSON.parse(d);console.log((j.tool_input&&j.tool_input.file_path)||'')})")"
file="${file//\\//}"

case "$file" in
  */backend/*) folder=backend ;;
  */frontend/*) folder=frontend ;;
  *) exit 0 ;;
esac
case "$file" in
  */node_modules/* | */src/generated/* | */components/ui/*) exit 0 ;;
esac

echo "$folder" >> "$root/.claude/hooks/.touched"

cd "$root/$folder" || exit 0
npx prettier --write --ignore-unknown --log-level warn "$file" >/dev/null 2>&1

case "$file" in
  *.ts | *.mts | *.vue | *.js | *.mjs) ;;
  *) exit 0 ;;
esac
if ! output="$(npx eslint "$file" 2>&1)"; then
  echo "ESLint found problems in $file:" >&2
  echo "$output" >&2
  exit 2
fi
