class_name VoxelGrid
extends RefCounted
## Sparse voxel grid (Vector3i -> flat palette index) with reusable shape blocks.
##
## Grid space is right-handed with Z up. Every block takes a base colour
## (VoxelPalette.Base), a base shade and a shade-jitter amount: the shade of each
## voxel is offset by up to `jitter` steps (half of the voxels stay unchanged), drawn
## from the grid's seeded RNG so results are deterministic.

## Probability that a jittered voxel keeps its exact shade.
const JITTER_KEEP_CHANCE: float = 0.5
## Step used when sampling a pole's line, in voxels.
const POLE_STEP: float = 0.25
## Offset to the centre of a voxel cell.
const HALF: float = 0.5

## Voxel storage: Vector3i -> int (flat palette index 0..127).
var cells: Dictionary = {}
## Deterministic RNG used for shade jitter.
var rng := RandomNumberGenerator.new()


func _init(rng_seed: int = 1) -> void:
	rng.seed = rng_seed


## Number of filled voxels.
func count() -> int:
	return cells.size()


## True when the cell is filled.
func has(p: Vector3i) -> bool:
	return cells.has(p)


## Returns the palette index at `p`, or -1 when empty.
func get_index_at(p: Vector3i) -> int:
	return cells.get(p, -1)


## Removes a voxel.
func erase(p: Vector3i) -> void:
	cells.erase(p)


## Returns a copy where every voxel becomes a `factor`^3 block of the same colour:
## same shape and colours, `factor` times bigger at the same cube size.
func upscaled(factor: int) -> VoxelGrid:
	var out := VoxelGrid.new()
	for p: Vector3i in cells:
		var idx: int = cells[p]
		var base: Vector3i = p * factor
		for dx in range(factor):
			for dy in range(factor):
				for dz in range(factor):
					out.cells[base + Vector3i(dx, dy, dz)] = idx
	return out


## Sets one voxel to `base` at `shade`, jittered by up to `jitter` shade steps.
func set_voxel(p: Vector3i, base: int, shade: int, jitter: int = 0) -> void:
	cells[p] = VoxelPalette.index_of(base, shade + _jitter_offset(jitter))


## Sets one voxel to an explicit flat palette index.
func set_index(p: Vector3i, palette_index: int) -> void:
	cells[p] = clampi(palette_index, 0, VoxelPalette.BASE_COUNT * VoxelPalette.SHADE_COUNT - 1)


## Returns the (min, max) inclusive cell bounds of the grid; both zero when empty.
func bounds() -> Array[Vector3i]:
	if cells.is_empty():
		return [Vector3i.ZERO, Vector3i.ZERO]
	var lo: Vector3i = cells.keys()[0]
	var hi: Vector3i = lo
	for p: Vector3i in cells:
		lo = lo.min(p)
		hi = hi.max(p)
	return [lo, hi]


## Filled axis-aligned box between corners `from` and `to` (inclusive).
func box(from: Vector3i, to: Vector3i, base: int, shade: int, jitter: int = 0) -> void:
	var lo: Vector3i = from.min(to)
	var hi: Vector3i = from.max(to)
	for x in range(lo.x, hi.x + 1):
		for y in range(lo.y, hi.y + 1):
			for z in range(lo.z, hi.z + 1):
				set_voxel(Vector3i(x, y, z), base, shade, jitter)


## Filled disc at height `z`. `center` is in voxel-edge coordinates (cell (0,0) spans 0..1).
## `edge_jitter` (voxels) makes the rim irregular.
func disc(center: Vector2, z: int, radius: float, base: int, shade: int,
		jitter: int = 0, edge_jitter: float = 0.0) -> void:
	ring(center, 0.0, radius, z, z, base, shade, jitter, edge_jitter)


