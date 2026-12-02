class_name VoxelMesher
extends RefCounted
## Converts a VoxelGrid into one ArrayMesh with vertex colours.
##
## Only faces next to empty cells are emitted. Grid space (Z up) is mapped to Godot
## space (Y up) with (x, y, z) -> (x, z, -y), a pure rotation, so winding is preserved.
## Optional per-vertex ambient occlusion darkens concave corners.

## Default edge length of one voxel, in metres.
const DEFAULT_VOXEL_SIZE: float = 0.15
## Material roughness used for voxel surfaces.
const MATERIAL_ROUGHNESS: float = 0.9
## Brightness multiplier per AO level (0 = fully enclosed corner, 3 = open).
const AO_BRIGHTNESS: PackedFloat32Array = [0.6, 0.76, 0.89, 1.0]
const _AO_OPEN: int = 3

## Face normals in grid space.
const NORMALS: Array[Vector3i] = [
	Vector3i(1, 0, 0), Vector3i(-1, 0, 0), Vector3i(0, 1, 0),
	Vector3i(0, -1, 0), Vector3i(0, 0, 1), Vector3i(0, 0, -1),
]
## Tangent axis U per normal (U x V == normal).
const AXES_U: Array[Vector3i] = [
	Vector3i(0, 1, 0), Vector3i(0, 0, 1), Vector3i(0, 0, 1),
	Vector3i(1, 0, 0), Vector3i(1, 0, 0), Vector3i(0, 1, 0),
]
## Tangent axis V per normal.
const AXES_V: Array[Vector3i] = [
	Vector3i(0, 0, 1), Vector3i(0, 1, 0), Vector3i(1, 0, 0),
	Vector3i(0, 0, 1), Vector3i(0, 1, 0), Vector3i(1, 0, 0),
]
## Quad corners in (u, v), counter-clockwise seen from outside.
const CORNERS: Array[Vector2i] = [Vector2i(0, 0), Vector2i(1, 0), Vector2i(1, 1), Vector2i(0, 1)]


## Builds the mesh for `grid`. Returns an empty mesh (no surface) for an empty grid.
static func build_mesh(grid: VoxelGrid, voxel_size: float = DEFAULT_VOXEL_SIZE,
		use_ao: bool = true) -> ArrayMesh:
	var mesh := ArrayMesh.new()
	if grid.count() == 0:
		return mesh
	var verts := PackedVector3Array()
	var normals := PackedVector3Array()
	var colors := PackedColorArray()
	var indices := PackedInt32Array()
	for p: Vector3i in grid.cells:
		var base_color: Color = VoxelPalette.color_from_index(grid.cells[p])
		for f in range(NORMALS.size()):
			if grid.has(p + NORMALS[f]):
				continue
			_emit_face(grid, p, f, base_color, voxel_size, use_ao, verts, normals, colors, indices)
	var arrays: Array = []
	arrays.resize(Mesh.ARRAY_MAX)
	arrays[Mesh.ARRAY_VERTEX] = verts
	arrays[Mesh.ARRAY_NORMAL] = normals
	arrays[Mesh.ARRAY_COLOR] = colors
	arrays[Mesh.ARRAY_INDEX] = indices
	mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arrays)
	mesh.surface_set_material(0, create_material())
	return mesh


## Number of visible faces (cell sides touching an empty cell) in `grid`.
static func count_faces(grid: VoxelGrid) -> int:
	var total: int = 0
	for p: Vector3i in grid.cells:
		for n: Vector3i in NORMALS:
			if not grid.has(p + n):
				total += 1
	return total


## Material that shows the vertex colours (treated as sRGB) with a matte finish.
static func create_material() -> StandardMaterial3D:
	var mat := StandardMaterial3D.new()
	mat.vertex_color_use_as_albedo = true
	mat.vertex_color_is_srgb = true
	mat.roughness = MATERIAL_ROUGHNESS
	return mat


static func _to_godot(v: Vector3) -> Vector3:
	return Vector3(v.x, v.z, -v.y)


static func _emit_face(grid: VoxelGrid, p: Vector3i, f: int, color: Color, voxel_size: float,
		use_ao: bool, verts: PackedVector3Array, normals: PackedVector3Array,
		colors: PackedColorArray, indices: PackedInt32Array) -> void:
	var n: Vector3i = NORMALS[f]
	var u: Vector3i = AXES_U[f]
	var v: Vector3i = AXES_V[f]
	var origin := Vector3(p) + Vector3(maxi(n.x, 0), maxi(n.y, 0), maxi(n.z, 0))
	var normal: Vector3 = _to_godot(Vector3(n))
	var first: int = verts.size()
	var levels: Array[int] = []
	for c: Vector2i in CORNERS:
		verts.append(_to_godot(origin + Vector3(u * c.x + v * c.y)) * voxel_size)
		normals.append(normal)
		var level: int = _AO_OPEN
		if use_ao:
			level = _ao_level(grid, p + n, u * (c.x * 2 - 1), v * (c.y * 2 - 1))
		levels.append(level)
		var shade: float = AO_BRIGHTNESS[level]
		colors.append(Color(color.r * shade, color.g * shade, color.b * shade, 1.0))
	# Godot front faces are clockwise, our corners are counter-clockwise: reverse them.
	if levels[0] + levels[2] >= levels[1] + levels[3]:
		indices.append_array([first, first + 2, first + 1, first, first + 3, first + 2])
	else:
		indices.append_array([first, first + 3, first + 1, first + 1, first + 3, first + 2])


## AO level (0..3) of the vertex shared by the cell in front of a face and its two
## side neighbours (`du`, `dv` point towards the vertex).
static func _ao_level(grid: VoxelGrid, front: Vector3i, du: Vector3i, dv: Vector3i) -> int:
	var side_a: int = 1 if grid.has(front + du) else 0
	var side_b: int = 1 if grid.has(front + dv) else 0
	if side_a == 1 and side_b == 1:
		return 0
	var corner: int = 1 if grid.has(front + du + dv) else 0
	return _AO_OPEN - (side_a + side_b + corner)
