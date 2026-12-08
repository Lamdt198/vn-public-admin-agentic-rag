using System.Text;
using LuanVanRag.Api.Models;

namespace LuanVanRag.Api.Services;

public sealed class ClaimCitationVerifier : ICitationVerifier
{
    public const string RefusalMessage = "Không tìm thấy thông tin trong tài liệu hiện có.";

    public Task<VerificationResult> VerifyAsync(
        string answer,
        IReadOnlyList<ChunkResult> chunks,
        IReadOnlyList<ThuTucDto> structuredRecords,
        CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(answer)
            || answer.Trim().Equals(RefusalMessage, StringComparison.OrdinalIgnoreCase))
        {
            return Task.FromResult(new VerificationResult(
                IsGrounded: false,
                SupportRatio: 0.0,
                Reason: "Câu trả lời rỗng hoặc đã từ chối do thiếu tài liệu.",
                UnsupportedClaims: []));
        }

        if (chunks.Count == 0 && structuredRecords.Count == 0)
        {
            return Task.FromResult(new VerificationResult(
                IsGrounded: false,
                SupportRatio: 0.0,
                Reason: "Không có đoạn tài liệu hoặc bản ghi CSDL nào để kiểm chứng.",
                UnsupportedClaims: [answer]));
        }

        var evidenceCorpus = BuildEvidenceCorpus(chunks, structuredRecords);
        var normalizedEvidence = VietnameseTextHelper.Normalize(evidenceCorpus);
        var evidenceNumbers = VietnameseTextHelper.ExtractNumericTokens(evidenceCorpus)
            .ToHashSet(StringComparer.Ordinal);

        var claims = VietnameseTextHelper.SplitClaims(answer);
        if (claims.Count == 0)
        {
            claims = [answer.Trim()];
        }

        var supportedCount = 0;
        var unsupportedClaims = new List<string>();
        var hasNumericHallucination = false;

        foreach (var claim in claims)
        {
            var claimNumbers = VietnameseTextHelper.ExtractNumericTokens(claim);
            var missingNumbers = claimNumbers
                .Where(num => !evidenceNumbers.Contains(num))
                .ToList();

            if (missingNumbers.Count > 0)
            {
                hasNumericHallucination = true;
                unsupportedClaims.Add($"{claim} (số liệu chưa có trong nguồn: {string.Join(", ", missingNumbers)})");
                continue;
            }

            var keywords = VietnameseTextHelper.ExtractKeywords(claim);
            if (keywords.Count == 0)
            {
                supportedCount++;
                continue;
            }

            var matchedKeywords = keywords.Count(k => normalizedEvidence.Contains(k, StringComparison.Ordinal));
            var overlapRatio = (double)matchedKeywords / keywords.Count;

            if (overlapRatio >= 0.45)
            {
                supportedCount++;
            }
            else
            {
                unsupportedClaims.Add(claim);
            }
        }

        var supportRatio = Math.Round((double)supportedCount / claims.Count, 3);
        var isGrounded = !hasNumericHallucination && supportRatio >= 0.65;

        var reason = isGrounded
            ? $"Đã kiểm chứng {supportedCount}/{claims.Count} mệnh đề khớp với tài liệu nguồn (tỷ lệ {supportRatio:P0})."
            : hasNumericHallucination
                ? $"Phát hiện số liệu không khớp tài liệu nguồn ở {unsupportedClaims.Count}/{claims.Count} mệnh đề."
                : $"Tỷ lệ mệnh đề có căn cứ chỉ đạt {supportRatio:P0} ({supportedCount}/{claims.Count}), dưới ngưỡng an toàn.";

        return Task.FromResult(new VerificationResult(isGrounded, supportRatio, reason, unsupportedClaims));
    }

    private static string BuildEvidenceCorpus(
        IReadOnlyList<ChunkResult> chunks,
        IReadOnlyList<ThuTucDto> structuredRecords)
    {
        var sb = new StringBuilder();
        foreach (var c in chunks)
        {
            sb.AppendLine(c.TenFile);
            sb.AppendLine(c.Muc);
            sb.AppendLine(c.NoiDung);
        }

        foreach (var r in structuredRecords)
        {
            sb.AppendLine(r.MaThuTuc);
            sb.AppendLine(r.Ten);
            sb.AppendLine(r.LinhVuc);
            sb.AppendLine(r.CoQuan);
            sb.AppendLine($"le phi {r.PhiVnd} dong {(r.PhiVnd == 0 ? "mien le phi 0 dong" : string.Empty)}");
            sb.AppendLine($"thoi han giai quyet {r.ThoiHanNgay} ngay lam viec {(r.ThoiHanNgay <= 1 ? "trong ngay 1 ngay" : string.Empty)}");
            if (!string.IsNullOrWhiteSpace(r.VanBanCanCu))
            {
                sb.AppendLine(r.VanBanCanCu);
            }
        }

        return sb.ToString();
    }
}
