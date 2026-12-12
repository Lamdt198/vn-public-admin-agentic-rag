import type { ThuTucDto } from "@/types/rag";

export type ProcedureIconName =
  | "baby"
  | "file-minus"
  | "heart-handshake"
  | "pen-line"
  | "copy"
  | "badge-check"
  | "shield-check"
  | "users";

export interface ProcedureItem {
  id: string;
  maThuTuc: string;
  dvcCode: string;
  code: string;
  shortTitle: string;
  title: string;
  subtitle: string;
  popularTitle?: string;
  popularBadge?: string;
  isPopular?: boolean;
  agency: string;
  feeText: string;
  processingTimeText: string;
  legalBasis: string;
  sourceUrl: string;
  icon: ProcedureIconName;
  documents: string[];
  note: string;
  stepsText: string;
  sampleQuestion: string;
}

export const PROCEDURES_CATALOG: ProcedureItem[] = [
  {
    id: "khai-sinh",
    maThuTuc: "01-khai-sinh",
    dvcCode: "1.001193",
    code: "HT-01",
    shortTitle: "Khai sinh",
    title: "Đăng ký khai sinh",
    popularTitle: "Làm khai sinh cho con",
    popularBadge: "Miễn phí • 1 ngày",
    isPopular: true,
    subtitle: "Hồ sơ, lệ phí, thời hạn giải quyết tại UBND cấp xã",
    agency: "UBND cấp xã",
    feeText: "Miễn phí trong 60 ngày",
    processingTimeText: "Ngay trong ngày. Sau 15h, trả vào ngày làm việc sau.",
    legalBasis: "Luật Hộ tịch 2014, Điều 15",
    sourceUrl: "https://thutuc.dichvucong.gov.vn",
    icon: "baby",
    documents: [
      "Tờ khai đăng ký khai sinh (theo mẫu)",
      "Giấy chứng sinh (bản chính)",
      "CCCD của cha/mẹ — xuất trình để đối chiếu.",
    ],
    note: "Không cần Sổ hộ khẩu: sổ đã hết giá trị từ 01/01/2023 (Luật Cư trú 2020, Điều 38).",
    stepsText:
      "1. Nộp hồ sơ tại UBND cấp xã → 2. Cán bộ tư pháp - hộ tịch kiểm tra, ghi Sổ hộ tịch → 3. Nhận Giấy khai sinh ngay trong ngày.",
    sampleQuestion: "Làm khai sinh cho con cần giấy tờ gì?",
  },
  {
    id: "khai-tu",
    maThuTuc: "02-khai-tu",
    dvcCode: "1.001205",
    code: "HT-02",
    shortTitle: "Đăng ký khai tử",
    title: "Đăng ký khai tử",
    subtitle: "Thẩm quyền tiếp nhận, giấy báo tử và thời hạn khai báo",
    agency: "UBND cấp xã",
    feeText: "Miễn phí (đăng ký đúng hạn 15 ngày)",
    processingTimeText: "Ngay trong ngày tiếp nhận hồ sơ hợp lệ.",
    legalBasis: "Luật Hộ tịch 2014, Điều 32–34",
    sourceUrl: "https://thutuc.dichvucong.gov.vn",
    icon: "file-minus",
    documents: [
      "Tờ khai đăng ký khai tử (theo mẫu)",
      "Giấy báo tử hoặc giấy tờ thay Giấy báo tử",
      "CCCD của người đi đăng ký khai tử — xuất trình đối chiếu.",
    ],
    note: "Thời hạn đăng ký khai tử là 15 ngày kể từ ngày có người chết.",
    stepsText:
      "1. Nộp hồ sơ tại UBND cấp xã nơi cư trú cuối cùng → 2. Công chức kiểm tra, xác minh thông tin → 3. Cấp Trích lục khai tử trong ngày.",
    sampleQuestion:
      "Thủ tục đăng ký khai tử cần chuẩn bị những giấy tờ gì, nộp ở đâu và thời hạn giải quyết bao lâu?",
  },
  {
    id: "ket-hon",
    maThuTuc: "02-ket-hon",
    dvcCode: "1.000894",
    code: "HT-03",
    shortTitle: "Kết hôn",
    title: "Đăng ký kết hôn",
    popularTitle: "Đăng ký kết hôn",
    popularBadge: "Miễn phí • 1 ngày",
    isPopular: true,
    subtitle: "Điều kiện, thành phần hồ sơ và trình tự thực hiện",
    agency: "UBND cấp xã",
    feeText: "Miễn phí (công dân Việt Nam cư trú trong nước)",
    processingTimeText:
      "Ngay trong ngày (hoặc không quá 05 ngày làm việc nếu cần xác minh).",
    legalBasis: "Luật Hộ tịch 2014, Điều 17–18 • Luật HN&GĐ 2014",
    sourceUrl: "https://thutuc.dichvucong.gov.vn",
    icon: "heart-handshake",
    documents: [
      "Tờ khai đăng ký kết hôn (theo mẫu, hai bên cùng ký)",
      "Giấy xác nhận tình trạng hôn nhân (nếu không đăng ký tại nơi thường trú)",
      "CCCD của cả hai bên nam, nữ — xuất trình để đối chiếu.",
    ],
    note: "Hai bên nam, nữ phải có mặt trực tiếp khi ký Sổ hộ tịch và nhận Giấy chứng nhận kết hôn.",
    stepsText:
      "1. Nộp hồ sơ trực tiếp hoặc trực tuyến → 2. Hai bên nam, nữ có mặt xác nhận tự nguyện → 3. Ký Sổ hộ tịch và nhận Giấy chứng nhận kết hôn.",
    sampleQuestion:
      "Đăng ký kết hôn tại UBND xã giải quyết trong mấy ngày và căn cứ pháp lý nào?",
  },
  {
    id: "thay-doi-ho-ten",
    maThuTuc: "04-thay-doi-ho-ten",
    dvcCode: "1.000656",
    code: "HT-04",
    shortTitle: "Thay đổi họ tên",
    title: "Thay đổi họ tên",
    subtitle: "Cải chính, thay đổi họ, chữ đệm, tên trong sổ hộ tịch",
    agency: "UBND cấp xã",
    feeText: "Theo quy định HĐND cấp tỉnh (miễn cho trẻ em)",
    processingTimeText:
      "03 ngày làm việc (tối đa 06 ngày làm việc nếu cần xác minh).",
    legalBasis: "Luật Hộ tịch 2014, Điều 26–28 • Bộ luật Dân sự 2015",
    sourceUrl: "https://thutuc.dichvucong.gov.vn",
    icon: "pen-line",
    documents: [
      "Tờ khai đăng ký việc thay đổi, cải chính hộ tịch (theo mẫu)",
      "Giấy tờ làm căn cứ thay đổi, cải chính hộ tịch",
      "Bản chính Giấy khai sinh và CCCD người yêu cầu.",
    ],
    note: "UBND cấp xã giải quyết cho người chưa đủ 14 tuổi; từ đủ 14 tuổi trở lên thuộc thẩm quyền UBND cấp huyện.",
    stepsText:
      "1. Nộp hồ sơ tại cơ quan có thẩm quyền → 2. Thẩm định lý do và xác minh sổ hộ tịch → 3. Ghi vào sổ và cấp Trích lục thay đổi hộ tịch.",
    sampleQuestion:
      "Thủ tục thay đổi họ, chữ đệm, tên cho trẻ dưới 18 tuổi cần giấy tờ gì và thực hiện tại cơ quan nào?",
  },
  {
    id: "cap-ban-sao-trich-luc",
    maThuTuc: "05-trich-luc",
    dvcCode: "1.000590",
    code: "HT-05",
    shortTitle: "Cấp bản sao trích lục",
    title: "Cấp bản sao trích lục",
    subtitle: "Xin cấp lại bản sao trích lục khai sinh, kết hôn, khai tử",
    agency: "UBND cấp xã",
    feeText: "8.000 VNĐ / bản sao trích lục",
    processingTimeText:
      "Ngay trong ngày (nhận hồ sơ sau 15h trả vào ngày làm việc tiếp theo).",
    legalBasis: "Luật Hộ tịch 2014, Điều 63 • Thông tư 281/2016/TT-BTC",
    sourceUrl: "https://thutuc.dichvucong.gov.vn",
    icon: "copy",
    documents: [
      "Tờ khai cấp bản sao trích lục hộ tịch (theo mẫu)",
      "CCCD hoặc giấy tờ tùy thân có ảnh của người yêu cầu",
      "Văn bản ủy quyền (nếu đi làm thay không thuộc diện miễn ủy quyền).",
    ],
    note: "Có thể yêu cầu cấp bản sao trích lục tại bất kỳ cơ quan quản lý Cơ sở dữ liệu hộ tịch nào không phụ thuộc nơi cư trú.",
    stepsText:
      "1. Gửi tờ khai trực tiếp hoặc qua Cổng DVCQG → 2. Công chức tra cứu Cơ sở dữ liệu hộ tịch → 3. In, ký và trả bản sao trích lục.",
    sampleQuestion:
      "Lệ phí và thời hạn cấp bản sao trích lục hộ tịch là bao nhiêu?",
  },
  {
    id: "xac-nhan-tinh-trang-hon-nhan",
    maThuTuc: "06-xac-nhan-hon-nhan",
    dvcCode: "1.000836",
    code: "HT-06",
    shortTitle: "Xác nhận hôn nhân",
    title: "Xác nhận tình trạng hôn nhân",
    popularTitle: "Xác nhận tình trạng hôn nhân",
    popularBadge: "3 ngày làm việc • Có lệ phí",
    isPopular: true,
    subtitle: "Cấp giấy xác nhận độc thân và thời hạn sử dụng",
    agency: "UBND cấp xã",
    feeText: "Có lệ phí (theo mức thu HĐND cấp tỉnh)",
    processingTimeText:
      "03 ngày làm việc (tối đa 23 ngày nếu phải xác minh nhiều nơi cư trú).",
    legalBasis: "Nghị định 123/2015/NĐ-CP, Điều 21–23",
    sourceUrl: "https://thutuc.dichvucong.gov.vn",
    icon: "badge-check",
    documents: [
      "Tờ khai cấp Giấy xác nhận tình trạng hôn nhân (theo mẫu)",
      "CCCD của người yêu cầu — xuất trình để đối chiếu",
      "Giấy tờ chứng minh đã ly hôn hoặc vợ/chồng đã chết (nếu từng kết hôn).",
    ],
    note: "Giấy xác nhận tình trạng hôn nhân có giá trị 06 tháng kể từ ngày cấp.",
    stepsText:
      "1. Nộp hồ sơ tại UBND cấp xã nơi thường trú → 2. Xác minh tình trạng hôn nhân → 3. Cấp Giấy xác nhận tình trạng hôn nhân trong 03 ngày làm việc.",
    sampleQuestion:
      "Thủ tục cấp Giấy xác nhận tình trạng hôn nhân cần hồ sơ gì, lệ phí bao nhiêu và thời hạn giải quyết?",
  },
  {
    id: "dang-ky-giam-ho",
    maThuTuc: "07-giam-ho",
    dvcCode: "1.001045",
    code: "HT-07",
    shortTitle: "Đăng ký giám hộ",
    title: "Đăng ký giám hộ",
    subtitle: "Giám hộ đương nhiên, giám hộ cử và chấm dứt giám hộ",
    agency: "UBND cấp xã",
    feeText: "Miễn phí (giám hộ cho trẻ em / người khó khăn theo quy định)",
    processingTimeText: "03 ngày làm việc kể từ ngày nhận đủ hồ sơ hợp lệ.",
    legalBasis: "Luật Hộ tịch 2014, Điều 20–21 • Bộ luật Dân sự 2015",
    sourceUrl: "https://thutuc.dichvucong.gov.vn",
    icon: "shield-check",
    documents: [
      "Tờ khai đăng ký giám hộ (theo mẫu)",
      "Văn bản cử người giám hộ hoặc giấy tờ chứng minh điều kiện giám hộ đương nhiên",
      "CCCD của người làm giám hộ và giấy tờ của người được giám hộ.",
    ],
    note: "Đăng ký tại UBND cấp xã nơi cư trú của người được giám hộ hoặc người giám hộ.",
    stepsText:
      "1. Nộp hồ sơ tại UBND cấp xã → 2. Kiểm tra điều kiện giám hộ theo Bộ luật Dân sự → 3. Ghi Sổ hộ tịch và cấp Trích lục đăng ký giám hộ.",
    sampleQuestion:
      "Thủ tục đăng ký giám hộ cần chuẩn bị những giấy tờ gì, cơ quan nào có thẩm quyền và thời hạn giải quyết bao lâu?",
  },
  {
    id: "nhan-cha-me-con",
    maThuTuc: "08-nhan-cha-me-con",
    dvcCode: "1.001122",
    code: "HT-08",
    shortTitle: "Nhận cha mẹ con",
    title: "Nhận cha mẹ con",
    subtitle: "Xác nhận quan hệ cha, mẹ, con theo Luật Hộ tịch",
    agency: "UBND cấp xã",
    feeText: "Theo quy định HĐND cấp tỉnh",
    processingTimeText:
      "03 ngày làm việc (tối đa 08 ngày làm việc nếu cần xác minh).",
    legalBasis: "Luật Hộ tịch 2014, Điều 24–25 • Thông tư 04/2020/TT-BTP",
    sourceUrl: "https://thutuc.dichvucong.gov.vn",
    icon: "users",
    documents: [
      "Tờ khai đăng ký nhận cha, mẹ, con (theo mẫu)",
      "Chứng cứ chứng minh quan hệ cha, mẹ, con (kết quả giám định ADN hoặc văn bản xác nhận)",
      "CCCD của các bên liên quan — xuất trình đối chiếu.",
    ],
    note: "Các bên nhận cha, mẹ, con phải còn sống và không có tranh chấp tại thời điểm đăng ký.",
    stepsText:
      "1. Nộp hồ sơ tại UBND cấp xã nơi cư trú của người nhận hoặc người được nhận → 2. Kiểm tra chứng cứ → 3. Các bên ký Sổ hộ tịch và nhận Trích lục.",
    sampleQuestion:
      "Thủ tục đăng ký nhận cha, mẹ, con cần hồ sơ gì, chứng cứ chứng minh quan hệ huyết thống gồm những gì?",
  },
];

