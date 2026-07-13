<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('relics', function (Blueprint $table) {
            $table->string('image_360_type')->default('upload')->after('image');
            $table->string('image_360_upload')->nullable()->after('image_360_type');
            $table->text('image_360_url')->nullable()->after('image_360_upload');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('relics', function (Blueprint $table) {
            $table->dropColumn(['image_360_type', 'image_360_upload', 'image_360_url']);
        });
    }
};
