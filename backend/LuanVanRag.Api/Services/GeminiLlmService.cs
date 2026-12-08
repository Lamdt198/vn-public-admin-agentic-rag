using System.Globalization;
using System.Net.Http.Json;
using System.Text;
using System.Text.Json;
using LuanVanRag.Api.Models;
using LuanVanRag.Api.Options;
using Microsoft.Extensions.Options;

namespace LuanVanRag.Api.Services;

public sealed class GeminiLlmService : ILlmService
{
    private const string RefusalMessage = "Không tìm thấy thông tin trong tài liệu hiện có.";

    private readonly HttpClient _httpClient;
    private readonly RagOptions _options;
    private readonly ILogger<GeminiLlmService> _logger;

    public GeminiLlmService(
        HttpClient httpClient,
        IOptions<RagOptions> options,
        ILogger<GeminiLlmService> logger)
    {
        _httpClient = httpClient;
        _options = options.Value;
        _logger = logger;
    }

    public async Task<LlmGenerationResult> GenerateAsync(
        string systemPrompt,
        string userPrompt,
        double temperature = 0.1,
        CancellationToken cancellationToken = default)
    {
        if (_options.IsMockMode)
        {
            var mockText = RefusalMessage;
            return new LlmGenerationResult(mockText, EstimateTokens(systemPrompt, userPrompt, mockText));
        }

        var model = string.IsNullOrWhiteSpace(_options.ChatModel)
            ? "gemini-2.5-flash"
            : _options.ChatModel.Trim();

        var endpoint = $"https://generativelanguage.googleapis.com/v1beta/models/{Uri.EscapeDataString(model)}:generateContent?key={Uri.EscapeDataString(_options.GeminiApiKey)}";

        var payload = new
        {
            systemInstruction = new
            {
                parts = new[] { new { text = systemPrompt } }
            },
            contents = new[]
            {
                new
                {
                    role = "user",
                    parts = new[] { new { text = userPrompt } }
                }
            },
            generationConfig = new
            {
                temperature
            }
        };

        try
        {
            using var response = await _httpClient.PostAsJsonAsync(endpoint, payload, cancellationToken);
            if (!response.IsSuccessStatusCode)
            {
                var body = await response.Content.ReadAsStringAsync(cancellationToken);
                _logger.LogWarning(
                    "Gemini generateContent failed with HTTP {StatusCode}: {Body}",
                    (int)response.StatusCode,
                    body);
                return new LlmGenerationResult(RefusalMessage, EstimateTokens(systemPrompt, userPrompt, RefusalMessage));
            }

            await using var stream = await response.Content.ReadAsStreamAsync(cancellationToken);
            using var doc = await JsonDocument.ParseAsync(stream, cancellationToken: cancellationToken);

            var text = ExtractCandidateText(doc.RootElement);
            if (string.IsNullOrWhiteSpace(text))
            {
                text = RefusalMessage;
            }

            var tokens = ExtractTotalTokens(doc.RootElement) ?? EstimateTokens(systemPrompt, userPrompt, text);
            return new LlmGenerationResult(text.Trim(), tokens);
        }
        catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException or JsonException)
        {
            _logger.LogWarning(ex, "Error calling Gemini generateContent API.");
            return new LlmGenerationResult(RefusalMessage, EstimateTokens(systemPrompt, userPrompt, RefusalMessage));
        }
    }

    public async Task<LlmGenerationResult> GenerateAnswerAsync(
        string question,
        IReadOnlyList<ChunkResult> chunks,
        IReadOnlyList<ThuTucDto> structuredRecords,
        string intent,
        CancellationToken cancellationToken = default)
    {
        if (chunks.Count == 0 && structuredRecords.Count == 0)
        {
            return new LlmGenerationResult(RefusalMessage, EstimateTokens(string.Empty, question, RefusalMessage));
        }

        if (_options.IsMockMode)
        {
            return BuildMockGroundedAnswer(question, chunks, structuredRecords, intent);
        }

        var systemPrompt = """
            Bạn là trợ lý hỏi đáp thủ tục hành chính tiếng Việt (lĩnh vực hộ tịch).
            QUY TẮC BẮT BUỘC:
            1. CHỈ trả lời dựa trên dữ liệu có cấu trúc (bảng thủ tục) và các đoạn tài liệu được cung cấp bên dưới.
            2. KHÔNG tự suy diễn, KHÔNG bổ sung số liệu lệ phí, thời hạn hoặc điều luật không có trong ngữ cảnh.
            3. Mỗi ý quan trọng phải kèm trích dẫn nguồn theo định dạng [Nguồn: tên_file - mục] hoặc [Nguồn: CSDL thu_tuc].
            4. Nếu tài liệu cung cấp KHÔNG đủ để trả lời chính xác câu hỏi, chỉ trả lời đúng nguyên văn:
               Không tìm thấy thông tin trong tài liệu hiện có.
            """;

        var userPrompt = BuildContextPrompt(question, chunks, structuredRecords, intent);
        return await GenerateAsync(systemPrompt, userPrompt, 0.1, cancellationToken);
    }

    public async Task<string> RewriteQueryAsync(
        string originalQuestion,
        string intent,
        CancellationToken cancellationToken = default)
    {
        if (_options.IsMockMode)
        {
            return BuildDeterministicRewrite(originalQuestion, intent);
        }

        var systemPrompt = """
            Bạn là bộ viết lại truy vấn cho hệ thống tìm kiếm thủ tục hành chính hộ tịch Việt Nam.
            Hãy viết lại câu hỏi ngắn gọn (1 dòng), bổ sung từ khóa hành chính chính xác (ví dụ: thành phần hồ sơ, giấy tờ cần nộp, lệ phí, thời hạn giải quyết, căn cứ pháp lý, đăng ký khai sinh, kết hôn, khai tử).
            Chỉ trả về duy nhất câu truy vấn viết lại, không giải thích.
            """;

        var result = await GenerateAsync(
            systemPrompt,
            $"Ý định: {intent}\nCâu hỏi gốc: {originalQuestion}",
            0.0,
            cancellationToken);

        return string.IsNullOrWhiteSpace(result.Text) || result.Text.Equals(RefusalMessage, StringComparison.OrdinalIgnoreCase)
            ? BuildDeterministicRewrite(originalQuestion, intent)
            : result.Text.Trim();
    }

    private static LlmGenerationResult BuildMockGroundedAnswer(
        string question,
        IReadOnlyList<ChunkResult> chunks,
        IReadOnlyList<ThuTucDto> structuredRecords,
        string intent)
    {
        var sb = new StringBuilder();

        if (structuredRecords.Count > 0)
        {
            var top = structuredRecords[0];
            if (intent == "tra_phi_thoi_han")
            {
                var feeText = top.PhiVnd == 0
                    ? "Miễn lệ phí (0 đồng)"
                    : $"{top.PhiVnd.ToString("N0", CultureInfo.GetCultureInfo("vi-VN"))} đồng";
                var durationText = top.ThoiHanNgay <= 1
                    ? "Trong ngày làm việc (1 ngày)"
                    : $"{top.ThoiHanNgay} ngày làm việc";

                sb.AppendLine($"Đối với thủ tục {top.Ten} (mã {top.MaThuTuc}) tại {top.CoQuan}:");
                sb.AppendLine($"- Lệ phí: {feeText}.");
                sb.AppendLine($"- Thời hạn giải quyết: {durationText}.");
                if (!string.IsNullOrWhiteSpace(top.VanBanCanCu))
                {
                    sb.AppendLine($"- Căn cứ pháp lý: {top.VanBanCanCu}.");
                }
            }
            else if (intent == "tra_can_cu_phap_ly" && !string.IsNullOrWhiteSpace(top.VanBanCanCu))
            {
                sb.AppendLine($"Căn cứ pháp lý của thủ tục {top.Ten} (mã {top.MaThuTuc}) gồm: {top.VanBanCanCu}.");
            }
            else
            {
                var feeText = top.PhiVnd == 0
                    ? "0 đồng (miễn lệ phí)"
                    : $"{top.PhiVnd.ToString("N0", CultureInfo.GetCultureInfo("vi-VN"))} đồng";
                sb.AppendLine($"Thông tin thủ tục {top.Ten} (mã {top.MaThuTuc}, cơ quan thực hiện: {top.CoQuan}, lệ phí: {feeText}, thời hạn: {top.ThoiHanNgay} ngày làm việc):");
            }
        }

        var selectedChunks = chunks.Take(3).ToList();
        foreach (var chunk in selectedChunks)
        {
            var section = string.IsNullOrWhiteSpace(chunk.Muc) ? "Nội dung" : chunk.Muc;
            sb.AppendLine($"- {chunk.NoiDung.Trim()} [Nguồn: {chunk.TenFile} - {section}]");
        }

        var answer = sb.ToString().Trim();
        if (string.IsNullOrWhiteSpace(answer))
        {
            answer = RefusalMessage;
        }

        var contextLen = chunks.Sum(c => c.NoiDung.Length) + structuredRecords.Count * 120;
        var tokens = Math.Max(48, (question.Length + contextLen + answer.Length) / 4);
        return new LlmGenerationResult(answer, tokens);
    }

    private static string BuildDeterministicRewrite(string originalQuestion, string intent)
    {
        var normalized = VietnameseTextHelper.Normalize(originalQuestion);
        var expansions = new List<string> { originalQuestion.Trim() };

        if (normalized.Contains("khai sinh", StringComparison.Ordinal))
        {
            expansions.Add("đăng ký khai sinh giấy chứng sinh tờ khai UBND cấp xã");
        }
        else if (normalized.Contains("ket hon", StringComparison.Ordinal))
        {
            expansions.Add("đăng ký kết hôn giấy xác nhận tình trạng hôn nhân tờ khai");
        }
        else if (normalized.Contains("khai tu", StringComparison.Ordinal))
        {
            expansions.Add("đăng ký khai tử giấy báo tử trích lục khai tử");
        }
        else if (normalized.Contains("tinh trang hon nhan", StringComparison.Ordinal) || normalized.Contains("doc than", StringComparison.Ordinal))
        {
            expansions.Add("cấp giấy xác nhận tình trạng hôn nhân độc thân");
        }

        switch (intent)
        {
            case "tra_phi_thoi_han":
                expansions.Add("lệ phí miễn lệ phí thời hạn giải quyết ngày làm việc");
                break;
            case "tra_can_cu_phap_ly":
                expansions.Add("căn cứ pháp lý Luật Hộ tịch Nghị định 123/2015 Thông tư 04/2020");
                break;
            default:
                expansions.Add("thành phần hồ sơ giấy tờ cần nộp trình tự thực hiện");
                break;
        }

        return string.Join(' ', expansions);
    }

    private static string BuildContextPrompt(
        string question,
        IReadOnlyList<ChunkResult> chunks,
        IReadOnlyList<ThuTucDto> structuredRecords,
        string intent)
    {
        var sb = new StringBuilder();
        sb.AppendLine($"Ý định phân loại: {intent}");
        sb.AppendLine($"Câu hỏi: {question}");
        sb.AppendLine();

        if (structuredRecords.Count > 0)
        {
            sb.AppendLine("=== DỮ LIỆU CƠ SỞ DỮ LIỆU THỦ TỤC (bảng thu_tuc) ===");
            foreach (var r in structuredRecords)
            {
                sb.AppendLine($"- Mã: {r.MaThuTuc} | Tên: {r.Ten} | Lĩnh vực: {r.LinhVuc} | Cơ quan: {r.CoQuan} | Lệ phí (VNĐ): {r.PhiVnd} | Thời hạn (ngày): {r.ThoiHanNgay} | Văn bản căn cứ: {r.VanBanCanCu ?? "N/A"}");
            }

            sb.AppendLine();
        }

        if (chunks.Count > 0)
        {
            sb.AppendLine("=== CÁC ĐOẠN TÀI LIỆU TRUY XUẤT ===");
            for (var i = 0; i < chunks.Count; i++)
            {
                var c = chunks[i];
                sb.AppendLine($"[{i + 1}] File: {c.TenFile} | Loại: {c.NguonLoai} | Mục: {c.Muc} | Điểm: {c.Score:F3}");
                sb.AppendLine(c.NoiDung);
                sb.AppendLine();
            }
        }

        return sb.ToString();
    }

    private static string? ExtractCandidateText(JsonElement root)
    {
        if (!root.TryGetProperty("candidates", out var candidates)
            || candidates.ValueKind != JsonValueKind.Array
            || candidates.GetArrayLength() == 0)
        {
            return null;
        }

        var first = candidates[0];
        if (!first.TryGetProperty("content", out var content)
            || !content.TryGetProperty("parts", out var parts)
            || parts.ValueKind != JsonValueKind.Array)
        {
            return null;
        }

        var sb = new StringBuilder();
        foreach (var part in parts.EnumerateArray())
        {
            if (part.TryGetProperty("text", out var textElem))
            {
                sb.Append(textElem.GetString());
            }
        }

        return sb.ToString();
    }

    private static int? ExtractTotalTokens(JsonElement root)
    {
        if (root.TryGetProperty("usageMetadata", out var usage)
            && usage.TryGetProperty("totalTokenCount", out var total)
            && total.TryGetInt32(out var value))
        {
            return value;
        }

        return null;
    }

    private static int EstimateTokens(string systemPrompt, string userPrompt, string output)
    {
        var totalChars = (systemPrompt?.Length ?? 0) + (userPrompt?.Length ?? 0) + (output?.Length ?? 0);
        return Math.Max(16, totalChars / 4);
    }
}
