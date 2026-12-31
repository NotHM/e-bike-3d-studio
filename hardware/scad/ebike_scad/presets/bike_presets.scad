// =============================================================================
// ebike_scad/presets/bike_presets.scad — AUTO-GENERATED from hardware/specs/models.json
// DO NOT EDIT BY HAND. Regenerate with:
//   uv run hardware/scad/ebike_scad/scripts/sync_specs_to_scad.py
// =============================================================================

// @module bike_presets
// @summary Auto-generated white-labeled geometric constants and lookup presets
//          for all 10 e-bike, reverse-trike, hubless moto, and structural wheel models.

EB_SPECS_SCHEMA = "1.0.0";
EB_SPECS_COUNT  = 10;

EB_MODEL_IDS = ["wheel_00", "scrambler_01", "cruiser_02", "moped_03", "pitbike_04", "cargo_05", "rtrike_06", "rtrike_07", "rtrike_08", "hubless_09"];

// --- wheel_00 : Structural Battery Hub Wheel (wheel) ---
EB_W00_OUTER_R = 340.0;
EB_W00_TUBE_R = 68.0;
EB_W00_DISC_R = 105.0;
EB_W00_RING_SPAN = 36.0;
EB_W00_HUB_OUTER_R = 68.0;
EB_W00_BATTERY_ONLY = false;
EB_W00_TREAD_STYLE = "street";
EB_PRESET_WHEEL_00 = [
    ["id", "wheel_00"],
    ["scad_dir", "structural_battery_hub"],
    ["label", "Structural Battery Hub Wheel"],
    ["category", "wheel"],
    ["featured", true],
    ["outer_r", 340.0],
    ["tube_r", 68.0],
    ["disc_r", 105.0],
    ["ring_span", 36.0],
    ["hub_outer_r", 68.0],
    ["battery_only", false],
    ["tread_style", "street"]
];

// --- scrambler_01 : Trail Scrambler (bike) ---
EB_M01_FRONT_AXLE = [620.0, 0.0, 330.0];
EB_M01_REAR_AXLE = [-620.0, 0.0, 330.0];
EB_M01_BB = [-173.958, 0.0, 314.794];
EB_M01_HEAD_TOP = [360.0, 0.0, 960.0];
EB_M01_HEAD_BOT = [430.0, 0.0, 740.0];
EB_M01_WHEEL_OUTER_R = 330.0;
EB_M01_WHEEL_TUBE_R = 68.0;
EB_M01_DISC_R = 110.0;
EB_M01_N_FRONT = 46;
EB_M01_N_REAR = 16;
EB_M01_FORK_HALF_W = 104.0;
EB_M01_FENDER_R = 356.0;
EB_M01_FENDER_W = 136.0;
EB_M01_BATTERY_SLIDE_MM = 220.0;
EB_PRESET_SCRAMBLER_01 = [
    ["id", "scrambler_01"],
    ["scad_dir", "bikes/01_scrambler"],
    ["label", "Trail Scrambler"],
    ["category", "bike"],
    ["featured", false],
    ["front_axle", [620.0, 0.0, 330.0]],
    ["rear_axle", [-620.0, 0.0, 330.0]],
    ["bb", [-173.958, 0.0, 314.794]],
    ["head_top", [360.0, 0.0, 960.0]],
    ["head_bot", [430.0, 0.0, 740.0]],
    ["wheel_outer_r", 330.0],
    ["wheel_tube_r", 68.0],
    ["disc_r", 110.0],
    ["n_front", 46],
    ["n_rear", 16],
    ["fork_half_w", 104.0],
    ["fender_r", 356.0],
    ["fender_w", 136.0],
    ["battery_slide_mm", 220.0]
];

