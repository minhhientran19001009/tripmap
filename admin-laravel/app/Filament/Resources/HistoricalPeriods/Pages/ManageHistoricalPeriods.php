<?php

namespace App\Filament\Resources\HistoricalPeriods\Pages;

use App\Filament\Resources\HistoricalPeriods\HistoricalPeriodResource;
use Filament\Actions\CreateAction;
use Filament\Resources\Pages\ManageRecords;

class ManageHistoricalPeriods extends ManageRecords
{
    protected static string $resource = HistoricalPeriodResource::class;

    protected function getHeaderActions(): array
    {
        return [
            CreateAction::make(),
        ];
    }
}
