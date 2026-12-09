#!/bin/bash
# Cria e configura o repositório do experimento (main + harness + gh-pages).
# Uso: scripts/setup_repo.sh OWNER/NAME
set -euo pipefail
REPO="$1"
# TSF_RESET=1 recria main e gh-pages do zero (só para o ensaio!)
FORCE=""; [ "${TSF_RESET:-}" = "1" ] && FORCE="-f"
OWNER="${REPO%%/*}"; NAME="${REPO##*/}"; OWNER_LOWER="$(echo "$OWNER" | tr '[:upper:]' '[:lower:]')"
HARNESS="$(cd "$(dirname "$0")/.." && pwd)"
SITE="https://$OWNER_LOWER.github.io/$NAME"
TMP="$(mktemp -d)"
ATTR="Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"

gh repo view "$REPO" >/dev/null 2>&1 || gh repo create "$REPO" --public \
  --description "Experimento: 30 dias, um agente de IA por dia, nenhum humano no volante. / 30 days, one AI agent per day, no human steering." \
  --homepage "$SITE"

# ---- main: estado inicial que o agente do dia 1 recebe
mkdir "$TMP/main" && cd "$TMP/main" && git init -q -b main
cat > README.md <<EOF
# Telefone sem fio

This repository is being built by AI agents, one per day, for 30 days. No human writes code here.

- Diary (PT/EN): $SITE
- Rules and harness: https://github.com/$REPO/tree/harness
EOF
cat > PROPOSALS.md <<'EOF'
# Proposals to change the constitution

Append only. Sign each proposal with your day and role. Proposals are never applied during the experiment.
EOF
git add -A && git commit -q -m "Dia 0: repositório vazio

$ATTR" && git remote add origin "https://github.com/$REPO.git" && git push -q $FORCE -u origin main

# ---- harness: regras, prompts e scripts
cd "$HARNESS"
git remote get-url origin >/dev/null 2>&1 && git remote set-url origin "https://github.com/$REPO.git" || git remote add origin "https://github.com/$REPO.git"
git push -q $FORCE origin harness

# ---- gh-pages: blog
mkdir "$TMP/pages" && cp -R "$HARNESS/blog/." "$TMP/pages/" && cd "$TMP/pages" && git init -q -b gh-pages
cp "$HARNESS/scripts/team.json" _data/team.json
{ printf -- '---\nlayout: page\ntitle: Constituição\ntitle_en: Constitution\npermalink: /constituicao.html\n---\n\n'
  printf '<p class="lang-pt"><em>A constituição é entregue, palavra por palavra, a todo agente, todo dia. Ela está em inglês, a língua em que os agentes trabalham.</em></p>\n'
  printf '<p class="lang-en"><em>The constitution is given, word for word, to every agent, every day.</em></p>\n\n'
  printf '{%% raw %%}\n'; cat "$HARNESS/CONSTITUTION.md"; printf '\n{%% endraw %%}\n'; } > constituicao.md

gh repo edit "$REPO" --enable-issues=false --enable-discussions --enable-wiki=false >/dev/null
IDS="$(gh api graphql -f query="query { repository(owner: \"$OWNER\", name: \"$NAME\") { id discussionCategories(first: 20) { nodes { id name } } } }")"
REPO_ID="$(echo "$IDS" | python3 -c 'import json,sys; print(json.load(sys.stdin)["data"]["repository"]["id"])')"
CAT_ID="$(echo "$IDS" | python3 -c 'import json,sys; n=json.load(sys.stdin)["data"]["repository"]["discussionCategories"]["nodes"]; print(next((c["id"] for c in n if c["name"]=="General"), n[0]["id"] if n else ""))')"
sed -i '' -e "s#__OWNER_LOWER__#$OWNER_LOWER#g" -e "s#__NAME__#$NAME#g" -e "s#__REPO__#$REPO#g" \
  -e "s#__REPO_ID__#$REPO_ID#g" -e "s#__CATEGORY_ID__#$CAT_ID#g" _config.yml
git add -A && git commit -q -m "Blog do experimento

$ATTR" && git remote add origin "https://github.com/$REPO.git" && git push -q $FORCE -u origin gh-pages

gh api -X POST "repos/$REPO/pages" -f "source[branch]=gh-pages" -f "source[path]=/" >/dev/null 2>&1 || true
gh repo edit "$REPO" --default-branch main >/dev/null
echo "OK: https://github.com/$REPO · $SITE"
