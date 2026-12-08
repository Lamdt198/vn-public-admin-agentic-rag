using System.Text.Json;
using LuanVanRag.Api.Models;
using LuanVanRag.Api.Options;
using Microsoft.Extensions.Options;

namespace LuanVanRag.Api.Services;

public sealed class IntentQueryRouter : IQueryRouter
{
    private static readonly string[] OutOfScopeSignals =
    [
        "thoi tiet", "chung khoan", "gia vang", "bong da", "nau an", "mon an",
        "lap trinh", "python", "javascript", "du lich", "ve may bay", "khach san",
        "bang lai xe", "giay phep lai xe", "thue thu nhap", "so do", "dat dai",
        "mua ban nha", "dang ky kinh doanh", "bitcoin", "ca si", "bo phim",
        "tong thong", "thu tuong nuoc ngoai", "bong ro", "xem boi"
    ];

    private static readonly string[] DomainSignals =
    [
        "ho tich", "khai sinh", "ket hon", "khai tu", "hon nhan", "doc than",
        "giam ho", "cha me con", "nhan con", "doi ten", "ho ten", "thay doi ho",
        "trich luc", "ban sao", "ubnd", "giay chung sinh", "giay bao tu",
        "dan toc", "con nuoi", "cai chinh", "luat ho tich", "123/2015", "04/2020",
        "60/2014", "ho so", "thu tuc", "le phi", "thoi han giai quyet", "can cu phap ly",
        "dang ky", "xac nhan tinh trang"
    ];

    private static readonly string[] FeeDurationSignals =
    [
        "le phi", "bao nhieu tien", "mat phi", "mien phi", "thu phi", "chi phi",
        "thoi han", "bao lau", "may ngay", "ngay lam viec", "tra ket qua", "phi la", "phi bao nhieu"
    ];

    private static readonly string[] LegalBasisSignals =
    [
        "can cu", "phap ly", "luat", "nghi dinh", "thong tu", "dieu ",
        "khoan ", "quy dinh phap luat", "van ban", "theo luat", "co so phap ly"
    ];

    private static readonly string[] ProcedureSignals =
    [
        "ho so", "giay to", "thanh phan", "can chuan bi", "can nop", "trinh tu",
        "cach thuc", "nop o dau", "o dau", "dieu kien", "thu tuc", "dang ky",
        "cap ban sao", "huong dan", "gom nhung gi", "can gi"
    ];

    private readonly ILlmService _llmService;
    private readonly RagOptions _options;

    public IntentQueryRouter(ILlmService llmService, IOptions<RagOptions> options)
    {
        _llmService = llmService;
        _options = options.Value;
    }

