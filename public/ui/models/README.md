# Nhân vật của siêu thị 3D

Bản WebGL 2 có **9 khách tự mua hàng và 1 thu ngân**. Ba GLB được tải theo đường dẫn tương đối từ chính trang web. Các khách dùng chung hình học và texture, có bộ xương, đồng hồ chuyển động và giỏ riêng. Mỗi người có chiều cao, màu áo và phụ kiện theo cấu hình trong [market3.js](../market3.js). Số khách trong cửa hàng thay đổi khi có người ra ngoài và có lượt mới vào.

| Tệp | Vai | Cao ở tư thế gốc, kể cả giày và tóc | Dung lượng | Tam giác |
|---|---|---:|---:|---:|
| [customer-female.glb](customer-female.glb) | 5 khách nữ | 1,72 m | 3,07 MiB | 35.594 |
| [customer-male.glb](customer-male.glb) | 4 khách nam | 1,73 m | 3,14 MiB | 34.150 |
| [cashier.glb](cashier.glb) | Thu ngân tự động | 1,71 m | 3,23 MiB | 35.466 |

Tổng cộng 9.901.988 byte. Đây là nhân vật 3D được dựng từ mẫu người trưởng thành MakeHuman. Chúng không mô phỏng danh tính cụ thể. Bản CPU và vai có GLB lỗi dùng hình nhân có khớp dự phòng. Hai vai do người chơi điều khiển tiếp tục dùng bộ khớp gốc cho các thao tác cầm thùng, nhận hàng và kiểm kê.

## Nguồn và quyền sử dụng

