#!/bin/bash
# ArtCoffee'yi bu bilgisayarda başlatır. Çift tıklayın; kapatmak için bu pencereyi kapatın.
cd "$(dirname "$0")"
PORT=8080
IP=$(ipconfig getifaddr en0 2>/dev/null || ipconfig getifaddr en1 2>/dev/null)
echo ""
echo "  ArtCoffee çalışıyor:"
echo "  Bu bilgisayarda:   http://localhost:$PORT"
[ -n "$IP" ] && echo "  Telefonda (aynı Wi-Fi):  http://$IP:$PORT"
echo ""
echo "  Durdurmak için bu pencereyi kapatın."
echo ""
( sleep 1; open "http://localhost:$PORT" ) &
if command -v python3 >/dev/null 2>&1; then
  python3 -m http.server $PORT --bind 0.0.0.0
else
  npx --yes http-server -p $PORT -c-1 .
fi
