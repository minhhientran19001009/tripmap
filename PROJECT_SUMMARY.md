# 🗺️ Tài liệu Tổng hợp Dự án: Bản đồ số Di tích Lịch sử Hà Nam (BusinessMap)

Tài liệu này cung cấp cái nhìn toàn diện về kiến trúc, cấu trúc cơ sở dữ liệu, các chức năng cốt lõi, thuật toán sử dụng và cấu trúc thư mục của dự án **Bản đồ số Di tích Lịch sử Hà Nam**.

---

## 1. Giới thiệu chung
Dự án (ban đầu có tên phát triển là **BusinessMap** và sau đó được chuyển đổi mục tiêu sang **Bản đồ Di tích Lịch sử**) là một nền tảng bản đồ số chuyên dụng. Dự án cho phép số hóa, quản lý, tra cứu và hiển thị trực quan các địa điểm di tích lịch sử (đình, đền, chùa, nhà thờ, chiến trường cổ...) trên địa bàn tỉnh Hà Nam theo từng đơn vị hành chính cấp Phường/Xã.

Hệ thống được thiết kế dưới dạng **Single Page Application (SPA)** ở phía client để mang lại trải nghiệm mượt mà, kết hợp với trang quản trị mạnh mẽ ở phía admin để cập nhật dữ liệu thời gian thực.

---

## 2. Kiến trúc Công nghệ

Hệ thống được xây dựng theo mô hình tách biệt **Frontend** và **Backend (API + Admin Panel)**:

