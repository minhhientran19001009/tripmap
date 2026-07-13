<?php

namespace App\Filament\Resources\HistoricalPeriods;

use App\Filament\Resources\HistoricalPeriods\Pages\ManageHistoricalPeriods;
use App\Models\HistoricalPeriod;
use BackedEnum;
use Illuminate\Support\Str;
use Filament\Actions\BulkActionGroup;
use Filament\Actions\DeleteAction;
use Filament\Actions\DeleteBulkAction;
use Filament\Actions\EditAction;
use Filament\Forms\Components\Textarea;
use Filament\Forms\Components\TextInput;
use Filament\Resources\Resource;
use Filament\Schemas\Schema;
use Filament\Tables\Columns\TextColumn;
use Filament\Tables\Table;

class HistoricalPeriodResource extends Resource
{
    protected static ?string $model = HistoricalPeriod::class;

    protected static bool $shouldRegisterNavigation = false;

    protected static ?string $navigationLabel = 'Thời kỳ lịch sử';
    protected static ?string $pluralLabel = 'Thời kỳ lịch sử';
    protected static ?string $modelLabel = 'Thời kỳ lịch sử';

    protected static string|BackedEnum|null $navigationIcon = 'heroicon-o-clock';

    protected static ?string $recordTitleAttribute = 'name';

    public static function form(Schema $schema): Schema
    {
        return $schema
            ->components([
                TextInput::make('name')
                    ->label('Tên thời kỳ / Triều đại')
                    ->required()
                    ->live(onBlur: true)
                    ->afterStateUpdated(fn (string $operation, $state, $set) => 
                        $operation === 'create' ? $set('slug', Str::slug($state)) : null
                    ),
                TextInput::make('slug')
                    ->label('Slug')
                    ->placeholder('Tự động tạo hoặc điền thủ công')
                    ->default(null),
                Textarea::make('description')
                    ->label('Mô tả thời kỳ')
                    ->rows(4)
                    ->columnSpanFull()
                    ->default(null),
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
                    ->label('Tên thời kỳ / Triều đại')
                    ->searchable()
                    ->sortable(),
                TextColumn::make('description')
                    ->label('Mô tả')
                    ->limit(60)
                    ->searchable(),
                TextColumn::make('created_at')
                    ->dateTime()
                    ->sortable()
                    ->toggleable(isToggledHiddenByDefault: true),
            ])
            ->filters([
                //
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
            'index' => ManageHistoricalPeriods::route('/'),
        ];
    }
}
