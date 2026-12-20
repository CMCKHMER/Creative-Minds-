#!/usr/bin/env bash
# Smoke test for the teacher-gated planner migration (serves dist/ on :4173).
set -u
cd /home/z/my-project/repo

# 1. Serve the built site
if ! curl -s -o /dev/null http://localhost:4173/; then
  nohup python3 -m http.server 4173 --directory dist >/tmp/smoke-server.log 2>&1 &
  disown
  sleep 1
fi

PASS=0; FAIL=0
check() { # $1 = name, $2 = url, $3 = expected substring in page text
  local name="$1" url="$2" expect="$3"
  agent-browser open "$url" >/dev/null 2>&1
  sleep 1.5
  agent-browser eval "document.body.innerText.slice(0,4000)" >/tmp/smoke-eval.txt 2>/dev/null
  sleep 0.2
  local body
  body=$(cat /tmp/smoke-eval.txt 2>/dev/null)
  if echo "$body" | grep -q "$expect"; then
    echo "PASS  $name"
    PASS=$((PASS+1))
  else
    echo "FAIL  $name — expected '$expect' in page text"
    echo "$body" | head -5 | sed 's/^/      /'
    FAIL=$((FAIL+1))
  fi
}

code() { # $1 = name, $2 = url, $3 = expected HTTP code
  local got
  got=$(curl -s -o /dev/null -w '%{http_code}' "$2")
  if [ "$got" = "$3" ]; then echo "PASS  $1 (HTTP $got)"; PASS=$((PASS+1));
  else echo "FAIL  $1 — HTTP $got, expected $3"; FAIL=$((FAIL+1)); fi
}

code "public route deleted (week3-listening)" http://localhost:4173/biweek-planner/tests/week3-listening.html 404
code "public route deleted (week8-mock)"      http://localhost:4173/biweek-planner/tests/week8-mock.html 404
code "audio still served"                     http://localhost:4173/biweek-planner/tests/isec2-week5.mp3 200

check "new twin gates without assignment (?assignment missing → sign-in gate)" \
  "http://localhost:4173/biweek-planner/tests/private/week5-grammar.html" "Sign in first"
check "existing twin gates without assignment" \
  "http://localhost:4173/biweek-planner/tests/private/week3-listening.html" "Sign in first"
check "twin with a bogus assignment id still gated (auth checked first)" \
  "http://localhost:4173/biweek-planner/tests/private/week3-listening.html?assignment=bogus123" "Sign in first"
check "practice page stays teacher-locked (rhetorical)" \
  "http://localhost:4173/biweek-planner/tests/rhetorical.html" "Verified teacher access"
check "Week 7 direct HTML stays teacher-locked" \
  "http://localhost:4173/biweek-planner/tests/isec1-w7-interpreting-materials.html" "Verified teacher access"
code "Week 7 PDF is discarded" \
  "http://localhost:4173/biweek-planner/tests/isec1-w7-interpreting-materials.pdf" 404
check "planner hub stays teacher-locked" \
  "http://localhost:4173/biweek-planner/" "Verified teacher access"

# 2. Static grep of the built hub: every WEEKS entry flagged private, zero invite links
hub="dist/biweek-planner/index.html"
entries=$(grep -o "file:'[a-z0-9-]*\.html'" "$hub" | sort -u | wc -l)
flagged=$(grep -o "file:'[a-z0-9-]*\.html',icon:'[^']*',private:true" "$hub" | sort -u | wc -l)
direct=$(grep -o "file:'[a-z0-9-]*\.html',icon:'[^']*',directHtml:true" "$hub" | sort -u | wc -l)
if [ "$entries" -gt 0 ] && [ "$entries" = "$((flagged + direct))" ]; then
  echo "PASS  hub WEEKS: $flagged private + $direct direct teacher previews"; PASS=$((PASS+1))
else
  echo "FAIL  hub WEEKS: $flagged private + $direct direct of $entries HTML entries"; FAIL=$((FAIL+1))
fi
if ! grep -q "student-invite" "$hub"; then echo "PASS  hub offers no invite links"; PASS=$((PASS+1));
else echo "FAIL  hub still references student-invite"; FAIL=$((FAIL+1)); fi

agent-browser close >/dev/null 2>&1
echo "----"
echo "smoke: $PASS passed, $FAIL failed"
[ "$FAIL" -eq 0 ]
