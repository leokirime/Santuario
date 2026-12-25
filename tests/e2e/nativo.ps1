# Acoes reais do Windows sobre a janela do Santuario em teste. Le um pedido JSON por linha e responde
# um JSON por linha. Entrada de mouse e teclado SO e enviada se a janela em primeiro plano (ou sob o
# ponto) for a do processo testado: nunca atinge outro programa. Sem acentos: o PowerShell 5.1 le
# este arquivo na pagina de codigo local.
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing, System.Windows.Forms
Add-Type -ReferencedAssemblies System.Drawing -TypeDefinition @'
using System;
using System.Drawing;
using System.Runtime.InteropServices;
public static class W {
  [StructLayout(LayoutKind.Sequential)] public struct RECT { public int L, T, R, B; }
  [StructLayout(LayoutKind.Sequential)] public struct POINT { public int X, Y; }
  [DllImport("user32.dll")] public static extern bool SetProcessDpiAwarenessContext(IntPtr v);
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out RECT r);
  [DllImport("user32.dll")] public static extern bool GetClientRect(IntPtr h, out RECT r);
  [DllImport("user32.dll")] public static extern bool ClientToScreen(IntPtr h, ref POINT p);
  [DllImport("user32.dll")] public static extern bool IsIconic(IntPtr h);
  [DllImport("user32.dll")] public static extern bool IsZoomed(IntPtr h);
  [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr h);
  [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h);
  [DllImport("user32.dll")] public static extern bool ShowWindowAsync(IntPtr h, int cmd);
  [DllImport("user32.dll")] public static extern bool SetWindowPos(IntPtr h, IntPtr after, int x, int y, int cx, int cy, uint f);
  [DllImport("user32.dll")] public static extern IntPtr WindowFromPoint(POINT p);
  [DllImport("user32.dll")] public static extern IntPtr GetAncestor(IntPtr h, uint f);
  [DllImport("user32.dll")] public static extern bool SetCursorPos(int x, int y);
  [DllImport("user32.dll")] public static extern bool GetCursorPos(out POINT p);
  [DllImport("user32.dll")] public static extern void mouse_event(uint f, int x, int y, uint d, IntPtr e);
  [DllImport("user32.dll")] public static extern void keybd_event(byte vk, byte scan, uint f, IntPtr e);
  [DllImport("user32.dll")] public static extern int GetSystemMetrics(int i);
  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h, out uint id);
  [StructLayout(LayoutKind.Sequential)] public struct ULTIMA { public uint tamanho; public uint instante; }
  [DllImport("user32.dll")] public static extern bool GetLastInputInfo(ref ULTIMA u);
  public static int SegundosSemEntrada() {
    var u = new ULTIMA(); u.tamanho = 8; GetLastInputInfo(ref u);
    return (Environment.TickCount - (int)u.instante) / 1000;
  }
  [DllImport("user32.dll")] public static extern bool PrintWindow(IntPtr h, IntPtr hdc, uint f);
  [DllImport("dwmapi.dll")] public static extern int DwmGetWindowAttribute(IntPtr h, int a, out RECT r, int s);
  [DllImport("dwmapi.dll", EntryPoint="DwmGetWindowAttribute")] public static extern int DwmGetInt(IntPtr h, int a, out int v, int s);

  public static void Capturar(IntPtr h, string arquivo) {
    RECT r; GetWindowRect(h, out r);
    using (var img = new Bitmap(r.R - r.L, r.B - r.T)) {
      using (var g = Graphics.FromImage(img)) {
        var hdc = g.GetHdc();
        PrintWindow(h, hdc, 2);
        g.ReleaseHdc(hdc);
      }
      img.Save(arquivo, System.Drawing.Imaging.ImageFormat.Png);
    }
  }
}
'@
[W]::SetProcessDpiAwarenessContext([IntPtr](-4)) | Out-Null

