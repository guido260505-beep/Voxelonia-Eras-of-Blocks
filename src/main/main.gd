extends Node3D
## Boot scene placeholder for the Godot port.
## Prints a boot line so headless smoke runs and export tests can check startup.


func _ready() -> void:
	print("Voxelonia boot OK (Godot %s)" % Engine.get_version_info()["string"])
