// Tracker para Windows: abre la misma página del tracker y le da ventanas flotantes propias (sin barra, las que sean),
// icono junto al reloj, atajos globales y arranque con Windows. La página manda; aquí solo están las ventanas.
// Mensajes página → app: lista, mover, tam, fijar, cerrar, enfocar, color, tema, mostrar, inicio
// Mensajes app → página: hola, estado, cerrada, cmd
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Linq;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Threading;
using System.Threading.Tasks;
using System.Web.Script.Serialization;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;
using Microsoft.Win32;

[assembly: AssemblyMetadata("Repo", "github.com/DiegoBasan/TRACKING-DBOS")]

namespace Tracker
{
    static class Win
    {
        [DllImport("user32.dll")] public static extern bool ReleaseCapture();
        [DllImport("user32.dll")] public static extern IntPtr SendMessage(IntPtr h, int m, IntPtr w, IntPtr l);
        [DllImport("user32.dll")] public static extern bool RegisterHotKey(IntPtr h, int id, uint mod, uint vk);
        [DllImport("user32.dll")] public static extern bool UnregisterHotKey(IntPtr h, int id);
        [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h);
        [DllImport("user32.dll")] public static extern uint GetDpiForWindow(IntPtr h);
        [DllImport("user32.dll")] public static extern bool SetWindowPos(IntPtr h, IntPtr a, int x, int y, int w, int t, uint f);
        [DllImport("dwmapi.dll")] public static extern int DwmSetWindowAttribute(IntPtr h, int a, ref int v, int n);
        public static void Dwm(IntPtr h, int attr, int v) { try { DwmSetWindowAttribute(h, attr, ref v, 4); } catch { } }
        public static int ColorRef(Color c) => c.R | c.G << 8 | c.B << 16;
        public static float Escala(IntPtr h) { try { return GetDpiForWindow(h) / 96f; } catch { return 1f; } }
        public static bool Es11 => Environment.OSVersion.Version.Build >= 22000 || Build() >= 22000;
        static int Build() { int.TryParse(Registry.GetValue(@"HKEY_LOCAL_MACHINE\SOFTWARE\Microsoft\Windows NT\CurrentVersion", "CurrentBuildNumber", "0") as string, out var b); return b; }
    }

    public class Lugar { public int x, y, w, h; public bool fija = true, abierta; }

    // Lo que se recuerda: dónde estaba cada ventana y cuáles estaban abiertas
    static class Memoria
    {
        public static string Carpeta = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Tracker");
        public static Dictionary<string, Lugar> L = new Dictionary<string, Lugar>();
        static string Ruta => Path.Combine(Carpeta, "ventanas.json");
        public static void Lee() { try { L = new JavaScriptSerializer().Deserialize<Dictionary<string, Lugar>>(File.ReadAllText(Ruta)) ?? L; } catch { } }
        public static void Guarda()
        {
            try { Directory.CreateDirectory(Carpeta); var t = Ruta + ".tmp"; File.WriteAllText(t, new JavaScriptSerializer().Serialize(L)); File.Copy(t, Ruta, true); File.Delete(t); } catch { }
        }
    }

    static class Programa
    {
        public const string Nube = "https://diegobasan.github.io/TRACKING-DBOS/";
        public static string Url = Nube, Extra = "";
        static Mutex unico;
        public static EventWaitHandle Aviso;

