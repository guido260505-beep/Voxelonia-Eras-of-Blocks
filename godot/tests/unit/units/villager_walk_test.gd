extends GdUnitTestSuite
## Unit tests for the procedural villager walk (Villager.advance and bob_offset).

const FRAME: float = 1.0 / 60.0


func _villager() -> Villager:
	var v: Villager = auto_free(Villager.create(1))
	add_child(v)
	return v


func test_advance_one_step_moves_phase_by_half_cycle() -> void:
	# Arrange
	var v: Villager = _villager()

	# Act: walk exactly one step length in one frame.
	v.advance(Villager.STEP_LENGTH, FRAME)

	# Assert
	assert_float(v.phase).is_equal_approx(PI, 0.0001)


func test_advance_standing_still_keeps_walk_amount_zero() -> void:
	# Arrange
	var v: Villager = _villager()

	# Act
	for i in 30:
		v.advance(0.0, FRAME)

	# Assert
	assert_float(v.walk_amount).is_equal(0.0)


func test_advance_walking_blends_walk_pose_in() -> void:
	# Arrange
	var v: Villager = _villager()
	var step: float = 1.2 * FRAME  # 1.2 m/s

	# Act: one second of walking.
	for i in 60:
		v.advance(step, FRAME)

	# Assert
	assert_float(v.walk_amount).is_equal(1.0)


func test_bob_offset_is_highest_when_legs_pass_and_zero_when_spread() -> void:
	# Arrange / Act
	var passing: float = Villager.bob_offset(0.0)
	var spread: float = Villager.bob_offset(PI * 0.5)

	# Assert
	assert_float(passing).is_equal_approx(Villager.BOB_HEIGHT, 0.0001)
	assert_float(spread).is_equal_approx(0.0, 0.0001)


func test_model_builds_all_jointed_parts() -> void:
	# Arrange / Act
	var v: Villager = _villager()

	# Assert: legs have knees under the hips, arms and head hang off the body.
	for path: String in ["Model/Body/Head", "Model/Body/ArmNeg", "Model/Body/ArmPos",
			"Model/Body/HipNeg/KneeNeg", "Model/Body/HipPos/KneePos"]:
		assert_object(v.get_node_or_null(path)).is_not_null()