// --- cruiser_02 : Fat-Tire Cruiser (bike) ---
EB_M02_FRONT_AXLE = [760.0, 0.0, 330.0];
EB_M02_REAR_AXLE = [-660.0, 0.0, 320.0];
EB_M02_BB = [39.916, 0.0, 260.007];
EB_M02_HEAD_TOP = [340.0, 0.0, 970.0];
EB_M02_HEAD_BOT = [430.0, 0.0, 770.0];
EB_M02_WHEEL_OUTER_R = 330.0;
EB_M02_WHEEL_TUBE_R = 68.0;
EB_M02_DISC_R = 105.0;
EB_M02_N_FRONT = 44;
EB_M02_N_REAR = 18;
EB_M02_LID_OPEN_DEG = 82.0;
EB_M02_TANK_OPEN_DEG = 65.0;
EB_M02_SISSYBAR_FOLD_DEG = 96.0;
EB_PRESET_CRUISER_02 = [
    ["id", "cruiser_02"],
    ["scad_dir", "bikes/02_cruiser"],
    ["label", "Fat-Tire Cruiser"],
    ["category", "bike"],
    ["featured", true],
    ["front_axle", [760.0, 0.0, 330.0]],
    ["rear_axle", [-660.0, 0.0, 320.0]],
    ["bb", [39.916, 0.0, 260.007]],
    ["head_top", [340.0, 0.0, 970.0]],
    ["head_bot", [430.0, 0.0, 770.0]],
    ["wheel_outer_r", 330.0],
    ["wheel_tube_r", 68.0],
    ["disc_r", 105.0],
    ["n_front", 44],
    ["n_rear", 18],
    ["lid_open_deg", 82.0],
    ["tank_open_deg", 65.0],
    ["sissybar_fold_deg", 96.0]
];

// --- moped_03 : Cafe Cargo Moped (bike) ---
EB_M03_FRONT_AXLE = [620.0, 0.0, 330.0];
EB_M03_REAR_AXLE = [-590.0, 0.0, 330.0];
EB_M03_BB = [-154.407, 0.0, 264.911];
EB_M03_HEAD_TOP = [390.0, 0.0, 960.0];
EB_M03_HEAD_BOT = [450.0, 0.0, 740.0];
EB_M03_WHEEL_OUTER_R = 330.0;
EB_M03_WHEEL_TUBE_R = 68.0;
EB_M03_DISC_R = 105.0;
EB_M03_N_FRONT = 44;
EB_M03_N_REAR = 16;
EB_M03_LID_OPEN_DEG = 74.0;
EB_M03_BATTERY_SLIDE_MM = 200.0;
EB_PRESET_MOPED_03 = [
    ["id", "moped_03"],
    ["scad_dir", "bikes/03_cafe_moped"],
    ["label", "Cafe Cargo Moped"],
    ["category", "bike"],
    ["featured", false],
    ["front_axle", [620.0, 0.0, 330.0]],
    ["rear_axle", [-590.0, 0.0, 330.0]],
    ["bb", [-154.407, 0.0, 264.911]],
    ["head_top", [390.0, 0.0, 960.0]],
    ["head_bot", [450.0, 0.0, 740.0]],
    ["wheel_outer_r", 330.0],
    ["wheel_tube_r", 68.0],
    ["disc_r", 105.0],
    ["n_front", 44],
    ["n_rear", 16],
    ["lid_open_deg", 74.0],
    ["battery_slide_mm", 200.0]
];

// --- pitbike_04 : Electric Pit Bike (bike) ---
EB_M04_FRONT_AXLE = [640.0, 0.0, 340.0];
EB_M04_REAR_AXLE = [-560.0, 0.0, 250.0];
EB_M04_HEAD_TOP = [330.0, 0.0, 990.0];
EB_M04_HEAD_BOT = [400.0, 0.0, 770.0];
EB_M04_FRONT_WHEEL_R = 340.0;
EB_M04_REAR_WHEEL_R = 250.0;
EB_M04_DISC_R = 105.0;
EB_M04_DOOR_OPEN_DEG = 78.0;
EB_PRESET_PITBIKE_04 = [
    ["id", "pitbike_04"],
    ["scad_dir", "bikes/04_pit_bike"],
    ["label", "Electric Pit Bike"],
    ["category", "bike"],
    ["featured", false],
    ["front_axle", [640.0, 0.0, 340.0]],
    ["rear_axle", [-560.0, 0.0, 250.0]],
    ["head_top", [330.0, 0.0, 990.0]],
    ["head_bot", [400.0, 0.0, 770.0]],
    ["front_wheel_r", 340.0],
    ["rear_wheel_r", 250.0],
    ["disc_r", 105.0],
    ["door_open_deg", 78.0]
];

