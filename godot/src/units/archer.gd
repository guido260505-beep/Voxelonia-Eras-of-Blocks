class_name Archer
extends Humanoid
## Archer (art/sheets/unit-archer-red.jpg): red headband, beard, brown leather vest over
## a cream shirt, cream skirt, leather wrist guards, quiver of red arrows, bow in the left hand.

const CREAM: int = VoxelPalette.Base.BONE
const CREAM_SHADE: int = 5
const LEATHER: int = VoxelPalette.Base.WOOD
const BOW_Z0: int = 1
const BOW_Z1: int = 15
const BOW_BULGE: float = 2.6


## Creates an archer; `unit_seed` varies the small shade differences.
static func create(unit_seed: int = 1) -> Archer:
	var a := Archer.new()
	a._seed = unit_seed
	return a


func _configure() -> void:
	arm_swing_neg = 0.2
	arm_swing_pos = 0.9


func _torso_grid() -> VoxelGrid:
	var g := _new_grid(1)
	g.box(Vector3i(0, 0, 3), Vector3i(5, 2, 6), CREAM, CREAM_SHADE, 1)
	g.box(Vector3i(0, 0, 7), Vector3i(5, 2, 11), CREAM, CREAM_SHADE, 1)
	g.box(Vector3i(0, -1, 7), Vector3i(5, 3, 7), LEATHER, 3, 0)
	# Leather vest over the shirt, open at the front.
	g.box(Vector3i(0, -1, 8), Vector3i(1, 3, 11), LEATHER, 5, 1)
	g.box(Vector3i(4, -1, 8), Vector3i(5, 3, 11), LEATHER, 5, 1)
	g.box(Vector3i(0, 3, 8), Vector3i(5, 3, 11), LEATHER, 5, 1)
	g.box(Vector3i(2, 1, 12), Vector3i(3, 1, 12), skin_base, skin_shade - 1, 0)
	# Quiver on the back with the red arrow fletching, held by a strap.
	g.box(Vector3i(1, 3, 6), Vector3i(2, 4, 12), LEATHER, 3, 1)
	g.box(Vector3i(1, 3, 13), Vector3i(2, 4, 14), band_base, 3, 1)
	for z in range(7, 12):
		var x: int = clampi(roundi((z - 7) * 0.9), 0, 5)
		g.set_voxel(Vector3i(x, -1, z), LEATHER, 2, 0)
	return g


func _head_grid() -> VoxelGrid:
	var g := _new_grid(2)
	g.box(Vector3i(1, 0, 13), Vector3i(4, 3, 16), skin_base, skin_shade, 0)
	g.box(Vector3i(1, 0, 16), Vector3i(4, 3, 16), hair_base, hair_shade, 1)
	g.box(Vector3i(1, 3, 12), Vector3i(4, 3, 16), hair_base, hair_shade, 1)
	for z in range(13, 16):
		for y in [1, 2]:
			g.set_voxel(Vector3i(1, y, z), hair_base, hair_shade, 1)
			g.set_voxel(Vector3i(4, y, z), hair_base, hair_shade, 1)
	g.box(Vector3i(1, -1, 13), Vector3i(4, 0, 14), hair_base, hair_shade - 1, 1)
	g.box(Vector3i(2, -1, 14), Vector3i(3, -1, 14), skin_base, skin_shade - 1, 0)
	# Red headband with the knot at the back.
	g.box(Vector3i(0, -1, 15), Vector3i(5, 4, 15), band_base, 3, 0)
	g.box(Vector3i(2, 4, 14), Vector3i(3, 4, 15), band_base, 2, 0)
	g.set_voxel(Vector3i(2, 0, 14), VoxelPalette.Base.SHADOW, 2, 0)
	g.set_voxel(Vector3i(3, 0, 14), VoxelPalette.Base.SHADOW, 2, 0)
	return g


func _arm_grid(x0: int) -> VoxelGrid:
	var g := _new_grid(3 + x0)
	g.box(Vector3i(x0, 0, 7), Vector3i(x0 + 1, 1, 9), skin_base, skin_shade, 0)
	g.box(Vector3i(x0, 0, 10), Vector3i(x0 + 1, 1, 11), CREAM, CREAM_SHADE, 0)
	g.box(Vector3i(x0, 0, 6), Vector3i(x0 + 1, 1, 6), skin_base, skin_shade - 1, 0)
	# Leather wrist guard.
	g.box(Vector3i(x0 - 1, -1, 6), Vector3i(x0 + 2, 2, 7), LEATHER, 4, 1)
	if x0 < 0:
		_bow(g, x0 - 1)
	return g


## Bow in the YZ plane at cell column `x`: limbs bulge forward (-Y), string behind.
func _bow(g: VoxelGrid, x: int) -> void:
	var mid: float = (BOW_Z0 + BOW_Z1) * 0.5
	var half: float = (BOW_Z1 - BOW_Z0) * 0.5
	for z in range(BOW_Z0, BOW_Z1 + 1):
		var t: float = (z - mid) / half
		var y: int = -1 - roundi(BOW_BULGE * (1.0 - t * t))
		g.set_voxel(Vector3i(x, y, z), LEATHER, 5, 0)
		g.set_voxel(Vector3i(x, -1, z), VoxelPalette.Base.STRAW, 6, 0)
	g.set_voxel(Vector3i(x, -1, BOW_Z0), LEATHER, 5, 0)
	g.set_voxel(Vector3i(x, -1, BOW_Z1), LEATHER, 5, 0)


func _shin_grid(x0: int) -> VoxelGrid:
	var g := _new_grid(20 + x0)
	g.box(Vector3i(x0, 0, 1), Vector3i(x0 + 1, 1, 2), skin_base, skin_shade, 0)
	g.box(Vector3i(x0, -1, 0), Vector3i(x0 + 1, 1, 0), LEATHER, 3, 0)
	g.box(Vector3i(x0, 0, 1), Vector3i(x0 + 1, 1, 1), LEATHER, 3, 0)
	return g
