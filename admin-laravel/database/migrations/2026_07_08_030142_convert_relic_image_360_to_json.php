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
        Schema::table('relics', function (Blueprint $table) {
            $table->json('images_360')->nullable()->after('image');
        });

        // Migrate existing data
        $relics = DB::table('relics')->get();
        foreach ($relics as $relic) {
            $images = [];
            
            // Check if there was upload or url
            $type = $relic->image_360_type ?? 'upload';
            $upload = $relic->image_360_upload ?? null;
            $url = $relic->image_360_url ?? null;

            if ($type === 'upload' && !empty($upload)) {
                $images[] = [
                    'title' => 'Toàn cảnh',
                    'type' => 'upload',
                    'upload' => $upload,
                    'url' => null,
                ];
            } elseif ($type === 'url' && !empty($url)) {
                $images[] = [
                    'title' => 'Toàn cảnh',
                    'type' => 'url',
                    'upload' => null,
                    'url' => $url,
                ];
            } elseif (!empty($upload)) {
                $images[] = [
                    'title' => 'Toàn cảnh',
                    'type' => 'upload',
                    'upload' => $upload,
                    'url' => null,
                ];
            } elseif (!empty($url)) {
                $images[] = [
                    'title' => 'Toàn cảnh',
                    'type' => 'url',
                    'upload' => null,
                    'url' => $url,
                ];
            }

            if (!empty($images)) {
                DB::table('relics')
                    ->where('id', $relic->id)
                    ->update(['images_360' => json_encode($images)]);
            }
        }

        Schema::table('relics', function (Blueprint $table) {
            $table->dropColumn(['image_360_type', 'image_360_upload', 'image_360_url']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('relics', function (Blueprint $table) {
            $table->string('image_360_type')->default('upload')->after('image');
            $table->string('image_360_upload')->nullable()->after('image_360_type');
            $table->text('image_360_url')->nullable()->after('image_360_upload');
        });

        // Restore single data from json
        $relics = DB::table('relics')->get();
        foreach ($relics as $relic) {
            if (!empty($relic->images_360)) {
                $images = json_decode($relic->images_360, true);
                if (is_array($images) && count($images) > 0) {
                    $first = $images[0];
                    DB::table('relics')
                        ->where('id', $relic->id)
                        ->update([
                            'image_360_type' => $first['type'] ?? 'upload',
                            'image_360_upload' => $first['upload'] ?? null,
                            'image_360_url' => $first['url'] ?? null,
                        ]);
                }
            }
        }

        Schema::table('relics', function (Blueprint $table) {
            $table->dropColumn('images_360');
        });
    }
};
