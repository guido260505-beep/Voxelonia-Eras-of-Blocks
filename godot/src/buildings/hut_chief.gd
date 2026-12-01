class_name HutChief
extends RefCounted
## Procedural voxel model of the Stone Age chief's hut.
##
## Grid space (Z up) is 40 x 40 x 28 voxels, the door faces -Y. Parts: earth floor,
## stone-and-hide wall with wooden posts and a front door, a low golden-straw thatch
## cone with a few pole rings and radial poles, a stake crown around the smoke hole,
## a skull-topped totem (front-right) and a hide banner pole (front-left).
## `build_grid()` returns the voxels; `build_mesh_instance()` meshes them for Godot (Y up).

const GRID_SIZE: Vector3i = Vector3i(40, 40, 28)
## Hut centre in voxel-edge coordinates.
const CENTER: Vector2 = Vector2(20.0, 20.0)
const DEFAULT_SEED: int = 7
## Edge length of one voxel in metres: the same cube size as the units, so a
## villager (18 voxels = 1.8 m) and the hut share one voxel scale.
const VOXEL_SIZE: float = 0.1
## The hut is modelled on a 40-voxel grid, then every voxel becomes SCALE^3 cubes,
## which makes the building SCALE times bigger (about 8 m wide, 5.6 m tall).
const SCALE: int = 2

# Floor
const FLOOR_RADIUS: float = 19.2
const FLOOR_EDGE_JITTER: float = 0.7
const FLOOR_INSIDE_SHADE: int = 1
const FLOOR_OUTSIDE_SHADE: int = 3
const FLOOR_GRASS_RADIUS: float = 17.5
const FLOOR_GRASS_CHANCE: float = 0.08

# Roof (low, wide cone)
const ROOF_R: float = 18.0
const ROOF_Z_BASE: int = 13
const ROOF_Z_APEX: int = 24
const ROOF_R_APEX: float = 1.8
const ROOF_THICKNESS: int = 3
const ROOF_EDGE_JITTER: float = 0.9
const THATCH_SHADE: int = 3
const STRIP_COUNT: int = 140
const STRAW_NOISE_CHANCE: float = 0.2
const TAIL_START: float = 2.5
const TAIL_MAX: int = 2
const TAIL_SKIP_CHANCE: float = 0.3
## Weathered thatch (art bible, Section 4: the ground is quiet, so the roof must not be a
## saturated yellow). Rolls below DRY go to dry straw, then GRASS, then the rest is grey.
const THATCH_DRY_CHANCE: float = 0.5
const THATCH_GRASS_CHANCE: float = 0.35
const THATCH_DRY_SHADE: int = 2
const THATCH_GRASS_SHADE: int = 1
const THATCH_GREY_SHADE: int = 3
const GRASS_TUFT_CHANCE: float = 0.03
const RING_RADII: PackedFloat32Array = [7.0, 11.5, 15.5]
const RADIAL_START: float = 5.0
const POLE_SHADE: int = 3
## Roof rings are lighter than structural posts so they read as thin binding, not beams.
const RING_SHADE: int = 4
const RING_HALF_WIDTH: float = 0.36
const RADIAL_POLES: int = 6
const RADIAL_PHASE_DEG: float = 20.0
const RADIAL_STEP: float = 0.4
const CROWN_STAKES: int = 7
const CROWN_RADIUS: float = 2.8

# Wall
const WALL_IN: float = 14.8
const WALL_OUT: float = 16.3
const STONE_HEIGHT: int = 3
const STONE_BLOCKS: int = 30
const POST_COUNT: int = 10
const POST_HALF_WIDTH: float = 0.7
const POST_R_MIN: float = 15.3
const POST_R_MAX: float = 17.1
const STONE_BUMP_DEPTH: float = 0.9
const MOSS_CHANCE: float = 0.93

# Door (faces -Y)
const DOOR_HALF_WIDTH: float = 3.5
## 10 voxels x SCALE x VOXEL_SIZE = 2.0 m: a villager walks in without ducking.
const DOOR_HEIGHT: int = 10
const DOOR_FRONT_Y: float = -8.0

