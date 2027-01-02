// The icon of the server next to the clock: shows whether it is running, and opens what manages it.
// Compiled by build.ps1 with the compiler that every Windows has (.NET Framework 4, C# 5).
using System;
using System.Collections;
using System.Collections.Generic;
using System.ComponentModel;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.Globalization;
using System.IO;
using System.Net;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Threading;
using System.Threading.Tasks;
using System.Web.Script.Serialization;
using System.Windows.Forms;

[assembly: AssemblyTitle("KriKas Player Central Server")]
[assembly: AssemblyProduct("KriKas Player Central Server")]

static class Program {
    [DllImport("user32.dll")]
    static extern bool SetProcessDPIAware();

    [STAThread]
    static void Main() {
        bool first;
        // One icon for each person signed in to this computer.
        using (new Mutex(true, @"Local\KriKasPlayerCentralServerTray", out first)) {
            if (!first) return;
            SetProcessDPIAware();
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            Application.Run(new Tray());
        }
    }
}

class Tray : ApplicationContext {
    const string Local = "http://127.0.0.1:11470";
    static readonly bool Pt = CultureInfo.CurrentUICulture.TwoLetterISOLanguageName == "pt";
    static readonly string App = AppDomain.CurrentDomain.BaseDirectory;

    readonly NotifyIcon icon = new NotifyIcon();
    readonly ContextMenuStrip menu = new ContextMenuStrip();
    readonly System.Windows.Forms.Timer timer = new System.Windows.Forms.Timer { Interval = 10000 };
    readonly Icon on, off;
    readonly ToolStripMenuItem state, watching, update, restart, power;
    readonly List<ToolStripItem> needServer = new List<ToolStripItem>();
    bool running;
    string busy;
    string announced;
    DateTime askedUpdate = DateTime.MinValue;

    static string T(string pt, string en) { return Pt ? pt : en; }

    public Tray() {
        on = Draw(true);
        off = Draw(false);

        state = new ToolStripMenuItem { Enabled = false };
        watching = new ToolStripMenuItem { Enabled = false };
        menu.Items.Add(state);
        menu.Items.Add(watching);
        menu.Items.Add(new ToolStripSeparator());
        var open = Add(T("Abrir o web player", "Open the web player"), delegate { Browse("/"); });
        open.Font = new Font(open.Font, FontStyle.Bold);
        Add(T("Copiar o endereço", "Copy the address"), delegate { CopyAddress(); });
        menu.Items.Add(new ToolStripSeparator());
        Add(T("Painel do servidor", "Server dashboard"), delegate { Browse("/web/#/settings/server-dashboard"); });
        Add(T("Filmes em cache", "Cached films"), delegate { Browse("/web/#/settings/server-cache"); });
        Add(T("Listas IPTV", "IPTV lists"), delegate { Browse("/web/#/settings/server-iptv"); });
        Add(T("Definições do servidor", "Server settings"), delegate { Browse("/web/#/settings/server-settings"); });
        update = Add("", delegate { Browse("/web/#/settings/server-settings"); });
        update.Visible = false;
        menu.Items.Add(new ToolStripSeparator());
        restart = new ToolStripMenuItem(T("Reiniciar o servidor", "Restart the server"), null, delegate { Manage("-Restart", T("a reiniciar…", "restarting…")); });
        power = new ToolStripMenuItem("", null, delegate {
            if (running) Manage("-Pause", T("a parar…", "stopping…"));
            else Manage("-Resume", T("a iniciar…", "starting…"));
        });
        menu.Items.Add(restart);
        menu.Items.Add(power);
        menu.Items.Add(new ToolStripSeparator());
        menu.Items.Add(new ToolStripMenuItem(T("Fechar este ícone (o servidor continua)", "Close this icon (the server goes on)"), null, delegate { ExitThread(); }));

        menu.Opening += delegate { Refresh(true); };
        icon.ContextMenuStrip = menu;
        // Windows only opens the menu with the right button. The method that places it well is not public.
        icon.MouseClick += delegate(object sender, MouseEventArgs e) {
            if (e.Button == MouseButtons.Left) typeof(NotifyIcon).GetMethod("ShowContextMenu", BindingFlags.Instance | BindingFlags.NonPublic).Invoke(icon, null);
        };
        icon.BalloonTipClicked += delegate { Browse("/web/#/settings/server-settings"); };
        Show();
        icon.Visible = true;
        timer.Tick += delegate { Refresh(false); };
        timer.Start();
        Refresh(false);
    }

    ToolStripMenuItem Add(string text, EventHandler click) {
        var item = new ToolStripMenuItem(text, null, click);
        menu.Items.Add(item);
        needServer.Add(item);
        return item;
    }

    void Show() {
        string now = busy ?? (running ? T("a funcionar", "running") : T("parado", "stopped"));
        state.Text = "KriKas Player · " + now;
        icon.Text = "KriKas Player Central Server\n" + now;
        icon.Icon = running ? on : off;
        foreach (var item in needServer) item.Enabled = running;
        watching.Visible = running;
        restart.Enabled = running && busy == null;
        power.Enabled = busy == null;
        power.Text = running ? T("Parar o servidor", "Stop the server") : T("Iniciar o servidor", "Start the server");
    }