        [STAThread]
        static void Main(string[] args)
        {
            AppDomain.CurrentDomain.AssemblyResolve += (s, e) =>
            {
                var b = Recurso(new AssemblyName(e.Name).Name + ".dll"); return b == null ? null : Assembly.Load(b);
            };
            string sufijo = "";
            foreach (var a in args)
            {
                // Solo para pruebas: otra página (nada más en esta misma compu) y otra carpeta de datos
                if (a.StartsWith("--url=") && Uri.TryCreate(a.Substring(6), UriKind.Absolute, out var u) && u.IsLoopback) { Url = u.ToString(); sufijo = ".prueba"; }
                if (sufijo != "" && a.StartsWith("--puerto=") && int.TryParse(a.Substring(9), out var n)) Extra = " --remote-debugging-port=" + n;
                if (a.StartsWith("--datos=")) Memoria.Carpeta = a.Substring(8);
            }
            unico = new Mutex(true, "Tracker.DBOS" + sufijo, out var primero);
            Aviso = new EventWaitHandle(false, EventResetMode.AutoReset, "Tracker.DBOS.mostrar" + sufijo);
            if (!primero) { Aviso.Set(); return; }
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            Application.SetUnhandledExceptionMode(UnhandledExceptionMode.CatchException);
            Application.ThreadException += (s, e) => Anota(e.Exception);
            AppDomain.CurrentDomain.UnhandledException += (s, e) => Anota(e.ExceptionObject as Exception);
            Arranca(args.Contains("--bandeja"));
        }
        // Aparte, para que las DLL incluidas ya se puedan resolver
        static void Arranca(bool bandeja)
        {
            Memoria.Lee();
            var loader = Path.Combine(Memoria.Carpeta, "nativo"); Directory.CreateDirectory(loader);
            var dll = Path.Combine(loader, "WebView2Loader.dll"); var bytes = Recurso("WebView2Loader.dll");
            try { if (!File.Exists(dll) || new FileInfo(dll).Length != bytes.Length) File.WriteAllBytes(dll, bytes); } catch (Exception e) { Anota(e); }
            CoreWebView2Environment.SetLoaderDllFolderPath(loader);
            var p = new Principal(bandeja);
            Application.Run(new ApplicationContext());
            GC.KeepAlive(p); GC.KeepAlive(unico);
        }
        public static byte[] Recurso(string n)
        {
            using (var s = Assembly.GetExecutingAssembly().GetManifestResourceStream(n))
            { if (s == null) return null; var b = new byte[s.Length]; int i = 0; while (i < b.Length) i += s.Read(b, i, b.Length - i); return b; }
        }
        public static void Anota(Exception e)
        {
            try { Directory.CreateDirectory(Memoria.Carpeta); File.AppendAllText(Path.Combine(Memoria.Carpeta, "errores.txt"), DateTime.Now.ToString("s") + " " + e + "\r\n"); } catch { }
        }
    }

    // La ventana del tracker. Al cerrarla se queda junto al reloj para que las flotantes y los atajos sigan vivos
    class Principal : Form
    {
        const string RUN = @"Software\Microsoft\Windows\CurrentVersion\Run";
        readonly WebView2 web = new WebView2 { Dock = DockStyle.Fill };
        readonly NotifyIcon icono = new NotifyIcon();
        readonly Dictionary<string, Flotante> flot = new Dictionary<string, Flotante>();
        readonly JavaScriptSerializer js = new JavaScriptSerializer();
        CoreWebView2Environment env;
        bool salir, ocultas;
        ToolStripMenuItem mOcultar, mInicio;

        public Principal(bool bandeja)
        {
            Text = "Tracker"; MinimumSize = new Size(420, 520); StartPosition = FormStartPosition.Manual; AutoScaleMode = AutoScaleMode.None;
            using (var s = new MemoryStream(Programa.Recurso("tracker.ico"))) Icon = new Icon(s);
            var _ = Handle; float k = Win.Escala(Handle); var wa = Screen.PrimaryScreen.WorkingArea;
            if (Memoria.L.TryGetValue("principal", out var l) && Visible(l)) { Bounds = new Rectangle(l.x, l.y, l.w, l.h); if (l.fija) WindowState = FormWindowState.Maximized; }
            else { int w = Math.Min((int)(1280 * k), wa.Width - 40), h = Math.Min((int)(820 * k), wa.Height - 40); Bounds = new Rectangle(wa.X + (wa.Width - w) / 2, wa.Y + (wa.Height - h) / 2, w, h); }
            Controls.Add(web); web.DefaultBackgroundColor = Color.FromArgb(243, 244, 246);
            Bandeja(); Atajos();
            var t = new Thread(() => { while (true) { Programa.Aviso.WaitOne(); try { BeginInvoke((Action)Mostrar); } catch { return; } } }) { IsBackground = true }; t.Start();
            if (!bandeja) Mostrar();
            Inicia();
        }
        public static bool Visible(Lugar l) => l.w > 40 && l.h > 30 && Screen.AllScreens.Any(s => { var r = Rectangle.Intersect(s.WorkingArea, new Rectangle(l.x, l.y, l.w, l.h)); return r.Width > 40 && r.Height > 24; });

