using LuanVanRag.Api.Models;

namespace LuanVanRag.Api.Services;

internal static class SampleFallbackData
{
    public static readonly IReadOnlyList<ThuTucDto> Procedures =
    [
        new ThuTucDto(
            MaThuTuc: "01-khai-sinh",
            Ten: "Đăng ký khai sinh",
            LinhVuc: "ho-tich",
            CoQuan: "Ủy ban nhân dân cấp xã nơi cư trú của người cha hoặc người mẹ",
            PhiVnd: 0,
            ThoiHanNgay: 1,
            VanBanCanCu: "Luật Hộ tịch số 60/2014/QH13; Nghị định số 123/2015/NĐ-CP; Thông tư số 04/2020/TT-BTP",
            UrlGoc: "https://dichvucong.gov.vn/p/home/dvc-tthc-thu-tuc-hanh-chinh-chi-tiet.html?ma_thu_tuc=1.001193"),
        new ThuTucDto(
            MaThuTuc: "02-ket-hon",
            Ten: "Đăng ký kết hôn",
            LinhVuc: "ho-tich",
            CoQuan: "Ủy ban nhân dân cấp xã nơi cư trú của một trong hai bên nam, nữ",
            PhiVnd: 0,
            ThoiHanNgay: 1,
            VanBanCanCu: "Luật Hộ tịch số 60/2014/QH13; Luật Hôn nhân và Gia đình số 52/2014/QH13; Nghị định số 123/2015/NĐ-CP",
            UrlGoc: "https://dichvucong.gov.vn/p/home/dvc-tthc-thu-tuc-hanh-chinh-chi-tiet.html?ma_thu_tuc=1.000894"),
        new ThuTucDto(
            MaThuTuc: "03-khai-tu",
            Ten: "Đăng ký khai tử",
            LinhVuc: "ho-tich",
            CoQuan: "Ủy ban nhân dân cấp xã nơi cư trú cuối cùng của người chết",
            PhiVnd: 0,
            ThoiHanNgay: 1,
            VanBanCanCu: "Luật Hộ tịch số 60/2014/QH13; Nghị định số 123/2015/NĐ-CP; Thông tư số 04/2020/TT-BTP",
            UrlGoc: "https://dichvucong.gov.vn/p/home/dvc-tthc-thu-tuc-hanh-chinh-chi-tiet.html?ma_thu_tuc=1.001194"),
        new ThuTucDto(
            MaThuTuc: "04-xac-nhan-tinh-trang-hon-nhan",
            Ten: "Cấp Giấy xác nhận tình trạng hôn nhân",
            LinhVuc: "ho-tich",
            CoQuan: "Ủy ban nhân dân cấp xã nơi thường trú của công dân Việt Nam",
            PhiVnd: 0,
            ThoiHanNgay: 3,
            VanBanCanCu: "Luật Hộ tịch số 60/2014/QH13; Nghị định số 123/2015/NĐ-CP (Điều 21, 22, 23); Thông tư số 04/2020/TT-BTP",
            UrlGoc: "https://dichvucong.gov.vn/p/home/dvc-tthc-thu-tuc-hanh-chinh-chi-tiet.html?ma_thu_tuc=1.000898")
    ];

