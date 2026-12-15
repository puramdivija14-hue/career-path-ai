param(
  [int]$Port = 8080
)

$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
$DataDir = Join-Path $Root "data"
$ProfilesDir = Join-Path $DataDir "profiles"
$UsersFile = Join-Path $DataDir "users.json"
$SecretFile = Join-Path $DataDir "session-secret.key"

New-Item -ItemType Directory -Force -Path $DataDir | Out-Null
New-Item -ItemType Directory -Force -Path $ProfilesDir | Out-Null

function Get-RandomBytesBase64([int]$Len) {
  $bytes = New-Object byte[] $Len
  [System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
  return [Convert]::ToBase64String($bytes)
}

if (-not (Test-Path $SecretFile)) {
  Set-Content -Path $SecretFile -Value (Get-RandomBytesBase64 32) -Encoding UTF8
}
$SessionSecret = (Get-Content -Raw $SecretFile).Trim()

function Hash-Password([string]$Password, [string]$SaltBase64) {
  $saltBytes = [Convert]::FromBase64String($SaltBase64)
  $kdf = New-Object System.Security.Cryptography.Rfc2898DeriveBytes($Password, $saltBytes, 100000, [System.Security.Cryptography.HashAlgorithmName]::SHA256)
  return [Convert]::ToBase64String($kdf.GetBytes(32))
}

function Compare-FixedStrings([string]$A, [string]$B) {
  if ($null -eq $A -or $null -eq $B -or $A.Length -ne $B.Length) { return $false }
  $diff = 0
  for ($i = 0; $i -lt $A.Length; $i++) {
    $diff = $diff -bor ([int][char]$A[$i] -bxor [int][char]$B[$i])
  }
  return ($diff -eq 0)
}

function Sign-Token([string]$PayloadBase64) {
  $keyBytes = [System.Text.Encoding]::UTF8.GetBytes($SessionSecret)
  $hmac = New-Object System.Security.Cryptography.HMACSHA256 -ArgumentList (,$keyBytes)
  $sigBytes = $hmac.ComputeHash([System.Text.Encoding]::UTF8.GetBytes($PayloadBase64))
  return [Convert]::ToBase64String($sigBytes).Replace('+', '-').Replace('/', '_').TrimEnd('=')
}

function New-SessionToken([string]$UserId, [string]$Email, [string]$Name) {
  $exp = [DateTimeOffset]::UtcNow.AddDays(7).ToUnixTimeSeconds()
  $payloadObj = @{ uid = $UserId; email = $Email; name = $Name; exp = $exp }
  $payloadJson = $payloadObj | ConvertTo-Json -Compress
  $payloadB64 = [Convert]::ToBase64String([System.Text.Encoding]::UTF8.GetBytes($payloadJson)).Replace('+', '-').Replace('/', '_').TrimEnd('=')
  $sig = Sign-Token $payloadB64
  return "$payloadB64.$sig"
}

function Verify-SessionToken([string]$Token) {
  if ([string]::IsNullOrWhiteSpace($Token) -or -not $Token.Contains('.')) { return $null }
  $parts = $Token.Split('.', 2)
  $payloadB64 = $parts[0]
  $sig = $parts[1]
  $expectedSig = Sign-Token $payloadB64
  if (-not (Compare-FixedStrings $sig $expectedSig)) { return $null }
  try {
    $padded = $payloadB64.Replace('-', '+').Replace('_', '/')
    switch ($padded.Length % 4) { 2 { $padded += '==' } 3 { $padded += '=' } }
    $json = [System.Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($padded))
    $obj = $json | ConvertFrom-Json
    $now = [DateTimeOffset]::UtcNow.ToUnixTimeSeconds()
    if ([long]$obj.exp -lt $now) { return $null }
    return $obj
  } catch {
    return $null
  }
}

function Load-Users {
  if (-not (Test-Path $UsersFile)) { return @() }
  $raw = Get-Content -Raw $UsersFile
  if ([string]::IsNullOrWhiteSpace($raw)) { return @() }
  $parsed = $raw | ConvertFrom-Json
  if ($parsed -is [System.Array]) { return @($parsed) }
  if ($null -ne $parsed) { return @($parsed) }
  return @()
}

function Save-Users($Users) {
  $json = ConvertTo-Json -InputObject @($Users) -Depth 10
  Set-Content -Path $UsersFile -Value $json -Encoding UTF8
}

# Seed default demo student account if no users exist yet
$existingUsers = Load-Users
if ($existingUsers.Count -eq 0) {
  $demoSalt = Get-RandomBytesBase64 16
  $demoHash = Hash-Password "Demo@1234" $demoSalt
  $demoUser = [PSCustomObject]@{
    id           = "usr_demo_aarav"
    name         = "Aarav Sharma"
    email        = "aarav@careerpath.edu"
    salt         = $demoSalt
    passwordHash = $demoHash
    createdAt    = [DateTimeOffset]::UtcNow.ToString("o")
  }
  Save-Users @($demoUser)
}

function Read-JsonBody($Request) {
  $reader = New-Object System.IO.StreamReader($Request.InputStream, [System.Text.Encoding]::UTF8)
  $body = $reader.ReadToEnd()
  if ([string]::IsNullOrWhiteSpace($body)) { return $null }
  return $body | ConvertFrom-Json
}

function Send-Json($Response, [int]$StatusCode, $Payload) {
  $Response.StatusCode = $StatusCode
  $Response.ContentType = "application/json; charset=utf-8"
  $json = $Payload | ConvertTo-Json -Depth 20
  $bytes = [System.Text.Encoding]::UTF8.GetBytes($json)
  $Response.ContentLength64 = $bytes.Length
  $Response.OutputStream.Write($bytes, 0, $bytes.Length)
  $Response.Close()
}

function Get-AuthUser($Request) {
  $cookie = $Request.Cookies["cp_session"]
  if ($null -eq $cookie) { return $null }
  return Verify-SessionToken $cookie.Value
}

$Listener = New-Object System.Net.HttpListener
$Listener.Prefixes.Add("http://localhost:$Port/")
$Listener.Start()

Write-Host "CareerPath AI running at http://localhost:$Port/ (Press Ctrl+C to stop)"

$MimeTypes = @{
  ".html" = "text/html; charset=utf-8"
  ".css"  = "text/css; charset=utf-8"
  ".js"   = "application/javascript; charset=utf-8"
  ".json" = "application/json; charset=utf-8"
  ".md"   = "text/markdown; charset=utf-8"
}

try {
  while ($Listener.IsListening) {
    $Context = $Listener.GetContext()
    $Req = $Context.Request
    $Res = $Context.Response
    $Method = $Req.HttpMethod.ToUpperInvariant()
    $RelPath = $Req.Url.AbsolutePath.TrimStart('/')

    try {
      # API Routes
      if ($RelPath -eq "api/auth/register" -and $Method -eq "POST") {
        $body = Read-JsonBody $Req
        $name = ([string]$body.name).Trim()
        $email = ([string]$body.email).Trim().ToLowerInvariant()
        $password = [string]$body.password

        if ([string]::IsNullOrWhiteSpace($name) -or $email -notmatch '^[^@\s]+@[^@\s]+\.[^@\s]+$' -or $password.Length -lt 6) {
          Send-Json $Res 400 @{ error = "Enter a valid name, email address, and password (minimum 6 characters)." }
          continue
        }

        $users = Load-Users
        if ($users | Where-Object { $_.email -eq $email }) {
          Send-Json $Res 409 @{ error = "An account with this email already exists." }
          continue
        }

        $uid = "usr_" + [Guid]::NewGuid().ToString("N").Substring(0, 12)
        $salt = Get-RandomBytesBase64 16
        $hash = Hash-Password $password $salt
        $newUser = [PSCustomObject]@{
          id           = $uid
          name         = $name
          email        = $email
          salt         = $salt
          passwordHash = $hash
          createdAt    = [DateTimeOffset]::UtcNow.ToString("o")
        }
        Save-Users (@($users) + @($newUser))

        $token = New-SessionToken $uid $email $name
        $Res.Headers.Add("Set-Cookie", "cp_session=$token; Path=/; HttpOnly; SameSite=Lax; Max-Age=604800")
        Send-Json $Res 201 @{ user = @{ id = $uid; name = $name; email = $email } }
        continue
      }

      if ($RelPath -eq "api/auth/login" -and $Method -eq "POST") {
        $body = Read-JsonBody $Req
        $email = ([string]$body.email).Trim().ToLowerInvariant()
        $password = [string]$body.password
        $users = Load-Users
        $user = $users | Where-Object { $_.email -eq $email } | Select-Object -First 1

        if ($null -eq $user) {
          Send-Json $Res 401 @{ error = "Invalid email or password." }
          continue
        }
        $candidateHash = Hash-Password $password $user.salt
        if (-not (Compare-FixedStrings $candidateHash $user.passwordHash)) {
          Send-Json $Res 401 @{ error = "Invalid email or password." }
          continue
        }

        $token = New-SessionToken $user.id $user.email $user.name
        $Res.Headers.Add("Set-Cookie", "cp_session=$token; Path=/; HttpOnly; SameSite=Lax; Max-Age=604800")
        Send-Json $Res 200 @{ user = @{ id = $user.id; name = $user.name; email = $user.email } }
        continue
      }

      if ($RelPath -eq "api/auth/logout" -and $Method -eq "POST") {
        $Res.Headers.Add("Set-Cookie", "cp_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0")
        Send-Json $Res 200 @{ ok = $true }
        continue
      }

      if ($RelPath -eq "api/auth/me" -and $Method -eq "GET") {
        $auth = Get-AuthUser $Req
        if ($null -eq $auth) {
          Send-Json $Res 401 @{ error = "Not authenticated" }
          continue
        }
        Send-Json $Res 200 @{ user = @{ id = $auth.uid; name = $auth.name; email = $auth.email } }
        continue
      }

      if ($RelPath -eq "api/profile") {
        $auth = Get-AuthUser $Req
        if ($null -eq $auth) {
          Send-Json $Res 401 @{ error = "Not authenticated" }
          continue
        }
        $safeUid = ($auth.uid -replace '[^a-zA-Z0-9_-]', '')
        $profilePath = Join-Path $ProfilesDir "$safeUid.json"

        if ($Method -eq "GET") {
          if (-not (Test-Path $profilePath)) {
            Send-Json $Res 200 @{ state = $null }
            continue
          }
          $rawProfile = Get-Content -Raw $profilePath
          $Res.StatusCode = 200
          $Res.ContentType = "application/json; charset=utf-8"
          $wrapped = "{`"state`":$rawProfile}"
          $bytes = [System.Text.Encoding]::UTF8.GetBytes($wrapped)
          $Res.ContentLength64 = $bytes.Length
          $Res.OutputStream.Write($bytes, 0, $bytes.Length)
          $Res.Close()
          continue
        }

        if ($Method -eq "PUT") {
          $reader = New-Object System.IO.StreamReader($Req.InputStream, [System.Text.Encoding]::UTF8)
          $rawBody = $reader.ReadToEnd()
          # Validate JSON before saving
          $null = $rawBody | ConvertFrom-Json
          Set-Content -Path $profilePath -Value $rawBody -Encoding UTF8
          Send-Json $Res 200 @{ ok = $true }
          continue
        }
      }

      # Static Files (block direct access to /data/)
      if ([string]::IsNullOrWhiteSpace($RelPath)) { $RelPath = "index.html" }
      if ($RelPath.StartsWith("data/") -or $RelPath.StartsWith("data\")) {
        $Res.StatusCode = 403
        $Res.Close()
        continue
      }

      $SafePath = [System.IO.Path]::GetFullPath((Join-Path $Root $RelPath))
      if (-not $SafePath.StartsWith($Root, [System.StringComparison]::OrdinalIgnoreCase) -or -not (Test-Path $SafePath -PathType Leaf)) {
        $Res.StatusCode = 404
        $Bytes = [System.Text.Encoding]::UTF8.GetBytes("Not Found")
        $Res.OutputStream.Write($Bytes, 0, $Bytes.Length)
        $Res.Close()
        continue
      }

      $Ext = [System.IO.Path]::GetExtension($SafePath).ToLowerInvariant()
      $Res.ContentType = if ($MimeTypes.ContainsKey($Ext)) { $MimeTypes[$Ext] } else { "application/octet-stream" }
      $FileBytes = [System.IO.File]::ReadAllBytes($SafePath)
      $Res.ContentLength64 = $FileBytes.Length
      $Res.OutputStream.Write($FileBytes, 0, $FileBytes.Length)
      $Res.Close()
    } catch {
      Send-Json $Res 500 @{ error = $_.Exception.Message }
    }
  }
} finally {
  $Listener.Stop()
}
