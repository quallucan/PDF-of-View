   & {
     $ErrorActionPreference = 'Stop'
     $node = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot 'artifacts\B02\windows-x64\20261102T102807Z-continue\runtime-cache\node-v24.22.2-win-x64\node.exe')).Path
     $cli = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot 'tools\backend-cli.mjs')).Path
     $provider = 'b08-deepseek-' + [guid]::NewGuid().ToString('N')
     $libraryRoot = Join-Path $PSScriptRoot ('.local\b08\' + $provider)

     # Check the host before requesting or converting any secret.
     & $node $cli --library-root $libraryRoot hello '{}' > $null
     if ($LASTEXITCODE -ne 0) { throw 'KEY_SETUP_HOST_PREFLIGHT_FAILED' }

     $secret = Read-Host '请输入DeepSeek API Key（隐藏输入）' -AsSecureString
     $ptr = [IntPtr]::Zero
     try {
       $ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secret)
       @{
         provider = $provider
         mode = 'system'
         value = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr)
       } | ConvertTo-Json -Compress |
         & $node $cli `
           --library-root $libraryRoot `
           --input-stdin credentials.set

       if ($LASTEXITCODE -ne 0) { throw '配置失败，请只回传错误码' }
       "请仅回传：provider=$provider"
     } finally {
       if ($ptr -ne [IntPtr]::Zero) {
         [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr)
       }
       $secret.Dispose()
     }
   }
