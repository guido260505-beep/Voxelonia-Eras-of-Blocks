extends GdUnitTestSuite
## Unit tests for VoxelMesher face culling, vertex data and winding.

const STRAW: int = VoxelPalette.Base.STRAW
const VOXEL_SIZE: float = 0.5
const CUBE_FACES: int = 6
const VERTS_PER_FACE: int = 4
const INDICES_PER_FACE: int = 6


func _arrays(mesh: ArrayMesh) -> Array:
	return mesh.surface_get_arrays(0)


func test_mesher_single_voxel_has_six_faces() -> void:
	# Arrange
	var grid := VoxelGrid.new(1)
	grid.set_voxel(Vector3i.ZERO, STRAW, 4)

	# Act
	var arrays: Array = _arrays(VoxelMesher.build_mesh(grid, VOXEL_SIZE))

	# Assert
	assert_int((arrays[Mesh.ARRAY_VERTEX] as PackedVector3Array).size()).is_equal(CUBE_FACES * VERTS_PER_FACE)
	assert_int((arrays[Mesh.ARRAY_INDEX] as PackedInt32Array).size()).is_equal(CUBE_FACES * INDICES_PER_FACE)


func test_mesher_two_adjacent_voxels_have_ten_faces() -> void:
	# Arrange
	var grid := VoxelGrid.new(1)
	grid.set_voxel(Vector3i(0, 0, 0), STRAW, 4)
	grid.set_voxel(Vector3i(1, 0, 0), STRAW, 4)

	# Act
	var arrays: Array = _arrays(VoxelMesher.build_mesh(grid, VOXEL_SIZE))

	# Assert
	assert_int(VoxelMesher.count_faces(grid)).is_equal(10)
	assert_int((arrays[Mesh.ARRAY_VERTEX] as PackedVector3Array).size()).is_equal(10 * VERTS_PER_FACE)
	assert_int((arrays[Mesh.ARRAY_INDEX] as PackedInt32Array).size()).is_equal(10 * INDICES_PER_FACE)


func test_mesher_empty_grid_has_no_surface() -> void:
	# Act
	var mesh: ArrayMesh = VoxelMesher.build_mesh(VoxelGrid.new(1))

	# Assert
	assert_int(mesh.get_surface_count()).is_equal(0)


func test_mesher_triangles_wind_clockwise_seen_from_outside() -> void:
	# Arrange
	var grid := VoxelGrid.new(1)
	grid.set_voxel(Vector3i.ZERO, STRAW, 4)
	var arrays: Array = _arrays(VoxelMesher.build_mesh(grid, VOXEL_SIZE))
	var verts: PackedVector3Array = arrays[Mesh.ARRAY_VERTEX]
	var normals: PackedVector3Array = arrays[Mesh.ARRAY_NORMAL]
	var idx: PackedInt32Array = arrays[Mesh.ARRAY_INDEX]

	# Act / Assert: Godot front faces are clockwise, so (b-a)x(c-a) points inward.
	for t in range(idx.size() / 3):
		var a: Vector3 = verts[idx[t * 3]]
		var b: Vector3 = verts[idx[t * 3 + 1]]
		var c: Vector3 = verts[idx[t * 3 + 2]]
		var face_normal: Vector3 = (b - a).cross(c - a).normalized()
		assert_float(face_normal.dot(normals[idx[t * 3]])).is_less(0.0)


func test_mesher_maps_grid_z_up_to_godot_y_up() -> void:
	# Arrange
	var grid := VoxelGrid.new(1)
	grid.set_voxel(Vector3i(0, 0, 3), STRAW, 4)

	# Act
	var mesh: ArrayMesh = VoxelMesher.build_mesh(grid, VOXEL_SIZE)

	# Assert
	assert_float(mesh.get_aabb().position.y).is_equal_approx(3.0 * VOXEL_SIZE, 0.0001)
	assert_float(mesh.get_aabb().size.y).is_equal_approx(VOXEL_SIZE, 0.0001)


func test_mesher_ao_darkens_concave_corner_but_not_open_face() -> void:
	# Arrange: an L shape, the floor face next to the wall gets occluded corners.
	var grid := VoxelGrid.new(1)
	grid.set_voxel(Vector3i(0, 0, 0), STRAW, 4)
	grid.set_voxel(Vector3i(1, 0, 0), STRAW, 4)
	grid.set_voxel(Vector3i(1, 0, 1), STRAW, 4)

	# Act
	var with_ao: PackedColorArray = _arrays(VoxelMesher.build_mesh(grid, VOXEL_SIZE, true))[Mesh.ARRAY_COLOR]
	var without_ao: PackedColorArray = _arrays(VoxelMesher.build_mesh(grid, VOXEL_SIZE, false))[Mesh.ARRAY_COLOR]

	# Assert
	var darker: int = 0
	for i in range(with_ao.size()):
		assert_float(with_ao[i].r).is_less_equal(without_ao[i].r + 0.0001)
		if with_ao[i].r < without_ao[i].r - 0.001:
			darker += 1
	assert_bool(darker > 0).is_true()


func test_mesher_material_uses_vertex_colors() -> void:
	# Act
	var mat: StandardMaterial3D = VoxelMesher.create_material()

	# Assert
	assert_bool(mat.vertex_color_use_as_albedo).is_true()
	assert_float(mat.roughness).is_equal_approx(VoxelMesher.MATERIAL_ROUGHNESS, 0.0001)
