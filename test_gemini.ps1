# Test xAI (Grok) and Groq connectivity with POST requests
$headers = @{ "Content-Type" = "application/json" }

Write-Host "=== Test 1: xAI Grok - List Models ==="
$xaiHeaders = @{ "Content-Type" = "application/json"; "Authorization" = "Bearer $env:XAI_API_KEY" }
try {
    $r1 = Invoke-RestMethod -Uri "https://api.x.ai/v1/models" -Method GET -Headers $xaiHeaders -TimeoutSec 15
    Write-Host "SUCCESS - Available models:"
    foreach ($m in $r1.data) { Write-Host "  - $($m.id)" }
} catch {
    Write-Host "FAILED: $($_.Exception.Message)"
}

Write-Host ""
Write-Host "=== Test 2: xAI Grok - Chat Completion ==="
$xaiBody = '{"model":"grok-2-latest","messages":[{"role":"user","content":"Say hi in 3 words"}]}'
try {
    $r2 = Invoke-RestMethod -Uri "https://api.x.ai/v1/chat/completions" -Method POST -Headers $xaiHeaders -Body $xaiBody -TimeoutSec 15
    Write-Host "SUCCESS: $($r2.choices[0].message.content)"
} catch {
    Write-Host "FAILED: $($_.Exception.Message)"
    if ($_.Exception.Response) {
        $reader = New-Object System.IO.StreamReader($_.Exception.Response.GetResponseStream())
        Write-Host "BODY: $($reader.ReadToEnd())"
    }
}

Write-Host ""
Write-Host "=== Test 3: Groq - Chat Completion (minimal) ==="
$groqHeaders = @{ "Content-Type" = "application/json"; "Authorization" = "Bearer $env:GROQ_API_KEY" }
$groqBody = '{"model":"llama-3.1-8b-instant","messages":[{"role":"user","content":"Say hi in 3 words"}]}'
try {
    $r3 = Invoke-RestMethod -Uri "https://api.groq.com/openai/v1/chat/completions" -Method POST -Headers $groqHeaders -Body $groqBody -TimeoutSec 15
    Write-Host "SUCCESS: $($r3.choices[0].message.content)"
} catch {
    Write-Host "FAILED: $($_.Exception.Message)"
    if ($_.Exception.Response) {
        $reader = New-Object System.IO.StreamReader($_.Exception.Response.GetResponseStream())
        Write-Host "BODY: $($reader.ReadToEnd())"
    }
}
