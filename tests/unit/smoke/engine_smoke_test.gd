extends GdUnitTestSuite
## Smoke test: proves the gdUnit4 runner works in this project.


func test_engine_version_is_godot_4_7() -> void:
	# Arrange
	var info: Dictionary = Engine.get_version_info()

	# Act
	var major: int = info["major"]
	var minor: int = info["minor"]

	# Assert
	assert_int(major).is_equal(4)
	assert_int(minor).is_equal(7)