# Totem (front-right) and banner (front-left)
const TOTEM_ORIGIN: Vector2i = Vector2i(30, 3)
const TOTEM_TOP_Z: int = 22
const BANNER_POLE: Vector2i = Vector2i(9, 4)
const BANNER_POLE_TOP_Z: int = 25
const BANNER_Z0: int = 13

var grid: VoxelGrid
var _seed: int
## Cells of the thatch roof. Kept apart from the palette base because the weathered
## thatch mixes several bases (dry straw, grass, grey), so the base cannot identify it.
var _thatch: Dictionary = {}


## Builds the hut voxels deterministically for `hut_seed`.
static func build_grid(hut_seed: int = DEFAULT_SEED) -> VoxelGrid:
	var builder := HutChief.new()
	builder._seed = hut_seed
	builder.grid = VoxelGrid.new(hut_seed)
	builder._build_all()
	return builder.grid


## Meshes `hut_grid` (or a fresh hut when null) into a MeshInstance3D centred on its
## own footprint, with the floor at y = 0 and the door facing +Z.
static func build_mesh_instance(hut_grid: VoxelGrid = null,
		voxel_size: float = VOXEL_SIZE) -> MeshInstance3D:
	var g: VoxelGrid = hut_grid if hut_grid != null else build_grid()
	g = g.upscaled(SCALE)
	var mi := MeshInstance3D.new()
	mi.name = "HutChief"
	mi.mesh = VoxelMesher.build_mesh(g, voxel_size)
	mi.position = Vector3(-CENTER.x * SCALE * voxel_size, 0.0, CENTER.y * SCALE * voxel_size)
	return mi


func _build_all() -> void:
	_floor()
	_roof()
	_wall()
	_posts()
	_door()
	_roof_poles()
	_totem()
	_banner()


# -- helpers -----------------------------------------------------------------
func _offset(x: int, y: int) -> Vector2:
	return Vector2(x + 0.5, y + 0.5) - CENTER


func _h01(tag: String, a: int, b: int = 0) -> float:
	return float(hash([_seed, tag, a, b]) & 0xFFFFFF) / 16777216.0


func _roof_top(r: float) -> int:
	return VoxelGrid.cone_top(ROOF_Z_BASE, ROOF_R, ROOF_Z_APEX - ROOF_Z_BASE, ROOF_R_APEX, r)


func _roof_low(r: float) -> int:
	return _roof_top(r) - ROOF_THICKNESS + 1


func _strip_of(angle: float) -> int:
	return int((angle + PI) / TAU * STRIP_COUNT) % STRIP_COUNT


func _put(x: int, y: int, z: int, base: int, shade: int, jitter: int = 1) -> void:
	grid.set_voxel(Vector3i(x, y, z), base, shade, jitter)


# -- parts -------------------------------------------------------------------
func _floor() -> void:
	grid.disc(CENTER, 0, FLOOR_RADIUS, VoxelPalette.Base.EARTH, FLOOR_OUTSIDE_SHADE, 1,
			FLOOR_EDGE_JITTER)
	grid.disc(CENTER, 0, WALL_IN, VoxelPalette.Base.EARTH, FLOOR_INSIDE_SHADE, 1)
	for x in range(GRID_SIZE.x):
		for y in range(GRID_SIZE.y):
			var p := Vector3i(x, y, 0)
			if grid.has(p) and _offset(x, y).length() > FLOOR_GRASS_RADIUS \
					and grid.rng.randf() < FLOOR_GRASS_CHANCE:
				grid.set_voxel(p, VoxelPalette.Base.GRASS, VoxelPalette.SHADE_BASE - 1, 1)


func _roof() -> void:
	grid.cone(CENTER, ROOF_Z_BASE, ROOF_R, ROOF_Z_APEX - ROOF_Z_BASE, ROOF_THICKNESS,
			VoxelPalette.Base.STRAW, THATCH_SHADE, 0, ROOF_R_APEX, ROOF_EDGE_JITTER)
	_thatch_fringe()
	_thatch_texture()


