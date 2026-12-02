extends GdUnitTestSuite
## Unit tests for VoxelPalette, VoxelGrid shape blocks and HutChief determinism.

const STRAW: int = VoxelPalette.Base.STRAW
const STONE: int = VoxelPalette.Base.STONE
const DISC_RADIUS_3_CELLS: int = 32


func test_palette_base_shade_equals_base_hex() -> void:
	# Arrange
	var expected: Color = Color.html("#C9A54E")

	# Act
	var actual: Color = VoxelPalette.color(STRAW, VoxelPalette.SHADE_BASE)

	# Assert
	assert_int(actual.r8).is_equal(expected.r8)
	assert_int(actual.g8).is_equal(expected.g8)
	assert_int(actual.b8).is_equal(expected.b8)


func test_palette_darkest_and_lightest_straw_match_generator_values() -> void:
	# Act
	var dark: Color = VoxelPalette.color(STRAW, 0)
	var light: Color = VoxelPalette.color(STRAW, 7)

	# Assert (values computed with make_palette.py rounding)
	assert_array([dark.r8, dark.g8, dark.b8]).is_equal([111, 91, 43])
	assert_array([light.r8, light.g8, light.b8]).is_equal([214, 188, 122])


func test_palette_shades_get_lighter_for_every_base() -> void:
	for base in range(VoxelPalette.BASE_COUNT):
		for shade in range(1, VoxelPalette.SHADE_COUNT):
			var prev: Color = VoxelPalette.color(base, shade - 1)
			var cur: Color = VoxelPalette.color(base, shade)
			assert_bool(cur.get_luminance() > prev.get_luminance()).is_true()


func test_palette_index_roundtrip_returns_base_and_shade() -> void:
	# Act
	var idx: int = VoxelPalette.index_of(VoxelPalette.Base.WOOD, 3)

	# Assert
	assert_int(VoxelPalette.base_of(idx)).is_equal(VoxelPalette.Base.WOOD)
	assert_int(VoxelPalette.shade_of(idx)).is_equal(3)


func test_grid_set_voxel_counts_one_cell() -> void:
	# Arrange
	var grid := VoxelGrid.new(1)

	# Act
	grid.set_voxel(Vector3i(2, 3, 4), STRAW, 4)

	# Assert
	assert_int(grid.count()).is_equal(1)
	assert_bool(grid.has(Vector3i(2, 3, 4))).is_true()


func test_grid_box_fills_inclusive_volume() -> void:
	# Arrange
	var grid := VoxelGrid.new(1)

	# Act
	grid.box(Vector3i(0, 0, 0), Vector3i(2, 3, 4), STONE, 4)

	# Assert
	assert_int(grid.count()).is_equal(3 * 4 * 5)


func test_grid_disc_radius_three_has_32_cells() -> void:
	# Arrange
	var grid := VoxelGrid.new(1)

	# Act
	grid.disc(Vector2(0.0, 0.0), 0, 3.0, STRAW, 4)

	# Assert
	assert_int(grid.count()).is_equal(DISC_RADIUS_3_CELLS)


func test_grid_ring_excludes_inner_disc() -> void:
	# Arrange
	var grid := VoxelGrid.new(1)

	# Act
	grid.ring(Vector2(0.0, 0.0), 2.0, 3.0, 0, 1, STONE, 4)

	# Assert
	assert_bool(grid.has(Vector3i(0, 0, 0))).is_false()
	assert_bool(grid.has(Vector3i(-3, 0, 1)) or grid.has(Vector3i(2, 0, 1))).is_true()


func test_grid_pole_axis_aligned_fills_one_column() -> void:
	# Arrange
	var grid := VoxelGrid.new(1)

	# Act
	grid.pole(Vector3(0.5, 0.5, 0.0), Vector3(0.5, 0.5, 5.5), 1.0, VoxelPalette.Base.WOOD, 3)

	# Assert
	assert_int(grid.count()).is_equal(6)


func test_grid_panel_fills_width_times_height() -> void:
	# Arrange
	var grid := VoxelGrid.new(1)

	# Act
	grid.panel(Vector3i.ZERO, Vector3i(1, 0, 0), Vector3i(0, 0, 1), 4, 3, VoxelPalette.Base.HIDE, 4)

	# Assert
	assert_int(grid.count()).is_equal(12)


func test_grid_cone_surface_is_higher_near_apex() -> void:
	# Arrange
	var grid := VoxelGrid.new(1)

	# Act
	grid.cone(Vector2(0.0, 0.0), 0, 10.0, 8.0, 2, STRAW, 4, 0, 1.0)

	# Assert
	assert_bool(grid.has(Vector3i(1, 0, 7))).is_true()
	assert_bool(grid.has(Vector3i(8, 0, 8))).is_false()


func test_grid_jitter_stays_within_requested_shade_range() -> void:
	# Arrange
	var grid := VoxelGrid.new(5)

	# Act
	grid.box(Vector3i.ZERO, Vector3i(9, 9, 0), STRAW, 4, 1)

	# Assert
	for p: Vector3i in grid.cells:
		var shade: int = VoxelPalette.shade_of(grid.get_index_at(p))
		assert_bool(shade >= 3 and shade <= 5).is_true()


func test_grid_same_seed_gives_identical_jitter() -> void:
	# Arrange
	var a := VoxelGrid.new(42)
	var b := VoxelGrid.new(42)

	# Act
	a.box(Vector3i.ZERO, Vector3i(5, 5, 0), STRAW, 4, 2)
	b.box(Vector3i.ZERO, Vector3i(5, 5, 0), STRAW, 4, 2)

	# Assert
	assert_bool(a.cells == b.cells).is_true()


func test_hut_chief_is_deterministic_and_inside_grid() -> void:
	# Act
	var a: VoxelGrid = HutChief.build_grid(7)
	var b: VoxelGrid = HutChief.build_grid(7)
	var bounds: Array[Vector3i] = a.bounds()

	# Assert
	assert_bool(a.cells == b.cells).is_true()
	assert_bool(a.count() > 5000).is_true()
	assert_bool(bounds[0].x >= 0 and bounds[0].y >= 0 and bounds[0].z >= 0).is_true()
	assert_bool(bounds[1].x < HutChief.GRID_SIZE.x and bounds[1].y < HutChief.GRID_SIZE.y
			and bounds[1].z < HutChief.GRID_SIZE.z).is_true()