// Order matching WEB 01 "Nhóm dịch vụ" 4x2 grid in Figma
export const HOME_SERVICE_GROUP_IDS = [
  "khai-sinh",
  "ket-hon",
  "dang-ky-giam-ho",
  "nhan-cha-me-con",
  "thay-doi-ho-ten",
  "xac-nhan-tinh-trang-hon-nhan",
  "cap-ban-sao-trich-luc",
  "khai-tu",
];

export const REFUSAL_SUGGESTIONS: string[] = [
  "Thủ tục đăng ký khai sinh cần những giấy tờ gì và lệ phí bao nhiêu?",
  "Đăng ký kết hôn tại UBND xã giải quyết trong mấy ngày và căn cứ pháp lý nào?",
  "Lệ phí và thời hạn cấp bản sao trích lục hộ tịch là bao nhiêu?",
];

export function mergeWithApiProcedures(apiList: ThuTucDto[]): ProcedureItem[] {
  if (!apiList.length) return PROCEDURES_CATALOG;

  return PROCEDURES_CATALOG.map((item) => {
    const matched = apiList.find(
      (a) =>
        a.maThuTuc.toLowerCase() === item.maThuTuc.toLowerCase() ||
        a.ten.toLowerCase().includes(item.shortTitle.toLowerCase())
    );
    if (!matched) return item;

    const feeText =
      matched.phiVnd === 0
        ? item.feeText
        : `${matched.phiVnd.toLocaleString("vi-VN")} VNĐ`;

    const processingTimeText =
      matched.thoiHanNgay > 0
        ? item.processingTimeText
        : item.processingTimeText;

    return {
      ...item,
      agency: matched.coQuan || item.agency,
      feeText,
      processingTimeText,
      legalBasis: matched.vanBanCanCu || item.legalBasis,
      sourceUrl: matched.urlGoc || item.sourceUrl,
    };
  });
}