- [Dữ liệu MakeHuman hm08](https://github.com/makehumancommunity/makehuman/tree/a8bc2d54ff0ac92e78ff71431b1023eda42bf482/makehuman/data) cung cấp `3dobjs/base.obj`, `rigs/default.mhskel`, `rigs/default_weights.mhw`, hai hình thái `asian-female-young`, `asian-male-young` cùng biểu cảm `mouth-corner-puller`, `eye-left-closure` và `eye-right-closure`. Các tác giả gồm Manuel Bastioni, Data Collection AB, Joel Palmius và Jonas Hauquier.
- [Bộ MakeHuman System Assets](https://static.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html) của MakeHuman Community cung cấp da `young_asian_female`, `young_asian_male`, mắt `high-poly` và `brown`, lông mày `eyebrow004`, mi `eyelashes01`, tóc `bob01`, `ponytail01`, `short01`, đồ mặc `female_casualsuit01`, `male_casualsuit06`, `male_worksuit01`, giày `shoes01` và `shoes05`.
- Tất cả tài nguyên MakeHuman được dùng ở đây đều được phát hành theo [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). Xem [chính sách giấy phép của MakeHuman](https://static.makehumancommunity.org/about/license.html). Danh sách trong `packs/makehuman_system_assets.json` của gói nguồn ghi CC0 cho 14 mục bên trên.
- Dự án tự căn lại tỷ lệ cơ thể, quần áo và màu đồng phục, ghép xương, tạo các clip từ chuyển động mua hàng. Mũ xanh, kính và đồng hồ dùng lại thiết kế có trong [people3.js](../people3.js). Các ảnh và bộ đệm đều được nhúng trong GLB. Không cần kết nối MakeHuman khi chạy.

## Tạo lại GLB từ dữ liệu gốc

Có thể chạy website ngay bằng ba tệp có sẵn. Chỉ cần thực hiện phần này khi muốn thay đổi hình học hoặc xuất lại clip.

1. Tải bản MakeHuman ở commit liên kết bên trên và giải nén bộ System Assets CC0 vào một thư mục khác, bên ngoài repo. SHA-256 của tệp ZIP dùng cho bản này là `b542127a8e25547c7c29c19f2d1d2adb9a664c80396ecd694095dbc8028a0107`.
2. Dùng Node.js 24 và Python 3.12. Bản xuất được kiểm tra với NumPy 2.3.5, SciPy 1.17.0 và Pillow 13.0.0.
3. Chạy các lệnh sau từ gốc dự án với hai đường dẫn đã thay bằng thư mục thực tế. Lệnh đầu ghi đè cả ba GLB trong `public/ui/models/`.

```sh
python -B local/characters/build.py /path/to/makehuman/data /path/to/unpacked-system-assets
node local/build-pages.mjs
node --test test/*.test.mjs
```

Bộ xuất trong [local/characters](../../../local/characters/) đọc trọng số của MakeHuman, chỉnh trang phục theo các đỉnh tham chiếu trong tệp mhclo và lấy mẫu chuyển động ở khoảng 24 khung hình/giây. Mỗi vai có 49 xương. Dấu `marketRig: 1` trên Hips dành riêng cho bộ xương có tỷ lệ và hướng khớp trùng với các khớp điều khiển trong cửa hàng. Không thêm dấu này vào một rig khác. Khi chạy, hệ thống dùng pha bước chân thật, vị trí mặt sàn, hướng nhìn và điểm chạm của từng sản phẩm để hiệu chỉnh kết quả từ AnimationMixer.

## Nếu thay bằng mô hình khác

- GLB 2.0 tự chứa, đơn vị mét, +Y hướng lên, +Z nhìn về trước, gốc ở giữa hai đế giày. Đưa tỉ lệ nút gốc về 1, dùng clip tại chỗ, tránh dịch chuyển gốc theo đường đi. Bộ nạp kiểm tra chiều cao lớn hơn 1,46 và nhỏ hơn 2,06 m với sai số chân dưới 9 cm.
- Mỗi vai khoảng 20–40 nghìn tam giác, ưu tiên ít vật liệu dùng chung, xương da có tối đa 4 trọng số mỗi đỉnh. Mục tiêu tổng 9–15 MiB. Giới hạn 12 MiB mỗi tệp.
- Dùng PNG, JPEG hoặc WebP nhúng. Ưu tiên 1024 px, tối đa 2048 px mỗi chiều. Màu và emissive dùng sRGB. Normal, AO, roughness và metalness dùng dữ liệu tuyến tính. Đóng gói AO, roughness và metalness theo các kênh R, G, B. Giữ UV đúng cho AO. Dùng normal map cho nếp vải, alpha MASK cho tóc. Đặt tên vật liệu có từ Skin, Hair, Fabric hoặc Apron để nhận tinh chỉnh bề mặt.
- Xuất không dùng Draco, Meshopt hoặc KTX2. Bản này không tải bộ giải mã từ mạng. Mọi buffer và ảnh nằm trong GLB.
- Kính và mũ làm con của Head, đồng hồ gắn theo cẳng tay, tạp dề theo thân và hông bằng skin weights. Không gộp hàng hóa, giỏ, thẻ và túi vào GLB. Cảnh quản lý các vật đó theo giao dịch.

## Khớp và chuyển động

Ánh xạ trong [characterSystem3.js](../characterSystem3.js) chấp nhận tiền tố mixamorig. Xương bắt buộc gồm Spine, Head, RightArm → RightForeArm → RightHand và LeftArm → LeftForeArm → LeftHand. Giữ chiều dài tham chiếu bắp tay 0,28 m, cẳng tay 0,265 m. Ngón tay hướng xuống, ngón cái theo +Z khi tay ở tư thế nghỉ. Chỉnh rotation theo XYZ bằng radian nếu trục bàn tay khác. RightEye, LeftEye, Skirt, morph blink hoặc eyeBlinkLeft và eyeBlinkRight là tùy chọn.

| Clip | Vai, cách đồng bộ |
|---|---|
| `idle` | Bắt buộc cho cả ba vai, lặp |
| `walk` | Bắt buộc cho khách, bước tại chỗ |
| `hold_basket` | Khách dừng, tay phải xách giỏ |
| `reach_pick` | Tay trái lấy hàng, tiếp xúc 0,63 s, thả vào giỏ 2,57 s trong chu kỳ 3,06 s |
| `place_on_counter` | Khách đặt từng món lên băng chuyền ở 1,13 s |
| `scan_item` | Thu ngân quét tại 1,845 s và đóng túi tại 2,38 s trong chu kỳ 2,48 s |
| `pay` | Khách chạm thẻ tại 0,58 s sau chu kỳ cuối |
| `carry_bag` | Khách nắm quai tại 1,72 s, rời quầy tại 2,39 s, sau đó lặp bước xách túi |

Khách dùng bảy clip ngoài scan_item. Thu ngân dùng idle và scan_item. Khi thiếu clip tùy chọn, hệ thống chọn idle hoặc walk và tiếp tục giải IK theo tay tham chiếu. Cần thử trực tiếp từng rig để căn tầm với, ánh mắt và góc tay. IK không kéo dài cánh tay ngắn hơn khoảng cách đến món hàng.

## Đưa vào chạy

1. Đặt tệp vào thư mục này rồi chạy `node local/build-pages.mjs` từ gốc repo. Lệnh tạo `public/ui/models3.js`, chép các tên được phép vào `docs/ui/models/` và cập nhật chính sách tải nội bộ. Không sửa độc lập bản trong docs.
2. Chạy `node --test test/*.test.mjs` và `node local/server.mjs`. Mở [siêu thị cục bộ](http://localhost:3000/cho-3d.html), nhấn K và xem ở 0,5×. Thử cả ba mức đồ họa, đổi ngày đêm, chuyển vai và quay lại. Nếu một vai không đạt, xem cảnh báo trong Console. Khi bỏ một GLB đã phát hành, bỏ cả bản sao trong docs rồi chạy lại lệnh build.
3. Khi phát hành, đưa cả mã nguồn, tệp được cấp phép, danh sách sinh ra và bản docs lên cùng commit. Kiểm tra tải khi chạy dưới đường dẫn con. Kiểm tra cả số lượng hàng trên kệ và số tiền POS sau mỗi lượt quét.

Three.js [r180](https://github.com/mrdoob/three.js/tree/r180) được lưu cục bộ theo [giấy phép MIT](../lib/THREE-LICENSE.txt). Các tệp bổ sung là three.module.min.js, GLTFLoader, BufferGeometryUtils, SkeletonUtils và RoomEnvironment. Các import của phần mở rộng đã được đổi sang đường dẫn tương đối. Bộ nạp GLB và bộ dựng Three chỉ tải khi có model, dùng chung bộ đệm độ sâu với WebGL 2 của cửa hàng. Bóng động dùng hình nhân khớp gốc làm đại diện. Bản CPU không tải GLB.
