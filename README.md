# Tiền Trọ

Công cụ tính tiền phòng trọ hằng tháng cho nhà từ 1 đến 40 phòng, chạy ngay trong trình duyệt điện thoại, không cần tài khoản.

Màn hình chính là ngôi nhà của bạn, vẽ theo đúng số phòng. Cửa sổ tối là chưa ghi số. Đèn mờ là đã có phiếu. Đèn sáng là đã trả. Giấy đỏ dán trên cửa là còn nợ. Ô nào cũng có chữ đi kèm, không chỉ dựa vào màu.

![Nhà trọ mẫu trong tháng 12](docs/man-hinh.jpg)

Trên điện thoại:

<img src="docs/dien-thoai.jpg" width="300" alt="Trên điện thoại">

## Làm được gì

- Ghi số điện nước lần lượt từng phòng, có sẵn số cũ. Gõ số nhỏ hơn tháng trước thì công cụ hỏi: gõ nhầm, đã thay đồng hồ, hay đồng hồ chạy hết vòng số. Số tăng vọt so với trung bình thì phải xác nhận.
- Chia đúng hóa đơn điện: nhập tổng tiền và số kWh trên hóa đơn cả nhà, công cụ chia theo số từng phòng. Tổng thu của các phòng không vượt hóa đơn. Điện dùng chung có thể để chủ nhà trả, chia theo số đã dùng, chia đều hoặc chia theo người.
- Nếu bạn tự đặt giá mỗi kWh, công cụ cảnh báo khi tổng thu vượt hóa đơn đã nhập.
- Nước tính theo m³, theo đầu người hoặc chia hóa đơn.
- Khách vào hoặc ra giữa tháng: tính tiền phòng theo ngày.
- Phiếu từng phòng dạng ảnh PNG có mã VietQR riêng, kèm tin nhắn để dán vào Zalo. Máy có bảng chia sẻ thì chia sẻ thẳng, không thì tải về, một ảnh hoặc cả gói .zip.
- Ghi đã trả, trả một phần, nợ tự chuyển sang tháng sau. Sổ thu theo tháng, lịch sử từng phòng, xuất Excel và CSV.
- Sao lưu và khôi phục bằng một file.

## Dùng ngay

1. Tải file `dist/tien-tro.html`.
2. Mở bằng Chrome, Safari, Edge hoặc Cốc Cốc. Không cần cài gì, không cần mạng.
3. Bấm **Xóa mẫu, nhập nhà của tôi**, chọn số tầng và số phòng.

## Ví dụ

Dữ liệu mẫu có hóa đơn điện cả nhà 2.079.663 đ cho 926 kWh. Phòng P203 ghi điện 2.497 lên 2.589, nước 194 lên 201, tháng trước còn nợ 500.000 đ. Công cụ ra tin nhắn này:

```
Chào Vy, tiền phòng P203 tháng 12/2026:
- Tiền phòng: 2.900.000 đ
- Điện (2.497 → 2.589 = 92 kWh): 206.618 đ
- Nước (194 → 201 = 7 m³): 126.000 đ
- Wifi: 80.000 đ
- Rác: 25.000 đ
- Gửi xe: 100.000 đ
- Nợ tháng trước: 500.000 đ
Tổng cộng: 3.937.618 đ
Hóa đơn điện cả nhà 2.079.663 đ cho 926 kWh, chia theo số điện từng phòng.

Chuyển khoản: Vietcombank 0000000000 CHU NHA MAU
Nội dung: P203 T12 2026
(Dữ liệu mẫu, đừng chuyển tiền)
```

Cách ra tiền điện: 2.079.663 x 92 / 926 = 206.618 đ, bỏ phần lẻ dưới một đồng.

## Giới hạn

