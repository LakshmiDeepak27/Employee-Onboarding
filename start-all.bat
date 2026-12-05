@echo off
title CLYORA Employee Onboarding Platform
echo =======================================================
echo    Launching CLYORA Full Stack (API :4000 + Web :5173)
echo =======================================================
echo.
docker compose up -d db >nul 2>&1
npm run dev