## Ring (annulus) between `r_in` and `r_out`, from height `z0` to `z1` inclusive.
func ring(center: Vector2, r_in: float, r_out: float, z0: int, z1: int, base: int,
		shade: int, jitter: int = 0, edge_jitter: float = 0.0) -> void:
	var reach: int = ceili(r_out + edge_jitter) + 1
	for x in range(floori(center.x) - reach, floori(center.x) + reach + 1):
		for y in range(floori(center.y) - reach, floori(center.y) + reach + 1):
			var d: Vector2 = Vector2(x + HALF, y + HALF) - center
			var r: float = d.length()
			var out_edge: float = r_out + edge_jitter * edge_noise(d.angle())
			if r < r_in or r >= out_edge:
				continue
			for z in range(z0, z1 + 1):
				set_voxel(Vector3i(x, y, z), base, shade, jitter)


## Solid cylinder (stacked discs) from `z0` to `z1` inclusive.
func cylinder(center: Vector2, radius: float, z0: int, z1: int, base: int, shade: int,
		jitter: int = 0, edge_jitter: float = 0.0) -> void:
	ring(center, 0.0, radius, z0, z1, base, shade, jitter, edge_jitter)


## Cone shell. The surface height falls linearly from `height` above `z_base` at
## `apex_radius` to 0 at `base_radius`; the shell is `thickness` voxels thick (downwards).
## `edge_jitter` ragged-trims the outer rim.
func cone(center: Vector2, z_base: int, base_radius: float, height: float, thickness: int,
		base: int, shade: int, jitter: int = 0, apex_radius: float = 0.0,
		edge_jitter: float = 0.0) -> void:
	var reach: int = ceili(base_radius + edge_jitter) + 1
	for x in range(floori(center.x) - reach, floori(center.x) + reach + 1):
		for y in range(floori(center.y) - reach, floori(center.y) + reach + 1):
			var d: Vector2 = Vector2(x + HALF, y + HALF) - center
			var r: float = d.length()
			var out_edge: float = base_radius + edge_jitter * edge_noise(d.angle())
			if r < apex_radius or r >= out_edge:
				continue
			var top: int = cone_top(z_base, base_radius, height, apex_radius, r)
			for z in range(top - thickness + 1, top + 1):
				set_voxel(Vector3i(x, y, z), base, shade, jitter)


## Height (cell z) of a cone surface at radius `r`; matches what `cone()` generates.
static func cone_top(z_base: int, base_radius: float, height: float, apex_radius: float,
		r: float) -> int:
	var t: float = clampf((base_radius - r) / maxf(base_radius - apex_radius, 0.001), 0.0, 1.0)
	return z_base + roundi(t * height)


## Straight pole between two points (voxel-edge coordinates) with the given thickness.
func pole(from: Vector3, to: Vector3, thickness: float, base: int, shade: int,
		jitter: int = 0) -> void:
	var length: float = from.distance_to(to)
	var steps: int = maxi(1, ceili(length / POLE_STEP))
	var radius: float = thickness * HALF
	var reach: int = ceili(radius)
	for i in range(steps + 1):
		var p: Vector3 = from.lerp(to, float(i) / steps)
		var cell := Vector3i(p.floor())
		if radius <= HALF:
			set_voxel(cell, base, shade, jitter)
			continue
		for dx in range(-reach, reach + 1):
			for dy in range(-reach, reach + 1):
				for dz in range(-reach, reach + 1):
					var c: Vector3i = cell + Vector3i(dx, dy, dz)
					if (Vector3(c) + Vector3.ONE * HALF).distance_to(p) <= radius:
						set_voxel(c, base, shade, jitter)


## Flat rectangular panel of `width` x `height` cells spanning axes `u` and `v` from `origin`.
func panel(origin: Vector3i, u: Vector3i, v: Vector3i, width: int, height: int, base: int,
		shade: int, jitter: int = 0) -> void:
	for i in range(width):
		for j in range(height):
			set_voxel(origin + u * i + v * j, base, shade, jitter)


## Smooth-ish deterministic noise in about [-1, 1] as a function of an angle (radians).
static func edge_noise(angle: float) -> float:
	return 0.6 * sin(5.0 * angle + 0.4) + 0.4 * sin(9.0 * angle + 2.0)


func _jitter_offset(jitter: int) -> int:
	if jitter <= 0 or rng.randf() < JITTER_KEEP_CHANCE:
		return 0
	return rng.randi_range(-jitter, jitter)