- Đây là công cụ tính, không phải tư vấn pháp lý. Quy định về giá điện cho người thuê nhà có thể thay đổi, hãy hỏi đơn vị bán điện nơi bạn ở.
- Bảng giá điện theo bậc chỉ để ước tính khi chưa có hóa đơn. Số điền sẵn lấy theo báo, chưa VAT, và có thể sai với trường hợp của bạn. Bạn sửa được.
- Công cụ không biết tiền đã vào tài khoản hay chưa. Bạn xem ngân hàng rồi tự bấm đã nhận.
- Mỗi phòng có một phiếu mỗi tháng. Nếu đổi khách giữa tháng, hãy thêm một phòng nữa cho khách mới, ví dụ "P101 mới".
- Chỉ ghi số nguyên trên đồng hồ, không ghi số lẻ màu đỏ.
- Nếu tổng số các phòng lớn hơn số trên hóa đơn, tiền được chia lại trong mức hóa đơn, nên phiếu đã gửi trước đó có thể đổi. Công cụ có báo khi gặp trường hợp này.
- Không đồng bộ giữa các máy. Muốn đổi máy thì sao lưu rồi khôi phục.
- Hãy tự quét thử mã QR một lần để chắc đúng tài khoản trước khi gửi cho khách.

## Dữ liệu và riêng tư

Mọi thứ nằm trong trình duyệt của bạn. Trang không gửi gì đi, không có quảng cáo, không đếm lượt xem. Công cụ không hỏi số căn cước hay ảnh giấy tờ của khách, và bạn cũng không nên ghi vào. Xóa dữ liệu trình duyệt là mất sổ, nên hãy sao lưu sau mỗi kỳ thu tiền. File sao lưu không có mật khẩu, hãy cất ở nơi riêng.

## Cho người viết code

```
index.html, style.css   khung trang và giao diện
core.js                 toàn bộ phép tính, không đụng tới giao diện
art.js                  vẽ ngôi nhà bằng SVG
billimage.js            vẽ phiếu lên canvas
app.js                  nối mọi thứ với màn hình
lib/                    VietQR, mã QR, Excel, chuyển động
test/                   kiểm thử phép tính và giao diện
```

```
npm install
npm test
npm run build
```

`npm run build` gộp tất cả thành `dist/tien-tro.html`. Kiểm thử có 12.000 ca chia hóa đơn ngẫu nhiên, kiểm tra tổng không vượt hóa đơn và không có số âm, và đọc lại mã QR trong ảnh phiếu bằng thư viện khác.

## Cách dự án này có thể kiếm tiền

Không có gì bảo đảm sẽ có thu nhập, và giấy phép MIT cho phép người khác sao chép, kể cả để bán. Vài hướng thực tế:

- Nhận cài đặt và nhập dữ liệu ban đầu cho chủ trọ không quen máy tính.
- Làm bản riêng có tên nhà, mẫu phiếu và loại phí theo yêu cầu.
- Bán phần mở rộng riêng, ví dụ đồng bộ nhiều máy hoặc quản lý nhiều nhà.
- Hỗ trợ theo tháng cho người quản lý nhiều dãy trọ.

## Giấy phép

Mã nguồn theo giấy phép MIT. Phông chữ Lexend theo SIL Open Font License, xem `fonts/LICENSE-lexend.txt`. Phần tạo mã QR dùng qrcode-generator của Kazuhiko Arase, giấy phép MIT. "QR Code" là nhãn hiệu của DENSO WAVE INCORPORATED.

---

## English

Tiền Trọ is a monthly billing tool for small Vietnamese boarding houses with 1 to 40 rooms. It is one HTML file that runs offline in the browser, with no account and no server.

The house is the interface: each window shows whether a room has been read, billed or paid. It records meter readings and catches mistakes, splits the electricity invoice so that the rooms never pay more than its total, makes a bill image with a VietQR code for each room, tracks payments and debt, and exports to Excel, CSV and JSON.

Open `dist/tien-tro.html` to use it. For development, run `npm install`, `npm test` and `npm run build`. It is a calculator, not legal advice. MIT licensed.
