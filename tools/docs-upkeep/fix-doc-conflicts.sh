#!/usr/bin/env bash
# Brings main into every open pull request whose ONLY conflicts are in .md files.
#
# For each open same-repo pull request:
#   - No conflict with main: left alone (GitHub can merge it as is).
#   - Conflicts only in .md files: main is merged in, and each conflicted .md file
#     keeps BOTH sides' lines (git's "union" merge). Pushed with a short PR comment.
#   - Any conflict outside .md files: nothing is pushed. The PR gets a comment
#     listing the files, so the owning assistant fixes it on its branch.
#
# Usage: fix-doc-conflicts.sh [branch ...]
#   With no branches, it asks GitHub for the open pull requests (needs gh + GH_TOKEN + REPO).
#   With branches, it works on those local/origin branches only (used by the local test).
# Set DRY_RUN=1 to skip pushing and commenting.
set -euo pipefail

MAIN="${MAIN_BRANCH:-main}"
MARK="<!-- docs-upkeep -->"

say() { printf '%s\n' "$*"; }

comment() { # pr_number body
  [ -n "${DRY_RUN:-}" ] || [ -z "$1" ] && { say "  (comment skipped) $2"; return 0; }
  gh api "repos/$REPO/issues/$1/comments" -f body="$MARK
$2" >/dev/null
}

# Merge stage blobs of one conflicted file, keeping both sides.
union_file() { # path
  local f="$1" tmp
  tmp="$(mktemp -d)"
  git show ":1:$f" >"$tmp/base" 2>/dev/null || : >"$tmp/base"
  if ! git show ":2:$f" >"$tmp/ours" 2>/dev/null; then
    # Deleted on the branch but changed on main: keep main's version.
    git show ":3:$f" >"$f"; git add -- "$f"; rm -rf "$tmp"; return
  fi
  if ! git show ":3:$f" >"$tmp/theirs" 2>/dev/null; then
    # Deleted on main but changed on the branch: keep the branch's version.
    cp "$tmp/ours" "$f"; git add -- "$f"; rm -rf "$tmp"; return
  fi
  git merge-file --union "$tmp/ours" "$tmp/base" "$tmp/theirs" || true
  cp "$tmp/ours" "$f"
  git add -- "$f"
  rm -rf "$tmp"
}

process() { # branch pr_number
  local br="$1" pr="${2:-}" conflicted code
  say "== $br ${pr:+(PR #$pr)}"
  git checkout -q -B docs-upkeep-work "origin/$br"
  if git merge-base --is-ancestor "origin/$MAIN" HEAD; then
    say "  up to date with $MAIN"; return
  fi
  if git merge -q --no-ff --no-edit "origin/$MAIN" >/dev/null 2>&1; then
    # A clean merge here can still be a conflict on GitHub: .gitattributes (*.md merge=union)
    # makes .md clashes merge cleanly locally, but GitHub's merge button ignores that rule.
    # So if both sides changed the same .md file since they split, push the merge anyway.
    local mb overlap
    mb="$(git merge-base "origin/$MAIN" "origin/$br")"
    overlap="$(comm -12 <(git diff --name-only "$mb" "origin/$MAIN" | grep '\.md$' | sort) \
                        <(git diff --name-only "$mb" "origin/$br" | grep '\.md$' | sort) || true)"
    if [ -z "$overlap" ]; then
      git reset -q --hard "origin/$br"   # no shared .md edits: GitHub can merge it as is
      say "  no conflicts"; return
    fi
    git commit -q --amend --no-edit -m "Merge main; keep both sides of .md changes (docs upkeep)

Files changed on both sides: $(echo $overlap)"
    say "  .md files changed on both sides (GitHub would block): $(echo $overlap)"
    push_and_comment "$br" "$pr" "$overlap"
    return
  fi
  conflicted="$(git diff --name-only --diff-filter=U)"
  code="$(printf '%s\n' "$conflicted" | grep -v '\.md$' || true)"
  if [ -n "$code" ]; then
    git merge --abort
    say "  code conflicts, not touched: $(echo $code)"
    if [ -n "$pr" ] && [ -z "${DRY_RUN:-}" ] && \
       ! gh api "repos/$REPO/issues/$pr/comments" --paginate --jq '.[].body' | grep -qF "Code conflicts with main"; then
      comment "$pr" "Code conflicts with \`main\` in: $(printf '`%s` ' $code). These need fixing on this branch by the assistant that owns it. (.md conflicts are fixed automatically; code conflicts never are.)"
    fi
    return
  fi
  while IFS= read -r f; do [ -n "$f" ] && union_file "$f"; done <<<"$conflicted"
  git commit -q --no-edit -m "Merge main; keep both sides of .md conflicts (docs upkeep)

Files: $(echo $conflicted)"
  say "  fixed .md conflicts: $(echo $conflicted)"
  push_and_comment "$br" "$pr" "$conflicted"
}

push_and_comment() { # branch pr_number files
  local br="$1" pr="$2" files="$3"
  [ -n "${DRY_RUN:-}" ] && return 0
  if git push -q origin "HEAD:refs/heads/$br"; then
    gh workflow run check.yml --repo "$REPO" --ref "$br" >/dev/null 2>&1 || true   # bot pushes don't start checks on their own
    comment "$pr" "Merged \`main\` into this branch. Both sides were kept in: $(printf '`%s` ' $files). Assistants: pull this branch before pushing again, and tidy any duplicate lines (keep the newest status)."
  else
    comment "$pr" "Tried to bring \`main\` into this branch (docs: $(printf '`%s` ' $files)) but the push was refused (usually because \`main\` changed a workflow file). The owning assistant should merge \`main\` into this branch."
  fi
}

git fetch -q origin "+refs/heads/*:refs/remotes/origin/*"
if [ "$#" -gt 0 ]; then
  for b in "$@"; do process "$b" ""; done
else
  owner="${REPO%%/*}"
  gh api "repos/$REPO/pulls?state=open&per_page=100" --paginate \
    --jq ".[] | select(.head.repo.full_name == \"$REPO\") | \"\(.number) \(.head.ref)\"" |
  while read -r num ref; do process "$ref" "$num"; done
fi
git checkout -q --detach "origin/$MAIN" 2>/dev/null || true
