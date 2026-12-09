#!/bin/bash
# Dispara um dia do experimento num processo independente e retorna na hora.
# O dia continua rodando mesmo que quem disparou (Paulooza, launchd, terminal) termine.
# Configuração local (fora do git): ~/.telefone-sem-fio/config.env com TSF_REPO, TSF_REDACT,
# CLAUDE_CONFIG_DIR e PATH. Ao terminar, manda uma notificação do macOS com o resultado.
# Uso: scripts/dia_bg.sh [--force]
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
CONF="$HOME/.telefone-sem-fio/config.env"
[ -f "$CONF" ] && source "$CONF"
: "${TSF_REPO:?defina TSF_REPO em $CONF}"
LOGDIR="$HOME/.telefone-sem-fio/logs"; mkdir -p "$LOGDIR"
LOG="$LOGDIR/dia-$(date +%Y%m%d-%H%M%S).log"
export TSF_REDACT CLAUDE_CONFIG_DIR PATH
nohup bash -c '
  "$0/dia.sh" --repo "$1" "${@:3}" > "$2" 2>&1
  RES=$(grep "^TSF_RESULT " "$2" | tail -1 | cut -d" " -f2-)
  MSG=$(printf "%s" "$RES" | python3 -I -c "
import json,sys
try: r=json.loads(sys.stdin.read() or \"{}\")
except Exception: r={}
s=r.get(\"status\",\"erro (ver log)\")
print({\"ok\":\"Dia %s publicado\" % r.get(\"day\"),\"already-ran-today\":\"Dia de hoje já tinha rodado\",\"locked\":\"Já existe um dia rodando\",\"finished\":\"Experimento terminado\",\"lost\":\"Dia %s perdido\" % r.get(\"day\"),\"usage-limited\":\"Limite da assinatura: dia adiado\"}.get(s, \"Problema: \"+s))")
  case "$MSG" in "Dia de hoje já tinha rodado"|"Já existe um dia rodando") ;; *)
    osascript -e "display notification \"$MSG\" with title \"Telefone sem fio\" sound name \"Glass\"" >/dev/null 2>&1 || true ;;
  esac
' "$HERE" "$TSF_REPO" "$LOG" "$@" >/dev/null 2>&1 &
echo "disparado: pid $! · log $LOG"
