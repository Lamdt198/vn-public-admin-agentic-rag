using System.Globalization;
using System.Text;
using System.Text.RegularExpressions;

namespace LuanVanRag.Api.Services;

internal static partial class VietnameseTextHelper
{
    private static readonly HashSet<string> StopWords = new(StringComparer.Ordinal)
    {
        "la", "cua", "va", "cac", "co", "duoc", "trong", "cho", "khi", "theo",
        "nhung", "ve", "tai", "voi", "nhu", "nao", "bao", "nhieu", "may", "gi",
        "o", "dau", "can", "phai", "lam", "the", "khong", "hay", "hoac", "thi",
        "de", "tu", "den", "mot", "nhung", "nay", "kia", "do", "toi", "ban",
        "xin", "hoi", "biet", "giup", "vui", "long", "thu", "tuc", "hanh", "chinh"
    };

    public static string Normalize(string? input)
    {
        if (string.IsNullOrWhiteSpace(input))
        {
            return string.Empty;
        }

        var decomposed = input.Trim().ToLowerInvariant().Normalize(NormalizationForm.FormD);
        var sb = new StringBuilder(decomposed.Length);

        foreach (var ch in decomposed)
        {
            var category = CharUnicodeInfo.GetUnicodeCategory(ch);
            if (category == UnicodeCategory.NonSpacingMark)
            {
                continue;
            }

            sb.Append(ch == 'đ' ? 'd' : ch);
        }

        return MultiWhitespaceRegex().Replace(sb.ToString().Normalize(NormalizationForm.FormC), " ").Trim();
    }

    public static List<string> ExtractKeywords(string? input)
    {
        var normalized = Normalize(input);
        if (string.IsNullOrEmpty(normalized))
        {
            return [];
        }

        var tokens = TokenRegex()
            .Matches(normalized)
            .Select(m => m.Value)
            .Where(t => t.Length >= 2 && !StopWords.Contains(t))
            .Distinct(StringComparer.Ordinal)
            .ToList();

        if (tokens.Count == 0)
        {
            tokens = TokenRegex()
                .Matches(normalized)
                .Select(m => m.Value)
                .Where(t => t.Length >= 2)
                .Distinct(StringComparer.Ordinal)
                .ToList();
        }

        return tokens;
    }

    public static List<string> SplitClaims(string? text)
    {
        if (string.IsNullOrWhiteSpace(text))
        {
            return [];
        }

        var lines = text
            .Split(['\r', '\n'], StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);

        var claims = new List<string>();
        foreach (var rawLine in lines)
        {
            var cleaned = BulletPrefixRegex().Replace(rawLine, string.Empty).Trim();
            cleaned = InlineCitationRegex().Replace(cleaned, string.Empty).Trim();

            if (cleaned.Length < 12)
            {
                continue;
            }

            var sentences = SentenceSplitRegex().Split(cleaned);
            foreach (var sentence in sentences)
            {
                var trimmed = sentence.Trim();
                if (trimmed.Length >= 12)
                {
                    claims.Add(trimmed);
                }
            }
        }

        return claims;
    }

    public static List<string> ExtractNumericTokens(string text)
    {
        var normalized = Normalize(text);
        return NumberRegex()
            .Matches(normalized)
            .Select(m => m.Value.Replace(".", string.Empty, StringComparison.Ordinal).Replace(",", string.Empty, StringComparison.Ordinal))
            .Distinct(StringComparer.Ordinal)
            .ToList();
    }

    public static string TruncateSnippet(string text, int maxLength = 260)
    {
        if (string.IsNullOrWhiteSpace(text))
        {
            return string.Empty;
        }

        var compact = MultiWhitespaceRegex().Replace(text.Trim(), " ");
        if (compact.Length <= maxLength)
        {
            return compact;
        }

        return compact[..(maxLength - 3)].TrimEnd() + "...";
    }

    [GeneratedRegex(@"\s+")]
    private static partial Regex MultiWhitespaceRegex();

    [GeneratedRegex(@"[a-z0-9]+")]
    private static partial Regex TokenRegex();

    [GeneratedRegex(@"^(\*|-|•|\d+\.)\s+")]
    private static partial Regex BulletPrefixRegex();

    [GeneratedRegex(@"\[(?:Nguồn|Nguon)[^\]]*\]", RegexOptions.IgnoreCase)]
    private static partial Regex InlineCitationRegex();

    [GeneratedRegex(@"(?<=[\.\!\?])\s+")]
    private static partial Regex SentenceSplitRegex();

    [GeneratedRegex(@"\b\d+(?:[\.,]\d+)*\b")]
    private static partial Regex NumberRegex();
}