// --- cargo_05 : Modular Utility Cargo (bike) ---
EB_M05_FRONT_AXLE = [660.0, 0.0, 280.0];
EB_M05_REAR_AXLE = [-620.0, 0.0, 280.0];
EB_M05_HEAD_TOP = [420.0, 0.0, 960.0];
EB_M05_HEAD_BOT = [490.0, 0.0, 720.0];
EB_M05_WHEEL_OUTER_R = 280.0;
EB_M05_WHEEL_TUBE_R = 64.0;
EB_M05_DISC_R = 105.0;
EB_M05_FORK_HALF_W = 104.0;
EB_M05_FENDER_R = 306.0;
EB_M05_FENDER_W = 142.0;
EB_M05_DOOR_OPEN_DEG = 78.0;
EB_M05_HATCH_OPEN_DEG = 72.0;
EB_M05_SEAT_OPEN_DEG = 58.0;
EB_M05_BATTERY_SLIDE_MM = 240.0;
EB_PRESET_CARGO_05 = [
    ["id", "cargo_05"],
    ["scad_dir", "bikes/05_utility_cargo"],
    ["label", "Modular Utility Cargo"],
    ["category", "bike"],
    ["featured", false],
    ["front_axle", [660.0, 0.0, 280.0]],
    ["rear_axle", [-620.0, 0.0, 280.0]],
    ["head_top", [420.0, 0.0, 960.0]],
    ["head_bot", [490.0, 0.0, 720.0]],
    ["wheel_outer_r", 280.0],
    ["wheel_tube_r", 64.0],
    ["disc_r", 105.0],
    ["fork_half_w", 104.0],
    ["fender_r", 306.0],
    ["fender_w", 142.0],
    ["door_open_deg", 78.0],
    ["hatch_open_deg", 72.0],
    ["seat_open_deg", 58.0],
    ["battery_slide_mm", 240.0]
];

// --- rtrike_06 : Cruiser Reverse Trike (trike) ---
EB_M06_FRONT_X = 840.0;
EB_M06_FRONT_Z = 270.0;
EB_M06_TRACK_HALF = 455.0;
EB_M06_Z_OUT = 350.0;
EB_M06_REAR_DROPOUT_Y = 114.0;
EB_M06_REAR_AXLE = [-798.899, 0.0, 340.163];
EB_M06_DIFF = [-360.0, 0.0, 405.0];
EB_M06_BB = [85.776, 0.0, 227.703];
EB_M06_WHEEL_OUTER_R = 340.0;
EB_M06_FRONT_WHEEL_R = 270.0;
EB_M06_DISC_R = 86.0;
EB_M06_HATCH_OPEN_DEG = 68.0;
EB_PRESET_RTRIKE_06 = [
    ["id", "rtrike_06"],
    ["scad_dir", "bikes/06_cruiser_trike"],
    ["label", "Cruiser Reverse Trike"],
    ["category", "trike"],
    ["featured", true],
    ["front_x", 840.0],
    ["front_z", 270.0],
    ["track_half", 455.0],
    ["z_out", 350.0],
    ["rear_dropout_y", 114.0],
    ["rear_axle", [-798.899, 0.0, 340.163]],
    ["diff", [-360.0, 0.0, 405.0]],
    ["bb", [85.776, 0.0, 227.703]],
    ["wheel_outer_r", 340.0],
    ["front_wheel_r", 270.0],
    ["disc_r", 86.0],
    ["hatch_open_deg", 68.0]
];

// --- rtrike_07 : Trail Reverse Trike (trike) ---
EB_M07_FRONT_X = 640.0;
EB_M07_FRONT_Z = 320.0;
EB_M07_TRACK_HALF = 490.0;
EB_M07_KNUCKLE_Y = 385.0;
EB_M07_REAR_AXLE = [-680.0, 0.0, 320.0];
EB_M07_BB = [-181.662, 0.0, 329.967];
EB_M07_WHEEL_OUTER_R = 320.0;
EB_M07_DISC_R = 100.0;
EB_M07_HATCH_OPEN_DEG = 70.0;
EB_PRESET_RTRIKE_07 = [
    ["id", "rtrike_07"],
    ["scad_dir", "bikes/07_trail_trike"],
    ["label", "Trail Reverse Trike"],
    ["category", "trike"],
    ["featured", false],
    ["front_x", 640.0],
    ["front_z", 320.0],
    ["track_half", 490.0],
    ["knuckle_y", 385.0],
    ["rear_axle", [-680.0, 0.0, 320.0]],
    ["bb", [-181.662, 0.0, 329.967]],
    ["wheel_outer_r", 320.0],
    ["disc_r", 100.0],
    ["hatch_open_deg", 70.0]
];

