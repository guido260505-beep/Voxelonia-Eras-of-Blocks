class_name HeavyInfantry
extends Humanoid
## Heavy infantry (art/sheets/unit-heavy-red.jpg): verdigris bronze helmet with a face
## slit, plate cuirass, pauldrons, bracers and greaves, red kilt, sword and a tall red shield.

const BRONZE: int = VoxelPalette.Base.GREEN
const BRONZE_SHADE: int = 3
const KILT: int = VoxelPalette.Base.TRIBE_RED
const LEATHER: int = VoxelPalette.Base.WOOD
const SHIELD_X0: int = -6
const SHIELD_X1: int = 0
const SHIELD_Z0: int = 2
const SHIELD_Z1: int = 12
const SWORD_TOP_Z: int = 16
const PATINA_CHANCE: float = 0.12


## Creates a heavy infantryman; `unit_seed` varies the small shade differences.
static func create(unit_seed: int = 1) -> HeavyInfantry:
	var h := HeavyInfantry.new()
	h._seed = unit_seed
	return h


func _configure() -> void:
	arm_swing_neg = 0.15
	arm_swing_pos = 0.35


func _torso_grid() -> VoxelGrid:
	var g := _new_grid(1)
	# Red kilt under pteruges (bronze-studded leather strips).
	g.box(Vector3i(0, 0, 3), Vector3i(5, 2, 6), KILT, 3, 1)
	for x in range(0, 6, 2):
		g.box(Vector3i(x, -1, 4), Vector3i(x, -1, 6), BRONZE, BRONZE_SHADE, 1)
		g.set_voxel(Vector3i(x, -1, 6), BRONZE, 5, 0)
	g.box(Vector3i(0, -1, 7), Vector3i(5, 3, 7), BRONZE, BRONZE_SHADE - 1, 1)
	# Plate cuirass with ribbed bands and a gold collar.
	g.box(Vector3i(-1, -1, 8), Vector3i(6, 3, 11), BRONZE, BRONZE_SHADE, 1)
	for z in [9, 10]:
		g.box(Vector3i(0, -2, z), Vector3i(5, -2, z), BRONZE, BRONZE_SHADE + 1, 1)
	g.box(Vector3i(1, -1, 12), Vector3i(4, 2, 12), VoxelPalette.Base.OCHRE, 4, 0)
	g.box(Vector3i(2, 1, 12), Vector3i(3, 1, 12), skin_base, skin_shade - 1, 0)
	_speckle(g, VoxelPalette.Base.STRAW_DRY, 2, PATINA_CHANCE)
	return g


func _head_grid() -> VoxelGrid:
	var g := _new_grid(2)
	g.box(Vector3i(1, 0, 13), Vector3i(4, 3, 16), skin_base, skin_shade, 0)
	# Full helmet: dome, cheek guards, nose guard and an eye slit; crest on top.
	g.box(Vector3i(0, -1, 14), Vector3i(5, 4, 17), BRONZE, BRONZE_SHADE, 1)
	g.box(Vector3i(0, -1, 12), Vector3i(1, 3, 13), BRONZE, BRONZE_SHADE, 1)
	g.box(Vector3i(4, -1, 12), Vector3i(5, 3, 13), BRONZE, BRONZE_SHADE, 1)
	g.box(Vector3i(2, -1, 12), Vector3i(3, -1, 13), BRONZE, BRONZE_SHADE + 1, 0)
	g.box(Vector3i(1, -1, 15), Vector3i(4, -1, 15), VoxelPalette.Base.SHADOW, 1, 0)
	g.box(Vector3i(1, -1, 14), Vector3i(1, -1, 14), VoxelPalette.Base.SHADOW, 1, 0)
	g.box(Vector3i(4, -1, 14), Vector3i(4, -1, 14), VoxelPalette.Base.SHADOW, 1, 0)
	g.box(Vector3i(2, 0, 18), Vector3i(3, 3, 18), BRONZE, BRONZE_SHADE - 1, 0)
	_speckle(g, VoxelPalette.Base.STRAW_DRY, 2, PATINA_CHANCE)
	return g


func _arm_grid(x0: int) -> VoxelGrid:
	var g := _new_grid(3 + x0)
	g.box(Vector3i(x0, 0, 7), Vector3i(x0 + 1, 1, 10), skin_base, skin_shade, 0)
	g.box(Vector3i(x0, 0, 6), Vector3i(x0 + 1, 1, 6), skin_base, skin_shade - 1, 0)
	# Pauldron (two overlapping plates) and a bronze bracer.
	g.box(Vector3i(x0 - 1, -1, 11), Vector3i(x0 + 2, 2, 12), BRONZE, BRONZE_SHADE, 1)
	g.box(Vector3i(x0 - 1, -1, 10), Vector3i(x0 + 2, 2, 10), BRONZE, BRONZE_SHADE - 1, 1)
	g.box(Vector3i(x0 - 1, -1, 7), Vector3i(x0 + 2, 2, 8), BRONZE, BRONZE_SHADE, 1)
	if x0 > 0:
		# Short sword held point-up; red grip wrap.
		g.box(Vector3i(x0 + 1, -1, 6), Vector3i(x0 + 1, -1, 7), LEATHER, 3, 0)
		g.box(Vector3i(x0, -1, 8), Vector3i(x0 + 2, -1, 8), BRONZE, 5, 0)
		g.box(Vector3i(x0 + 1, -1, 9), Vector3i(x0 + 1, -1, SWORD_TOP_Z), VoxelPalette.Base.STONE, 6, 0)
	else:
		# Tall rectangular shield with a bronze frame and boss.
		g.box(Vector3i(SHIELD_X0, -3, SHIELD_Z0), Vector3i(SHIELD_X1, -3, SHIELD_Z1), KILT, 3, 1)
		for z in [SHIELD_Z0, SHIELD_Z1]:
			g.box(Vector3i(SHIELD_X0, -3, z), Vector3i(SHIELD_X1, -3, z), BRONZE, BRONZE_SHADE, 0)
		for x in [SHIELD_X0, SHIELD_X1]:
			g.box(Vector3i(x, -3, SHIELD_Z0), Vector3i(x, -3, SHIELD_Z1), BRONZE, BRONZE_SHADE, 0)
		g.box(Vector3i(-4, -4, 6), Vector3i(-2, -4, 8), BRONZE, BRONZE_SHADE + 1, 0)
	_speckle(g, VoxelPalette.Base.STRAW_DRY, 2, PATINA_CHANCE * 0.5)
	return g


func _thigh_grid(x0: int) -> VoxelGrid:
	var g := _new_grid(10 + x0)
	g.box(Vector3i(x0, 0, 3), Vector3i(x0 + 1, 1, 4), skin_base, skin_shade, 0)
	return g


func _shin_grid(x0: int) -> VoxelGrid:
	var g := _new_grid(20 + x0)
	# Bronze greave over the shin, sandal-booted foot.
	g.box(Vector3i(x0 - 1, -1, 1), Vector3i(x0 + 2, 2, 2), BRONZE, BRONZE_SHADE, 1)
	g.box(Vector3i(x0, 0, 2), Vector3i(x0 + 1, 1, 2), BRONZE, BRONZE_SHADE + 1, 0)
	g.box(Vector3i(x0, -1, 0), Vector3i(x0 + 1, 1, 0), LEATHER, 3, 0)
	_speckle(g, VoxelPalette.Base.STRAW_DRY, 2, PATINA_CHANCE)
	return g