        async void Inicia()
        {
            try
            {
                // Escondida junto al reloj debe seguir recibiendo cambios a tiempo
                var op = new CoreWebView2EnvironmentOptions("--disable-background-timer-throttling --disable-renderer-backgrounding --disable-backgrounding-occluded-windows --autoplay-policy=no-user-gesture-required" + Programa.Extra) { Language = "es-MX" };
                env = await CoreWebView2Environment.CreateAsync(null, Path.Combine(Memoria.Carpeta, "web"), op);
                await web.EnsureCoreWebView2Async(env);
                Ajusta(web.CoreWebView2);
                web.CoreWebView2.NewWindowRequested += Abre;
                web.CoreWebView2.WebMessageReceived += Mensaje;
                web.CoreWebView2.NavigationStarting += (s, e) =>
                {
                    if (!EsNuestra(e.Uri)) { e.Cancel = true; Fuera(e.Uri); return; }
                    foreach (var f in flot.Values.ToList()) { f.PorRecarga = true; f.Close(); }
                };
                web.CoreWebView2.ProcessFailed += (s, e) => { if (e.ProcessFailedKind == CoreWebView2ProcessFailedKind.RenderProcessExited) BeginInvoke((Action)(() => web.Reload())); };
                web.CoreWebView2.Navigate(Programa.Url);
            }
            catch (WebView2RuntimeNotFoundException)
            {
                if (MessageBox.Show("Falta el componente WebView2 de Microsoft, que normalmente ya viene con Windows.\n\n¿Abrir la página de Microsoft para instalarlo?", "Tracker", MessageBoxButtons.YesNo) == DialogResult.Yes) Fuera("https://developer.microsoft.com/microsoft-edge/webview2/");
                Salir();
            }
            catch (Exception e) { Programa.Anota(e); MessageBox.Show("No se pudo abrir el tracker: " + e.Message, "Tracker"); }
        }
        public static bool EsNuestra(string u) => Uri.TryCreate(u, UriKind.Absolute, out var a) && a.GetLeftPart(UriPartial.Authority) == new Uri(Programa.Url).GetLeftPart(UriPartial.Authority);
        public static void Fuera(string u)
        {
            if (Uri.TryCreate(u, UriKind.Absolute, out var a) && (a.Scheme == "https" || a.Scheme == "http")) try { Process.Start(new ProcessStartInfo(a.AbsoluteUri) { UseShellExecute = true }); } catch (Exception e) { Programa.Anota(e); }
        }
        public static void Ajusta(CoreWebView2 c)
        {
            c.Settings.IsStatusBarEnabled = false; c.Settings.IsSwipeNavigationEnabled = false; c.Settings.AreDevToolsEnabled = false;
            c.PermissionRequested += (s, e) =>
            {
                if (EsNuestra(e.Uri) && (e.PermissionKind == CoreWebView2PermissionKind.Microphone || e.PermissionKind == CoreWebView2PermissionKind.Notifications || e.PermissionKind == CoreWebView2PermissionKind.ClipboardRead)) e.State = CoreWebView2PermissionState.Allow;
            };
        }

        /* ---------- Ventanas flotantes ---------- */
        async void Abre(object s, CoreWebView2NewWindowRequestedEventArgs e)
        {
            if (!e.Uri.StartsWith("about:blank"))
            {
                // El inicio de sesión de Google necesita su ventana; todo lo demás se abre en el navegador de siempre
                if (e.Uri.Contains("/__/auth/")) return;
                e.Handled = true; Fuera(e.Uri); return;
            }
            var espera = e.GetDeferral(); e.Handled = true;
            try
            {
                var k = string.IsNullOrEmpty(e.Name) ? "suelta" : e.Name; var wf = e.WindowFeatures;
                var f = new Flotante(this, k, wf.HasSize ? (int)wf.Width : 260, wf.HasSize ? (int)wf.Height : 220, flot.Values.Select(x => x.Bounds).ToList());
                if (flot.TryGetValue(k, out var vieja)) { vieja.PorRecarga = true; vieja.Close(); }
                flot[k] = f;
                await f.Web.EnsureCoreWebView2Async(env);
                Ajusta(f.Web.CoreWebView2);
                f.Web.CoreWebView2.NewWindowRequested += (o, x) => { x.Handled = true; Fuera(x.Uri); };
                f.Web.CoreWebView2.WindowCloseRequested += (o, x) => f.Close();
                e.NewWindow = f.Web.CoreWebView2;
                if (ocultas) Ocultar(false);
                f.Aparece();
                Manda(new { t = "estado", k, fija = f.TopMost });
            }
            catch (Exception x) { Programa.Anota(x); }
            finally { espera.Complete(); }
        }
        public void Cerro(Flotante f)
        {
            if (flot.TryGetValue(f.Clave, out var x) && x == f) flot.Remove(f.Clave);
            if (!f.PorRecarga && !salir) Manda(new { t = "cerrada", k = f.Clave });
        }
        void Manda(object o) { try { web.CoreWebView2?.PostWebMessageAsJson(js.Serialize(o)); } catch (Exception e) { Programa.Anota(e); } }

