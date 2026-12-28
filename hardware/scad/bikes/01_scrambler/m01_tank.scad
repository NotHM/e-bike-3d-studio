include <params.scad>
module part_m01_tank() {
    loft_rings([
        saddle_section_yz(-150, 88, 822, 916, crown = 10, n = (LOD==0)?24:16),
        saddle_section_yz(  20, 108, 826, 948, crown = 12, n = (LOD==0)?24:16),
        saddle_section_yz( 190, 96, 824, 932, crown = 10, n = (LOD==0)?24:16),
        saddle_section_yz( 285, 62, 820, 892, crown = 6, n = (LOD==0)?24:16)
    ]);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m01_tank();
