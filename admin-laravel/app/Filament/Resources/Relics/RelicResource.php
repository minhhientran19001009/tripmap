<?php

namespace App\Filament\Resources\Relics;

use App\Filament\Resources\Relics\Pages\ManageRelics;
use App\Models\Relic;
use BackedEnum;
use Filament\Actions\Action;
use Filament\Actions\BulkActionGroup;
use Filament\Actions\DeleteAction;
use Filament\Actions\DeleteBulkAction;
use Filament\Actions\EditAction;
use Filament\Forms\Components\FileUpload;
use Filament\Forms\Components\Hidden;
use Filament\Forms\Components\Select;
use Filament\Forms\Components\TextInput;
use Filament\Forms\Components\Textarea;
use Filament\Forms\Components\ViewField;
use Filament\Forms\Components\Repeater;
use Filament\Schemas\Components\Section;
use Filament\Schemas\Components\Tabs;
use Filament\Schemas\Components\Tabs\Tab;
use Filament\Resources\Resource;
use Filament\Schemas\Schema;
use Filament\Support\Icons\Heroicon;
use Filament\Tables\Columns\IconColumn;
use Filament\Tables\Columns\TextColumn;
use Filament\Tables\Table;

class RelicResource extends Resource
{
    protected static ?string $model = Relic::class;
    
    protected static ?string $navigationLabel = 'Di tích lịch sử';
    protected static ?string $pluralLabel = 'Di tích lịch sử';
    protected static ?string $modelLabel = 'Di tích lịch sử';

    protected static string|BackedEnum|null $navigationIcon = 'heroicon-o-map';

    protected static ?string $recordTitleAttribute = 'name';

    public static function form(Schema $schema): Schema
    {
        return $schema
            ->components([
                Tabs::make('Chi tiết di tích')
                    ->columnSpanFull()
                    ->tabs([
                        Tab::make('Thông tin chung & Bản đồ')
                            ->icon('heroicon-o-information-circle')
                            ->components([
                                Section::make('Thông tin chung')
                                    ->columns(2)
                                    ->components([
                                        TextInput::make('name')
                                            ->label('Tên di tích')
                                            ->required(),
                                        Select::make('relic_category')
                                            ->label('Cấp xếp hạng di tích')
                                            ->options([
                                                'special_national' => 'Di tích quốc gia đặc biệt',
                                                'national' => 'Di tích quốc gia',
                                                'provincial' => 'Di tích cấp tỉnh',
                                            ])
                                            ->required()
                                            ->default('national'),
                                        Select::make('relic_type')
                                            ->label('Loại hình di tích')
                                            ->options([
                                                'pagoda' => 'Chùa',
                                                'temple' => 'Đền',
                                                'church' => 'Nhà thờ',
                                                'citadel' => 'Thành cổ / Thành lũy',
                                                'battleground' => 'Khu di tích / Chiến trường',
                                                'other' => 'Khác',
                                            ])
                                            ->required()
                                            ->default('other'),
                                        Select::make('administrative_unit_id')
                                            ->label('Địa giới hành chính')
                                            ->relationship('administrativeUnit', 'name')
                                            ->searchable()
                                            ->preload()
                                            ->required()
                                            ->disabled()
                                            ->dehydrated()
                                            ->placeholder('Tự động xác định từ tọa độ...'),
                                        TextInput::make('approved_year')
                                            ->label('Năm xếp hạng công nhận')
                                            ->numeric()
                                            ->placeholder('ví dụ: 1993')
                                            ->default(null),
                                        TextInput::make('address')
                                            ->label('Địa chỉ chi tiết')
                                            ->default(null),
                                        FileUpload::make('image')
                                            ->label('Ảnh đại diện di tích')
                                            ->image()
                                            ->disk('public')
                                            ->directory('relics')
                                            ->default(null),
                                        Select::make('status')
                                            ->label('Trạng thái')
                                            ->options([
                                                'active' => 'Mở cửa hoạt động',
                                                'maintenance' => 'Đang trùng tu / Tạm đóng',
                                            ])
                                            ->required()
                                            ->default('active'),
                                        Textarea::make('description')
                                            ->label('Mô tả')
                                            ->rows(6)
                                            ->columnSpanFull()
                                            ->default(null),
                                    ]),
                                Section::make('Vị trí')
                                    ->components([
                                        TextInput::make('coordinates')
                                            ->label('Tọa độ (Vĩ độ, Kinh độ)')
                                            ->placeholder('ví dụ: 20.5409, 105.9169')
                                            ->reactive()
                                            ->dehydrated(false)
                                            ->suffixAction(
                                                Action::make('useCurrentLocation')
                                                    ->icon('heroicon-m-map-pin')
                                                    ->tooltip('Lấy vị trí hiện tại')
                                                    ->alpineClickHandler('$dispatch(\'use-current-location\')'),
                                                isInline: true,
                                            )
                                            ->afterStateHydrated(function ($set, $record) {
                                                if ($record) {
                                                    $set('coordinates', "{$record->lat},{$record->lng}");
                                                }
                                            })
                                            ->afterStateUpdated(function ($state, $set) {
                                                if (blank($state)) {
                                                    $set('lat', null);
                                                    $set('lng', null);
                                                    $set('administrative_unit_id', null);
                                                    return;
                                                }

                                                if (str_contains($state, ',')) {
                                                    [$lat, $lng] = explode(',', $state);
                                                    $lat = trim($lat);
                                                    $lng = trim($lng);
                                                    $set('lat', $lat);
                                                    $set('lng', $lng);

                                                    // Auto detect admin unit
                                                    $unitId = \App\Services\GeoService::findAdminUnitByCoordinates((float)$lat, (float)$lng);
                                                    if ($unitId) {
                                                        $set('administrative_unit_id', $unitId);
                                                    }
                                                }
                                            })
                                            ->live(onBlur: true),
                                        Hidden::make('lat'),
                                        Hidden::make('lng'),
                                        ViewField::make('map')
                                            ->label('Chọn vị trí trên bản đồ')
                                            ->view('filament.forms.components.map-picker')
                                            ->dehydrated(false),
                                    ]),
                            ]),
                        Tab::make('Ảnh 360 độ')
                            ->icon('heroicon-o-camera')
                            ->components([
                                Section::make('Ảnh 360 độ (Panorama / Virtual Tour)')
                                    ->collapsible()
                                    ->components([
                                        Repeater::make('images_360')
                                            ->label('Danh sách các không gian 360°')
                                            ->schema([
                                                TextInput::make('title')
                                                    ->label('Tiêu đề / Vị trí cảnh')
                                                    ->placeholder('Ví dụ: Cổng đền, Sân chính, Chính điện...')
                                                    ->required(),
                                                Select::make('type')
                                                    ->label('Nguồn ảnh 360°')
                                                    ->options([
                                                        'upload' => 'Tải lên từ thiết bị',
                                                        'url' => 'Nhập liên kết ngoài (URL)',
                                                    ])
                                                    ->default('upload')
                                                    ->live()
                                                    ->required(),
                                                FileUpload::make('upload')
                                                    ->label('Tải lên ảnh 360°')
                                                    ->image()
                                                    ->disk('public')
                                                    ->directory('relics-360')
                                                    ->visible(fn ($get) => $get('type') === 'upload')
                                                    ->required(fn ($get) => $get('type') === 'upload'),
                                                TextInput::make('url')
                                                    ->label('Đường dẫn URL ảnh 360°')
                                                    ->placeholder('https://example.com/panorama.jpg')
                                                    ->url()
                                                    ->visible(fn ($get) => $get('type') === 'url')
                                                    ->required(fn ($get) => $get('type') === 'url'),
                                            ])
                                            ->itemLabel(fn (array $state): ?string => $state['title'] ?? null)
                                            ->collapsible()
                                            ->defaultItems(1)
                                            ->columnSpanFull(),
                                    ]),
                            ]),
                    ]),
            ]);
    }

