
Start-Sleep -Seconds 3
Set-Location "F:\AI\新问题反馈系统\New_wtfk\backend"
Start-Process -FilePath "node" -ArgumentList "dist/src/main.js" -RedirectStandardOutput "F:\AI\新问题反馈系统\New_wtfk\backend\backend-startup.log" -RedirectStandardError "F:\AI\新问题反馈系统\New_wtfk\backend\backend-startup.log" -WindowStyle Hidden