## Hanging straw tails below the eaves: ragged lower edge.
func _thatch_fringe() -> void:
	for x in range(GRID_SIZE.x):
		for y in range(GRID_SIZE.y):
			var d: Vector2 = _offset(x, y)
			var r: float = d.length()
			if r < ROOF_R - TAIL_START or r >= ROOF_R + ROOF_EDGE_JITTER:
				continue
			var low: int = _roof_low(r)
			if not grid.has(Vector3i(x, y, low)):
				continue
			var tail: int = int(_h01("tail", _strip_of(d.angle())) * (TAIL_MAX + 1))
			for z in range(low - tail, low):
				if grid.rng.randf() >= TAIL_SKIP_CHANCE:
					grid.set_voxel(Vector3i(x, y, z), VoxelPalette.Base.STRAW, THATCH_SHADE, 0)


## Recolours the straw: radial streaks per strip, courses, dry straw and grass tufts.
func _thatch_texture() -> void:
	for p: Vector3i in grid.cells.keys():
		if VoxelPalette.base_of(grid.cells[p]) != VoxelPalette.Base.STRAW:
			continue
		var d: Vector2 = _offset(p.x, p.y)
		# Strands run down the slope: colour varies by angle (strip), not by height,
		# so the cone reads smooth instead of stepped like a dome.
		var streak: int = int(_h01("streak", _strip_of(d.angle())) * 3.0) - 1
		var noise: int = 0
		if grid.rng.randf() < STRAW_NOISE_CHANCE:
			noise = grid.rng.randi_range(-1, 1)
		var base: int = VoxelPalette.Base.STONE
		var sh: int = THATCH_GREY_SHADE + streak + noise
		var roll: float = grid.rng.randf()
		if roll < THATCH_DRY_CHANCE:
			base = VoxelPalette.Base.STRAW_DRY
			sh = THATCH_DRY_SHADE + streak + noise
		elif roll < THATCH_DRY_CHANCE + THATCH_GRASS_CHANCE:
			base = VoxelPalette.Base.GRASS
			sh = THATCH_GRASS_SHADE + streak + noise
		elif roll > 1.0 - GRASS_TUFT_CHANCE:
			base = VoxelPalette.Base.GRASS
			sh = VoxelPalette.SHADE_BASE - 1
		grid.set_voxel(p, base, sh, 0)
		_thatch[p] = true


func _wall() -> void:
	var panels: float = float(POST_COUNT)
	for x in range(GRID_SIZE.x):
		for y in range(GRID_SIZE.y):
			var d: Vector2 = _offset(x, y)
			var r: float = d.length()
			if r < WALL_IN or r >= WALL_OUT + STONE_BUMP_DEPTH:
				continue
			var a: float = d.angle()
			var bucket: int = int((a + PI) / TAU * STONE_BLOCKS) % STONE_BLOCKS
			var stone_top: int = STONE_HEIGHT + (1 if _h01("st", bucket) > 0.6 else 0)
			if r >= WALL_OUT:
				if _h01("bump", bucket) < 0.5:
					continue
				for z in range(1, STONE_HEIGHT + 1):
					_put_stone(x, y, z, bucket)
				continue
			var panel: int = int(((a + PI) / TAU * panels + 0.5)) % POST_COUNT
			var zmax: int = _roof_low(r) - 1
			for z in range(1, zmax + 1):
				if z <= stone_top:
					_put_stone(x, y, z, bucket)
				else:
					var ph: float = _h01("panel", panel)
					var base: int = VoxelPalette.Base.HIDE if ph > 0.25 else VoxelPalette.Base.EARTH
					var sh: int = 3 + int(ph * 3.0)
					if z >= zmax - 1 or z == stone_top + 1:
						sh -= 1
					_put(x, y, z, base, sh)


func _put_stone(x: int, y: int, z: int, bucket: int) -> void:
	var row: int = (z - 1 + (bucket % 2)) / 2
	if _h01("moss", bucket, row) > MOSS_CHANCE:
		_put(x, y, z, VoxelPalette.Base.GRASS, 2)
	else:
		_put(x, y, z, VoxelPalette.Base.STONE, 1 + int(_h01("stone", bucket, row) * 4.0))


