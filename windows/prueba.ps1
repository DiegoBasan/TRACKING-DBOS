# Manos y ojos de la prueba: lista ventanas, arrastra con el mouse real, teclea y toma capturas
param([string]$que,[int]$a,[int]$b,[int]$c,[int]$d,[string]$txt)
Add-Type -AssemblyName System.Windows.Forms,System.Drawing
Add-Type @'
using System;using System.Text;using System.Collections.Generic;using System.Runtime.InteropServices;
public static class U{
 [DllImport("user32.dll")]public static extern bool SetProcessDPIAware();
 [DllImport("user32.dll")]public static extern bool SetCursorPos(int x,int y);
 [DllImport("user32.dll")]public static extern void mouse_event(uint f,int x,int y,uint d,IntPtr e);
 [DllImport("user32.dll")]public static extern void keybd_event(byte k,byte s,uint f,IntPtr e);
 delegate bool P(IntPtr h,IntPtr l);
 [DllImport("user32.dll")]static extern bool EnumWindows(P p,IntPtr l);
 [DllImport("user32.dll")]static extern uint GetWindowThreadProcessId(IntPtr h,out uint p);
 [DllImport("user32.dll")]static extern bool IsWindowVisible(IntPtr h);
 [DllImport("user32.dll")]static extern bool GetWindowRect(IntPtr h,out R r);
 [DllImport("user32.dll")]static extern int GetWindowLong(IntPtr h,int i);
 [DllImport("user32.dll",CharSet=CharSet.Unicode)]static extern int GetWindowText(IntPtr h,StringBuilder s,int n);
 [DllImport("user32.dll")]public static extern bool PostMessage(IntPtr h,int m,IntPtr w,IntPtr l);
 public struct R{public int L,T,Ri,B;}
 public static List<string> Lista(int pid){var o=new List<string>();EnumWindows((h,l)=>{uint p;GetWindowThreadProcessId(h,out p);if(p==pid&&IsWindowVisible(h)){R r;GetWindowRect(h,out r);var s=new StringBuilder(200);GetWindowText(h,s,200);int st=GetWindowLong(h,-16),ex=GetWindowLong(h,-20);if(r.Ri-r.L>20)o.Add("{\"h\":"+h+",\"t\":\""+s+"\",\"x\":"+r.L+",\"y\":"+r.T+",\"w\":"+(r.Ri-r.L)+",\"a\":"+(r.B-r.T)+",\"barra\":"+(((st&0xC00000)==0xC00000)?"true":"false")+",\"encima\":"+(((ex&8)!=0)?"true":"false")+"}");}return true;},IntPtr.Zero);return o;}
}
'@
[void][U]::SetProcessDPIAware()
switch($que){
 'lista'{ $p=Get-Process Tracker|Select-Object -First 1; '['+([string]::Join(',',[U]::Lista($p.Id)))+']' }
 'arrastra'{ [void][U]::SetCursorPos($a,$b);Start-Sleep -m 200;[U]::mouse_event(2,0,0,0,0);Start-Sleep -m 250;1..12|%{[void][U]::SetCursorPos($a+($c-$a)*$_/12,$b+($d-$b)*$_/12);Start-Sleep -m 30};Start-Sleep -m 150;[U]::mouse_event(4,0,0,0,0);Start-Sleep -m 300 }
 'clic'{ [void][U]::SetCursorPos($a,$b);Start-Sleep -m 150;[U]::mouse_event(2,0,0,0,0);[U]::mouse_event(4,0,0,0,0);Start-Sleep -m 300 }
 'mueve'{ [void][U]::SetCursorPos($a-3,$b);Start-Sleep -m 80;[void][U]::SetCursorPos($a,$b);Start-Sleep -m 400 }
 'teclea'{ [System.Windows.Forms.SendKeys]::SendWait($txt);Start-Sleep -m 500 }
 'atajo'{ [U]::keybd_event(17,0,0,0);[U]::keybd_event(18,0,0,0);[U]::keybd_event($a,0,0,0);Start-Sleep -m 60;[U]::keybd_event($a,0,2,0);[U]::keybd_event(18,0,2,0);[U]::keybd_event(17,0,2,0);Start-Sleep -m 900 }
 'cierra'{ [void][U]::PostMessage([IntPtr]$a,0x10,0,0);Start-Sleep -m 600 }
 'foto'{ $r=[System.Windows.Forms.Screen]::PrimaryScreen.Bounds;$i=New-Object Drawing.Bitmap $r.Width,$r.Height;$g=[Drawing.Graphics]::FromImage($i);$g.CopyFromScreen(0,0,0,0,$i.Size);$i.Save($txt) }
}