    public static function table(Table $table): Table
    {
        return $table
            ->recordTitleAttribute('name')
            ->columns([
                TextColumn::make('stt')
                    ->label('STT')
                    ->rowIndex(),
                TextColumn::make('name')
                    ->label('Tên di tích')
                    ->searchable(),
                TextColumn::make('relic_category')
                    ->label('Cấp di tích')
                    ->formatStateUsing(fn (string $state): string => match ($state) {
                        'special_national' => 'Quốc gia đặc biệt',
                        'national' => 'Quốc gia',
                        'provincial' => 'Cấp tỉnh',
                        default => $state,
                    })
                    ->badge()
                    ->colors([
                        'danger' => 'special_national',
                        'warning' => 'national',
                        'success' => 'provincial',
                    ])
                    ->sortable(),
                TextColumn::make('relic_type')
                    ->label('Loại hình')
                    ->formatStateUsing(fn (string $state): string => match ($state) {
                        'pagoda' => 'Chùa',
                        'temple' => 'Đền',
                        'church' => 'Nhà thờ',
                        'citadel' => 'Thành cổ',
                        'battleground' => 'Chiến trường/KDT',
                        default => 'Khác',
                    })
                    ->sortable(),
                TextColumn::make('administrativeUnit.name')
                    ->label('Địa giới')
                    ->sortable()
                    ->searchable(),
                IconColumn::make('status')
                    ->label('Trạng thái')
                    ->options([
                        'heroicon-o-check-circle' => 'active',
                        'heroicon-o-x-circle' => 'maintenance',
                    ])
                    ->colors([
                        'success' => 'active',
                        'danger' => 'maintenance',
                    ]),
            ])
            ->filters([
                \Filament\Tables\Filters\SelectFilter::make('administrative_unit_id')
                    ->label('Địa giới hành chính')
                    ->relationship('administrativeUnit', 'name')
                    ->searchable()
                    ->preload(),
            ])
            ->recordActions([
                EditAction::make(),
                DeleteAction::make(),
            ])
            ->toolbarActions([
                BulkActionGroup::make([
                    DeleteBulkAction::make(),
                ]),
            ]);
    }

    public static function getPages(): array
    {
        return [
            'index' => ManageRelics::route('/'),
        ];
    }
}