// --- rtrike_08 : Folding Recumbent Trike (trike) ---
EB_M08_FRONT_X = 360.0;
EB_M08_FRONT_Z = 260.0;
EB_M08_TRACK_HALF = 445.0;
EB_M08_KINGPIN_Y = 345.0;
EB_M08_REAR_DROPOUT_Y = 108.0;
EB_M08_REAR_AXLE = [-780.0, 0.0, 330.0];
EB_M08_BB = [920.0, 0.0, 440.0];
EB_M08_CHAIN_Y = -68.0;
EB_M08_N_FRONT = 48;
EB_M08_N_REAR = 16;
EB_M08_CASSETTE = [32, 28, 24, 21, 18, 16, 14, 12, 11];
EB_M08_ACTIVE_COG_IDX = 5;
EB_M08_BATTERY_SLIDE_MM = 200.0;
EB_PRESET_RTRIKE_08 = [
    ["id", "rtrike_08"],
    ["scad_dir", "bikes/08_recumbent_trike"],
    ["label", "Folding Recumbent Trike"],
    ["category", "trike"],
    ["featured", true],
    ["front_x", 360.0],
    ["front_z", 260.0],
    ["track_half", 445.0],
    ["kingpin_y", 345.0],
    ["rear_dropout_y", 108.0],
    ["rear_axle", [-780.0, 0.0, 330.0]],
    ["bb", [920.0, 0.0, 440.0]],
    ["chain_y", -68.0],
    ["n_front", 48],
    ["n_rear", 16],
    ["cassette", [32, 28, 24, 21, 18, 16, 14, 12, 11]],
    ["active_cog_idx", 5],
    ["battery_slide_mm", 200.0]
];

// --- hubless_09 : Hubless Direct-Drive Supermoto (moto) ---
EB_M09_REAR_CENTER = [-740.0, 0.0, 340.0];
EB_M09_FRONT_AXLE = [790.0, 0.0, 310.0];
EB_M09_BORE_R = 150.0;
EB_M09_AIRGAP_MM = 1.0;
EB_M09_N_STATOR = 36;
EB_M09_N_MAGNETS = 48;
EB_M09_N_FINS = 48;
EB_M09_TIRE_OD = 680.0;
EB_M09_TIRE_W = 200.0;
EB_M09_PANEL_OPEN_DEG = 68.0;
EB_M09_CHARGE_OPEN_DEG = 85.0;
EB_PRESET_HUBLESS_09 = [
    ["id", "hubless_09"],
    ["scad_dir", "bikes/09_hubless_moto"],
    ["label", "Hubless Direct-Drive Supermoto"],
    ["category", "moto"],
    ["featured", true],
    ["rear_center", [-740.0, 0.0, 340.0]],
    ["front_axle", [790.0, 0.0, 310.0]],
    ["bore_r", 150.0],
    ["airgap_mm", 1.0],
    ["n_stator", 36],
    ["n_magnets", 48],
    ["n_fins", 48],
    ["tire_od", 680.0],
    ["tire_w", 200.0],
    ["panel_open_deg", 68.0],
    ["charge_open_deg", 85.0]
];

// @function eb_model_preset
// @summary Retrieve an association-list preset by model id (e.g. "cruiser_02").
function eb_model_preset(id) =
    (id == "wheel_00") ? EB_PRESET_WHEEL_00 :
    (id == "scrambler_01") ? EB_PRESET_SCRAMBLER_01 :
    (id == "cruiser_02") ? EB_PRESET_CRUISER_02 :
    (id == "moped_03") ? EB_PRESET_MOPED_03 :
    (id == "pitbike_04") ? EB_PRESET_PITBIKE_04 :
    (id == "cargo_05") ? EB_PRESET_CARGO_05 :
    (id == "rtrike_06") ? EB_PRESET_RTRIKE_06 :
    (id == "rtrike_07") ? EB_PRESET_RTRIKE_07 :
    (id == "rtrike_08") ? EB_PRESET_RTRIKE_08 :
    (id == "hubless_09") ? EB_PRESET_HUBLESS_09 :
    undef;
