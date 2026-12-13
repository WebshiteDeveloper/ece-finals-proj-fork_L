#include <emscripten.h>

// Returns: 0 = no match, 1 = Narra, 2 = Rafflesia,
// 3 = Waling-waling, 4 = Begonia, 5 = Cebu Cinnamon
EMSCRIPTEN_KEEPALIVE
int identify_plant(int leaf_type, int plant_type) {
    if (leaf_type == 1 && plant_type == 5) return 1;
    if (leaf_type == 1 && plant_type == 3) return 2;
    if (leaf_type == 1 && plant_type == 4) return 3;
    if (leaf_type == 2 && plant_type == 3) return 4;
    if (leaf_type == 2 && plant_type == 5) return 5;
    return 0;
}

// Keeps a value between 0 and 100
static int clamp_percent(int value) {
    if (value < 0) return 0;
    if (value > 100) return 100;
    return value;
}

// Growth points after a number of days
EMSCRIPTEN_KEEPALIVE
double calculate_growth(int sunlight, int water, int soil_quality, int days) {
    double sun = clamp_percent(sunlight) / 100.0;
    double wat = clamp_percent(water) / 100.0;
    double soil = clamp_percent(soil_quality) / 100.0;

    double factor = sun * 0.35 + wat * 0.35 + soil * 0.30;
    return factor * days * 1.5;
}
