# 📝 Nghiên cứu Repo `vietnamese-provinces-database` và Đánh giá Khả năng Áp dụng cho Dự án

Tài liệu này tổng hợp kết quả nghiên cứu về kho lưu trữ dữ liệu địa giới hành chính Việt Nam [vietnamese-provinces-database](https://github.com/thanglequoc/vietnamese-provinces-database) của tác giả **thanglequoc** (phiên bản v4.0.0 phát hành tháng 6/2026) và đánh giá khả năng tích hợp, nâng cấp cho dự án Bản đồ số Di tích Lịch sử Hà Nam.

---

## 1. Tổng quan về Repo `vietnamese-provinces-database`

Đây là một bộ dữ liệu hoàn chỉnh, chuẩn hóa và được cập nhật liên tục về các đơn vị hành chính Việt Nam (cấp Tỉnh, cấp Quận/Huyện, cấp Phường/Xã) dựa trên danh mục chính thức của **Tổng cục Thống kê Việt Nam (GSO)** và các nghị quyết điều chỉnh địa giới mới nhất (như Nghị quyết 30/2026/QH16).

### Các điểm nổi bật:
*   **Đa dạng định dạng**: Hỗ trợ xuất dữ liệu sẵn cho MySQL, PostgreSQL (PostGIS), SQL Server, Oracle (dạng file SQL insert) và cả Redis, MongoDB, JSON.
*   **Dữ liệu GIS chuẩn xác**: Cung cấp tùy chọn cài đặt GIS (Add-on) chứa dữ liệu ranh giới địa lý (đường đa giác - Polygon/MultiPolygon) cho toàn bộ các tỉnh/thành phố và hơn 3.300 xã/phường/thị trấn.
*   **Nguồn gốc dữ liệu**: Ranh giới GIS được số hóa và kiểm chứng từ **Bản đồ tham chiếu đơn vị hành chính Việt Nam** thuộc Nhà xuất bản Tài nguyên – Môi trường và Bản đồ Việt Nam (Bộ TN&MT).
*   **Chuẩn hóa thông tin**:
    *   Mã hóa (Code) theo chuẩn Tổng cục Thống kê (GSO).
    *   Bổ sung tên tiếng Anh chuẩn, tên không dấu (slug / code name).
    *   Phân loại rõ ràng loại đơn vị hành chính (Phường, Xã, Thị trấn, Tỉnh, Thành phố...).

---

## 2. Cấu trúc GIS trong Repo `vietnamese-provinces-database`

Phần dữ liệu không gian (GIS) của repo được thiết kế rất tối ưu cho truy vấn hiệu năng cao:

### 2.1. Cấu trúc bảng GIS
Repo cung cấp hai bảng chính cho dữ liệu không gian:
1.  **`gis_provinces`**: Ranh giới địa lý cấp Tỉnh.
2.  **`gis_communes` (hoặc `gis_wards`)**: Ranh giới địa lý cấp Xã/Phường.

Mỗi bảng đều chứa hai trường dữ liệu hình học (Geometry) với hệ tọa độ **WGS 84 (SRID 4326)**:
*   **`bbox` (Bounding Box - kiểu Polygon)**: Là hình chữ nhật nhỏ nhất bao quanh toàn bộ xã/tỉnh đó. Được dùng để lọc nhanh (Pre-filtering) thông qua các phép toán so sánh bao cảnh (ví dụ: toán tử `&&` trong PostgreSQL) trước khi thực hiện các phép tính toán phức tạp.
*   **`geom` (Full Boundary - kiểu MultiPolygon)**: Đa giác chi tiết mô tả chính xác ranh giới của xã/tỉnh, phục vụ việc vẽ biên giới hành chính lên bản đồ hoặc kiểm tra điểm nằm trong đa giác chính xác (`ST_Contains`).

### 2.2. Tổ chức GeoJSON tĩnh
Bên cạnh cơ sở dữ liệu SQL, repo cung cấp sẵn cấu trúc thư mục GeoJSON tiện dụng tại `json/geojson/`:
```text
geojson/
  └── {province_code}_{province_code_name}/
        ├── {province_code}_{province_code_name}.geojson  # Ranh giới tỉnh
        └── wards/
              └── {ward_code}_{ward_code_name}.geojson    # Ranh giới từng xã
```

---

## 3. So sánh với hệ thống hiện tại của dự án

| Đặc điểm | Hệ thống hiện tại | Giải pháp từ Repo `vietnamese-provinces-database` |
| :--- | :--- | :--- |
| **Nguồn dữ liệu địa giới** | Cào tự động (crawl) từ **OpenStreetMap (OSM)** thông qua Overpass API hoặc Nominatim. | Dữ liệu chính thống được biên tập từ bản đồ tham chiếu của **Bộ Tài nguyên và Môi trường**. |
| **Độ tin cậy & Tốc độ nạp** | Tự cào bằng script Node.js. Chậm, dễ bị rate limit và phụ thuộc vào chất lượng cộng đồng vẽ trên OSM (đôi khi bị thiếu ranh giới hoặc ranh giới bị lệch). | Có sẵn tệp SQL insert hoặc file GeoJSON tĩnh tải về trực tiếp. Rất nhanh và chính xác 100% theo các nghị định chính phủ. |
| **Kiểu lưu trữ trong DB** | Lưu cột kiểu `JSON` (`boundary_data`) trong bảng `administrative_units`. | Lưu kiểu dữ liệu hình học gốc (`geometry` / `MultiPolygon` với SRID 4326). |
| **Cách truy vấn điểm nằm trong xã** | Sử dụng thuật toán **Ray-Casting** viết bằng mã nguồn PHP (`GeoService::isPointInPolygon`) duyệt qua mảng tọa độ JSON. | Sử dụng các hàm không gian của hệ quản trị cơ sở dữ liệu (`ST_Contains`, `ST_Within`) kết hợp với **Spatial Index** và Bounding Box. |
| **Hiệu năng truy vấn không gian** | Chậm khi số lượng xã tăng lên hoặc đa giác có quá nhiều đỉnh (phải lặp qua mảng tọa độ bằng PHP). | Cực kỳ nhanh nhờ Spatial Index (chỉ mục không gian) chạy trực tiếp ở tầng Database. |

---

## 4. Đánh giá Khả năng Áp dụng & Đề xuất Nâng cấp

Repo này **cực kỳ hữu ích** và có thể giải quyết triệt để các hạn chế hiện tại của dự án:

### 🚀 Đề xuất 1: Sử dụng GeoJSON của repo để thay thế cơ chế cào OSM tự động
*   **Cách làm**: Thay vì dùng các file script `scripts/fetch_geojson.cjs` để cào từng xã từ OpenStreetMap (vốn rất không ổn định), chúng ta có thể tải trực tiếp các file GeoJSON của tỉnh Hà Nam (Mã tỉnh: `35`) từ thư mục `json/geojson/35_ha_nam/wards/` của repo này rồi nạp trực tiếp vào cơ sở dữ liệu.
*   **Lợi ích**: Ranh giới chính xác tuyệt đối, dữ liệu sạch, không lo bị chặn API khi chạy seed.

### 🚀 Đề xuất 2: Nâng cấp cơ chế kiểm tra không gian bằng Spatial Query (MySQL 8.0+)
*   **Cách làm**:
    1.  Chuyển đổi kiểu dữ liệu cột `boundary_data` trong bảng `administrative_units` từ `JSON` sang kiểu `MULTIPOLYGON` và bật chỉ mục không gian `SPATIAL INDEX`.
    2.  Trong `GeoService.php`, thay thế thuật toán Ray-Casting chạy bằng PHP bằng truy vấn MySQL sử dụng hàm `ST_Contains` hoặc `ST_Within`:
        ```sql
        SELECT id FROM administrative_units 
        WHERE ST_Contains(boundary_data, ST_GeomFromText('POINT(lng lat)', 4326)) 
        LIMIT 1;
        ```
*   **Lợi ích**: Tối ưu hóa hiệu năng phía máy chủ, code gọn gàng hơn và tận dụng tối đa sức mạnh của MySQL 8.0.

### 🚀 Đề xuất 3: Chuẩn bị mở rộng quy mô dự án ra nhiều tỉnh thành (Scale-up)
*   **Cách làm**: Khi dự án có nhu cầu mở rộng từ Hà Nam ra các tỉnh lân cận hoặc toàn quốc, bộ dữ liệu SQL có sẵn của repo này sẽ giúp chúng ta khởi tạo danh mục hành chính toàn quốc chỉ trong vài giây thông qua việc import file SQL của MySQL/PostgreSQL mà không cần viết thêm bất kỳ công cụ cào dữ liệu nào.
