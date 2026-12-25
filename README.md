# Thực phẩm sạch

**Đề tài:** Quản lý bán hàng và kho bằng phần mềm doanh nghiệp

[Mở website Thực phẩm sạch trên GitHub Pages](https://vinhdo-0201.github.io/thuc-pham-sach/)

[Đăng nhập quản trị và nhân viên](https://vinhdo-0201.github.io/thuc-pham-sach/quan-tri/)

Giao diện cửa hàng và trang quản trị chạy trực tiếp trong `docs/` trên GitHub Pages. Sau khi sửa giao diện trong `public/`, chạy `node local/build-pages.mjs`, kiểm tra và commit cả thư mục `docs/`. Dịch vụ API và D1 triển khai riêng. Khi thay đổi API, triển khai máy chủ tương thích trước khi phát hành giao diện. GitHub Pages không chứa cơ sở dữ liệu hoặc mật khẩu.

Trên GitHub Pages, phiên được cấp sau khi máy chủ xác thực và chỉ được lưu trong tab hiện tại, tối đa 8 giờ. Chọn Đăng xuất để thu hồi phiên trên máy chủ. Bản chạy cục bộ vẫn dùng cookie HttpOnly. Đăng nhập quản trị bằng email ở đường dẫn quản trị, khách hàng dùng tên tài khoản hoặc số điện thoại ở gian hàng.

## 1. Giới thiệu

Thực phẩm sạch là website bán thực phẩm trực tuyến, kết hợp gian hàng dành cho khách với phần mềm quản lý bán hàng và kho dành cho cửa hàng. Mục tiêu của đề tài là quản lý hàng hóa, theo dõi nhập xuất tồn, xử lý đơn đặt hàng và tổng hợp tình hình kinh doanh tại một nơi.

Gian hàng có các nhóm rau củ, trái cây, thịt tươi, hải sản, thịt hộp, trứng và ngũ cốc. Người dùng có thể xem sản phẩm, giá, quy cách đóng gói, tìm kiếm theo tên và lọc theo danh mục.

## 2. Chức năng chính

### Khách hàng

- Đăng ký, đăng nhập bằng tên tài khoản hoặc số điện thoại.
- Tìm kiếm, xem chi tiết sản phẩm, thêm vào giỏ và cập nhật số lượng.
- Đặt hàng, nhập thông tin nhận hàng, thanh toán COD hoặc bằng ví cửa hàng.
- Theo dõi trạng thái đơn, xem số dư và lịch sử giao dịch ví.

### [Dạo chợ 3D](https://vinhdo-0201.github.io/thuc-pham-sach/cho-3d/)

Nếu iPhone bị văng ngay khi mở cảnh 3D, hãy [đặt lại về Mượt](https://vinhdo-0201.github.io/thuc-pham-sach/cho-3d/?quality=low) trong cùng trình duyệt. Liên kết này chỉ đổi chất lượng đồ họa. Trên màn hình cảm ứng, mức Cao chỉ áp dụng cho lần mở hiện tại.

Ở vai **Người mua**, chọn **Lấy xe đẩy** hoặc nhấn **G** để nhân vật đến bãi bên cạnh bảo vệ. Bạn cũng có thể bấm trực tiếp vào dãy xe. Chọn **Trả xe** hoặc nhấn **G** lần nữa để đưa xe về bãi. Nhấn **Esc** để dừng tự đi. Đổi vai hoặc về lối vào sẽ trả xe. Các món đã chọn vẫn còn trong giỏ thử.

**Xem TV** hoặc phím **T** mở TV phía trên quầy Trái cây. Kéo hoặc vuốt lên để nhìn trần, kéo xuống để cúi, nhấn **Home** để về góc dọc mặc định. Chọn **0,5×**, **1×**, **2×** hoặc **3×** ở mép trên để đổi tốc độ mô phỏng. TV và nhạc luôn chạy ở tốc độ thường.

Chọn **Nhân viên → Thêm nhạc & video → Phát chung qua GitHub**. Nhấn [Đăng nhạc](https://github.com/vinhdo-0201/thuc-pham-sach/upload/main/docs/media/music) hoặc [Đăng video](https://github.com/vinhdo-0201/thuc-pham-sach/upload/main/docs/media/tv), lưu vào nhánh `main` bằng tài khoản có quyền ghi rồi bấm **Làm mới** sau khi GitHub Pages cập nhật. Các tệp này công khai. Phần **Chỉ trên máy này** cho phép thử tệp riêng trong trình duyệt.

TV tự thử chuyển định dạng khi tệp gốc không hiện hình. Để phát nhanh trên nhiều thiết bị, ưu tiên MP4 H.264/AAC. Xem [cách xử lý video HEVC, MKV, AVI và MOV](NANG-CAP-3D.md#video-trên-tv-3d).

Nhạc chỉ nghe được khi nhân vật ở trong siêu thị. Càng gần TV, âm lượng càng lớn. Nếu trình duyệt chưa cho phát tự động, chọn **TV & nhạc → Nhạc nền → Phát**.

[Góc máy, bốn mẫu áo MU, TV, MP3 và hướng dẫn cho quản trị viên](NANG-CAP-3D.md)

Chọn **Vào siêu thị** để đi qua cửa kính tự động. Nhấn **V** để nhìn từ trên cao và chọn điểm đến, hoặc nhấn **M** để mở danh sách các quầy. Chín khách tự đi mua sắm, lấy hàng, xếp hàng ở máy tính tiền và mang túi ra cửa trước. Khi chạm dải gạch vàng ở mép đường, khách tự động biến mất. Khách mới đi vào từ làn bên kia. Người chơi dừng tại mép đường ở cả hai vai và có thể đi ngược vào.

- **Theo dõi khách** hoặc phím **K** đưa máy quay đến cạnh một khách đang mua sắm. Xem khách với tay lấy từng món trên kệ, xem hàng và bỏ vào giỏ. Ở quầy tính tiền, khách đặt từng món lên băng chuyền, thu ngân quét mã và đóng túi. Màn hình ghi số món đã quét và tổng tiền. Khách chạm thẻ rồi xách túi đi ra.
- Chọn **0,5×** ở bộ chọn tốc độ để xem chậm, **Khách tiếp theo** để đổi người hoặc **Esc** để về nhân vật của mình. Chế độ xem chậm áp dụng cho cả mô phỏng. Vị trí của người chơi được giữ nguyên.
- **Người mua** có thể chạm vào quầy để chọn món, xem giỏ và đặt đơn thử.
- **Nhân viên → Nhập hàng** đưa nhân viên qua cửa sau đến xe tải. Chọn quầy, nhập số lượng theo phiếu rồi bấm **Kiểm hàng tại xe**. Ghi số thực giao gồm cả hàng hỏng, sau đó ghi riêng số hỏng. **Khớp tất cả** chỉ điền những ô thực giao còn trống.
- **Đối chiếu phiếu** tách hàng thiếu, hỏng và hàng tốt giao dư. Ví dụ, phiếu 8 gói, giao 6, hỏng 1 thì nhận 5. Chọn **Nhận thùng và đưa lên quầy** để tự di chuyển. Dùng phím di chuyển để tự bê hoặc chọn **Tự đi** để tiếp tục. Hàng chỉ cộng một lần khi đặt xuống kệ. Nhấn Esc để hủy trước khi đặt. Nếu cả chuyến không có sản phẩm đạt, có thể lưu phiếu từ chối.
- **Kiểm kê** liệt kê phiếu chờ, toàn bộ phiếu đã nhập và các lần kiểm kê. Chọn **Đến quầy kiểm kê** trên một phiếu hoặc chọn **Kiểm cả quầy**. Đếm lượng còn trên kệ, bao gồm dự trữ và trừ phần khách tự động đã cầm. Nếu lệch sổ, chọn lý do trước khi xác nhận. Kiểm kê cả quầy được ghi riêng, mỗi phiếu nhập có một lần đối chiếu theo phiếu.
- **Nhật ký** hiển thị 60 giao dịch gần nhất. Sổ nhập và kiểm kê lưu riêng trong tab. Khi khách tự động lấy một món, mô hình trừ một đơn vị trên kệ. Khi khách thanh toán, doanh thu ghi một lần. Hàng đang cầm chưa thanh toán quay lại kệ nếu tải lại trang.
- **Kệ hàng** hiển thị từng đơn vị theo đúng mã sản phẩm. Khi số lượng lớn hơn số chỗ trưng bày, biển quầy và phiếu nhập vẫn ghi đủ số lượng.
- **Vào quầy** đưa nhân viên đến sau máy tính tiền. Chọn **Xử lý đơn** để xác nhận, giao hoặc hủy đơn do người chơi đặt. **Rời quầy** đưa nhân viên về lối mua hàng.

Tồn kho, giỏ, doanh thu và đơn thử chỉ lưu trong phiên của tab hiện tại. Các thao tác trong mô phỏng không gửi đơn hoặc thay đổi kho thật. Có thể đặt lại ca trong phần đơn thử.

Dùng WASD để đi, giữ Shift để chạy, kéo để xoay góc nhìn và nhấn E để tương tác. Mở **Chất lượng hình ảnh** ở góc trên bên phải để chọn một trong ba mức.

- **Cân bằng** tự điều chỉnh độ phân giải và bóng đổ khi di chuyển.
- **Cao** ưu tiên độ nét và bóng mềm khi máy hỗ trợ WebGL 2. Mức này cần nhiều bộ nhớ đồ họa hơn.
- **Mượt** giảm số điểm ảnh và tắt bóng đổ theo hướng nắng, vẫn giữ bóng tiếp xúc dưới chân.

Bản WebGL 2 dùng [10 GLB MakeHuman có khung xương và vật liệu PBR](public/ui/models/README.md). Mỗi người trong 9 khách có khuôn mặt, tóc và trang phục riêng. Thu ngân dùng một mẫu riêng có đồng phục xanh. Dung lượng của cả nhóm là 16,49 MiB. Mỗi khách giữ giỏ và lượt thanh toán độc lập, đi theo hai làn ở lối hẹp và giảm tốc trước khi giao nhau. Khi chưa có GLB tương thích hoặc máy đang dùng CPU, nhân vật dùng khớp và chuyển động tính tại chỗ trong `public/ui/people3.js` và `public/ui/life3.js`. Hình học khuôn mặt và bàn tay có nguồn gốc MakeHuman, xem [ghi công và giấy phép](public/ui/lib/HUMAN-CREDITS.txt). Chạy `node --test test/*.test.mjs` để kiểm tra và `node local/build-pages.mjs` để tạo lại thư mục `docs/`.

### Quản trị và nhân viên

- Quản trị viên chọn và sắp xếp tối đa 6 sản phẩm nổi bật ở đầu danh mục, đặt thời gian hiển thị thông báo theo giờ Việt Nam.
- Mục Đề xuất nhập hàng tính số lượng còn thiếu sau khi trừ phần đã giữ cho đơn trực tuyến. Có thể lọc theo kho và tải CSV.
- Nhật ký hoạt động hỗ trợ tìm kiếm, lọc theo khoảng ngày và tải kết quả.

- Quản lý sản phẩm, danh mục, giá nhập, giá bán và mức tồn tối thiểu.
- Lập phiếu nhập, đơn bán, phiếu trả hàng, chuyển kho, kiểm kê.
- Theo dõi đơn đặt trực tuyến từ khi tiếp nhận đến khi giao hoặc hủy đơn.
- Quản lý khách hàng, nhà cung cấp, nhân sự và phân quyền.
- Theo dõi công nợ, thu chi, tồn kho, doanh thu và lợi nhuận gộp.
- Xem báo cáo theo thời gian, kho; in chứng từ và xuất CSV.
- Theo dõi yêu cầu nạp ví và đối soát giao dịch qua SePay khi đã cấu hình ngân hàng.

## 3. Công nghệ sử dụng

| Thành phần | Công nghệ |
| --- | --- |
| Giao diện | HTML, CSS, JavaScript |
| Máy chủ chạy trên máy tính | Node.js |
| Cơ sở dữ liệu cục bộ | SQLite |
| Bản trực tuyến | Vinext, Cloudflare Workers và D1 |
| Quản lý mã nguồn | Git, GitHub |
| Kiểm thử nghiệp vụ | Node.js Test Runner |

## 4. Hướng dẫn chạy trên máy tính

Yêu cầu Node.js từ phiên bản 22.13 trở lên, khuyến nghị Node.js 24 LTS.

1. Tải hoặc clone repository về máy.
2. Mở thư mục dự án bằng Visual Studio Code.
3. Mở Terminal và chạy:

```bash
node local/server.mjs
```

4. Truy cập `http://localhost:3000` để mở gian hàng và `http://localhost:3000/quan-tri` để vào trang quản trị.

Lần chạy đầu tiên khởi tạo hai kho và dữ liệu mẫu. Muốn sử dụng kho trống, chạy `node local/server.mjs --cua-hang-moi`. Hai chế độ lưu dữ liệu riêng để không ảnh hưởng lẫn nhau.

Kiểm thử các chức năng nghiệp vụ:

```bash
node --test test/business.test.mjs test/tour.test.mjs
```

Đổi cổng bằng biến môi trường `PORT`. Có thể đặt thư mục lưu cơ sở dữ liệu thông qua `KHO_THUC_PHAM_DATA`.

## 5. Tài khoản quản trị

Trang quản trị sử dụng email và mật khẩu riêng của cửa hàng. Khách hàng không có quyền vào phần quản lý.

Đối với bản cục bộ chưa có tài khoản, có thể vào **Quản trị → Thiết lập tài khoản quản trị** để tạo tài khoản đầu tiên. Để thiết lập tài khoản chủ cửa hàng từ cấu hình riêng, đặt hai biến môi trường `KTP_ADMIN_EMAIL` và `KTP_ADMIN_PASSWORD`, sau đó chạy:

```bash
node local/configure-admin.mjs
```

Lệnh tạo tệp `.sites-runtime/shop-owner.json`, chứa thông tin xác minh đã băm. Tệp này không được đưa lên kho mã nguồn. Khởi động lại máy chủ sau khi cấu hình. Bản trực tuyến dùng cấu hình riêng `KTP_ADMIN_PROFILE` tương ứng và cần triển khai lại khi thay đổi. Phiên đăng nhập có thời hạn 8 giờ. Tài khoản nhân viên cũ chưa có mật khẩu cần được quản trị viên đặt mật khẩu trước khi đăng nhập.

## 6. Quy trình bán hàng và quản lý kho

- Nhập hàng: lập phiếu, chọn kho và nhà cung cấp, nhập số lượng và giá vốn, sau đó ghi sổ.
- Bán hàng: lập đơn, chọn khách và hàng hóa, ghi nhận số tiền đã thanh toán hoặc công nợ. Hệ thống kiểm tra số lượng khả dụng trước khi ghi sổ.
- Đơn trực tuyến: giữ lượng hàng khi khách đặt; khi giao thành công, tạo chứng từ bán và trừ tồn một lần. Hủy đơn trước khi giao sẽ giải phóng lượng đã giữ và hoàn ví nếu cần.
- Kiểm kê và chuyển kho: đối chiếu tồn thực tế hoặc chuyển hàng giữa hai kho.
- Báo cáo: tổng hợp doanh thu thuần, giá vốn bình quân di động, lợi nhuận gộp, công nợ và lịch sử biến động kho.

Các thao tác ghi sổ được thực hiện trong giao dịch cơ sở dữ liệu và có mã yêu cầu để hạn chế ghi trùng. Chứng từ đã ghi sổ không được sửa dòng hàng trực tiếp.

## 7. Ví dụ thực hành

1. Tạo sản phẩm Mì gạo, mã `DEMO-01`, giá nhập 10.000 đồng, giá bán 18.000 đồng/gói.
2. Lập phiếu nhập 10 gói vào kho trung tâm.
3. Bán 4 gói với tổng tiền 72.000 đồng, khách trả trước 50.000 đồng.
4. Kiểm tra tồn kho còn 6 gói và công nợ 22.000 đồng.
5. Thu nợ phần còn lại, xem lịch sử giao dịch và in phiếu bán.

## 8. Cấu trúc thư mục

| Thư mục / tệp | Nội dung |
| --- | --- |
| `app/`, `worker/` | Các tuyến trang và API bản trực tuyến |
| `public/ui/` | Giao diện gian hàng và trang quản trị |
| `public/food/` | Ảnh sản phẩm |
| `core/business.mjs`, `core/model.mjs` | Quy tắc nghiệp vụ và mô hình dữ liệu |
| `core/repository.mjs` | Đọc, ghi dữ liệu, giao dịch và cập nhật danh mục |
| `core/auth.mjs`, `core/members.mjs` | Tài khoản, phiên đăng nhập và phân quyền |
| `core/api.mjs` | Các API của ứng dụng |
| `drizzle/` | Lược đồ cơ sở dữ liệu |
| `local/` | Máy chủ cục bộ, cấu hình và công cụ đóng gói |
| `test/` | Kiểm thử |

## 9. Dữ liệu và lưu ý

Cơ sở dữ liệu cục bộ nằm trong `data/kho-thuc-pham.sqlite`. Dừng máy chủ trước khi sao lưu hoặc phục hồi thư mục dữ liệu. Bản trực tuyến sử dụng cơ sở dữ liệu riêng; thay đổi trên máy cá nhân không tự đồng bộ lên máy chủ.

Gian hàng có banner riêng cho thịt tươi và đồ hộp. Các mặt hàng mới gồm nạc vai heo, cánh gà, bò hầm đậu đóng hộp và thịt nguội đóng hộp. Cả mười mặt hàng thịt bổ sung đều có ảnh minh họa. Giá ban đầu là giá mẫu. Quản trị viên ghi nhận số lượng thực nhập bằng phiếu nhập trước khi mở bán.

Không đưa mật khẩu, tệp cấu hình riêng hoặc token ngân hàng lên GitHub. Dữ liệu mẫu phục vụ thực hành. Khi sử dụng cho bán hàng thực tế, cần cập nhật giá, tồn kho, hình ảnh, chính sách giao nhận và kiểm tra cấu hình thanh toán.

Phông chữ Inter, Playfair Display và biểu tượng Lucide được sử dụng theo giấy phép đi kèm trong thư mục giao diện.
