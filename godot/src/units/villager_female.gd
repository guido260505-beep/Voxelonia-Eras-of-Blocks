class_name VillagerFemale
extends Humanoid
## Female villager (art/sheets/unit-villager-female.jpg): long brown hair, red
## headband, grey tunic with a cross strap and satchel, a basket on the left arm.


## Creates a female villager; `unit_seed` varies the small shade differences.
static func create(unit_seed: int = 1) -> VillagerFemale:
	var v := VillagerFemale.new()
	v._seed = unit_seed
	return v


func _configure() -> void:
	hair_shade = 2
	arm_swing_neg = 0.35


func _torso_grid() -> VoxelGrid:
	var g := _new_grid(1)
	g.box(Vector3i(0, 0, 5), Vector3i(5, 2, 7), tunic_base, tunic_shade, 1)
	for x in range(6):
		if x % 2 == 1:
			g.set_voxel(Vector3i(x, 0, 4), tunic_base, tunic_shade - 1, 1)
			g.set_voxel(Vector3i(x, 2, 4), tunic_base, tunic_shade - 1, 1)
	g.box(Vector3i(0, 0, 7), Vector3i(5, 2, 7), belt_base, 3, 0)
	# Sleeveless tunic over the whole chest, bare shoulders and neck.
	g.box(Vector3i(0, 0, 8), Vector3i(5, 2, 11), tunic_base, tunic_shade, 1)
	g.box(Vector3i(1, 0, 11), Vector3i(4, 2, 11), skin_base, skin_shade, 0)
	g.box(Vector3i(2, 1, 12), Vector3i(3, 1, 12), skin_base, skin_shade - 1, 0)
	# Cross strap from the left shoulder to the right hip, with a satchel.
	for z in range(6, 12):
		var x: int = roundi((11 - z) * 4.0 / 5.0)
		g.set_voxel(Vector3i(x, -1, z), belt_base, 2, 0)
		g.set_voxel(Vector3i(x + 1, -1, z), belt_base, 2, 0)
	g.box(Vector3i(4, -2, 4), Vector3i(5, -1, 6), VoxelPalette.Base.STRAW_DRY, 2, 1)
	return g


func _head_grid() -> VoxelGrid:
	var g := _new_grid(2)
	g.box(Vector3i(1, 0, 13), Vector3i(4, 3, 16), skin_base, skin_shade, 0)
	# Long hair: crown, back down to the shoulder blades, side locks.
	g.box(Vector3i(1, 0, 16), Vector3i(4, 3, 16), hair_base, hair_shade, 1)
	g.box(Vector3i(0, 3, 9), Vector3i(5, 4, 16), hair_base, hair_shade, 1)
	for z in range(10, 16):
		for y in [0, 1, 2]:
			g.set_voxel(Vector3i(0, y, z), hair_base, hair_shade, 1)
			g.set_voxel(Vector3i(5, y, z), hair_base, hair_shade, 1)
	# Red headband.
	g.box(Vector3i(0, -1, 15), Vector3i(5, 3, 15), band_base, 3, 0)
	_face(g)
	g.box(Vector3i(1, 0, 16), Vector3i(4, 0, 16), hair_base, hair_shade, 1)
	return g


func _arm_grid(x0: int) -> VoxelGrid:
	var g := _new_grid(3 + x0)
	g.box(Vector3i(x0, 0, 7), Vector3i(x0 + 1, 1, 11), skin_base, skin_shade, 0)
	g.box(Vector3i(x0, 0, 6), Vector3i(x0 + 1, 1, 6), skin_base, skin_shade - 1, 0)
	if x0 < 0:
		# Woven basket held at the hip: darker courses between lighter ones.
		for z in range(3, 8):
			var shade: int = 3 if z % 2 == 0 else 2
			g.box(Vector3i(x0 - 3, -1, z), Vector3i(x0 + 1, 2, z),
					VoxelPalette.Base.STRAW_DRY, shade, 1)
		g.box(Vector3i(x0 - 2, 0, 8), Vector3i(x0, 1, 8), VoxelPalette.Base.STRAW_DRY, 1, 0)
	return g
