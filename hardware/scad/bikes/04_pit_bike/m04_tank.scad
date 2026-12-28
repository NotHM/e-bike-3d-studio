include <params.scad>
module part_m04_tank() {
    loft_rings([
        saddle_section_yz(-220, 84, 839, 891, crown = 6, n = (LOD==0)?24:16),
        saddle_section_yz(-100, 104, 840, 944, crown = 10, n = (LOD==0)?24:16),
        saddle_section_yz(  50, 106, 836, 960, crown = 10, n = (LOD==0)?24:16),
        saddle_section_yz( 190, 94, 827, 923, crown = 8, n = (LOD==0)?24:16),
        saddle_section_yz( 270, 64, 826, 874, crown = 5, n = (LOD==0)?24:16)
    ]);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m04_tank();
