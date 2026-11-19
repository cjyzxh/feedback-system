
        @echo off
        timeout /t 3 /nobreak >nul
        cd /d "F:\AI\新问题反馈系统\New_wtfk\backend"
        start "" node dist/src/main.js > "F:\AI\新问题反馈系统\New_wtfk\backend\backend-error.log" 2>&1
      