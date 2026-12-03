@echo off
chcp 65001 > nul
cd /d "%~dp0"
echo 우주과학 탐험 홈페이지를 엽니다. 이 창을 닫으면 홈페이지도 멈춥니다.
start "" http://localhost:8000/index.html
python -m http.server 8000
