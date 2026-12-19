#!/bin/sh
# 扫描仓库里的游戏目录，重新生成导航页数据 games.js，并提交推送到线上
# 用法：
#   sh update-kid-games-nav.sh                 更新脚本所在仓库并推送到线上
#   sh update-kid-games-nav.sh /path/to/repo   更新指定仓库并推送
#   sh update-kid-games-nav.sh --repo /path/to/repo
#   sh update-kid-games-nav.sh --no-push       只更新 games.js，不提交推送
set -eu

SCRIPT_DIR=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
REPO="$SCRIPT_DIR"
PUSH=1

while [ $# -gt 0 ]; do
  case "$1" in
    --repo)
      [ $# -ge 2 ] || { echo "缺少 --repo 参数" >&2; exit 1; }
      REPO="$2"; shift 2 ;;
    --repo=*) REPO="${1#--repo=}"; shift ;;
    --push) PUSH=1; shift ;;
    --no-push) PUSH=0; shift ;;
    -h|--help)
      sed -n '2,7p' "$0" | sed 's/^# \{0,1\}//'
      exit 0 ;;
    -*) echo "未知参数: $1" >&2; exit 1 ;;
    *) REPO="$1"; shift ;;
  esac
done

[ -d "$REPO" ] || { echo "目录不存在: $REPO" >&2; exit 1; }
REPO=$(CDPATH= cd -- "$REPO" && pwd)
cd "$REPO"
if [ ! -f index.html ] || [ ! -f nav-meta.conf ]; then
  echo "这里不是导航仓库（缺少 index.html 或 nav-meta.conf）: $REPO" >&2
  exit 1
fi

ICON_DIR="assets/nav/icons"
mkdir -p "$ICON_DIR"
OUT="games.js.tmp"
printf 'window.GAMES = [\n' > "$OUT"
FIRST=1

json_escape() {
  printf '%s' "$1" | tr '\n\r\t' '   ' | sed 's/\\/\\\\/g; s/"/\\"/g'
}

extract_title() {
  t=$(grep -o '<title>[^<]*</title>' "$1" 2>/dev/null | head -n 1 | sed 's/<[^>]*>//g' || true)
  printf '%s' "$t" | sed 's/ *·.*$//; s/ *|.*$//; s/ *- .*$//'
}

extract_desc() {
  line=$(grep -o '<meta[^>]*name="description"[^>]*>' "$1" 2>/dev/null | head -n 1 || true)
  [ -n "$line" ] || return 0
  printf '%s' "$line" | sed -n 's/.*content="\([^"]*\)".*/\1/p' | awk '{
    s = $0
    p = index(s, "："); if (p == 0) p = index(s, ":")
    if (p > 0) s = substr(s, p + length("："))
    q = index(s, "。"); if (q > 0) s = substr(s, 1, q - 1)
    print s
  }'
}

PALETTE="#e0566b #2e9e6b #f08a24 #4a7fe0 #9b5de5 #0e8f8f #c8443c #2f6fb0 #d99a1e"
pick_color() {
  n=$(printf '%s' "$1" | cksum | awk '{print $1}')
  idx=$(( (n % 9) + 1 ))
  printf '%s' "$PALETTE" | cut -d' ' -f"$idx"
}

make_default_icon() {
  out="$ICON_DIR/$1.svg"
  [ -f "$out" ] && return 0
  cat > "$out" <<EOF
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
  <rect width="120" height="120" rx="28" fill="#f4f6fb"/>
  <circle cx="60" cy="60" r="40" fill="$2" opacity="0.16"/>
  <rect x="30" y="44" width="60" height="34" rx="17" fill="$2"/>
  <circle cx="46" cy="61" r="4.5" fill="#fff"/>
  <circle cx="74" cy="61" r="4.5" fill="#fff"/>
  <path d="M52 52h16" stroke="#fff" stroke-width="4" stroke-linecap="round"/>
  <circle cx="60" cy="36" r="5" fill="#fff" stroke="$2" stroke-width="3"/>
</svg>
EOF
}

resolve_icon() {
  dir="$1"; color="$2"
  icon="$ICON_DIR/$dir.svg"
  if [ -f "$icon" ]; then
    printf '%s' "$icon"
  elif [ -f "$dir/icon.svg" ]; then
    printf '%s' "$dir/icon.svg"
  elif [ -f "$dir/icons/icon-192.png" ]; then
    printf '%s' "$dir/icons/icon-192.png"
  elif [ -f "$dir/icon-192.png" ]; then
    printf '%s' "$dir/icon-192.png"
  else
    make_default_icon "$dir" "$color"
    printf '%s' "$icon"
  fi
}

add_entry() {
  if [ "$FIRST" -eq 1 ]; then FIRST=0; else printf ',\n' >> "$OUT"; fi
  printf '  {"dir":"%s","title":"%s","desc":"%s","color":"%s","icon":"%s"}' \
    "$(json_escape "$1")" "$(json_escape "$2")" "$(json_escape "$3")" \
    "$(json_escape "$4")" "$(json_escape "$5")" >> "$OUT"
}

HANDLED="|"
while IFS='|' read -r dir title desc color _rest || [ -n "$dir" ]; do
  dir=$(printf '%s' "$dir" | tr -d '\r')
  case "$dir" in ''|\#*) continue ;; esac
  title=$(printf '%s' "$title" | tr -d '\r')
  desc=$(printf '%s' "$desc" | tr -d '\r')
  color=$(printf '%s' "$color" | tr -d '\r')
  if [ ! -f "$dir/index.html" ]; then
    echo "跳过 nav-meta.conf 中的 $dir（找不到 $dir/index.html）" >&2
    continue
  fi
  HANDLED="$HANDLED$dir|"
  [ -n "$title" ] || title=$(extract_title "$dir/index.html")
  [ -n "$title" ] || title="$dir"
  [ -n "$desc" ] || desc=$(extract_desc "$dir/index.html")
  [ -n "$color" ] || color=$(pick_color "$dir")
  icon=$(resolve_icon "$dir" "$color")
  add_entry "$dir" "$title" "$desc" "$color" "$icon"
done < nav-meta.conf

for path in */; do
  dir="${path%/}"
  case "$dir" in .*|_*|assets|scripts|node_modules) continue ;; esac
  [ -f "$dir/index.html" ] || continue
  case "$HANDLED" in *"|$dir|"*) continue ;; esac
  title=$(extract_title "$dir/index.html")
  [ -n "$title" ] || title="$dir"
  desc=$(extract_desc "$dir/index.html")
  color=$(pick_color "$dir")
  icon=$(resolve_icon "$dir" "$color")
  add_entry "$dir" "$title" "$desc" "$color" "$icon"
  echo "收录新游戏: $dir — $title"
done

printf '\n];\n' >> "$OUT"
mv "$OUT" games.js

count=$(grep -c '"dir":' games.js || true)
echo "已更新 $REPO/games.js（共 $count 个游戏）"

if [ "$PUSH" -eq 1 ]; then
  if [ -d .git ]; then
    git add games.js index.html nav-meta.conf "$ICON_DIR"
    [ -f update-kid-games-nav.sh ] && git add update-kid-games-nav.sh
    [ -f update-nav.sh ] && git add -A -- update-nav.sh
    if git diff --cached --quiet; then
      echo "没有需要提交的改动"
    else
      git commit -m "更新游戏导航页"
      git push
    fi
  else
    echo "不是 git 仓库，跳过提交" >&2
  fi
fi
