#!/bin/bash
# CLAUDE.mdの「開発フロー」「動作確認でのサーバー起動(厳守)」を強制するPreToolUseフック

input=$(cat)
cmd=$(node -e 'let d="";process.stdin.on("data",c=>d+=c);process.stdin.on("end",()=>{try{const j=JSON.parse(d);process.stdout.write(j.tool_input&&j.tool_input.command?j.tool_input.command:"");}catch(e){}})' <<< "$input")

# 1. git commit時に .env.local がステージされていないか確認
if echo "$cmd" | grep -qi "git commit"; then
  if git diff --cached --name-only 2>/dev/null | grep -qx ".env.local"; then
    echo '{"hookSpecificOutput":{"hookEventName":"PreToolUse","permissionDecision":"deny","permissionDecisionReason":".env.local がステージされています。コミットをブロックしました。`git reset .env.local` で外してから再度コミットしてください(秘密情報をコミットしないルール)。"}}'
    exit 0
  fi
fi

# 2. next dev を既定ポート(3000)以外で起動していないか確認
if echo "$cmd" | grep -qi "next dev"; then
  port=$(echo "$cmd" | grep -oE '(-p|--port)[= ]?[0-9]+' | grep -oE '[0-9]+' | head -n1)
  if [ -n "$port" ] && [ "$port" != "3000" ]; then
    echo '{"hookSpecificOutput":{"hookEventName":"PreToolUse","permissionDecision":"deny","permissionDecisionReason":"next dev は既定ポート3000固定です(CLAUDE.md「動作確認でのサーバー起動」)。別ポートでの起動は禁止です。3000番を使っているプロセスを停止してから `next dev` で起動してください。"}}'
    exit 0
  fi
fi

exit 0
