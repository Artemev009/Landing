foreach($scene in 'house-scene','digital-system-scene','city-image-study','observatory-scene'){
 Push-Location (Join-Path $PSScriptRoot $scene)
 try {
 npm.cmd ci
 if($LASTEXITCODE){throw $scene}
 npm.cmd run build
 if($LASTEXITCODE){throw $scene}
 } finally {Pop-Location}
}