        void Mensaje(object s, CoreWebView2WebMessageReceivedEventArgs e)
        {
            if (!EsNuestra(e.Source)) return;
            var m = js.Deserialize<Dictionary<string, object>>(e.WebMessageAsJson); if (m == null) return;
            string T(string c) => m.TryGetValue(c, out var v) ? Convert.ToString(v) : ""; bool B(string c) => m.TryGetValue(c, out var v) && v is bool b && b;
            flot.TryGetValue(T("k"), out var f);
            // Mover y estirar abren su propio ciclo de mensajes: siempre fuera del aviso de WebView2
            switch (T("t"))
            {
                case "lista": Manda(new { t = "hola", version = Application.ProductVersion, inicio = Inicio, abiertas = Memoria.L.Where(x => x.Value.abierta).Select(x => x.Key).ToArray() }); break;
                case "mover": if (f != null) BeginInvoke((Action)(() => f.Arrastra(2))); break;
                case "tam": if (f != null) { var d = T("d"); BeginInvoke((Action)(() => f.Arrastra(d == "w" ? 10 : d == "e" ? 11 : d == "n" ? 12 : d == "nw" ? 13 : d == "ne" ? 14 : d == "s" ? 15 : d == "sw" ? 16 : 17))); } break;
                case "fijar": if (f != null) { f.TopMost = B("on"); f.Guarda(); } break;
                case "cerrar": if (f != null) BeginInvoke((Action)f.Close); break;
                case "enfocar": if (f != null) BeginInvoke((Action)f.Enfoca); break;
                case "color": if (f != null) f.Pinta(T("c")); break;
                case "tema": Tema(T("fondo"), T("texto"), B("oscuro")); break;
                case "mostrar": BeginInvoke((Action)Mostrar); break;
                case "inicio": Inicio = B("on"); break;
            }
        }
        void Tema(string fondo, string texto, bool oscuro)
        {
            Win.Dwm(Handle, 20, oscuro ? 1 : 0);
            if (Color_(fondo, out var a)) { Win.Dwm(Handle, 35, Win.ColorRef(a)); BackColor = a; web.DefaultBackgroundColor = a; }
            if (Color_(texto, out var b)) Win.Dwm(Handle, 36, Win.ColorRef(b));
        }
        public static bool Color_(string t, out Color c)
        { c = Color.White; try { if (!t.StartsWith("#")) return false; c = ColorTranslator.FromHtml(t); return true; } catch { return false; } }

        /* ---------- Mostrar, esconder y salir ---------- */
        public void Mostrar()
        {
            if (!base.Visible) Show(); if (WindowState == FormWindowState.Minimized) WindowState = FormWindowState.Normal;
            Activate(); Win.SetForegroundWindow(Handle); web.Focus();
        }
        void Ocultar(bool o) { ocultas = o; mOcultar.Text = o ? "Mostrar flotantes" : "Ocultar flotantes"; foreach (var f in flot.Values) if (o) f.Hide(); else f.Aparece(); }
        void Recuerda()
        {
            var r = WindowState == FormWindowState.Normal ? Bounds : RestoreBounds; if (r.Width < 100) return;
            Memoria.L["principal"] = new Lugar { x = r.X, y = r.Y, w = r.Width, h = r.Height, fija = WindowState == FormWindowState.Maximized }; Memoria.Guarda();
        }
        protected override void OnFormClosing(FormClosingEventArgs e)
        {
            Recuerda();
            if (e.CloseReason == CloseReason.WindowsShutDown) Flotante.Saliendo = salir = true;
            if (!salir)
            {
                e.Cancel = true; Hide();
                if (!File.Exists(Path.Combine(Memoria.Carpeta, "avisado"))) { try { File.WriteAllText(Path.Combine(Memoria.Carpeta, "avisado"), ""); } catch { } icono.ShowBalloonTip(5000, "El tracker sigue aquí", "Tus post-its y atajos siguen activos. Para cerrarlo del todo: clic derecho en este icono, Salir.", ToolTipIcon.None); }
            }
            base.OnFormClosing(e);
        }
        protected override void OnFormClosed(FormClosedEventArgs e) { base.OnFormClosed(e); icono.Visible = false; if (e.CloseReason == CloseReason.WindowsShutDown) Application.Exit(); }
        void Salir()
        {
            salir = true; Flotante.Saliendo = true; Recuerda(); foreach (var f in flot.Values.ToList()) f.Guarda();
            for (int i = 1; i <= 4; i++) Win.UnregisterHotKey(Handle, i);
            icono.Visible = false; foreach (var f in flot.Values.ToList()) f.Close(); web.Dispose(); Application.Exit();
        }

