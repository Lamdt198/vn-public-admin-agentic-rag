# Kho Văn bản Pháp luật Hộ tịch (`data/phap-luat/`)

Thư mục này chứa toàn văn (hoặc các chương/điều cốt lõi liên quan trực tiếp đến 50 thủ tục hộ tịch) của các văn bản quy phạm pháp luật Việt Nam, được nạp vào bảng `tai_lieu_chunk` với nhãn **`nguon_loai = 'phap_luat'`**.

Mục đích trong kiến trúc **Agentic RAG PA 1**: cung cấp dữ liệu pháp lý thực tế cho **Vòng 3 (Round 3 — Legal Expansion)** và công cụ `TraVanBanCanCu`, giúp hệ thống trả lời chính xác câu hỏi trích dẫn điều luật, ngoại lệ pháp lý hoặc căn cứ quy định mà bản tóm tắt thủ tục hành chính không nêu chi tiết.

---

## 1. Danh mục văn bản cần thu thập

| Tên file đề xuất | Văn bản quy phạm pháp luật | Nguồn chính thức khuyến nghị | Phạm vi ưu tiên trích xuất |
| :--- | :--- | :--- | :--- |
| `luat-ho-tich-2014.md` | **Luật Hộ tịch số 60/2014/QH13** (ban hành 20/11/2014, hiệu lực 01/01/2016) | Cổng TTĐT Chính phủ (`vanban.chinhphu.vn`) / CSDL Quốc gia về văn bản pháp luật (`vbpl.vn`) | Toàn văn (đặc biệt Chương II: Đăng ký hộ tịch tại UBND cấp xã, Chương III: Đăng ký hộ tịch có yếu tố nước ngoài) |
| `nd-123-2015-nd-cp.md` | **Nghị định số 123/2015/NĐ-CP** (15/11/2015) quy định chi tiết một số điều và biện pháp thi hành Luật Hộ tịch | `vbpl.vn` / `vanban.chinhphu.vn` | Toàn văn (lưu ý cập nhật các điều đã được sửa đổi bởi NĐ 87/2020/NĐ-CP, NĐ 07/2025/NĐ-CP nếu có hiệu lực) |
| `tt-04-2020-tt-btp.md` | **Thông tư số 04/2020/TT-BTP** (28/05/2020) của Bộ Tư pháp hướng dẫn chi tiết thi hành Luật Hộ tịch và NĐ 123/2015 | `vbpl.vn` / Bộ Tư pháp | Toàn văn (quy định chi tiết về ủy quyền, Giấy xác nhận tình trạng hôn nhân, cải chính/thay đổi hộ tịch, khai sinh/kết hôn lại) |
| `tt-85-2019-tt-btc-trich.md` | **Thông tư số 85/2019/TT-BTC** (29/11/2019) và **TT 106/2021/TT-BTC** sửa đổi | `vbpl.vn` / Bộ Tài chính | Các điều khoản quy định về **Lệ phí hộ tịch** và đối tượng được **miễn lệ phí** |
| `luat-hngd-2014-trich.md` | **Luật Hôn nhân và Gia đình số 52/2014/QH13** (19/06/2014) | `vbpl.vn` | Chương II (Điều 8–16 về điều kiện kết hôn, thẩm quyền và các trường hợp cấm kết hôn) |

---

## 2. Quy chuẩn định dạng Markdown để Chunking chính xác

Để pipeline Ingestion tự động cắt chunk đúng ranh giới điều luật và điền chính xác cột `muc` trong bảng `tai_lieu_chunk`:

1. Dùng `#` (H1) cho tiêu đề và thông tin hiệu lực của văn bản.
2. Dùng `##` (H2) cho từng **Điều** (ví dụ: `## Điều 15. Trách nhiệm đăng ký khai sinh`).
3. Không tách rời các khoản của một điều ngắn (< 600 token); nếu một điều quá dài (> 700 token), tách theo từng khoản nhưng giữ tiêu đề điều làm prefix.
4. Giữ nguyên số hiệu Điều, Khoản, Điểm và văn phong pháp quy gốc — **không tự ý diễn giải lại** văn bản luật.

### Ví dụ mẫu cấu trúc file `luat-ho-tich-2014.md`

```markdown
# Luật Hộ tịch số 60/2014/QH13

- **Số hiệu:** `60/2014/QH13`
- **Cơ quan ban hành:** Quốc hội nước CHXHCN Việt Nam
- **Ngày ban hành:** 20/11/2014 | **Hiệu lực:** 01/01/2016
- **Nguồn:** https://vbpl.vn

## Điều 15. Trách nhiệm đăng ký khai sinh

1. Trong thời hạn 60 ngày kể từ ngày sinh con, cha hoặc mẹ có trách nhiệm đăng ký khai sinh cho con; trường hợp cha, mẹ không thể đăng ký khai sinh cho con thì ông hoặc bà hoặc người thân thích khác hoặc cá nhân, tổ chức đang nuôi dưỡng trẻ em có trách nhiệm đăng ký khai sinh cho trẻ em.
2. Công chức tư pháp - hộ tịch thường xuyên kiểm tra, đôn đốc việc đăng ký khai sinh cho trẻ em trên địa bàn trong thời hạn quy định; trường hợp cần thiết thì thực hiện đăng ký khai sinh lưu động.

## Điều 16. Thủ tục đăng ký khai sinh

1. Người đi đăng ký khai sinh nộp tờ khai theo mẫu quy định và giấy chứng sinh cho cơ quan đăng ký hộ tịch...
```

---

## 3. Kiểm tra trước khi nạp vào PostgreSQL

- [ ] Văn bản lấy từ nguồn chính thống (`vbpl.vn` hoặc `vanban.chinhphu.vn`), ghi rõ ngày kiểm tra hiệu lực.
- [ ] Không chứa lỗi mã hóa font tiếng Việt (UTF-8 chuẩn, không dính ký tự rác từ PDF scan).
- [ ] Đã gắn metadata `nguon_loai = 'phap_luat'` và `ma_thu_tuc = NULL` (hoặc ánh xạ nếu gắn riêng) khi nạp vào bảng `tai_lieu_chunk`.
