class_name Rider
extends Humanoid
## Mounted rider (art/sheets/unit-rider-red.jpg): slate metal helmet with a red crest, brown
## cuirass, cream tunic, red cape, boots, spear and a round brown shield with a red rim.
## It starts seated: add it to a Horse with Horse.mount().

## Metal is dark slate grey, never a tribe colour (art bible, Section 5: one tribe colour per unit).
const METAL: int = VoxelPalette.Base.SHADOW
const METAL_SHADE: int = 5
const CREAM: int = VoxelPalette.Base.BONE
const CREAM_SHADE: int = 5
const LEATHER: int = VoxelPalette.Base.WOOD
const CUIRASS: int = VoxelPalette.Base.HIDE
const CAPE: int = VoxelPalette.Base.TRIBE_RED
const SPEAR_TOP_Z: int = 30
const SHIELD_CENTER: Vector2 = Vector2(-2.0, 8.0)
const SHIELD_RADIUS: float = 3.2


## Creates a rider; `unit_seed` varies the small shade differences.
static func create(unit_seed: int = 1) -> Rider:
	var r := Rider.new()
	r._seed = unit_seed
	return r


func _configure() -> void:
	seated = true
	arm_swing_neg = 0.5
	arm_swing_pos = 0.2


func _torso_grid() -> VoxelGrid:
	var g := _new_grid(1)
	g.box(Vector3i(0, 0, 3), Vector3i(5, 2, 6), CREAM, CREAM_SHADE, 1)
	g.box(Vector3i(0, 0, 7), Vector3i(5, 2, 11), CREAM, CREAM_SHADE, 1)
	g.box(Vector3i(0, -1, 7), Vector3i(5, 3, 7), LEATHER, 3, 0)
	# Brown cuirass made of plates, with metal shoulder studs.
	g.box(Vector3i(0, -1, 8), Vector3i(5, 3, 11), CUIRASS, 4, 1)
	for z in [9, 10]:
		for x in range(0, 6, 2):
			g.set_voxel(Vector3i(x, -2, z), CUIRASS, 5, 0)
	g.set_voxel(Vector3i(0, -2, 11), METAL, METAL_SHADE, 0)
	g.set_voxel(Vector3i(5, -2, 11), METAL, METAL_SHADE, 0)
	g.box(Vector3i(2, 1, 12), Vector3i(3, 1, 12), skin_base, skin_shade - 1, 0)
	# Red cape hanging from the shoulders down the back.
	g.box(Vector3i(0, 3, 4), Vector3i(5, 3, 12), CAPE, 3, 1)
	g.box(Vector3i(-1, 2, 9), Vector3i(-1, 3, 12), CAPE, 2, 1)
	g.box(Vector3i(6, 2, 9), Vector3i(6, 3, 12), CAPE, 2, 1)
	return g


func _head_grid() -> VoxelGrid:
	var g := _new_grid(2)
	g.box(Vector3i(1, 0, 13), Vector3i(4, 3, 16), skin_base, skin_shade, 0)
	g.box(Vector3i(1, 3, 12), Vector3i(4, 3, 16), hair_base, hair_shade, 1)
	g.box(Vector3i(1, -1, 13), Vector3i(4, 0, 14), hair_base, hair_shade - 1, 1)
	g.box(Vector3i(2, -1, 14), Vector3i(3, -1, 14), skin_base, skin_shade - 1, 0)
	g.set_voxel(Vector3i(2, 0, 14), VoxelPalette.Base.SHADOW, 2, 0)
	g.set_voxel(Vector3i(3, 0, 14), VoxelPalette.Base.SHADOW, 2, 0)
	# Metal helmet: dome, cheek plates, brow, then a tall red crest.
	g.box(Vector3i(0, -1, 16), Vector3i(5, 4, 17), METAL, METAL_SHADE, 1)
	g.box(Vector3i(0, 0, 13), Vector3i(0, 3, 15), METAL, METAL_SHADE - 1, 1)
	g.box(Vector3i(5, 0, 13), Vector3i(5, 3, 15), METAL, METAL_SHADE - 1, 1)
	g.box(Vector3i(0, -1, 15), Vector3i(5, -1, 15), METAL, METAL_SHADE, 0)
	g.box(Vector3i(2, 0, 18), Vector3i(3, 3, 19), CAPE, 3, 0)
	g.box(Vector3i(2, 1, 20), Vector3i(3, 2, 21), CAPE, 4, 0)
	return g


func _arm_grid(x0: int) -> VoxelGrid:
	var g := _new_grid(3 + x0)
	g.box(Vector3i(x0, 0, 7), Vector3i(x0 + 1, 1, 9), skin_base, skin_shade, 0)
	g.box(Vector3i(x0, 0, 10), Vector3i(x0 + 1, 1, 11), CREAM, CREAM_SHADE, 0)
	g.box(Vector3i(x0, 0, 6), Vector3i(x0 + 1, 1, 6), skin_base, skin_shade - 1, 0)
	g.box(Vector3i(x0 - 1, -1, 7), Vector3i(x0 + 2, 2, 8), LEATHER, 4, 1)
	if x0 > 0:
		g.box(Vector3i(x0 + 1, -1, 4), Vector3i(x0 + 1, -1, SPEAR_TOP_Z - 2), LEATHER, 4, 1)
		g.box(Vector3i(x0 + 1, -1, SPEAR_TOP_Z - 1), Vector3i(x0 + 1, -1, SPEAR_TOP_Z), METAL, METAL_SHADE, 0)
	else:
		for x in range(int(SHIELD_CENTER.x - SHIELD_RADIUS) - 1, int(SHIELD_CENTER.x + SHIELD_RADIUS) + 2):
			for z in range(int(SHIELD_CENTER.y - SHIELD_RADIUS) - 1, int(SHIELD_CENTER.y + SHIELD_RADIUS) + 2):
				var d: float = Vector2(x + 0.5, z + 0.5).distance_to(SHIELD_CENTER)
				if d <= SHIELD_RADIUS:
					var rim: bool = d > SHIELD_RADIUS - 1.0
					g.set_voxel(Vector3i(x, -2, z), CAPE if rim else LEATHER, 3 if rim else 4, 1)
		g.set_voxel(Vector3i(-2, -3, 8), METAL, METAL_SHADE, 0)
		g.set_voxel(Vector3i(-3, -3, 8), METAL, METAL_SHADE, 0)
	return g


func _shin_grid(x0: int) -> VoxelGrid:
	var g := _new_grid(20 + x0)
	# High leather boots up to the knee.
	g.box(Vector3i(x0, 0, 1), Vector3i(x0 + 1, 1, 2), LEATHER, 3, 1)
	g.box(Vector3i(x0, -1, 0), Vector3i(x0 + 1, 1, 0), LEATHER, 2, 0)
	return g
