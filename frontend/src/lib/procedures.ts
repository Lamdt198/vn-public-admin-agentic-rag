export interface PopularProcedure {
  id: string;
  title: string;
  subtitle: string;
  code: string;
  icon:
    | "baby"
    | "file-minus"
    | "heart-handshake"
    | "pen-line"
    | "copy"
    | "badge-check"
    | "shield-check"
    | "users";
  sampleQuestion: string;
}

export const POPULAR_PROCEDURES: PopularProcedure[] = [
  {
    id: "khai-sinh",
    title: "Đăng ký khai sinh",
    subtitle: "Hồ sơ, lệ phí, thời hạn giải quyết tại UBND cấp xã",
    code: "HT-01",
    icon: "baby",
    sampleQuestion:
      "Thủ tục đăng ký khai sinh cho con cần những giấy tờ gì, lệ phí bao nhiêu và thời hạn giải quyết là mấy ngày?",
  },
  {
    id: "khai-tu",
    title: "Đăng ký khai tử",
    subtitle: "Thẩm quyền tiếp nhận, giấy báo tử và thời hạn khai báo",
    code: "HT-02",
    icon: "file-minus",
    sampleQuestion:
      "Thủ tục đăng ký khai tử cần chuẩn bị những giấy tờ gì, nộp ở đâu và thời hạn giải quyết bao lâu?",
  },
  {
    id: "ket-hon",
    title: "Đăng ký kết hôn",
    subtitle: "Điều kiện, thành phần hồ sơ và trình tự thực hiện",
    code: "HT-03",
    icon: "heart-handshake",
    sampleQuestion:
      "Thủ tục đăng ký kết hôn tại UBND cấp xã cần hồ sơ gì, lệ phí bao nhiêu và thời hạn giải quyết là bao lâu?",
  },
  {
    id: "thay-doi-ho-ten",
    title: "Thay đổi họ tên",
    subtitle: "Cải chính, thay đổi họ, chữ đệm, tên trong sổ hộ tịch",
    code: "HT-04",
    icon: "pen-line",
    sampleQuestion:
      "Thủ tục thay đổi họ, chữ đệm, tên cho trẻ dưới 18 tuổi cần giấy tờ gì và thực hiện tại cơ quan nào?",
  },
  {
    id: "cap-ban-sao-trich-luc",
    title: "Cấp bản sao trích lục",
    subtitle: "Xin cấp lại bản sao trích lục khai sinh, kết hôn, khai tử",
    code: "HT-05",
    icon: "copy",
    sampleQuestion:
      "Thủ tục cấp bản sao trích lục hộ tịch cần giấy tờ gì, lệ phí bao nhiêu và thời gian nhận kết quả?",
  },
  {
    id: "xac-nhan-tinh-trang-hon-nhan",
    title: "Xác nhận tình trạng hôn nhân",
    subtitle: "Cấp giấy xác nhận độc thân và thời hạn sử dụng",
    code: "HT-06",
    icon: "badge-check",
    sampleQuestion:
      "Thủ tục cấp Giấy xác nhận tình trạng hôn nhân cần hồ sơ gì, lệ phí bao nhiêu và thời hạn giải quyết?",
  },
  {
    id: "dang-ky-giam-ho",
    title: "Đăng ký giám hộ",
    subtitle: "Giám hộ đương nhiên, giám hộ cử và chấm dứt giám hộ",
    code: "HT-07",
    icon: "shield-check",
    sampleQuestion:
      "Thủ tục đăng ký giám hộ cần chuẩn bị những giấy tờ gì, cơ quan nào có thẩm quyền và thời hạn giải quyết bao lâu?",
  },
  {
    id: "nhan-cha-me-con",
    title: "Nhận cha mẹ con",
    subtitle: "Xác nhận quan hệ cha, mẹ, con theo Luật Hộ tịch",
    code: "HT-08",
    icon: "users",
    sampleQuestion:
      "Thủ tục đăng ký nhận cha, mẹ, con cần hồ sơ gì, chứng cứ chứng minh quan hệ huyết thống gồm những gì?",
  },
];

export const REFUSAL_SUGGESTIONS: string[] = [
  "Thủ tục đăng ký khai sinh cần những giấy tờ gì và lệ phí bao nhiêu?",
  "Đăng ký kết hôn tại UBND xã giải quyết trong mấy ngày và căn cứ pháp lý nào?",
  "Lệ phí và thời hạn cấp bản sao trích lục hộ tịch là bao nhiêu?",
];
