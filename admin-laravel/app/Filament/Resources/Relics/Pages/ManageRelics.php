<?php

namespace App\Filament\Resources\Relics\Pages;

use App\Filament\Resources\Relics\RelicResource;
use Filament\Actions\CreateAction;
use Filament\Resources\Pages\ManageRecords;

class ManageRelics extends ManageRecords
{
    protected static string $resource = RelicResource::class;

    protected function getHeaderActions(): array
    {
        return [
            CreateAction::make(),
        ];
    }
}
