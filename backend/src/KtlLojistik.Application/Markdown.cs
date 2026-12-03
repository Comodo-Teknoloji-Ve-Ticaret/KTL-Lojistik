using System.Net;
using System.Text.Encodings.Web;
using System.Text.Unicode;
using System.Text;
using System.Text.RegularExpressions;

namespace KtlLojistik.Application;

/// <summary>
/// Panelde yazılan basit Markdown'ı güvenli HTML'e çevirir (önce her şey kaçışlanır, sonra yalnız izin verilen biçimler eklenir).
/// Desteklenen: ## / ### başlık, - liste, 1. liste, **kalın**, *italik*, [metin](url), > alıntı, paragraf.
/// Ön yüzdeki markdown.ts ile aynı kuralları uygular (sunucu tarafı SEO çıktısı için).
/// </summary>
public static partial class Markdown
{
    public static string ToHtml(string? md)
    {
        if (string.IsNullOrWhiteSpace(md)) return "";
        var sb = new StringBuilder();
        string? list = null;
        var para = new List<string>();

        void FlushPara()
        {
            if (para.Count == 0) return;
            sb.Append("<p>").Append(string.Join("<br>", para.Select(Inline))).Append("</p>");
            para.Clear();
        }
        void CloseList()
        {
            if (list is null) return;
            sb.Append("</").Append(list).Append('>');
            list = null;
        }

        foreach (var rawLine in md.Replace("\r\n", "\n").Split('\n'))
        {
            var line = rawLine.TrimEnd();
            if (line.Trim().Length == 0) { FlushPara(); CloseList(); continue; }
            var t = line.TrimStart();
            if (t.StartsWith("### ")) { FlushPara(); CloseList(); sb.Append("<h3>").Append(Inline(t[4..])).Append("</h3>"); continue; }
            if (t.StartsWith("## ")) { FlushPara(); CloseList(); sb.Append("<h2>").Append(Inline(t[3..])).Append("</h2>"); continue; }
            if (t.StartsWith("# ")) { FlushPara(); CloseList(); sb.Append("<h2>").Append(Inline(t[2..])).Append("</h2>"); continue; }
            if (t.StartsWith("> ")) { FlushPara(); CloseList(); sb.Append("<blockquote>").Append(Inline(t[2..])).Append("</blockquote>"); continue; }
            var ul = t.StartsWith("- ") || t.StartsWith("* ");
            var ol = OrderedRegex().Match(t);
            if (ul || ol.Success)
            {
                FlushPara();
                var tag = ul ? "ul" : "ol";
                if (list != tag) { CloseList(); sb.Append('<').Append(tag).Append('>'); list = tag; }
                sb.Append("<li>").Append(Inline(ul ? t[2..] : t[ol.Length..])).Append("</li>");
                continue;
            }
            CloseList();
            para.Add(t);
        }
        FlushPara();
        CloseList();
        return sb.ToString();
    }

    /// <summary>Düz metin (açıklama, llms.txt için).</summary>
    public static string ToPlain(string? md)
    {
        if (string.IsNullOrWhiteSpace(md)) return "";
        var s = LinkRegex().Replace(md, "$1");
        s = s.Replace("**", "").Replace("### ", "").Replace("## ", "").Replace("# ", "").Replace("> ", "");
        return WhitespaceRegex().Replace(s, " ").Trim();
    }

    private static readonly HtmlEncoder Html = HtmlEncoder.Create(UnicodeRanges.All);

    private static string Inline(string text)
    {
        var s = Html.Encode(text);
        s = BoldRegex().Replace(s, "<strong>$1</strong>");
        s = ItalicRegex().Replace(s, "<em>$1</em>");
        s = EncodedLinkRegex().Replace(s, m =>
        {
            var href = WebUtility.HtmlDecode(m.Groups[2].Value);
            if (!(href.StartsWith('/') && !href.StartsWith("//")) && !href.StartsWith("https://") && !href.StartsWith("http://") && !href.StartsWith("tel:") && !href.StartsWith("mailto:"))
                return m.Groups[1].Value;
            var external = href.StartsWith("http");
            return $"<a href=\"{Html.Encode(href)}\"{(external ? " target=\"_blank\" rel=\"noopener noreferrer\"" : "")}>{m.Groups[1].Value}</a>";
        });
        return s;
    }

    [GeneratedRegex(@"^\d+[.)]\s")] private static partial Regex OrderedRegex();
    [GeneratedRegex(@"\*\*(.+?)\*\*")] private static partial Regex BoldRegex();
    [GeneratedRegex(@"(?<![\*\w])\*(?!\s)(.+?)(?<!\s)\*(?![\*\w])")] private static partial Regex ItalicRegex();
    [GeneratedRegex(@"\[([^\]]+)\]\(([^)\s]+)\)")] private static partial Regex EncodedLinkRegex();
    [GeneratedRegex(@"\[([^\]]+)\]\(([^)\s]+)\)")] private static partial Regex LinkRegex();
    [GeneratedRegex(@"\s+")] private static partial Regex WhitespaceRegex();
}
