#!/usr/bin/env bash
# Stop: run tests and type checks in the folders touched since the last green run.
root="$(cd "$(dirname "$0")/../.." && pwd)"
touched="$root/.claude/hooks/.touched"
[ -f "$touched" ] || exit 0

active="$(node -e "let d='';process.stdin.on('data',c=>d+=c).on('end',()=>{try{console.log(JSON.parse(d).stop_hook_active===true)}catch{console.log(false)}})")"

failed=""
for folder in $(sort -u "$touched"); do
  cd "$root/$folder" || continue
  if [ "$folder" = backend ]; then
    checks=("npm test" "npm run typecheck")
  else
    checks=("npm run test:unit -- --run" "npm run type-check")
  fi
  for check in "${checks[@]}"; do
    if ! output="$($check 2>&1)"; then
      failed+=$'\n'"[$folder] $check failed:"$'\n'"$(echo "$output" | tail -30)"
    fi
  done
done

if [ -z "$failed" ]; then
  rm -f "$touched"
  exit 0
fi

# Block once; if the checks still fail after that, let the turn end and tell the owner.
if [ "$active" = true ]; then
  echo "{\"systemMessage\": \"Checks still failing in: $(sort -u "$touched" | tr '\n' ' ')\"}"
  exit 0
fi
echo "Checks failed. Fix them before finishing:$failed" >&2
exit 2
