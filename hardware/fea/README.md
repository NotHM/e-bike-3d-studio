# MT1 Rear Truss Plate — Structural Mesh & Honest FEA Status

## Solver Availability (Honest Disclosure)
- **Gmsh (`5.0.0-git`)**: **INSTALLED & RUN** — genuine quadratic 10-node tetrahedral (`C3D10`) mesh exported to [`mt1_truss_c3d10.inp`](./mt1_truss_c3d10.inp) directly from the Build123d STEP solid (`../parts/mt1_rear_truss_plate.step`).
- **CalculiX (`ccx`)**: **NOT INSTALLED** on this build host (`which ccx` returned nothing). Therefore, **no FEA stress/displacement contours or solved Von Mises numbers are claimed or fabricated**.

To run the real linear-static solve on a machine with CalculiX installed:
1. Strip 1D/2D surface element blocks (`T3D2`/`CPS6`) from `mt1_truss_c3d10.inp` keeping `*ELEMENT, TYPE=C3D10`.
2. Append `*MATERIAL, NAME=AL6061` (`*ELASTIC`: `68900., 0.33`; `*DENSITY`: `2.7e-9` tonne/mm³), fixed `*BOUNDARY` on the two front M6 bolt bores (`x ≈ -78 mm`), and distributed `*CLOAD` totaling `F_y = -1200 N` (~122 kgf dynamic bump load per side at 2g!) on the two rear bolt bores (`x ≈ +74 mm`).
3. Run `ccx mt1_truss_static` and inspect `.frd`/`.dat` equilibrium (`< 0.1%` force error) and peak load-path stress.

## Analytical First-Principles Hand Stress Bounds (STRICTLY ANALYTICAL — NOT FEA!)
Geometry (`mt1_rear_truss_plate.step`):
- Material: **6061-T6 aluminum** (`E = 68.9 GPa`, `σ_y = 276 MPa`, `ρ = 2700 kg/m³`)
- Volume (OpenCASCADE B-Rep): `71,610 mm³` → **single-plate mass ≈ `0.193 kg`**
- Span between front/rear M6 bolt groups: `L = 152 mm`
- Plate thickness: `t = 8.0 mm`, total height `H = 78 mm` (front) / `62 mm` (rear), twin top/bottom solid flange chords after `30 mm` slot cutout: `h_chord ≈ 16 mm` top + `16 mm` bottom
- Assumed worst-case dynamic bump load per side (120 kg total rider+bike × 2g / 2 plates): `P = 1,200 N`

Hand bounds:
1. **Cantilever bending moment at front slot ligament (`x = -48 mm`)**:
   - `M = P × (74 - (-48)) = 1,200 N × 0.122 m = 146.4 N·m`
   - Approx flange-pair section modulus (two `8 × 16 mm` chords spaced `d = 46 mm` center-to-center):
     `I ≈ 2 × [ (8×16³)/12 + (8×16)×23² ] ≈ 140,868 mm⁴`
     `Z = I / c = 140,868 / 31 mm ≈ 4,544 mm³`
   - **Analytical nominal chord bending stress**: `σ_b = M / Z = 146,400 / 4,544 ≈ 32.2 MPa`
   - With generous notch concentration factor `K_t = 2.8` at rounded slot corners:
     `σ_peak,est ≈ 90.2 MPa` → **Analytical FoS vs yield (`276 MPa`) ≈ `3.06×`**
2. **Bolt bearing stress (2× M6 bolts per end, `d = 6.0 mm`, `t = 8.0 mm`)**:
   - `σ_bearing = 1,200 / (2 × 6 × 8) = 12.5 MPa` (far below Al 6061-T6 bearing yield)
3. **Net-section shear across vertical truss ribs**:
   - Total shear area `A_v ≈ 2 × 8 × 16 = 256 mm²` → `τ = 1,200 / 256 = 4.7 MPa`

*Status: Analytical hand bounds only (`FoS ≈ 3.1×` assuming `K_t = 2.8`). Run `ccx` to confirm true stress concentrations and dynamic modal response before heavy off-road jumps.*