        /* ---------- Icono junto al reloj ---------- */
        void Bandeja()
        {
            var m = new ContextMenuStrip(); ToolStripMenuItem I(string t, string a, Action f) { var i = new ToolStripMenuItem(t) { ShortcutKeyDisplayString = a }; i.Click += (s, e) => f(); m.Items.Add(i); return i; }
            I("Abrir tracker", "", Mostrar).Font = new Font(m.Font, FontStyle.Bold); m.Items.Add(new ToolStripSeparator());
            I("Nueva tarea", "Ctrl+Alt+T", () => Cmd("captura")); I("Nuevo post-it", "Ctrl+Alt+N", () => Cmd("post")); I("Mi día", "Ctrl+Alt+D", () => Cmd("dia"));
            mOcultar = I("Ocultar flotantes", "Ctrl+Alt+H", () => Ocultar(!ocultas)); m.Items.Add(new ToolStripSeparator());
            mInicio = I("Abrir al encender la compu", "", () => Inicio = !Inicio); I("Recargar", "", () => web.Reload()); I("Salir", "", Salir);
            m.Opening += (s, e) => mInicio.Checked = Inicio;
            icono.Icon = new Icon(Icon, SystemInformation.SmallIconSize); icono.Text = "Tracker"; icono.ContextMenuStrip = m; icono.Visible = true;
            icono.MouseClick += (s, e) => { if (e.Button == MouseButtons.Left) Mostrar(); };
        }
        void Cmd(string c) => Manda(new { t = "cmd", c });
        static bool Inicio
        {
            get { using (var r = Registry.CurrentUser.OpenSubKey(RUN)) return r?.GetValue("Tracker") != null; }
            set { try { using (var r = Registry.CurrentUser.CreateSubKey(RUN)) if (value) r.SetValue("Tracker", "\"" + Application.ExecutablePath + "\" --bandeja"); else r.DeleteValue("Tracker", false); } catch (Exception e) { Programa.Anota(e); } }
        }

        /* ---------- Atajos globales ---------- */
        void Atajos() { const uint CTRL_ALT = 0x4003; Win.RegisterHotKey(Handle, 1, CTRL_ALT, 'T'); Win.RegisterHotKey(Handle, 2, CTRL_ALT, 'N'); Win.RegisterHotKey(Handle, 3, CTRL_ALT, 'D'); Win.RegisterHotKey(Handle, 4, CTRL_ALT, 'H'); }
        protected override void WndProc(ref Message m)
        {
            if (m.Msg == 0x0312) switch ((int)m.WParam) { case 1: Cmd("captura"); break; case 2: Cmd("post"); break; case 3: Cmd("dia"); break; case 4: Ocultar(!ocultas); break; }
            base.WndProc(ref m);
        }
    }

