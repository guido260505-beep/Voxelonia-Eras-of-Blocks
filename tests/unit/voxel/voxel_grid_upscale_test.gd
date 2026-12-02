extends GdUnitTestSuite
## Unit tests for VoxelGrid.upscaled: same shape and colours, factor times bigger.

const STRAW: int = VoxelPalette.Base.STRAW
const WOOD: int = VoxelPalette.Base.WOOD


func test_upscaled_by_two_multiplies_voxel_count_by_eight() -> void:
	# Arrange
	var grid := VoxelGrid.new(1)
	grid.set_voxel(Vector3i(0, 0, 0), STRAW, 4)
	grid.set_voxel(Vector3i(1, 0, 0), WOOD, 4)

	# Act
	var big: VoxelGrid = grid.upscaled(2)

	# Assert
	assert_int(big.count()).is_equal(2 * 8)


func test_upscaled_keeps_colour_and_position_of_each_block() -> void:
	# Arrange
	var grid := VoxelGrid.new(1)
	grid.set_voxel(Vector3i(1, 2, 3), WOOD, 5)
	var index: int = grid.get_index_at(Vector3i(1, 2, 3))

	# Act
	var big: VoxelGrid = grid.upscaled(3)

	# Assert: the voxel (1,2,3) became the block (3..5, 6..8, 9..11), all one colour.
	assert_int(big.get_index_at(Vector3i(3, 6, 9))).is_equal(index)
	assert_int(big.get_index_at(Vector3i(5, 8, 11))).is_equal(index)
	assert_bool(big.has(Vector3i(2, 6, 9))).is_false()
	assert_bool(big.has(Vector3i(6, 8, 11))).is_false()


func test_upscaled_leaves_the_original_grid_unchanged() -> void:
	# Arrange
	var grid := VoxelGrid.new(1)
	grid.set_voxel(Vector3i.ZERO, STRAW, 4)

	# Act
	grid.upscaled(2)

	# Assert
	assert_int(grid.count()).is_equal(1)