    public static readonly IReadOnlyList<ChunkResult> Chunks =
    [
        new ChunkResult(
            Id: 1,
            MaThuTuc: "01-khai-sinh",
            NguonLoai: "thu_tuc",
            TenFile: "01-khai-sinh.md",
            Muc: "Thành phần hồ sơ",
            NoiDung: "Hồ sơ đăng ký khai sinh gồm: Tờ khai đăng ký khai sinh theo mẫu; bản chính Giấy chứng sinh do cơ sở y tế cấp (trường hợp không có Giấy chứng sinh thì nộp văn bản của người làm chứng xác nhận về việc sinh); xuất trình giấy tờ tùy thân (CCCD/CMND/Hộ chiếu) của người đi đăng ký và Giấy chứng nhận kết hôn của cha mẹ nếu cha mẹ đã đăng ký kết hôn.",
            Score: 0.0),
        new ChunkResult(
            Id: 2,
            MaThuTuc: "01-khai-sinh",
            NguonLoai: "thu_tuc",
            TenFile: "01-khai-sinh.md",
            Muc: "Thời hạn giải quyết và lệ phí",
            NoiDung: "Thời hạn giải quyết thủ tục đăng ký khai sinh là ngay trong ngày tiếp nhận hồ sơ (1 ngày làm việc); trường hợp nhận hồ sơ sau 15 giờ mà không giải quyết được ngay thì trả kết quả trong ngày làm việc tiếp theo. Đăng ký khai sinh đúng hạn (trong vòng 60 ngày kể từ ngày sinh con) được miễn lệ phí (0 đồng).",
            Score: 0.0),
        new ChunkResult(
            Id: 3,
            MaThuTuc: "02-ket-hon",
            NguonLoai: "thu_tuc",
            TenFile: "02-ket-hon.md",
            Muc: "Thành phần hồ sơ",
            NoiDung: "Hồ sơ đăng ký kết hôn gồm: Tờ khai đăng ký kết hôn theo mẫu có đầy đủ thông tin của hai bên nam, nữ; bản chính Giấy xác nhận tình trạng hôn nhân do UBND cấp xã có thẩm quyền cấp (nếu không thuộc trường hợp khai thác được qua Cơ sở dữ liệu quốc gia về dân cư); xuất trình CCCD/Hộ chiếu còn giá trị sử dụng của cả hai bên.",
            Score: 0.0),
        new ChunkResult(
            Id: 4,
            MaThuTuc: "02-ket-hon",
            NguonLoai: "thu_tuc",
            TenFile: "02-ket-hon.md",
            Muc: "Thời hạn giải quyết và lệ phí",
            NoiDung: "Thủ tục đăng ký kết hôn giữa công dân Việt Nam cư trú trong nước được giải quyết ngay sau khi nhận đủ hồ sơ hợp lệ (1 ngày làm việc); trường hợp cần xác minh điều kiện kết hôn thì thời hạn giải quyết không quá 5 ngày làm việc. Lệ phí đăng ký kết hôn giữa công dân Việt Nam trong nước là miễn lệ phí (0 đồng).",
            Score: 0.0),
        new ChunkResult(
            Id: 5,
            MaThuTuc: "03-khai-tu",
            NguonLoai: "thu_tuc",
            TenFile: "03-khai-tu.md",
            Muc: "Thành phần hồ sơ và thời hạn",
            NoiDung: "Hồ sơ đăng ký khai tử gồm: Tờ khai đăng ký khai tử theo mẫu và Giấy báo tử hoặc giấy tờ thay Giấy báo tử theo quy định. Trong thời hạn 15 ngày kể từ ngày có người chết, thân nhân có trách nhiệm đi đăng ký khai tử tại UBND cấp xã. Thời hạn giải quyết là ngay trong ngày tiếp nhận hồ sơ (1 ngày làm việc), miễn lệ phí (0 đồng).",
            Score: 0.0),
        new ChunkResult(
            Id: 6,
            MaThuTuc: "04-xac-nhan-tinh-trang-hon-nhan",
            NguonLoai: "thu_tuc",
            TenFile: "04-xac-nhan-tinh-trang-hon-nhan.md",
            Muc: "Thành phần hồ sơ và thời hạn",
            NoiDung: "Hồ sơ cấp Giấy xác nhận tình trạng hôn nhân gồm: Tờ khai cấp Giấy xác nhận tình trạng hôn nhân theo mẫu; trường hợp người yêu cầu đã có vợ/chồng nhưng đã ly hôn hoặc người vợ/chồng đã chết thì phải xuất trình hoặc nộp giấy tờ chứng minh (bản án/quyết định ly hôn có hiệu lực hoặc Trích lục khai tử). Thời hạn giải quyết là 3 ngày làm việc kể từ ngày nhận đủ hồ sơ hợp lệ.",
            Score: 0.0),
        new ChunkResult(
            Id: 7,
            MaThuTuc: "01-khai-sinh",
            NguonLoai: "phap_luat",
            TenFile: "luat-ho-tich-2014.md",
            Muc: "Điều 15 và Điều 16 Luật Hộ tịch 2014",
            NoiDung: "Theo Điều 15 Luật Hộ tịch số 60/2014/QH13, trong thời hạn 60 ngày kể từ ngày sinh con, cha hoặc mẹ có trách nhiệm đăng ký khai sinh cho con; trường hợp cha, mẹ không thể đăng ký khai sinh cho con thì ông hoặc bà hoặc người thân thích khác hoặc cá nhân, tổ chức đang nuôi dưỡng trẻ em có trách nhiệm đăng ký khai sinh. Theo Điều 16, người đi đăng ký nộp tờ khai và giấy chứng sinh cho cơ quan đăng ký hộ tịch; ngay sau khi nhận đủ giấy tờ, công chức tư pháp - hộ tịch kiểm tra và ghi vào Sổ hộ tịch.",
            Score: 0.0),
        new ChunkResult(
            Id: 8,
            MaThuTuc: "02-ket-hon",
            NguonLoai: "phap_luat",
            TenFile: "luat-ho-tich-2014.md",
            Muc: "Điều 18 Luật Hộ tịch 2014 và Điều 18 Nghị định 123/2015/NĐ-CP",
            NoiDung: "Theo Điều 18 Luật Hộ tịch số 60/2014/QH13, hai bên nam, nữ nộp tờ khai đăng ký kết hôn theo mẫu quy định cho cơ quan đăng ký hộ tịch và cùng có mặt khi đăng ký kết hôn. Theo Nghị định số 123/2015/NĐ-CP, trường hợp cần xác minh điều kiện kết hôn của hai bên nam, nữ thì thời hạn giải quyết không quá 5 ngày làm việc.",
            Score: 0.0)
    ];
}