    // Ventana sin barra ni marco: puro contenido. No sale en la barra de tareas ni en Alt+Tab
    class Flotante : Form
    {
        public readonly WebView2 Web = new WebView2 { Dock = DockStyle.Fill };
        public readonly string Clave; public bool PorRecarga;
        readonly Principal p; bool lista;
        public Flotante(Principal p, string clave, int w, int h, List<Rectangle> ocupado)
        {
            this.p = p; Clave = clave; Text = "Tracker"; Icon = p.Icon; FormBorderStyle = FormBorderStyle.None; ShowInTaskbar = false; StartPosition = FormStartPosition.Manual; AutoScaleMode = AutoScaleMode.None; KeyPreview = true;
            float k = Win.Escala(p.Handle); MinimumSize = new Size((int)(120 * k), (int)(60 * k)); bool fija = true;
            int W = (int)(w * k), H = (int)(h * k); var wa = Screen.FromPoint(Cursor.Position).WorkingArea;
            if (Memoria.L.TryGetValue(clave, out var l) && Principal.Visible(l)) { Bounds = new Rectangle(l.x, l.y, l.w, l.h); fija = l.fija; }
            else if (clave == "captura") Bounds = new Rectangle(wa.X + (wa.Width - W) / 2, wa.Y + wa.Height / 5, W, H);
            else if (clave == "foco") Bounds = new Rectangle(wa.Right - W - (int)(24 * k), wa.Bottom - H - (int)(24 * k), W, H);
            else
            {
                // Las nuevas buscan el primer hueco libre, en columnas desde la derecha
                int g = (int)(14 * k); Bounds = new Rectangle(wa.Right - W - g, wa.Y + g, W, H); bool libre = false;
                for (int x = wa.Right - W - g; x > wa.X && !libre; x -= (int)(20 * k))
                    for (int y = wa.Y + g; y + H <= wa.Bottom && !libre; y += (int)(20 * k))
                    { var r = new Rectangle(x, y, W, H); r.Inflate(g - 1, g - 1); if (ocupado.All(o => !o.IntersectsWith(r))) { Bounds = new Rectangle(x, y, W, H); libre = true; } }
            }
            TopMost = fija; Web.TabStop = false; Controls.Add(Web); ActiveControl = null; BackColor = Color.White;
        }
        protected override CreateParams CreateParams
        { get { var c = base.CreateParams; c.ExStyle |= 0x80; if (!Win.Es11) c.ClassStyle |= 0x20000; return c; } } // TOOLWINDOW; sombra clásica en Windows 10
        protected override bool ShowWithoutActivation => true;
        protected override void OnHandleCreated(EventArgs e) { base.OnHandleCreated(e); Win.Dwm(Handle, 33, 2); Win.Dwm(Handle, 34, unchecked((int)0xFFFFFFFE)); } // esquinas redondeadas, sin línea
        public void Aparece() { lista = true; if (!base.Visible) Show(); Guarda(); }
        public void Enfoca() { Aparece(); Activate(); Win.SetForegroundWindow(Handle); Web.Focus(); }
        public void Arrastra(int zona) { Win.ReleaseCapture(); Win.SendMessage(Handle, 0xA1, (IntPtr)zona, IntPtr.Zero); }
        public void Pinta(string c) { if (Principal.Color_(c, out var x)) { BackColor = x; if (Web.CoreWebView2 != null) Web.DefaultBackgroundColor = x; } }
        public void Guarda(bool abierta = true)
        {
            if (!lista) return; bool recuerda = Clave == "dia" || Clave.StartsWith("post_");
            Memoria.L[Clave] = new Lugar { x = Left, y = Top, w = Width, h = Height, fija = TopMost, abierta = abierta && recuerda }; Memoria.Guarda();
        }
        protected override void OnFormClosing(FormClosingEventArgs e)
        {
            // Alt+F4 o el botón la quitan del escritorio; recargar o salir la dejan apuntada para volver a abrirla
            if (!PorRecarga && e.CloseReason != CloseReason.ApplicationExitCall && e.CloseReason != CloseReason.WindowsShutDown && !p.IsDisposed && !Saliendo) Guarda(false);
            base.OnFormClosing(e);
        }
        public static bool Saliendo;
        protected override void OnFormClosed(FormClosedEventArgs e) { base.OnFormClosed(e); p.Cerro(this); }
        protected override void WndProc(ref Message m)
        {
            if (m.Msg == 0x02E0) { var r = (RECT)Marshal.PtrToStructure(m.LParam, typeof(RECT)); Win.SetWindowPos(Handle, IntPtr.Zero, r.L, r.T, r.R - r.L, r.B - r.T, 0x14); } // cambió a un monitor con otra escala
            base.WndProc(ref m);
            if (m.Msg == 0x0232) Guarda(); // terminó de moverse o estirarse
        }
        struct RECT { public int L, T, R, B; }
    }
}