func _posts() -> void:
	for x in range(GRID_SIZE.x):
		for y in range(GRID_SIZE.y):
			var d: Vector2 = _offset(x, y)
			var r: float = d.length()
			if r < POST_R_MIN or r >= POST_R_MAX:
				continue
			for k in range(POST_COUNT):
				var pa: float = deg_to_rad(-90.0 + 180.0 / POST_COUNT + 360.0 / POST_COUNT * k)
				if absf(angle_difference(pa, d.angle())) * r <= POST_HALF_WIDTH:
					for z in range(1, _roof_low(r) + 1):
						_put(x, y, z, VoxelPalette.Base.WOOD, POLE_SHADE)


func _door() -> void:
	for p: Vector3i in grid.cells.keys():
		var d: Vector2 = _offset(p.x, p.y)
		var is_straw: bool = _thatch.has(p)
		if d.y < DOOR_FRONT_Y and absf(d.x) < DOOR_HALF_WIDTH and p.z >= 1 \
				and p.z < DOOR_HEIGHT + 1 and not is_straw:
			grid.erase(p)
	for x in range(GRID_SIZE.x):
		for y in range(GRID_SIZE.y):
			var d: Vector2 = _offset(x, y)
			var r: float = d.length()
			if d.y >= DOOR_FRONT_Y or absf(d.x) >= DOOR_HALF_WIDTH + 2.5:
				continue
			if absf(d.x) < DOOR_HALF_WIDTH + 0.6 and r >= WALL_IN and r < POST_R_MAX:
				_put(x, y, DOOR_HEIGHT + 1, VoxelPalette.Base.WOOD, POLE_SHADE)
			if r < WALL_IN + 0.7:
				for z in range(1, DOOR_HEIGHT + 2):
					if grid.has(Vector3i(x, y, z)):
						_put(x, y, z, VoxelPalette.Base.SHADOW, 0)
			if d.y < -11.0 and r >= 12.0 and r < 13.2 and absf(d.x) < DOOR_HALF_WIDTH + 2.0:
				for z in range(1, DOOR_HEIGHT + 2):
					_put(x, y, z, VoxelPalette.Base.SHADOW, 0)


func _roof_poles() -> void:
	# Concentric rings lying on the thatch.
	for ring_r: float in RING_RADII:
		for x in range(GRID_SIZE.x):
			for y in range(GRID_SIZE.y):
				var r: float = _offset(x, y).length()
				if absf(r - ring_r) < RING_HALF_WIDTH:
					_put(x, y, _roof_top(r), VoxelPalette.Base.WOOD, RING_SHADE)
	# Radial poles from the smoke hole to just past the eaves.
	for k in range(RADIAL_POLES):
		var ang: float = deg_to_rad(RADIAL_PHASE_DEG + 360.0 / RADIAL_POLES * k)
		var t: float = RADIAL_START
		while t < ROOF_R + 1.0:
			var pos: Vector2 = CENTER + Vector2(cos(ang), sin(ang)) * t
			var cell := Vector2i(pos.floor())
			var r: float = _offset(cell.x, cell.y).length()
			_put(cell.x, cell.y, _roof_top(minf(r, ROOF_R)) + 1, VoxelPalette.Base.WOOD, POLE_SHADE)
			t += RADIAL_STEP
	# Crown of short stakes around the smoke hole.
	for k in range(CROWN_STAKES):
		var ang: float = deg_to_rad(360.0 / CROWN_STAKES * k + 10.0)
		var pos: Vector2 = CENTER + Vector2(cos(ang), sin(ang)) * CROWN_RADIUS
		var cell := Vector2i(pos.floor())
		var r: float = _offset(cell.x, cell.y).length()
		var z0: float = _roof_top(r) + 1.0
		var height: float = 2.0 + float(grid.rng.randi_range(0, 1))
		grid.pole(Vector3(cell.x + 0.5, cell.y + 0.5, z0), Vector3(cell.x + 0.5, cell.y + 0.5, z0 + height - 0.5),
				1.0, VoxelPalette.Base.WOOD, POLE_SHADE, 1)


