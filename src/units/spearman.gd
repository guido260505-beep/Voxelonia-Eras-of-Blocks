class_name Spearman
extends Humanoid
## Spearman (art/sheets/unit-spearman-red.jpg): slate metal cap, beard, cream tunic with a
## diagonal red sash, brown belt, sandals; spear in the right hand, round red shield.

const CREAM: int = VoxelPalette.Base.BONE
const CREAM_SHADE: int = 5
const SASH: int = VoxelPalette.Base.TRIBE_RED
const LEATHER: int = VoxelPalette.Base.WOOD
## Metal is dark slate grey, never a tribe colour (art bible, Section 5: one tribe colour per unit).
const METAL: int = VoxelPalette.Base.SHADOW
const SPEAR_TOP_Z: int = 25
const SHIELD_CENTER: Vector2 = Vector2(-2.0, 8.0)
const SHIELD_RADIUS: float = 3.4


## Creates a spearman; `unit_seed` varies the small shade differences.
static func create(unit_seed: int = 1) -> Spearman:
	var s := Spearman.new()
	s._seed = unit_seed
	return s


func _configure() -> void:
	skin_shade = 6
	hair_shade = 3
	arm_swing_pos = 0.12
	arm_swing_neg = 0.2


func _torso_grid() -> VoxelGrid:
	var g := _new_grid(1)
	# Tunic: skirt to above the knees, belt, shirt with short sleeves (in the arms).
	g.box(Vector3i(0, 0, 3), Vector3i(5, 2, 6), CREAM, CREAM_SHADE, 1)
	g.box(Vector3i(0, 0, 7), Vector3i(5, 2, 11), CREAM, CREAM_SHADE, 1)
	g.box(Vector3i(0, -1, 7), Vector3i(5, 3, 7), LEATHER, 3, 0)
	g.set_voxel(Vector3i(2, -2, 7), METAL, 5, 0)
	g.set_voxel(Vector3i(3, -2, 7), METAL, 5, 0)
	# V neck showing skin.
	g.box(Vector3i(2, -1, 11), Vector3i(3, 0, 11), skin_base, skin_shade, 0)
	g.box(Vector3i(2, 1, 12), Vector3i(3, 1, 12), skin_base, skin_shade - 1, 0)
	# Red sash from the left shoulder to the right hip, ends hanging below the belt.
	for z in range(7, 12):
		var x: int = roundi((11 - z) * 4.0 / 4.0)
		g.set_voxel(Vector3i(x, -1, z), SASH, 3, 0)
		g.set_voxel(Vector3i(x + 1, -1, z), SASH, 3, 0)
	g.box(Vector3i(3, -1, 3), Vector3i(4, -1, 6), SASH, 3, 0)
	return g


func _head_grid() -> VoxelGrid:
	var g := _new_grid(2)
	g.box(Vector3i(1, 0, 13), Vector3i(4, 3, 16), skin_base, skin_shade, 0)
	# Hair at the back and sides, beard on the chin.
	g.box(Vector3i(1, 3, 12), Vector3i(4, 3, 16), hair_base, hair_shade, 1)
	for z in range(13, 16):
		for y in [1, 2]:
			g.set_voxel(Vector3i(1, y, z), hair_base, hair_shade, 1)
			g.set_voxel(Vector3i(4, y, z), hair_base, hair_shade, 1)
	g.box(Vector3i(1, -1, 13), Vector3i(4, 0, 14), hair_base, hair_shade - 1, 1)
	g.box(Vector3i(2, -1, 14), Vector3i(3, -1, 14), skin_base, skin_shade - 1, 0)
	# Metal cap with a front brim.
	g.box(Vector3i(1, -1, 17), Vector3i(4, 3, 17), METAL, 4, 1)
	g.box(Vector3i(0, -1, 16), Vector3i(5, 4, 16), METAL, 4, 1)
	g.box(Vector3i(0, 4, 13), Vector3i(5, 4, 15), hair_base, hair_shade, 1)
	g.set_voxel(Vector3i(2, 0, 14), VoxelPalette.Base.SHADOW, 2, 0)
	g.set_voxel(Vector3i(3, 0, 14), VoxelPalette.Base.SHADOW, 2, 0)
	return g


func _arm_grid(x0: int) -> VoxelGrid:
	var g := _new_grid(3 + x0)
	g.box(Vector3i(x0, 0, 7), Vector3i(x0 + 1, 1, 9), skin_base, skin_shade, 0)
	g.box(Vector3i(x0, 0, 10), Vector3i(x0 + 1, 1, 11), CREAM, CREAM_SHADE, 0)
	g.box(Vector3i(x0, 0, 6), Vector3i(x0 + 1, 1, 6), skin_base, skin_shade - 1, 0)
	if x0 > 0:
		# Spear held upright just in front of the hand.
		g.box(Vector3i(x0 + 1, -1, 0), Vector3i(x0 + 1, -1, SPEAR_TOP_Z - 2), LEATHER, 4, 1)
		g.box(Vector3i(x0 + 1, -1, SPEAR_TOP_Z - 1), Vector3i(x0 + 1, -1, SPEAR_TOP_Z),
				VoxelPalette.Base.STONE, 6, 0)
	else:
		# Round red shield in front of the left arm, with a metal boss and rim.
		_disc_xz(g, SHIELD_CENTER, SHIELD_RADIUS, -2, SASH, 3)
		g.set_voxel(Vector3i(-2, -3, 8), METAL, 6, 0)
		g.set_voxel(Vector3i(-3, -3, 8), METAL, 6, 0)
	return g


func _shin_grid(x0: int) -> VoxelGrid:
	var g := _new_grid(20 + x0)
	g.box(Vector3i(x0, 0, 1), Vector3i(x0 + 1, 1, 2), skin_base, skin_shade, 0)
	g.box(Vector3i(x0, -1, 0), Vector3i(x0 + 1, 1, 0), skin_base, skin_shade - 1, 0)
	# Sandal straps.
	g.box(Vector3i(x0, 0, 1), Vector3i(x0 + 1, 1, 1), LEATHER, 3, 0)
	g.box(Vector3i(x0, -1, 0), Vector3i(x0 + 1, 1, 0), LEATHER, 3, 0)
	return g


## Filled disc in the XZ plane at depth `y`, with a metal rim.
func _disc_xz(g: VoxelGrid, c: Vector2, radius: float, y: int, base: int, shade: int) -> void:
	for x in range(int(c.x - radius) - 1, int(c.x + radius) + 2):
		for z in range(int(c.y - radius) - 1, int(c.y + radius) + 2):
			var d: float = Vector2(x + 0.5, z + 0.5).distance_to(c)
			if d <= radius:
				var rim: bool = d > radius - 1.0
				g.set_voxel(Vector3i(x, y, z), METAL if rim else base, 5 if rim else shade, 1)
