$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Drawing

$iconDir = Join-Path (Split-Path $PSScriptRoot -Parent) "icons"
New-Item -ItemType Directory -Force -Path $iconDir | Out-Null

foreach ($size in 16, 48, 128) {
  $bitmap = New-Object System.Drawing.Bitmap $size, $size
  $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
  $graphics.Clear([System.Drawing.Color]::FromArgb(255, 26, 115, 232))

  $margin = [Math]::Max(2, [int]($size * 0.2))
  $white = [System.Drawing.Color]::White
  $pen = New-Object System.Drawing.Pen $white, ([Math]::Max(1, [int]($size / 12)))
  $graphics.DrawRectangle(
    $pen,
    $margin,
    $margin,
    $size - (2 * $margin),
    $size - (2 * $margin)
  )

  $path = Join-Path $iconDir ("icon{0}.png" -f $size)
  $bitmap.Save($path, [System.Drawing.Imaging.ImageFormat]::Png)
  $graphics.Dispose()
  $bitmap.Dispose()
  Write-Host "Created $path"
}