func _totem() -> void:
	var x0: int = TOTEM_ORIGIN.x
	var y0: int = TOTEM_ORIGIN.y
	# Earth patch and stone footing.
	grid.box(Vector3i(x0 - 1, y0 - 1, 0), Vector3i(x0 + 2, y0 + 2, 0), VoxelPalette.Base.EARTH, 3, 1)
	grid.box(Vector3i(x0 - 1, y0 - 1, 1), Vector3i(x0 + 2, y0 + 2, 1), VoxelPalette.Base.STONE, 4, 1)
	for corner: Vector2i in [Vector2i(-1, -1), Vector2i(2, -1), Vector2i(-1, 2), Vector2i(2, 2)]:
		grid.erase(Vector3i(x0 + corner.x, y0 + corner.y, 1))
	# 2x2 shaft with darker carved bands.
	grid.box(Vector3i(x0, y0, 2), Vector3i(x0 + 1, y0 + 1, TOTEM_TOP_Z), VoxelPalette.Base.WOOD, 3, 1)
	for z: int in [5, 10, 15]:
		grid.box(Vector3i(x0, y0, z), Vector3i(x0 + 1, y0 + 1, z), VoxelPalette.Base.WOOD, 1, 0)
	# Carved face on the front: natural wood, dark eye holes and mouth, jutting nose.
	for dx in range(2):
		_put(x0 + dx, y0, 13, VoxelPalette.Base.SHADOW, 1, 0)
		_put(x0 + dx, y0, 9, VoxelPalette.Base.SHADOW, 2, 0)
		_put(x0 + dx, y0 - 1, 11, VoxelPalette.Base.WOOD, 4, 0)
	# Skull: cranium, snout, eye sockets, small horns.
	var zs: int = TOTEM_TOP_Z + 1
	for x in range(x0 - 1, x0 + 3):
		for y in range(y0, y0 + 3):
			for z in range(zs, zs + 3):
				if z == zs + 2 and (x == x0 - 1 or x == x0 + 2):
					continue
				_put(x, y, z, VoxelPalette.Base.BONE, 2 + (1 if z == zs + 2 else 0))
	for x in range(x0, x0 + 2):
		for y in range(y0 - 2, y0):
			for z in range(zs, zs + 2):
				_put(x, y, z, VoxelPalette.Base.BONE, 2)
		_put(x, y0 - 2, zs, VoxelPalette.Base.SHADOW, 2, 0)
	for x: int in [x0, x0 + 1]:
		_put(x, y0, zs + 1, VoxelPalette.Base.SHADOW, 1, 0)
	var horn: Array[Vector2i] = [Vector2i(-2, 2), Vector2i(-3, 3), Vector2i(-3, 4)]
	for h: Vector2i in horn:
		_put(x0 + h.x, y0 + 1, zs + h.y, VoxelPalette.Base.BONE, 2, 0)
		_put(x0 + 1 - h.x, y0 + 1, zs + h.y, VoxelPalette.Base.BONE, 2, 0)


func _banner() -> void:
	var px: int = BANNER_POLE.x
	var py: int = BANNER_POLE.y
	_put(px, py, 0, VoxelPalette.Base.EARTH, 3)
	grid.pole(Vector3(px + 0.5, py + 0.5, 1.0), Vector3(px + 0.5, py + 0.5, BANNER_POLE_TOP_Z),
			1.0, VoxelPalette.Base.WOOD, POLE_SHADE, 1)
	grid.panel(Vector3i(px - 2, py, BANNER_Z0 + 8), Vector3i(1, 0, 0), Vector3i(1, 0, 0), 6, 1,
			VoxelPalette.Base.WOOD, 2, 1)
	# Hide banner hanging from the cross bar, red band across the middle.
	grid.panel(Vector3i(px - 1, py - 1, BANNER_Z0), Vector3i(1, 0, 0), Vector3i(0, 0, 1), 4, 8,
			VoxelPalette.Base.HIDE, 4, 1)
	grid.panel(Vector3i(px - 1, py - 1, BANNER_Z0 + 4), Vector3i(1, 0, 0), Vector3i(0, 0, 1), 4, 2,
			VoxelPalette.Base.TRIBE_RED, 4, 1)
	for cell: Vector2i in [Vector2i(px, BANNER_Z0), Vector2i(px + 1, BANNER_Z0), Vector2i(px, BANNER_Z0 + 1)]:
		grid.erase(Vector3i(cell.x, py - 1, cell.y))