function Get-Janela($alvo) {
  # A janela so tem identificador depois de exibida (ready-to-show).
  for ($i = 0; $i -lt 50; $i++) {
    $p = Get-Process -Id $alvo -ErrorAction SilentlyContinue
    if (-not $p) { break }
    if ($p.MainWindowHandle -ne [IntPtr]::Zero) { return $p.MainWindowHandle }
    Start-Sleep -Milliseconds 100
  }
  [IntPtr]::Zero
}
function Get-Retangulo($r) { @{ x = $r.L; y = $r.T; largura = $r.R - $r.L; altura = $r.B - $r.T } }
function Get-Estado($h) {
  $j = New-Object W+RECT; [W]::GetWindowRect($h, [ref]$j) | Out-Null
  $c = New-Object W+RECT; [W]::GetClientRect($h, [ref]$c) | Out-Null
  $o = New-Object W+POINT; [W]::ClientToScreen($h, [ref]$o) | Out-Null
  $q = New-Object W+RECT; [W]::DwmGetWindowAttribute($h, 9, [ref]$q, 16) | Out-Null
  $oculta = 0; [W]::DwmGetInt($h, 14, [ref]$oculta, 4) | Out-Null
  $area = [System.Windows.Forms.Screen]::FromHandle($h).WorkingArea
  @{
    hwnd = [int64]$h
    minimizada = [W]::IsIconic($h); maximizada = [W]::IsZoomed($h); visivel = [W]::IsWindowVisible($h)
    ocultaPeloSistema = $oculta -ne 0; emPrimeiroPlano = [W]::GetForegroundWindow() -eq $h
    janela = Get-Retangulo $j; quadro = Get-Retangulo $q
    cliente = @{ x = $o.X; y = $o.Y; largura = $c.R; altura = $c.B }
    areaDeTrabalho = @{ x = $area.X; y = $area.Y; largura = $area.Width; altura = $area.Height }
  }
}
function Assert-EmFoco($h) {
  if ([W]::GetForegroundWindow() -ne $h) { throw 'a janela testada nao esta em primeiro plano: entrada nao enviada' }
}
function Assert-SobOPonto($h, $x, $y) {
  Assert-EmFoco $h
  $p = New-Object W+POINT; $p.X = $x; $p.Y = $y
  $sob = [W]::GetAncestor([W]::WindowFromPoint($p), 2)
  if ($sob -ne $h) {
    $id = [uint32]0; [W]::GetWindowThreadProcessId($sob, [ref]$id) | Out-Null
    throw "outra janela cobre o ponto ($x, $y), do programa '$((Get-Process -Id $id -ErrorAction SilentlyContinue).ProcessName)': entrada nao enviada"
  }
}
function Move-Mouse($x, $y) {
  $cx = [W]::GetSystemMetrics(0); $cy = [W]::GetSystemMetrics(1)
  [W]::mouse_event(0x8001, [int][Math]::Ceiling($x * 65535 / ($cx - 1)), [int][Math]::Ceiling($y * 65535 / ($cy - 1)), 0, [IntPtr]::Zero)
}

while ($null -ne ($linha = [Console]::In.ReadLine())) {
  try {
    $p = $linha | ConvertFrom-Json
    $h = if ($p.pid) { Get-Janela $p.pid } else { [IntPtr]::Zero }
    if ($p.pid -and $h -eq [IntPtr]::Zero) { throw 'janela nao encontrada' }
    $r = @{ ok = $true }
    switch ($p.c) {
      'estado' { $r.estado = Get-Estado $h }
      'ocioso' { $r.segundos = [W]::SegundosSemEntrada() }
      'mostrar' { [W]::ShowWindowAsync($h, $p.cmd) | Out-Null }
      'focar' {
        # O Windows so entrega o foco a quem acabou de receber entrada: um ALT neutro libera o pedido.
        [W]::keybd_event(0x12, 0, 0, [IntPtr]::Zero); [W]::SetForegroundWindow($h) | Out-Null; [W]::keybd_event(0x12, 0, 2, [IntPtr]::Zero)
        $r.emFoco = [W]::GetForegroundWindow() -eq $h
      }
      'tecla' {
        Assert-EmFoco $h
        foreach ($vk in $p.teclas) { [W]::keybd_event($vk, 0, 0, [IntPtr]::Zero) }
        # Tecla segurada: repeticoes do "tecla para baixo" antes de soltar.
        for ($i = 0; $i -lt $p.repeticoes; $i++) { Start-Sleep -Milliseconds 120; [W]::keybd_event($p.teclas[-1], 0, 0, [IntPtr]::Zero) }
        Start-Sleep -Milliseconds 40
        $ordem = @($p.teclas); [Array]::Reverse($ordem)
        foreach ($vk in $ordem) { [W]::keybd_event($vk, 0, 2, [IntPtr]::Zero) }
      }
      'mover' { Assert-EmFoco $h; Move-Mouse $p.x $p.y }
      'clicar' {
        Assert-SobOPonto $h $p.x $p.y
        Move-Mouse $p.x $p.y; Start-Sleep -Milliseconds $p.espera
        Assert-SobOPonto $h $p.x $p.y
        [W]::mouse_event(2, 0, 0, 0, [IntPtr]::Zero); [W]::mouse_event(4, 0, 0, 0, [IntPtr]::Zero)
      }
      'arrastar' {
        Assert-SobOPonto $h $p.x $p.y
        Move-Mouse $p.x $p.y; Start-Sleep -Milliseconds 150
        [W]::mouse_event(2, 0, 0, 0, [IntPtr]::Zero)
        try {
          Start-Sleep -Milliseconds 100
          for ($i = 1; $i -le 12; $i++) { Move-Mouse ($p.x + ($p.ateX - $p.x) * $i / 12) ($p.y + ($p.ateY - $p.y) * $i / 12); Start-Sleep -Milliseconds 25 }
          Start-Sleep -Milliseconds 100
        } finally { [W]::mouse_event(4, 0, 0, 0, [IntPtr]::Zero) }
      }
      'cursor' { $c = New-Object W+POINT; [W]::GetCursorPos([ref]$c) | Out-Null; $r.x = $c.X; $r.y = $c.Y }
      'devolverCursor' { [W]::SetCursorPos($p.x, $p.y) | Out-Null }
      'posicionar' { [W]::SetWindowPos($h, [IntPtr]::Zero, $p.x, $p.y, $p.largura, $p.altura, 0x0004) | Out-Null }
      'capturar' { [W]::Capturar($h, $p.arquivo) }
      default { throw "pedido desconhecido: $($p.c)" }
    }
  } catch { $r = @{ ok = $false; erro = "$($_.Exception.Message)" } }
  [Console]::Out.WriteLine(($r | ConvertTo-Json -Compress -Depth 4))
}
