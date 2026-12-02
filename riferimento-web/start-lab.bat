@echo off
rem Launches the Voxelonia lab with a double click.
cd /d "%~dp0"
if not exist node_modules call npm install
call npm run dev -- --open /lab.html
pause