### 2.1. Frontend (SPA)
*   **Trình đóng gói & Môi trường**: [Vite](https://vite.dev/) + [TypeScript](https://www.typescriptlang.org/) đảm bảo tốc độ phản hồi nhanh và mã nguồn chặt chẽ.
*   **Thư viện Bản đồ**: [Leaflet.js](https://leafletjs.com/) phục vụ việc render bản đồ, vẽ ranh giới hành chính và quản lý marker di tích.
    *   Sử dụng plugin `leaflet.markercluster` để gom nhóm các di tích khi thu nhỏ bản đồ, tránh quá tải giao diện.
    *   Tích hợp bản đồ nền phong phú: Google Roadmap, Google Satellite, OpenStreetMap và bản đồ tinh giản (Google Clean Roadmap).
*   **Giao diện & Hiệu ứng**:
    *   [Tailwind CSS](https://tailwindcss.com/) phục vụ thiết kế giao diện đáp ứng (responsive), giao diện kính mờ (glassmorphism) và các hiệu ứng chuyển động.
    *   [Swiper.js](https://swiperjs.com/) để dựng thanh trượt Carousel hiển thị danh sách các di tích nổi bật dưới đáy màn hình.
    *   [Driver.js](https://driverjs.com/) cung cấp tính năng hướng dẫn (Interactive Tour) tự động kích hoạt cho người dùng mới truy cập lần đầu.
*   **Không gian 360°**:
    *   [Pannellum](https://pannellum.org/) làm trình xem ảnh toàn cảnh 360 độ (Panorama) được nhúng trực tiếp. Hỗ trợ xem các cảnh tải lên cục bộ hoặc thông qua các iframe liên kết ngoài, cho phép chuyển đổi giữa nhiều góc nhìn khác nhau trong cùng một di tích.
*   **Dịch vụ thời tiết**:
    *   [Open-Meteo API](https://open-meteo.com/) được tích hợp nhằm hiển thị thời gian thực nhiệt độ, độ ẩm và sức gió tại khu vực Phủ Lý, Hà Nam.

### 2.2. Backend (API & Admin Dashboard)
*   **Framework chính**: [Laravel Framework](https://laravel.com/) (PHP) làm nền tảng xử lý logic nghiệp vụ và cung cấp RESTful API cho frontend.
*   **Trang quản trị (Admin Panel)**: [Filament v3](https://filamentphp.com/) hỗ trợ xây dựng giao diện quản lý dữ liệu di tích, thời kỳ lịch sử và đơn vị hành chính cực kỳ nhanh chóng và bảo mật.
*   **Cơ sở dữ liệu**: MySQL lưu trữ thông tin có cấu trúc và tọa độ không gian địa lý.

---

## 3. Cấu trúc Cơ sở dữ liệu (Database Schema)

Hệ thống bao gồm các bảng dữ liệu cốt lõi sau:

### 3.1. Bảng `provinces` (Tỉnh/Thành phố toàn quốc)
Lưu trữ danh sách 34 tỉnh thành Việt Nam phục vụ việc phân cấp quản lý địa giới.
*   `id`: Khóa chính.
*   `code`: Mã tỉnh (ví dụ: `01` - Hà Nội, `37` - Ninh Bình...).
*   `name`: Tên tỉnh (Hà Nội, Ninh Bình).
*   `full_name`: Tên đầy đủ (Thành phố Hà Nội, Tỉnh Ninh Bình).
*   `code_name`: Tên không dấu dạng snake_case.
*   `latitude`, `longitude`: Tọa độ trung tâm tỉnh (trung vị của các xã phường thuộc tỉnh).

### 3.2. Bảng `historical_periods` (Thời kỳ lịch sử / Triều đại)
Lưu trữ thông tin về các giai đoạn lịch sử gắn liền với các di tích (ví dụ: Triều Lý, Triều Trần, Triều Hậu Lê, Triều Nguyễn...).
*   `id`: Khóa chính.
*   `name`: Tên thời kỳ.
*   `slug`: Đường dẫn thân thiện (ví dụ: `trieu-ly`).
*   `description`: Mô tả chi tiết về đặc điểm và bối cảnh lịch sử của thời kỳ đó.

### 3.3. Bảng `administrative_units` (Đơn vị hành chính cấp xã)
Lưu trữ thông tin địa giới hành chính của hơn 3300 xã/phường/thị trấn trên toàn quốc Việt Nam.
*   `id`: Khóa chính.
*   `code`: Mã xã/phường GSO unique.
*   `name`: Tên đơn vị hành chính (ví dụ: Phường Minh Khai, Xã Tiên Sơn...).
*   `type`: Phân loại (Phường, Xã, Thị trấn).
*   `latitude`, `longitude`: Tọa độ trung tâm của xã.
*   `link`: Liên kết Google Maps.
*   `province_code`: Khóa ngoại liên kết với `provinces.code`.
*   `district_name`: Tên quận/huyện quản lý.
*   `boundary_data`: Cột kiểu dữ liệu JSON, lưu GeoJSON Polygon hoặc MultiPolygon ranh giới địa lý.

### 3.4. Bảng `relics` (Di tích lịch sử)
Bảng chứa thông tin cốt lõi về các di tích.
*   `id`: Khóa chính.
*   `name`: Tên di tích (ví dụ: Chùa Tam Chúc, Đền Trần Thương...).
*   `relic_category`: Cấp xếp hạng (`special_national` - Quốc gia đặc biệt, `national` - Quốc gia, `provincial` - Cấp tỉnh).
*   `relic_type`: Loại hình di tích (`pagoda` - Chùa, `temple` - Đền, `church` - Nhà thờ, `citadel` - Thành cổ, `battleground` - Chiến trường, `other` - Khác).
*   `historical_period_id`: Khóa ngoại liên kết tới bảng `historical_periods`.
*   `construction_year`: Năm hoặc thời điểm khởi dựng (ví dụ: Thế kỷ XVII).
*   `approved_year`: Năm được cấp bằng công nhận xếp hạng di tích.
*   `address`: Địa chỉ chi tiết.
*   `lat`, `lng`: Tọa độ địa lý chính xác phục vụ hiển thị trên bản đồ số.
*   `image`: Đường dẫn tới ảnh đại diện của di tích (được lưu trong thư mục Storage).
*   `administrative_unit_id`: Khóa ngoại liên kết tới bảng `administrative_units`.
*   `status`: Trạng thái hoạt động (`active` - Mở cửa hoạt động, `maintenance` - Đang trùng tu).
*   `description`: Nội dung mô tả chi tiết và câu chuyện lịch sử của di tích.
*   `images_360`: Cột dạng JSON, lưu danh sách các cảnh ảnh 360 độ.

### 3.5. Mối quan hệ giữa các bảng (Relations)
```mermaid
erDiagram
    HISTORICAL_PERIODS ||--o{ RELICS : "has"
    PROVINCES ||--o{ ADMINISTRATIVE_UNITS : "contains"
    ADMINISTRATIVE_UNITS ||--o{ RELICS : "contains"
    
    RELICS {
        int id PK
        string name
        string relic_category
        string relic_type
        int historical_period_id FK
        string construction_year
        int approved_year
        string address
        decimal lat
        decimal lng
        string image
        int administrative_unit_id FK
        string status
        text description
        json images_360
    }
    
    HISTORICAL_PERIODS {
        int id PK
        string name
        string slug
        text description
    }

    PROVINCES {
        int id PK
        string code UK
        string name
        string full_name
        string code_name
        decimal latitude
        decimal longitude
    }
    
    ADMINISTRATIVE_UNITS {
        int id PK
        string code UK
        string name
        string type
        decimal latitude
        decimal longitude
        string province_code FK
        string district_name
        json boundary_data
    }
```

---

## 4. Các RESTful API Endpoints chính

Frontend giao tiếp với Backend thông qua các API sau (được khai báo tại `admin-laravel/routes/api.php`):

### 4.1. Lấy danh sách di tích
*   **Endpoint**: `GET /api/relics`
*   **Mô tả**: Trả về toàn bộ danh sách các di tích có trạng thái `active` kèm thông tin triều đại lịch sử liên quan.
*   **Dữ liệu trả về**: Mảng các di tích được định dạng gọn nhẹ, chuẩn hóa đường dẫn ảnh đại diện và ảnh không gian 360 độ.

### 4.2. Lấy danh sách tỉnh thành
*   **Endpoint**: `GET /api/provinces`
*   **Mô tả**: Trả về danh sách 34 tỉnh thành toàn quốc bao gồm mã tỉnh, tên, tên đầy đủ và tọa độ trung tâm tỉnh.

### 4.3. Lấy danh sách xã phường theo tỉnh
*   **Endpoint**: `GET /api/provinces/{code}/wards`
*   **Mô tả**: Trả về danh sách xã phường thuộc tỉnh có mã `{code}`. Dữ liệu trả về được tối giản (không chứa cột `boundary_data` nặng nề) để frontend load cực nhanh.

### 4.4. Lấy chi tiết xã phường (Lazy Load Boundary)
*   **Endpoint**: `GET /api/administrative-units/{id}`
*   **Mô tả**: Trả về thông tin chi tiết và dữ liệu ranh giới địa lý GeoJSON (`boundary_data`) của một xã phường cụ thể để vẽ lên bản đồ.

### 4.5. API phục vụ File tĩnh (Storage)
*   **Endpoint**: `GET /api/storage/{path}`
*   **Mô tả**: Proxy serve ảnh tĩnh từ thư mục lưu trữ private lên web, tự động đính kèm CORS header để cho phép frontend gọi ảnh WebGL (để hiển thị ảnh 360 độ bằng thư viện Pannellum mà không bị trình duyệt chặn CORS).

### 4.6. Lấy danh sách đơn vị hành chính (Tương thích ngược)
*   **Endpoint**: `GET /api/administrative-units`
*   **Mô tả**: Trả về danh sách đơn vị hành chính của tỉnh Ninh Bình mặc định (code `37`) kèm đầy đủ GeoJSON ranh giới để đảm bảo tương thích ngược với các phiên bản frontend cũ.

---

## 5. Các Thuật toán & Cơ chế Cốt lõi

### 5.1. Thuật toán Ray-Casting (Phát hiện điểm trong đa giác)
Khi quản trị viên nhập tọa độ (Vĩ độ, Kinh độ) cho di tích trong Filament Admin Panel, hệ thống sẽ tự động xác định xem di tích đó thuộc địa phận của Phường/Xã nào để gán khóa ngoại `administrative_unit_id` tự động.

Thuật toán được cài đặt tại `App\Services\GeoService::isPointInPolygon` theo nguyên lý Ray-Casting: Bắn một tia ngang từ điểm cần kiểm tra và đếm số lần cắt các cạnh của đa giác ranh giới. Nếu số lần cắt là số lẻ, điểm đó nằm trong đa giác.
*   Hỗ trợ tốt cả ranh giới dạng **Polygon** và **MultiPolygon** (cho các xã bị chia cắt địa lý hoặc có các đảo nhỏ).

### 5.2. Quản lý Vòng đời Tệp tin Tự động (File Lifecycle Cleanup)
Bằng cách lắng nghe các sự kiện của Eloquent Model (`saving`, `deleting`) trong `App\Models\Relic`, hệ thống tự động:
1.  Xóa các ảnh 360 độ cũ trên đĩa cứng khi quản trị viên thay đổi nguồn ảnh hoặc xóa bớt ảnh trong Repeater.
2.  Xóa toàn bộ các tệp tin đa phương tiện liên quan (ảnh đại diện, tất cả ảnh 360 độ tải lên) khỏi đĩa Storage khi xóa hoàn toàn bản ghi di tích khỏi hệ thống, tránh lãng phí dung lượng lưu trữ trên server.

---

## 6. Cấu trúc Thư mục Dự án

```text
TripMap/
├── index.html                    # Giao diện chính của ứng dụng Frontend SPA
├── package.json                  # Cấu hình dependencies frontend (Leaflet, Swiper, v.v.)
├── tsconfig.json                 # Cấu hình TypeScript compiler
├── vite.config.ts                # Cấu hình build frontend bằng Vite
├── scripts/                      # Các script NodeJS hỗ trợ cào dữ liệu địa giới Hà Nam
│   ├── osm_ids.json              # Chứa các ID thực thể trên OpenStreetMap của Hà Nam
│   ├── fetch_geojson.cjs         # Tải dữ liệu ranh giới Phường/Xã
│   └── update_boundaries.cjs     # Cập nhật ranh giới GeoJSON vào DB
├── src/                          # Mã nguồn Frontend
│   ├── main.ts                   # File logic cốt lõi: Khởi tạo bản đồ, quản lý layer, sự kiện
│   ├── style.css                 # CSS chứa các tùy biến giao diện mờ và hoạt ảnh
│   ├── data/                     # Thư mục dữ liệu tĩnh (places.ts hiện tại để trống)
│   ├── services/                 # Các dịch vụ bên ngoài (weather.ts lấy thời tiết)
│   └── types/                    # Định nghĩa kiểu dữ liệu TypeScript (index.ts)
└── admin-laravel/                # Mã nguồn Backend Laravel (Admin Panel & API)
    ├── app/
    │   ├── Models/               # Định nghĩa các bảng CSDL (Relic.php, AdministrativeUnit.php, ...)
    │   ├── Services/             # Chứa GeoService.php xử lý thuật toán không gian địa lý
    │   └── Filament/             # Cấu hình Admin Dashboard bằng Filament v3
    │       └── Resources/        # Các bộ quản trị Relics, HistoricalPeriods, AdministrativeUnits
    ├── database/
    │   ├── migrations/           # Các file khởi tạo và thay đổi cấu trúc bảng
    │   └── seeders/              # Chứa DatabaseSeeder.php nạp dữ liệu mẫu ban đầu
    ├── routes/
    │   ├── api.php               # Khai báo các API Endpoints cho frontend gọi
    │   └── web.php               # Khai báo các route web (mặc định chuyển sang admin)
    └── config/                   # Cấu hình hệ thống Laravel
```

---

## 7. Hướng dẫn Khởi chạy Dự án

Để chạy toàn bộ dự án dưới môi trường phát triển (Local), thực hiện các bước sau:

### Bước 1: Khởi động Backend (Laravel)
1.  Di chuyển vào thư mục backend:
    ```bash
    cd admin-laravel
    ```
2.  Cài đặt các thư viện PHP:
    ```bash
    composer install
    ```
3.  Cấu hình tệp tin môi trường `.env` (thiết lập kết nối MySQL).
4.  Tạo khóa ứng dụng và chạy di trú dữ liệu kèm nạp dữ liệu mẫu:
    ```bash
    php artisan key:generate
    php artisan migrate --seed
    ```
5.  Khởi chạy máy chủ API:
    ```bash
    php artisan serve --port=8005
    ```
    *Mặc định API sẽ chạy tại `http://127.0.0.1:8005`.*

### Bước 2: Khởi động Frontend (SPA)
1.  Mở một terminal mới tại thư mục gốc của dự án (`TripMap/`).
2.  Cài đặt các gói thư viện JavaScript:
    ```bash
    npm install
    ```
3.  Khởi chạy máy chủ phát triển frontend:
    ```bash
    npm run dev
    ```
    *Giao diện người dùng sẽ chạy tại `http://localhost:5174`.*

*Mẹo: Bạn cũng có thể dùng lệnh `npm run dev:all` ở thư mục gốc để chạy đồng thời cả Frontend và Backend bằng gói thư viện `concurrently`.*

---

## 8. Trạng thái Dự án & Tiến độ Phát triển

> [!NOTE]
> Mục này ghi lại trạng thái thực tế và các đầu việc cần triển khai tiếp theo. Mỗi khi bắt đầu phiên làm việc mới, Agent sẽ đọc mục này để nắm bắt tiến độ công việc.

### 📊 Trạng thái Hiện tại
*   **Frontend**: 
    *   Hoàn thành giao diện bản đồ số tương tác, Carousel di tích, widget thời tiết, bộ lọc theo đơn vị hành chính và trình xem 360° (Pannellum).
    *   Tích hợp thành công **Dropdown Tỉnh/Thành phố** cho phép thay đổi phạm vi hiển thị toàn quốc.
    *   Tích hợp **ô tìm kiếm nhanh** (sticky search) bên trong dropdown Tỉnh/Thành phố và dropdown Phường/Xã giúp lọc nhanh danh sách (hỗ trợ tiếng Việt không dấu nhờ thuật toán `removeVietnameseTones`).
    *   Giới hạn vùng tương tác bản đồ chỉ nằm trong **lãnh thổ Việt Nam** (`maxBounds`, `minZoom`, `maxBoundsViscosity`), che giấu và không cho người dùng di chuyển ra khu vực quốc tế khác.
    *   Triển khai cơ chế **Lazy Loading** tải ranh giới địa lý tự động khi người dùng chọn xã/phường cụ thể giúp tiết kiệm tối đa tài nguyên mạng.
    *   Loại bỏ phần thống kê **Theo thời kỳ** ở panel thống kê bên trái, cùng các card thông tin **Thời kỳ lịch sử** và **Khởi dựng** ở Sidebar chi tiết di tích bên phải giúp giao diện tinh gọn, đồng bộ.
    *   Loại bỏ chế độ bản đồ **OSMap** khỏi Layer Switcher trang chủ và gỡ bỏ tileLayer OpenStreetMap khỏi mã nguồn.
    *   Xóa bỏ hai nút **Lịch trình** (`calendar_month`) và **Yêu thích** (`star`) chưa sử dụng ở thanh công cụ góc phải màn hình trang chủ giúp giao diện tinh giản hơn.
*   **Backend**: 
    *   Hoàn thành API cung cấp danh mục 34 tỉnh thành và lazy load xã phường kèm GeoJSON.
    *   Tích hợp Filament Admin Dashboard cho phép thêm/sửa/xóa và quản lý ảnh 360° linh hoạt.
    *   Ẩn mục quản lý **Thời kỳ lịch sử** khỏi sidebar menu Filament Admin (`shouldRegisterNavigation = false`) để tinh giản trang quản trị theo yêu cầu, trong khi vẫn bảo toàn dữ liệu lịch sử phục vụ hiển thị ở frontend.
    *   Loại bỏ các trường chọn **Thời kỳ lịch sử / Triều đại** và trường nhập **Năm / Thời điểm khởi dựng** khỏi form thêm/sửa di tích, đồng thời ẩn cột & bộ lọc tương ứng trong bảng danh sách di tích.
*   **Dữ liệu**: 
    *   Đã nạp đầy đủ 34 tỉnh thành và hơn 3300 xã phường toàn quốc Việt Nam dựa trên repo local `vietnamese-provinces-database` của tác giả `thanglequoc`.
    *   Tự động ánh xạ lại các di tích cũ vào mã xã mới của tỉnh Ninh Bình tương ứng.

### 📝 Các Công việc đang Thực hiện (In Progress)
*   [ ] Thiết kế cơ chế tối ưu truy vấn không gian MySQL (ST_Contains).

### 🚀 Lộ trình & Đầu việc Tiếp theo (Backlog / Roadmap)
*   [x] **Tích hợp dữ liệu địa giới toàn quốc**: Sử dụng bộ GeoJSON chuẩn hóa từ local repository `vietnamese-provinces-database`.
*   [x] **Cơ chế Lazy Loading ranh giới**: Tối ưu hóa dung lượng truyền tải, chỉ tải boundary khi cần vẽ đa giác xã cụ thể.
*   [ ] **Tối ưu truy vấn không gian**: Nâng cấp cột lưu trữ ranh giới sang định dạng `MULTIPOLYGON` của MySQL và thay thế thuật toán Ray-Casting bằng hàm `ST_Contains` để tăng tốc độ xử lý định vị di tích.
*   [ ] **Tối ưu hóa hình ảnh**: Chuyển đổi và nén các tệp ảnh 360° dung lượng lớn sang định dạng `.webp` để tối ưu thời gian tải trang.
*   [ ] **Chế độ Ngoại tuyến (Offline Mode)**: Nghiên cứu lưu trữ cache bản đồ nền ngoại tuyến cho những khu vực sóng yếu hoặc khi không có kết nối internet.



