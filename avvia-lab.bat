@echo off
rem Avvia il laboratorio di Voxelonia con un doppio clic.
cd /d "%~dp0"
if not exist node_modules call npm install
call npm run dev -- --open /lab.html
pause
