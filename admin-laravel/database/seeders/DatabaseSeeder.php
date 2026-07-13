<?php

namespace Database\Seeders;

use App\Models\User;
use App\Models\HistoricalPeriod;
use App\Models\Relic;
use App\Models\AdministrativeUnit;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        // 1. Tạo tài khoản Admin
        User::updateOrCreate(
            ['email' => 'admin@gmail.com'],
            [
                'name' => 'Administrator',
                'password' => Hash::make('admin123'),
            ]
        );

        // 2. Tạo các thời kỳ lịch sử
        $periods = [
            [
                'name' => 'Triều Lý',
                'slug' => 'trieu-ly',
                'description' => 'Thời kỳ vương triều nhà Lý cai trị Việt Nam (1009–1225), ghi dấu ấn với việc dời đô về Thăng Long và sự phát triển hưng thịnh của Phật giáo.'
            ],
            [
                'name' => 'Triều Trần',
                'slug' => 'trieu-tran',
                'description' => 'Vương triều nhà Trần (1225–1400), nổi tiếng với ba lần chiến thắng quân xâm lược Mông - Nguyên và phát triển thiền phái Trúc Lâm Yên Tử.'
            ],
            [
                'name' => 'Triều Hậu Lê',
                'slug' => 'trieu-hau-le',
                'description' => 'Giai đoạn nhà Lê sơ và Lê trung hưng (1428–1789), thời kỳ đỉnh cao của chế độ phong kiến trung ương tập quyền Việt Nam.'
            ],
            [
                'name' => 'Triều Nguyễn',
                'slug' => 'trieu-nguyen',
                'description' => 'Triều đại phong kiến cuối cùng cai trị Việt Nam (1802–1945), để lại nhiều di sản văn hóa thế giới và cấu trúc hành chính hiện đại.'
            ],
            [
                'name' => 'Thời đại Hồ Chí Minh',
                'slug' => 'thoi-dai-ho-chi-minh',
                'description' => 'Thời kỳ lịch sử hiện đại từ năm 1945 đến nay, gắn liền với cuộc đấu tranh giành độc lập dân tộc và xây dựng đất nước.'
            ],
        ];

        $periodModels = [];
        foreach ($periods as $p) {
            $periodModels[$p['slug']] = HistoricalPeriod::updateOrCreate(
                ['slug' => $p['slug']],
                [
                    'name' => $p['name'],
                    'description' => $p['description']
                ]
            );
        }

        // 3. Tạo các di tích lịch sử tiêu biểu
        $relics = [
            [
                'name' => 'Chùa Tam Chúc',
                'relic_category' => 'special_national',
                'relic_type' => 'pagoda',
                'period_slug' => 'trieu-nguyen',
                'construction_year' => 'Thế kỷ XIX (Khởi dựng cổ)',
                'approved_year' => 2013,
                'address' => 'Thị trấn Ba Sao, Kim Bảng, Hà Nam',
                'lat' => 20.5739,
                'lng' => 105.8231,
                'admin_unit_name' => 'Tam Chúc',
                'status' => 'active',
                'description' => "Khu danh thắng tâm linh và là ngôi chùa lớn nhất thế giới, nối liền giữa quá khứ cổ kính và công trình tâm linh hiện đại.\n\nQuần thể chùa Tam Chúc cổ được xây dựng từ thời nhà Đinh cách đây khoảng 1000 năm. Trải qua thăng trầm lịch sử, chùa bị hư hại. Đầu thế kỷ XXI, dự án tôn tạo xây dựng lại ngôi chùa lớn đã biến Tam Chúc thành trung tâm văn hóa Phật giáo lớn nhất thế giới, từng đăng cai Đại lễ Phật đản Vesak Liên Hợp Quốc năm 2019.",
                'images_360' => [
                    [
                        'title' => 'Toàn cảnh Chùa Tam Chúc',
                        'type' => 'url',
                        'upload' => null,
                        'url' => 'https://pannellum.org/images/alma.jpg',
                    ]
                ],
            ],
            [
                'name' => 'Chùa Long Đọi Sơn (Diên Hựu Tự)',
                'relic_category' => 'special_national',
                'relic_type' => 'pagoda',
                'period_slug' => 'trieu-ly',
                'construction_year' => 'Năm 1118 (Thế kỷ XII)',
                'approved_year' => 2017,
                'address' => 'Xã Tiên Sơn, Thị xã Duy Tiên, Hà Nam',
                'lat' => 20.6120,
                'lng' => 105.9430,
                'admin_unit_name' => 'Tiên Sơn',
                'status' => 'active',
                'description' => "Danh thắng nổi tiếng của trấn Sơn Nam xưa, do vua Lý Nhân Tông và hoàng thái hậu Ỷ Lan khởi dựng.\n\nChùa Đọi được xây dựng từ thời nhà Lý (1118) trên đỉnh núi Đọi. Ngôi chùa nổi tiếng với Bảo tháp Sùng Thiện Diên Linh - một công trình nghệ thuật điêu khắc kiến trúc Phật giáo đồ sộ thời Lý. Chùa là nơi lưu giữ tấm bia Sùng Thiện Diên Linh cổ kính được công nhận là Bảo vật quốc gia Việt Nam.",
                'images_360' => [],
            ],
            [
                'name' => 'Đền Trần Thương',
                'relic_category' => 'special_national',
                'relic_type' => 'temple',
                'period_slug' => 'trieu-tran',
                'construction_year' => 'Thế kỷ XIII',
                'approved_year' => 2015,
                'address' => 'Xã Trần Hưng Đạo, Huyện Lý Nhân, Hà Nam',
                'lat' => 20.5709855,
                'lng' => 106.1169299,
                'admin_unit_name' => 'Trần Thương',
                'status' => 'active',
                'description' => "Một trong ba ngôi đền lớn thờ Quốc công Tiết chế Hưng Đạo Đại Vương Trần Quốc Tuấn trên cả nước.\n\nĐền Trần Thương được xây dựng trên mảnh đất khi xưa Hưng Đạo Vương Trần Quốc Tuấn đặt kho lương thảo trong cuộc kháng chiến chống quân Nguyên - Mông lần thứ hai (thế kỷ XIII). Đền có kiến trúc độc đáo \"nội công ngoại quốc\" và lễ phát lương đền Trần Thương hàng năm thu hút hàng vạn du khách trẩy hội.",
                'images_360' => [
                    [
                        'title' => 'Khuôn viên Đền Trần Thương',
                        'type' => 'url',
                        'upload' => null,
                        'url' => 'https://pannellum.org/images/jure.jpg',
                    ]
                ],
            ],
            [
                'name' => 'Đền Lảnh Giang',
                'relic_category' => 'national',
                'relic_type' => 'temple',
                'period_slug' => 'trieu-hau-le',
                'construction_year' => 'Thời Hùng Vương (Trùng tu thời Lê)',
                'approved_year' => 1996,
                'address' => 'Xã Mộc Nam, Thị xã Duy Tiên, Hà Nam',
                'lat' => 20.6631727,
                'lng' => 105.9993672,
                'admin_unit_name' => 'Duy Tân',
                'status' => 'active',
                'description' => "Ngôi đền linh thiêng thờ tam vị Đại vương triều Hùng Vương và Tiên Dung công chúa.\n\nĐền Lảnh Giang thờ ba vị tướng thời Hùng Vương có công dẹp giặc Thục cứu nước. Đền cũng gắn liền với tín ngưỡng thờ Mẫu, thờ Tiên Dung công chúa. Kiến trúc đền bao gồm 3 tòa nhà lớn, nằm sát bờ sông Hồng lộng gió. Lễ hội Lảnh Giang tổ chức vào tháng 6 âm lịch hàng năm vô cùng đặc sắc.",
                'images_360' => [],
            ],
            [
                'name' => 'Khu danh thắng Bát Cảnh Sơn',
                'relic_category' => 'provincial',
                'relic_type' => 'other',
                'period_slug' => 'trieu-nguyen',
                'construction_year' => 'Thế kỷ XIX',
                'approved_year' => 1996,
                'address' => 'Xã Tượng Lĩnh, Kim Bảng, Hà Nam',
                'lat' => 20.5826827,
                'lng' => 105.8701316,
                'admin_unit_name' => 'Kim Bảng',
                'status' => 'active',
                'description' => "Quần thể danh thắng được ví như \"vịnh Hạ Long trên cạn\" của Hà Nam với tám ngôi chùa cổ.\n\nBát Cảnh Sơn xưa kia là nơi có 8 ngôi chùa và một ngôi miếu thờ thổ phượng được xây dựng xung quanh các ngọn núi. Vua Tự Đức nhà Nguyễn từng ngự du thưởng ngoạn cảnh đẹp và đề thơ khen ngợi cảnh sắc hữu tình nơi đây. Hiện nay khu di tích đang được gìn giữ và là điểm hành hương thanh tịnh.",
                'images_360' => [],
            ],
        ];

        foreach ($relics as $r) {
            $adminUnit = AdministrativeUnit::where('name', 'like', '%' . $r['admin_unit_name'] . '%')->first();

            Relic::updateOrCreate(
                ['name' => $r['name']],
                [
                    'relic_category' => $r['relic_category'],
                    'relic_type' => $r['relic_type'],
                    'historical_period_id' => $periodModels[$r['period_slug']]->id ?? null,
                    'construction_year' => $r['construction_year'],
                    'approved_year' => $r['approved_year'],
                    'address' => $r['address'],
                    'lat' => $r['lat'],
                    'lng' => $r['lng'],
                    'administrative_unit_id' => $adminUnit ? $adminUnit->id : null,
                    'status' => $r['status'],
                    'description' => $r['description'],
                    'images_360' => $r['images_360'],
                ]
            );
        }
    }
}