    async void Refresh(bool isOpening) {
        running = await Get("/heartbeat") != null;
        Show();
        if (!running) return;
        if (isOpening) {
            var dashboard = await Get("/dashboard.json");
            object playing;
            var list = dashboard != null && dashboard.TryGetValue("playing", out playing) ? playing as ICollection : null;
            int count = list == null ? 0 : list.Count;
            watching.Text = count == 0 ? T("Ninguém está a ver", "Nobody is watching") : T("A ver agora: ", "Watching now: ") + count;
        }
        if (DateTime.UtcNow - askedUpdate > TimeSpan.FromHours(1)) {
            askedUpdate = DateTime.UtcNow;
            ShowUpdate(await Get("/package-update"));
        }
    }

    void ShowUpdate(Dictionary<string, object> answer) {
        object available, latest = null;
        update.Visible = answer != null && answer.TryGetValue("available", out available) && true.Equals(available) && answer.TryGetValue("latest", out latest);
        if (!update.Visible) return;
        update.Text = T("Atualizar para a versão ", "Update to version ") + latest + "…";
        if (announced == (string)latest) return;
        announced = (string)latest;
        icon.ShowBalloonTip(10000, "KriKas Player Central Server", T("Há a versão ", "There is a new version: ") + latest + ".", ToolTipIcon.None);
    }

    // Null when the server does not answer. An answer that is not an object counts as an empty one.
    static Task<Dictionary<string, object>> Get(string path) {
        return Task.Run(delegate {
            try {
                var request = (HttpWebRequest)WebRequest.Create(Local + path);
                request.Proxy = null;
                request.Timeout = request.ReadWriteTimeout = 15000;
                using (var response = request.GetResponse())
                using (var reader = new StreamReader(response.GetResponseStream())) {
                    var json = new JavaScriptSerializer { MaxJsonLength = int.MaxValue };
                    return json.DeserializeObject(reader.ReadToEnd()) as Dictionary<string, object> ?? new Dictionary<string, object>();
                }
            } catch (ArgumentException) {
                return new Dictionary<string, object>();
            } catch (Exception) {
                return null;
            }
        });
    }

    // The https address, once the installer made this computer trust it; the installer opens the same one.
    static async Task<string> Address() {
        if (!File.Exists(Path.Combine(App, "https-trusted.txt"))) return Local;
        var dashboard = await Get("/dashboard.json");
        object server, address = null;
        if (dashboard != null && dashboard.TryGetValue("server", out server)) {
            var about = server as Dictionary<string, object>;
            if (about != null) about.TryGetValue("httpsAddress", out address);
        }
        string https = address as string;
        return https != null && https.StartsWith("https://") ? https : Local;
    }

    static async void Browse(string path) {
        string address = await Address();
        try { Process.Start(address + path); } catch (Win32Exception) { }
    }

    static async void CopyAddress() {
        string address = await Address();
        try { Clipboard.SetText(address); } catch (ExternalException) { }
    }

    // The server belongs to the system, so Windows asks for permission first.
    async void Manage(string what, string text) {
        busy = text;
        Show();
        int code = 0;
        try {
            var start = new ProcessStartInfo("powershell.exe", "-NoProfile -ExecutionPolicy Bypass -File \"" + Path.Combine(App, "setup.ps1") + "\" " + what) {
                Verb = "runas", UseShellExecute = true, WindowStyle = ProcessWindowStyle.Hidden
            };
            code = await Task.Run(delegate { using (var process = Process.Start(start)) { process.WaitForExit(); return process.ExitCode; } });
        } catch (Win32Exception) {
            // The person said no.
        }
        busy = null;
        if (code != 0) icon.ShowBalloonTip(10000, "KriKas Player Central Server", T("O servidor não respondeu ao pedido.", "The server did not do what was asked."), ToolTipIcon.Warning);
        Refresh(true);
    }

    // Drawn from the PNG: .NET reads the small pictures of an .ico wrong when they are PNG inside.
    static Icon Draw(bool isRunning) {
        var size = SystemInformation.SmallIconSize;
        using (var picture = Assembly.GetExecutingAssembly().GetManifestResourceStream("icon.png"))
        using (var from = new Bitmap(picture))
        using (var to = new Bitmap(size.Width, size.Height))
        using (var graphics = Graphics.FromImage(to))
        using (var look = new ImageAttributes()) {
            if (!isRunning) {
                look.SetColorMatrix(new ColorMatrix(new[] {
                    new[] { .3f, .3f, .3f, 0, 0 }, new[] { .59f, .59f, .59f, 0, 0 }, new[] { .11f, .11f, .11f, 0, 0 },
                    new[] { 0, 0, 0, .6f, 0 }, new[] { 0f, 0, 0, 0, 1 }
                }));
            }
            graphics.InterpolationMode = InterpolationMode.HighQualityBicubic;
            graphics.PixelOffsetMode = PixelOffsetMode.HighQuality;
            graphics.DrawImage(from, new Rectangle(Point.Empty, size), 0, 0, from.Width, from.Height, GraphicsUnit.Pixel, look);
            return Icon.FromHandle(to.GetHicon());
        }
    }

    protected override void ExitThreadCore() {
        icon.Visible = false;
        base.ExitThreadCore();
    }
}
