<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        if (Schema::hasColumn('relics', 'history_details')) {
            $relics = DB::table('relics')->get();
            foreach ($relics as $relic) {
                if (!empty($relic->history_details)) {
                    $newDescription = $relic->description;
                    if (empty($newDescription)) {
                        $newDescription = $relic->history_details;
                    } else {
                        $newDescription .= "\n\n" . $relic->history_details;
                    }
                    DB::table('relics')->where('id', $relic->id)->update([
                        'description' => $newDescription,
                    ]);
                }
            }

            Schema::table('relics', function (Blueprint $table) {
                $table->dropColumn('history_details');
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (!Schema::hasColumn('relics', 'history_details')) {
            Schema::table('relics', function (Blueprint $table) {
                $table->text('history_details')->nullable();
            });
        }
    }
};
