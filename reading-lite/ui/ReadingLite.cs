// Copyright (c) 2026 quallucan · MIT
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using System.Security.Cryptography;
using System.Runtime.InteropServices;
using System.Web.Script.Serialization;
using System.Windows.Forms;
using Row = System.Collections.Generic.Dictionary<string, object>;

namespace ReadingLite
{
sealed class HostPipe : IDisposable
{
    readonly Process host;
    readonly JavaScriptSerializer json = new JavaScriptSerializer { MaxJsonLength = 8000000 };
    public HostPipe(string root)
    {
        var psi = new ProcessStartInfo(Path.Combine(root, "runtime", "node.exe"), "app/host.mjs") {
            WorkingDirectory = root,       UseShellExecute = false,
            CreateNoWindow = true,         RedirectStandardInput = true,
            RedirectStandardOutput = true, StandardOutputEncoding = new UTF8Encoding(false)
        };
        psi.EnvironmentVariables.Clear();
        psi.EnvironmentVariables["PATH"] = "";
        foreach (var k in new[] { "SystemRoot", "WINDIR", "TEMP", "TMP" })
            psi.EnvironmentVariables[k] = Environment.GetEnvironmentVariable(k) ?? root;
        host = Process.Start(psi);
    }
    void Write(object request)
    {
        byte[] bytes = Encoding.UTF8.GetBytes(json.Serialize(request) + "\n");
        Stream pipe = host.StandardInput.BaseStream;
        pipe.Write(bytes, 0, bytes.Length);
        pipe.Flush();
    }
    public async Task<object> Call(object request)
    {
        Write(request);
        var line = await host.StandardOutput.ReadLineAsync();
        if (line == null)
            throw new IOException("本地 Host 已退出；不会自动重试。");
        var r = (Row)json.DeserializeObject(line);
        if (r.ContainsKey("error"))
            throw new IOException((string)r["error"]);
        return r["value"];
    }
    public void Cancel(string id)
    {
        if (!host.HasExited)
            Write(new { op = "cancel", id = id });
    }
    public void Dispose()
    {
        try
        {
            host.StandardInput.Close();
            if (!host.WaitForExit(2500))
                host.Kill();
        }
        finally
        {
            host.Dispose();
        }
    }
}
sealed class Choice
{
    public Row Data;
    public override string ToString()
    {
        return Convert.ToString(Data["label"]);
    }
}
public sealed class ReaderForm : Form
{
    readonly string root = Path.GetDirectoryName(typeof(ReaderForm).Assembly.Location);
    HostPipe host;
    bool busy;
    string version, turn, lastIntent, retryVersion, retryAction, lastRetryIntent;
    long lastClick;
    uint lastRetryClick;
    int selectedSkill;
    readonly ListBox papers = new ListBox(), refs = new ListBox();
    readonly RichTextBox source = TextPane(), card = TextPane(), chat = TextPane();
    readonly TabControl tabs = new TabControl();
    readonly TextBox question = new TextBox();
    readonly ComboBox scope = new ComboBox();
    readonly Label header = new Label(), status = new Label(), sendHint = new Label();
    readonly FlowLayoutPanel actions = new FlowLayoutPanel();
    readonly Button cancel = new Button(), retry = new Button();
    readonly Dictionary<string, int> offsets = new Dictionary<string, int>();
    Row current;
    [DllImport("user32.dll")]
    static extern int GetMessageTime();
    static RichTextBox TextPane()
    {
        return new RichTextBox { Dock = DockStyle.Fill,   ReadOnly = true,
                                 DetectUrls = false,      HideSelection = false,
                                 BackColor = Color.White, BorderStyle = BorderStyle.FixedSingle };
    }
    static TableLayoutPanel Table(int columns, int rows)
    {
        return new TableLayoutPanel { Dock = DockStyle.Fill, ColumnCount = columns, RowCount = rows,
                                      Padding = new Padding(4) };
    }
    static string Str(Row r, string k)
    {
        return Convert.ToString(r[k]);
    }
    static string Known(Row r, string k)
    {
        var s = Str(r, k);
        return s.Length == 0 ? "待确认" : s;
    }
    static Button Btn(Control parent, string id, string text)
    {
        var b = new Button { Name = id, AccessibleName = text, Text = text, AutoSize = true };
        parent.Controls.Add(b);
        return b;
    }
    async Task Guard(Func<Task> work)
    {
        if (busy)
            return;
        busy = true;
        Toggle();
        try
        {
            await work();
        }
        catch (Exception e)
        {
            if (!IsDisposed)
                status.Text = "操作未完成：" + e.Message;
        }
        finally
        {
            busy = false;
            turn = null;
            if (!IsDisposed)
                Toggle();
        }
    }
    void Toggle()
    {
        actions.Enabled = !busy;
        papers.Enabled = !busy;
        scope.Enabled = !busy && version != null;
        send.Enabled = generate.Enabled = edit.Enabled = !busy && version != null;
        jump.Enabled = !busy && refs.Items.Count > 0;
        cancel.Enabled = busy && turn != null;
        retry.Enabled = !busy && retry.Visible && version != null;
    }
    readonly Button generate, send, jump, edit;
    public ReaderForm()
    {
        Text = "PDF-of-View · 本地阅读";
        Font = new Font("Microsoft YaHei UI", 10);
        Width = 1280;
        Height = 790;
        MinimumSize = new Size(980, 600);
        StartPosition = FormStartPosition.CenterScreen;
        var outer = Table(1, 6);
        Controls.Add(outer);
        foreach (int h in new[] { 45, 45, 52, 52 })
            outer.RowStyles.Add(new RowStyle(SizeType.Absolute, h));
        outer.RowStyles.Add(new RowStyle(SizeType.Percent, 100));
        outer.RowStyles.Add(new RowStyle(SizeType.Absolute, 64));
        var banner = new Label {
            Dock = DockStyle.Fill, TextAlign = ContentAlignment.MiddleLeft,
            Text =
                "PDF-of-View   |   Pi / fixture-v1 · 固定回答演示   |   仅本机，零外发；不提供真实模型开关"
        };
        outer.Controls.Add(banner, 0, 0);
        var toolbar = new FlowLayoutPanel { Dock = DockStyle.Fill, WrapContents = false };
        outer.Controls.Add(toolbar, 0, 1);
        actions.AutoSize = true;
        toolbar.Controls.Add(actions);
        var demo = Btn(actions, "sample", "导入演示 PDF");
        var file = Btn(actions, "importPdf", "选择 PDF…");
        edit = Btn(actions, "metadata", "修改书目");
        Btn(actions, "settings", "设置 / 数据…");
        scope.Name = "scope";
        scope.AccessibleName = "本轮发送范围";
        scope.Width = 190;
        scope.DropDownStyle = ComboBoxStyle.DropDownList;
        toolbar.Controls.Add(scope);
        generate = Btn(toolbar, "generate", "生成阅读卡");
        cancel.Text = "取消本轮";
        cancel.AutoSize = true;
        toolbar.Controls.Add(cancel);
        retry.Name = "retry";
        retry.AccessibleName = retry.Text = "再试一次（新轮次）";
        retry.AutoSize = true;
        retry.Visible = false;
        toolbar.Controls.Add(retry);
        header.Dock = DockStyle.Fill;
        header.AutoEllipsis = true;
        header.Text = "请导入随包自造 PDF。普通本地 PDF 也可阅读，但不套用演示答案。";
        outer.Controls.Add(header, 0, 2);
        sendHint.Name = "sendHint";
        sendHint.Dock = DockStyle.Fill;
        sendHint.AutoEllipsis = false;
        sendHint.TextAlign = ContentAlignment.MiddleLeft;
        sendHint.Text = "发送前核对：未选择文章 · 图像、曲线、公式排版和印刷页码不可见";
        outer.Controls.Add(sendHint, 0, 3);
        var columns = Table(3, 1);
        columns.ColumnStyles.Add(new ColumnStyle(SizeType.Percent, 20));
        columns.ColumnStyles.Add(new ColumnStyle(SizeType.Percent, 39));
        columns.ColumnStyles.Add(new ColumnStyle(SizeType.Percent, 41));
        outer.Controls.Add(columns, 0, 4);
        var hist = new GroupBox { Text = "本地历史", Dock = DockStyle.Fill };
        columns.Controls.Add(hist, 0, 0);
        papers.Name = "papers";
        papers.Dock = DockStyle.Fill;
        papers.HorizontalScrollbar = true;
        hist.Controls.Add(papers);
        var original =
            new GroupBox { Text = "可定位原文 · 图像、曲线及印刷页码不可见", Dock = DockStyle.Fill };
        columns.Controls.Add(original, 1, 0);
        source.Name = "source";
        original.Controls.Add(source);
        var right = Table(1, 3);
        right.RowStyles.Add(new RowStyle(SizeType.Percent, 100));
        right.RowStyles.Add(new RowStyle(SizeType.Absolute, 58));
        right.RowStyles.Add(new RowStyle(SizeType.Absolute, 42));
        columns.Controls.Add(right, 2, 0);
        tabs.Dock = DockStyle.Fill;
        right.Controls.Add(tabs, 0, 0);
        var tc = new TabPage("阅读卡");
        var tq = new TabPage("本篇对话");
        tabs.TabPages.Add(tc);
        tabs.TabPages.Add(tq);
        chat.Name = "chat";
        tq.Controls.Add(chat);
        var cardPane = Table(1, 3);
        cardPane.RowStyles.Add(new RowStyle(SizeType.Percent, 100));
        cardPane.RowStyles.Add(new RowStyle(SizeType.Absolute, 85));
        cardPane.RowStyles.Add(new RowStyle(SizeType.Absolute, 42));
        tc.Controls.Add(cardPane);
        card.Name = "card";
        cardPane.Controls.Add(card, 0, 0);
        refs.Name = "refs";
        refs.Dock = DockStyle.Fill;
        refs.HorizontalScrollbar = true;
        cardPane.Controls.Add(refs, 0, 1);
        jump = Btn(cardPane, "jump", "定位选中引文 → 原文");
        cardPane.SetCellPosition(jump, new TableLayoutPanelCellPosition(0, 2));
        question.Name = "question";
        question.AccessibleName = "只问本篇";
        question.MaxLength = 2000;
        question.Multiline = true;
        question.Dock = DockStyle.Fill;
        right.Controls.Add(question, 0, 1);
        send = Btn(right, "ask", "发送本篇追问");
        right.SetCellPosition(send, new TableLayoutPanelCellPosition(0, 2));
        status.Name = "status";
        status.Dock = DockStyle.Fill;
        status.AutoEllipsis = false;
        status.Text = "就绪";
        outer.Controls.Add(status, 0, 5);
        demo.Click += async (s, e) =>
            await Guard(() => Import(Path.Combine(root, "sample", "conference-review.pdf")));
        file.Click += async (s, e) =>
        {
            using (var picker = new OpenFileDialog {
                Filter = "本地数字 PDF (*.pdf)|*.pdf", CheckFileExists = true
            }) if (picker.ShowDialog(this) == DialogResult.OK) await Guard(() => Import(picker.FileName));
        };
        papers.SelectedIndexChanged += async (s, e) =>
        {
            var c = papers.SelectedItem as Choice;
            if (c != null && !busy)
                await Guard(() => Open(Str(c.Data, "version")));
        };
        generate.Click += async (s, e) => await Guard(() => Send("card"));
        send.Click += async (s, e) => await Guard(() => Send("ask"));
        retry.Click += async (s, e) => await Guard(() => Retry((uint)GetMessageTime()));
        jump.Click += async (s, e) => await Guard(Locate);
        refs.DoubleClick += async (s, e) => await Guard(Locate);
        cancel.Click += (s, e) =>
        {
            if (turn != null)
            {
                host.Cancel(turn);
                lastRetryIntent = null;
                lastRetryClick = 0;
                status.Text = "正在取消本轮；不会自动重试…";
                cancel.Enabled = false;
            }
        };
        edit.Click += async (s, e) => await Guard(EditHeader);
        scope.SelectedIndexChanged += (s, e) => UpdateSendHint();
        foreach (Control c in actions.Controls)
            if (c is Button && c.Name == "settings")
                ((Button)c).Click += async (s, e) => await Guard(OpenSettings);
        Shown += async (s, e) => await Guard(async () =>
                                             {
                                                 host = new HostPipe(root);
                                                 await RefreshList(null);
                                             });
        FormClosing += (s, e) =>
        {
            if (host != null)
            {
                if (turn != null)
                    host.Cancel(turn);
                host.Dispose();
                host = null;
            }
        };
        Toggle();
    }
    string SkillName()
    {
        return selectedSkill == 1 ? "单页重点卡" : selectedSkill == 2 ? "同篇简要追问" : "无附加 Skill";
    }
    void UpdateSendHint()
    {
        if (current == null || version == null)
        {
            sendHint.Text = "发送前核对：未选择文章 · 图像、曲线、公式排版和印刷页码不可见";
            return;
        }
        string range = scope.SelectedIndex >= 0 && scope.SelectedIndex < scope.Items.Count
            ? Convert.ToString(scope.Items[scope.SelectedIndex]) : "范围待选择";
        string identity = Str(current, "sha");
        if (identity.Length > 12)
            identity = identity.Substring(0, 12);
        sendHint.Text = "发送前核对：" + range + " · Skill：" + SkillName() +
                        " · Pi / fixture-v1（本机固定演示，零外发） · 图像、曲线、公式排版和印刷页码不可见" +
                        " · 文章 SHA-256 前 12 位 " + identity;
    }
    bool TryProfile(string action, int selectedScope, out Row profile)
    {
        profile = null;
        if (selectedSkill == 0)
            return true;
        if (selectedSkill == 1)
        {
            if (action != "card")
            {
                status.Text = "单页重点卡仅用于生成阅读卡；请在设置中更改 Skill，未创建轮次。";
                return false;
            }
            if (selectedScope <= 0)
            {
                status.Text = "单页重点卡需要先选择单个 PDF 页；未创建轮次。";
                return false;
            }
            profile = new Row { { "name", "单页重点卡" }, { "action", "card" }, { "range", "page" },
                { "prompt", "只依据本页材料突出关键问题与证据，不补充材料外信息。" }, { "format", "card_json" } };
            return true;
        }
        if (selectedSkill == 2)
        {
            if (action != "ask")
            {
                status.Text = "同篇简要追问仅用于本篇追问；未创建轮次。";
                return false;
            }
            profile = new Row { { "name", "同篇简要追问" }, { "action", "ask" }, { "range", "selected" },
                { "prompt", "只依据当前范围简要回答；证据不足时明确说明。" }, { "format", "markdown" } };
            return true;
        }
        status.Text = "未知声明式 Skill；未创建轮次。";
        return false;
    }
    string CurrentArticle()
    {
        if (version == null || current == null)
            return "无";
        return Known((Row)current["header"], "title") + " · 版本 " + version;
    }
    async Task Import(string file)
    {
        string name = Path.GetFileName(file);
        status.Text = "正在本机解析/导入 PDF · 文件：" + name + " · 当前文章：" + CurrentArticle();
        string v = null, stage = "本机解析/导入";
        try
        {
            v = (string)await host.Call(new { op = "import", path = file });
            stage = "导入后列表/原文显示";
            await RefreshList(v);
        }
        catch (Exception e)
        {
            if (!IsDisposed)
                status.Text = "导入失败 · 文件：" + name + " · 阶段：" + stage + " · 原因：" +
                              e.Message + " · 当前文章：" + CurrentArticle() +
                              (v == null ? "；未切换文章，不自动重试"
                                         : "；导入已返回，请按所显版本核对，不自动重试");
        }
    }
    async Task RefreshList(string selected)
    {
        var list = (object[])await host.Call(new { op = "list" });
        papers.Items.Clear();
        foreach (Row row in list)
        {
            var choice = new Choice { Data = row };
            papers.Items.Add(choice);
            if (Str(row, "version") == selected)
                papers.SelectedItem = choice;
        }
        if (papers.SelectedIndex < 0 && papers.Items.Count > 0)
            papers.SelectedIndex = 0;
        if (papers.SelectedItem != null)
            await Open(Str(((Choice)papers.SelectedItem).Data, "version"));
        else
            status.Text = "测试库为空。点击「导入演示 PDF」开始。";
    }
    async Task Open(string v)
    {
        var r = (Row)await host.Call(new { op = "open", version = v });
        if (IsDisposed)
            return;
        if (version != v)
            ClearRetry();
        int page = version == v ? Math.Max(0, scope.SelectedIndex) : 0;
        version = v;
        current = r;
        var b = (Row)r["header"];
        header.Text = Known(b, "title") + "   |   发表：" + Known(b, "date") + "   |   作者（有序）：" +
                      Known(b, "authors") + "   |   第一署名机构：" + Known(b, "first") + "\n版本 " + v +
                      " · PDF SHA-256 " + Str(r, "sha");
        var blocks = (object[])r["blocks"];
        scope.Items.Clear();
        scope.Items.Add((Str(r, "status") == "completed" ? "全部可提取文本"
                         : Str(r, "status") == "no_text" ? "无可提取文本"
                                                         : "部分可提取文本") +
                        " (" + blocks.Length + " 块)");
        for (int i = 1; i <= Convert.ToInt32(r["pageCount"]); i++)
            scope.Items.Add("仅 PDF 第 " + i + " 页");
        scope.SelectedIndex = page;
        var text = new StringBuilder();
        offsets.Clear();
        int prev = -1, degraded = 0;
        foreach (Row blk in blocks)
        {
            int p = Convert.ToInt32(blk["page"]);
            if (p != prev)
            {
                text.Append("—— PDF 第 " + p + " 页 ——\n");
                prev = p;
            }
            text.Append(Str(blk, "block") + "  ");
            if (Str(blk, "textQuality") == "degraded" || !Convert.ToBoolean(blk["quoteEligible"]))
            {
                degraded++;
                text.Append("[局部文本异常：仅显示，不供精确引用] ");
            }
            offsets[Str(blk, "block")] = text.Length;
            text.Append(Str(blk, "text")).Append('\n');
        }
        source.Text = blocks.Length == 0 ? "没有可用文本层，不启用 OCR。" : text.ToString();
        card.Text = Str(r, "cards");
        chat.Text = Str(r, "chat");
        refs.Items.Clear();
        foreach (Row e in (object[])r["refs"])
            refs.Items.Add(new Choice { Data = e });
        if (refs.Items.Count > 0)
            refs.SelectedIndex = refs.Items.Count - 1;
        status.Text = "本机读回 · " + Str(r, "turnCount") + " 轮 · 不调用模型" +
                      (degraded == 0 ? "" : " · 局部文本异常 " + degraded +
                       " 块已标注，不供精确引用");
        UpdateSendHint();
    }
    void ClearRetry()
    {
        retryVersion = retryAction = null;
        retry.Visible = false;
    }
    async Task Retry(uint? messageTime = null)
    {
        if (retryAction == null || retryVersion != version)
        {
            ClearRetry();
            return;
        }
        // Use what the user can see now; never silently restore an older wider scope or question.
        await Send(retryAction, true, messageTime);
    }
    bool HasDisplayText(int selectedScope)
    {
        return current != null && ((object[])current["blocks"]).Cast<Row>().Any(blk =>
            (selectedScope == 0 || Convert.ToInt32(blk["page"]) == selectedScope) &&
            !String.IsNullOrWhiteSpace(Str(blk, "text")));
    }
    static string FailureStatus(string state, string reason, int selectedScope, bool hasDisplayText)
    {
        if (state == "cancelled" || reason == "CANCELLED")
            return "已取消本轮；未保存答案，不自动重试。可点“再试一次（新轮次）”。";
        if (reason == "NO_EXTRACTABLE_TEXT")
        {
            if (hasDisplayText)
                return "未提取：已有文本可展示，但本轮没有可可靠引用的块；请换页/范围并人工核对原文，不启用 OCR，不恢复降级文本为证据。未发送模型。";
            return selectedScope > 0
                ? "未提取：所选 PDF 第 " + selectedScope +
                  " 页没有可用文本；请换页或选其他可读范围，不表示整篇无文本。未发送模型。"
                : "未提取：本篇没有可用文本层，不启用 OCR；未发送模型。可换数字 PDF。";
        }
        if (reason == "SCOPE_TOO_LARGE")
            return "节选不足：当前范围或同篇历史过大，请选择单个 PDF 页后再试；未静默截断、未发送。";
        if (reason == "FIXTURE_SAMPLE_ONLY")
            return "演示边界：固定回答仅适用于随包演示；当前论文未发送、未生成答案。";
        return "未生成：" + reason + "；不自动重试，可点“再试一次（新轮次）”。";
    }
    async Task Send(string action, bool explicitRetry = false, uint? messageTime = null)
    {
        if (version == null)
            return;
        string q = action == "ask" ? question.Text.Trim() : null;
        if (action == "ask" && String.IsNullOrEmpty(q))
        {
            status.Text = "请先输入关于本篇的问题。";
            return;
        }
        string v = version;
        int selectedScope = scope.SelectedIndex;
        Row profile;
        if (!TryProfile(action, selectedScope, out profile))
            return;
        string intent = v + "|" + action + "|" + selectedScope + "|" + q + "|" + selectedSkill;
        long now = Stopwatch.GetTimestamp();
        if (explicitRetry)
        {
            uint retryNow = messageTime ?? (uint)Environment.TickCount;
            if (intent == lastRetryIntent &&
                (uint)(retryNow - lastRetryClick) < (uint)SystemInformation.DoubleClickTime)
                return;
            lastRetryIntent = intent;
            lastRetryClick = retryNow;
        }
        else if (intent == lastIntent &&
                 now - lastClick < Stopwatch.Frequency * SystemInformation.DoubleClickTime / 1000)
            return;
        lastClick = now;
        lastIntent = intent;
        turn = Guid.NewGuid().ToString();
        Toggle();
        status.Text = "Pi 单次生成（离线固定回答）…";
        var request = new Row { { "op", "send" }, { "action", action }, { "id", turn }, { "version", v },
            { "page", selectedScope == 0 ? (int?)null : selectedScope }, { "question", q } };
        if (profile != null)
            request["profile"] = profile;
        var t = (Row)await host.Call(request);
        turn = null;
        if (IsDisposed || version != v)
            return;
        await Open(v);
        tabs.SelectedIndex = action == "ask" ? 1 : 0;
        bool ok = Str(t, "state") == "ok";
        if (ok)
            ClearRetry();
        else
        {
            retryVersion = v;
            retryAction = action;
            retry.Visible = true;
        }
        status.Text = ok ? "回答已保存；可关闭重开。" :
                      FailureStatus(Str(t, "state"), Str(t, "reason"), selectedScope,
                                    HasDisplayText(selectedScope));
        if (action == "ask" && ok)
            question.Clear();
    }
    async Task Locate()
    {
        var c = refs.SelectedItem as Choice;
        if (c == null)
            return;
        var r = (Row)await host.Call(
            new { op = "locate", version = version, turn = Str(c.Data, "turn"), e = Str(c.Data, "id") });
        int start = offsets[Str(r, "block")] + Convert.ToInt32(r["offset"]);
        string q = Str(r, "quote");
        source.Select(start, q.Length);
        source.Focus();
        source.ScrollToCaret();
        status.Text = "PDF 第 " + Str(r, "page") + " 页 · " + Str(r, "block") + " · 文本高亮（" +
                      (Str(r, "quality") == "page_only" ? "PDF 仅页级定位" : "PDF 为估算框") +
                      "，非印刷页码）";
    }
    async Task OpenSettings()
    {
        string operation = null;
        using (var f = new Form { Text = "PDF-of-View 设置", Width = 780, Height = 450,
                                  StartPosition = FormStartPosition.CenterParent })
        {
            var grid = Table(2, 7);
            grid.ColumnStyles.Add(new ColumnStyle(SizeType.Absolute, 225));
            grid.ColumnStyles.Add(new ColumnStyle(SizeType.Percent, 100));
            f.Controls.Add(grid);
            var provider = new Label { Dock = DockStyle.Fill,
                Text = "供应商：Pi / fixture-v1 · 固定回答演示 · 零外发；无凭据或真实供应商设置" };
            grid.Controls.Add(provider, 0, 0); grid.SetColumnSpan(provider, 2);
            grid.Controls.Add(new Label { Text = "声明式 Skill", Dock = DockStyle.Fill }, 0, 1);
            var skills = new ComboBox { Dock = DockStyle.Fill, DropDownStyle = ComboBoxStyle.DropDownList };
            skills.Items.AddRange(new object[] { "无附加 Skill", "单页重点卡（仅单页 / card_json）",
                                                  "同篇简要追问（当前范围 / markdown）" });
            skills.SelectedIndex = selectedSkill;
            grid.Controls.Add(skills, 1, 1);
            grid.Controls.Add(new Label { Text = "导出到（未存在的本机目录）", Dock = DockStyle.Fill }, 0, 2);
            var exportBox = new TextBox { Name = "exportPath", Dock = DockStyle.Fill };
            grid.Controls.Add(exportBox, 1, 2);
            grid.Controls.Add(new Label { Text = "已有归档目录", Dock = DockStyle.Fill }, 0, 3);
            var archiveBox = new TextBox { Name = "archivePath", Dock = DockStyle.Fill };
            grid.Controls.Add(archiveBox, 1, 3);
            grid.Controls.Add(new Label { Text = "恢复父目录（已存在）", Dock = DockStyle.Fill }, 0, 4);
            var intoBox = new TextBox { Name = "restoreParent", Dock = DockStyle.Fill };
            grid.Controls.Add(intoBox, 1, 4);
            var privacy = new Label { Dock = DockStyle.Fill,
                Text = "归档是明文目录，含 PDF、解析文本、书目、问题与答案；不是加密容器。Skill 只是有界声明文本：0 工具，不改供应商或范围权限。Skill 仅本窗口生效，重开不保留选项。" };
            grid.Controls.Add(privacy, 0, 5); grid.SetColumnSpan(privacy, 2);
            var buttons = new FlowLayoutPanel { Dock = DockStyle.Fill, AutoSize = true };
            var save = Btn(buttons, "saveSettings", "保存设置");
            var export = Btn(buttons, "exportArchive", "导出当前库…");
            var restore = Btn(buttons, "restoreArchive", "恢复到新库并打开…");
            grid.Controls.Add(buttons, 0, 6); grid.SetColumnSpan(buttons, 2);
            save.Click += (s, e) => { operation = "save"; f.DialogResult = DialogResult.OK; f.Close(); };
            export.Click += (s, e) => { operation = "export"; f.DialogResult = DialogResult.OK; f.Close(); };
            restore.Click += (s, e) => { operation = "restore"; f.DialogResult = DialogResult.OK; f.Close(); };
            f.AcceptButton = save;
            if (f.ShowDialog(this) != DialogResult.OK || operation == null)
                return;
            if (operation == "save")
            {
                selectedSkill = skills.SelectedIndex;
                ClearRetry();
                UpdateSendHint();
                status.Text = "设置已保存 · 仅本窗口生效，声明式 Skill 不增加工具或外发权限。";
            }
            else if (operation == "export")
                await ExportArchive(exportBox.Text.Trim());
            else if (operation == "restore")
                await RestoreArchive(archiveBox.Text.Trim(), intoBox.Text.Trim());
        }
    }
    async Task ExportArchive(string path)
    {
        if (path.Length == 0)
            throw new IOException("EXPORT_PATH_REQUIRED");
        status.Text = "正在显式导出明文归档；不覆盖、不自动重试…";
        var r = (Row)await host.Call(new { op = "archiveExport", path = path });
        status.Text = "导出完成 · archiveId " + Str(r, "archiveId") + " · 来源 " + Str(r, "sources") +
                      " · 轮次 " + Str(r, "turns") + " · 对象 " + Str(r, "objects") +
                      " · 明文目录，未复制活动 SQLite";
    }
    static string FileSha(string path)
    {
        using (var sha = SHA256.Create())
        using (var stream = File.OpenRead(path))
            return BitConverter.ToString(sha.ComputeHash(stream)).Replace("-", "").ToLowerInvariant();
    }
    void CopyProgram(string destination)
    {
        string sourceRoot = Path.GetFullPath(root).TrimEnd(Path.DirectorySeparatorChar, Path.AltDirectorySeparatorChar);
        string full = Path.GetFullPath(destination);
        if (full.Equals(sourceRoot, StringComparison.OrdinalIgnoreCase) ||
            full.StartsWith(sourceRoot + Path.DirectorySeparatorChar, StringComparison.OrdinalIgnoreCase))
            throw new IOException("RESTORE_PROGRAM_OVERLAP");
        if (Directory.Exists(full) || File.Exists(full))
            throw new IOException("RESTORE_PROGRAM_EXISTS");
        string manifestPath = Path.Combine(root, "program-files.json");
        if (!File.Exists(manifestPath))
            throw new IOException("PROGRAM_MANIFEST_MISSING");
        var serializer = new JavaScriptSerializer { MaxJsonLength = 8000000 };
        var manifest = (Row)serializer.DeserializeObject(File.ReadAllText(manifestPath));
        if (Convert.ToInt32(manifest["schemaVersion"]) != 1)
            throw new IOException("PROGRAM_MANIFEST_VERSION");
        var files = (object[])manifest["files"];
        if (files.Length == 0)
            throw new IOException("PROGRAM_MANIFEST_EMPTY");
        Directory.CreateDirectory(full);
        foreach (Row entry in files)
        {
            string relative = Str(entry, "path");
            var parts = relative.Split('/');
            if (Path.IsPathRooted(relative) || relative.StartsWith("/") ||
                parts.Any(p => p.Length == 0 || p == "." || p == ".."))
                throw new IOException("PROGRAM_MANIFEST_PATH");
            string source = Path.GetFullPath(Path.Combine(root, relative.Replace('/', Path.DirectorySeparatorChar)));
            string expectedHash = Str(entry, "sha256");
            if (!source.StartsWith(sourceRoot + Path.DirectorySeparatorChar, StringComparison.OrdinalIgnoreCase) ||
                !File.Exists(source) || FileSha(source) != expectedHash)
                throw new IOException("PROGRAM_MANIFEST_CONTENT");
            string target = Path.Combine(full, relative.Replace('/', Path.DirectorySeparatorChar));
            Directory.CreateDirectory(Path.GetDirectoryName(target));
            File.Copy(source, target, false);
        }
        File.Copy(manifestPath, Path.Combine(full, "program-files.json"), false);
        if (Directory.GetFiles(full, "*", SearchOption.AllDirectories).Length != files.Length + 1)
            throw new IOException("RESTORE_PROGRAM_CONTENT");
    }
    async Task RestoreArchive(string archive, string into)
    {
        if (archive.Length == 0 || into.Length == 0)
            throw new IOException("RESTORE_PATH_REQUIRED");
        string directory = null;
        try
        {
            status.Text = "正在恢复到新库；不切换或覆盖当前库…";
            var r = (Row)await host.Call(new { op = "archiveRestore", path = archive, into = into });
            directory = Str(r, "directory");
            string restoredRoot = Path.Combine(into, directory),
                   program = Path.Combine(restoredRoot, "ReadingLite");
            CopyProgram(program);
            var info = new ProcessStartInfo(Path.Combine(program, "ReadingLite.exe")) {
                WorkingDirectory = program, UseShellExecute = false
            };
            info.EnvironmentVariables["PATH"] = "";
            Process.Start(info);
            status.Text = "恢复完成 · 新窗口已打开 · " + directory + " · 原库未切换、未覆盖";
        }
        catch (Exception e)
        {
            if (directory == null)
                throw;
            status.Text = "恢复已创建但未完全打开 · " + directory + " · 程序复制/启动失败：" + e.Message;
        }
    }
    async Task EditHeader()
    {
        var h = (Row)current["header"];
        using (var f = new Form { Text = "人工确认书目", Width = 560, Height = 290,
                                  StartPosition = FormStartPosition.CenterParent })
        {
            var grid = Table(2, 5);
            grid.ColumnStyles.Add(new ColumnStyle(SizeType.Absolute, 155));
            grid.ColumnStyles.Add(new ColumnStyle(SizeType.Percent, 100));
            f.Controls.Add(grid);
            string[] keys = { "title", "date", "authors", "first" },
                     labels = { "题名", "发表日 YYYY[-MM[-DD]]", "作者（用 ; 分隔）", "第一署名机构" };
            var fields = new List<TextBox>();
            for (int i = 0; i < 4; i++)
            {
                grid.Controls.Add(new Label { Text = labels[i], AutoSize = true }, 0, i);
                var t = new TextBox { Text = Str(h, keys[i]), Dock = DockStyle.Fill };
                fields.Add(t);
                grid.Controls.Add(t, 1, i);
            }
            var ok = Btn(grid, "save", "保存人工字段");
            ok.DialogResult = DialogResult.OK;
            f.AcceptButton = ok;
            if (f.ShowDialog(this) != DialogResult.OK)
                return;
            var update = new Row();
            for (int i = 0; i < 4; i++)
                update[keys[i]] = fields[i].Text;
            await host.Call(new { op = "edit", version = version, header = update });
            await RefreshList(version);
        }
    }
}
static class Program
{
    [STAThread]
    static void Main()
    {
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        Application.Run(new ReaderForm());
    }
}
}
