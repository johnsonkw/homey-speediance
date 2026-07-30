# Generates the Speediance app/driver PNG assets from the dumbbell glyph geometry.
# Windows PowerShell (uses System.Drawing). Run from anywhere:
#   powershell -File scripts/generate-assets.ps1
#
# Renders at SUPERSAMPLE x the target size, then downscales with high-quality
# bicubic resampling for crisp, smooth edges. Edit the gradient colors or RECTS
# here (and icon.svg) to change the mark, then re-run.

Add-Type -AssemblyName System.Drawing
$root = Split-Path $PSScriptRoot -Parent
$SUPERSAMPLE = 3

# Dumbbell glyph geometry in a 512x512 box: {x, y, w, h, radius}
$RECTS = @(
  @(180,241,152,30,15),   # bar
  @(146,176,36,160,16),   # inner plate L
  @(330,176,36,160,16),   # inner plate R
  @(104,200,34,112,16),   # outer plate L
  @(374,200,34,112,16),   # outer plate R
  @(80,222,20,68,10),     # end cap L
  @(412,222,20,68,10)     # end cap R
)

$GRADIENT_FROM = '#00D9BC'
$GRADIENT_TO   = '#00897B'

function Add-RoundedRect($path, $x, $y, $w, $h, $r) {
  $d = $r * 2
  $path.AddArc($x, $y, $d, $d, 180, 90)
  $path.AddArc($x + $w - $d, $y, $d, $d, 270, 90)
  $path.AddArc($x + $w - $d, $y + $h - $d, $d, $d, 0, 90)
  $path.AddArc($x, $y + $h - $d, $d, $d, 90, 90)
  $path.CloseFigure()
}

# Draw the branded artwork onto a bitmap of the given size and return it.
function New-Canvas($w, $h, $showText) {
  $bmp = New-Object System.Drawing.Bitmap($w, $h)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = 'AntiAlias'
  $g.InterpolationMode = 'HighQualityBicubic'
  $g.PixelOffsetMode = 'HighQuality'
  $g.TextRenderingHint = 'AntiAlias'

  $rect = New-Object System.Drawing.Rectangle(0, 0, $w, $h)
  $c1 = [System.Drawing.ColorTranslator]::FromHtml($GRADIENT_FROM)
  $c2 = [System.Drawing.ColorTranslator]::FromHtml($GRADIENT_TO)
  $grad = New-Object System.Drawing.Drawing2D.LinearGradientBrush($rect, $c1, $c2, 45)
  $g.FillRectangle($grad, $rect)

  $landscape = $w -gt $h
  if ($landscape) {
    $glyphPx = [double]($h * 0.50)
    $cy = $h * 0.40
  } else {
    $glyphPx = [double]([Math]::Min($w, $h) * 0.60)
    $cy = $h * 0.50
  }
  $cx = $w / 2.0
  $scale = $glyphPx / 512.0

  $state = $g.Save()
  $g.TranslateTransform($cx - $glyphPx / 2.0, $cy - $glyphPx / 2.0)
  $g.ScaleTransform($scale, $scale)
  $glyphPath = New-Object System.Drawing.Drawing2D.GraphicsPath
  foreach ($r in $RECTS) { Add-RoundedRect $glyphPath $r[0] $r[1] $r[2] $r[3] $r[4] }
  $white = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::White)
  $g.FillPath($white, $glyphPath)
  $g.Restore($state)

  if ($showText) {
    $fontSize = [Math]::Max(10, [int]($h * 0.11))
    $font = New-Object System.Drawing.Font('Segoe UI Semibold', $fontSize, [System.Drawing.FontStyle]::Bold)
    $sf = New-Object System.Drawing.StringFormat
    $sf.Alignment = 'Center'; $sf.LineAlignment = 'Center'
    $textRect = New-Object System.Drawing.RectangleF(0, [single]($h * 0.72), $w, [single]($h * 0.22))
    $g.DrawString('SPEEDIANCE', $font, $white, $textRect, $sf)
    $font.Dispose()
  }

  $g.Dispose()
  return $bmp
}

function New-BrandImage($path, $w, $h, $showText) {
  $big = New-Canvas ($w * $SUPERSAMPLE) ($h * $SUPERSAMPLE) $showText

  $final = New-Object System.Drawing.Bitmap($w, $h)
  $g = [System.Drawing.Graphics]::FromImage($final)
  $g.InterpolationMode = 'HighQualityBicubic'
  $g.SmoothingMode = 'HighQuality'
  $g.PixelOffsetMode = 'HighQuality'
  $g.DrawImage($big, (New-Object System.Drawing.Rectangle(0, 0, $w, $h)))
  $g.Dispose()
  $big.Dispose()

  $final.Save($path, [System.Drawing.Imaging.ImageFormat]::Png)
  $final.Dispose()
  Write-Host ("wrote {0} ({1}x{2})" -f $path.Replace($root, ''), $w, $h)
}

# App images (landscape, with wordmark)
New-BrandImage "$root\assets\images\small.png"  250 175  $true
New-BrandImage "$root\assets\images\large.png"  500 350  $true
New-BrandImage "$root\assets\images\xlarge.png" 1000 700 $true
# Driver images (square, glyph only)
New-BrandImage "$root\drivers\account\assets\images\small.png"  75 75    $false
New-BrandImage "$root\drivers\account\assets\images\large.png"  500 500  $false
New-BrandImage "$root\drivers\account\assets\images\xlarge.png" 1000 1000 $false