    public async Task<RouteDecision> RouteAsync(string question, CancellationToken cancellationToken = default)
    {
        var normalized = VietnameseTextHelper.Normalize(question);
        if (string.IsNullOrWhiteSpace(normalized))
        {
            return new RouteDecision("ngoai_pham_vi", 0.0, "Câu hỏi trống.", true);
        }

        var hasDomainSignal = DomainSignals.Any(s => normalized.Contains(s, StringComparison.Ordinal));
        var hasOutOfScopeSignal = OutOfScopeSignals.Any(s => normalized.Contains(s, StringComparison.Ordinal));

        if (hasOutOfScopeSignal && !hasDomainSignal)
        {
            return new RouteDecision(
                Intent: "ngoai_pham_vi",
                Confidence: 0.95,
                Reason: "Câu hỏi thuộc chủ đề ngoài phạm vi thủ tục hành chính hộ tịch.",
                IsOutOfScope: true);
        }

        var feeHits = FeeDurationSignals.Count(s => normalized.Contains(s, StringComparison.Ordinal));
        var legalHits = LegalBasisSignals.Count(s => normalized.Contains(s, StringComparison.Ordinal));
        var procHits = ProcedureSignals.Count(s => normalized.Contains(s, StringComparison.Ordinal));

        if (!hasDomainSignal && feeHits == 0 && legalHits == 0 && procHits == 0)
        {
            if (!_options.IsMockMode)
            {
                var llmDecision = await TryClassifyWithLlmAsync(question, cancellationToken);
                if (llmDecision is not null)
                {
                    return llmDecision;
                }
            }

            return new RouteDecision(
                Intent: "ngoai_pham_vi",
                Confidence: 0.35,
                Reason: "Không nhận diện được tín hiệu lĩnh vực thủ tục hành chính hộ tịch.",
                IsOutOfScope: true);
        }

        string intent;
        double confidence;
        string reason;

        if (feeHits > 0 && feeHits >= legalHits)
        {
            intent = "tra_phi_thoi_han";
            confidence = Math.Min(0.95, 0.78 + feeHits * 0.06);
            reason = "Câu hỏi yêu cầu tra cứu lệ phí hoặc thời hạn giải quyết thủ tục.";
        }
        else if (legalHits > 0 && legalHits > procHits)
        {
            intent = "tra_can_cu_phap_ly";
            confidence = Math.Min(0.95, 0.78 + legalHits * 0.06);
            reason = "Câu hỏi yêu cầu tra cứu căn cứ pháp lý (Luật, Nghị định, Thông tư).";
        }
        else if (legalHits > 0 && normalized.Contains("can cu", StringComparison.Ordinal))
        {
            intent = "tra_can_cu_phap_ly";
            confidence = 0.88;
            reason = "Câu hỏi đề cập trực tiếp tới căn cứ pháp lý.";
        }
        else
        {
            intent = "tra_ho_so";
            confidence = hasDomainSignal ? Math.Min(0.94, 0.76 + procHits * 0.05) : 0.65;
            reason = "Câu hỏi tra cứu thành phần hồ sơ, trình tự hoặc điều kiện thực hiện thủ tục.";
        }

        if (confidence < _options.RouterConfidenceThreshold && !_options.IsMockMode)
        {
            var llmDecision = await TryClassifyWithLlmAsync(question, cancellationToken);
            if (llmDecision is not null)
            {
                return llmDecision;
            }
        }

        var isOutOfScope = intent == "ngoai_pham_vi" || confidence < _options.RouterConfidenceThreshold;
        return new RouteDecision(intent, Math.Round(confidence, 3), reason, isOutOfScope);
    }

    private async Task<RouteDecision?> TryClassifyWithLlmAsync(string question, CancellationToken cancellationToken)
    {
        const string systemPrompt = """
            Phân loại câu hỏi vào đúng 1 trong 4 nhãn:
            - tra_ho_so
            - tra_phi_thoi_han
            - tra_can_cu_phap_ly
            - ngoai_pham_vi
            Trả về JSON đúng định dạng: {"intent":"...","confidence":0.85,"reason":"..."}
            """;

        var result = await _llmService.GenerateAsync(systemPrompt, question, 0.0, cancellationToken);
        try
        {
            var raw = result.Text.Trim();
            var start = raw.IndexOf('{');
            var end = raw.LastIndexOf('}');
            if (start < 0 || end <= start)
            {
                return null;
            }

            using var doc = JsonDocument.Parse(raw[start..(end + 1)]);
            var root = doc.RootElement;
            var intent = root.TryGetProperty("intent", out var i) ? i.GetString() ?? "ngoai_pham_vi" : "ngoai_pham_vi";
            var confidence = root.TryGetProperty("confidence", out var c) && c.TryGetDouble(out var cv) ? cv : 0.5;
            var reason = root.TryGetProperty("reason", out var r) ? r.GetString() ?? "Phân loại bởi LLM Router." : "Phân loại bởi LLM Router.";

            var validIntents = new HashSet<string>(StringComparer.Ordinal)
            {
                "tra_ho_so", "tra_phi_thoi_han", "tra_can_cu_phap_ly", "ngoai_pham_vi"
            };

            if (!validIntents.Contains(intent))
            {
                intent = "ngoai_pham_vi";
            }

            var isOutOfScope = intent == "ngoai_pham_vi" || confidence < _options.RouterConfidenceThreshold;
            return new RouteDecision(intent, Math.Round(confidence, 3), reason, isOutOfScope);
        }
        catch (JsonException)
        {
            return null;
        }
    }
}
