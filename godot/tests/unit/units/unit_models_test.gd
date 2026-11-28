extends GdUnitTestSuite
## Unit tests for the voxel unit models: every unit builds its jointed parts and a
## visible mesh, the horse walks in diagonal pairs, and a rider sits on the saddle.

const FRAME: float = 1.0 / 60.0
const HUMAN_PATHS: Array[String] = [
	"Model/Body/Head", "Model/Body/ArmNeg", "Model/Body/ArmPos",
	"Model/Body/HipNeg/KneeNeg", "Model/Body/HipPos/KneePos",
]


func _humanoids() -> Array[Humanoid]:
	return [
		Villager.create(1), VillagerFemale.create(1), Spearman.create(1),
		Archer.create(1), HeavyInfantry.create(1), Rider.create(1),
	]


func _triangles(root: Node) -> int:
	var total: int = 0
	var stack: Array[Node] = [root]
	while not stack.is_empty():
		var n: Node = stack.pop_back()
		if n is MeshInstance3D and (n as MeshInstance3D).mesh.get_surface_count() > 0:
			var arrays: Array = (n as MeshInstance3D).mesh.surface_get_arrays(0)
			total += (arrays[Mesh.ARRAY_INDEX] as PackedInt32Array).size() / 3
		stack.append_array(n.get_children())
	return total


func test_every_humanoid_builds_all_jointed_parts() -> void:
	# Arrange / Act
	for unit: Humanoid in _humanoids():
		auto_free(unit)
		add_child(unit)

		# Assert
		for path: String in HUMAN_PATHS:
			assert_object(unit.get_node_or_null(path)).is_not_null()


func test_every_humanoid_has_a_visible_mesh() -> void:
	# Arrange / Act
	for unit: Humanoid in _humanoids():
		auto_free(unit)
		add_child(unit)

		# Assert: more than a bare skeleton (at least a few hundred triangles).
		assert_int(_triangles(unit)).is_greater(300)


func test_walking_humanoid_swings_left_and_right_legs_in_opposition() -> void:
	# Arrange
	var unit: Spearman = auto_free(Spearman.create(1))
	add_child(unit)

	# Act: walk at 1.2 m/s until the pose has blended in and the legs have swung.
	for i in 45:
		unit.advance(1.2 * FRAME, FRAME)
	var left: float = unit.get_node("Model/Body/HipNeg").rotation.x
	var right: float = unit.get_node("Model/Body/HipPos").rotation.x

	# Assert
	assert_float(left + right).is_equal_approx(0.0, 0.0001)
	assert_float(absf(left)).is_greater(0.0)


func test_rider_is_seated_with_legs_forward_and_spread() -> void:
	# Arrange
	var horse: Horse = auto_free(Horse.create(1))
	add_child(horse)
	var rider: Rider = Rider.create(1)

	# Act
	horse.mount(rider)
	rider.advance(0.0, FRAME)

	# Assert
	assert_bool(rider.seated).is_true()
	assert_float(rider.get_node("Model/Body/HipNeg").rotation.x).is_less(-0.5)
	assert_float(rider.get_node("Model/Body/HipNeg").rotation.z).is_less(0.0)
	assert_float(rider.get_node("Model/Body/HipPos").rotation.z).is_greater(0.0)


func test_horse_builds_four_legs_with_knees_head_and_tail() -> void:
	# Arrange / Act
	var horse: Horse = auto_free(Horse.create(1))
	add_child(horse)

	# Assert
	for i in 4:
		assert_object(horse.get_node_or_null("Model/Body/Hip%d/Knee%d" % [i, i])).is_not_null()
	assert_object(horse.get_node_or_null("Model/Body/Head")).is_not_null()
	assert_object(horse.get_node_or_null("Model/Body/Tail")).is_not_null()
	assert_int(_triangles(horse)).is_greater(500)


func test_horse_walks_diagonal_pairs_together() -> void:
	# Arrange
	var horse: Horse = auto_free(Horse.create(1))
	add_child(horse)

	# Act: one second of walking at 2 m/s.
	for i in 60:
		horse.advance(2.0 * FRAME, FRAME)
	var front_left: float = horse.get_node("Model/Body/Hip0").rotation.x
	var front_right: float = horse.get_node("Model/Body/Hip1").rotation.x

	# Assert: the two front legs swing opposite ways.
	assert_float(front_left + front_right).is_equal_approx(0.0, 0.0001)
	assert_float(absf(front_left)).is_greater(0.0)


func test_horse_standing_still_keeps_legs_straight() -> void:
	# Arrange
	var horse: Horse = auto_free(Horse.create(1))
	add_child(horse)

	# Act
	for i in 30:
		horse.advance(0.0, FRAME)

	# Assert
	for i in 4:
		assert_float(horse.get_node("Model/Body/Hip%d" % i).rotation.x).is_equal(0.0)
